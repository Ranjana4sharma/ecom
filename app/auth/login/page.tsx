"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { Phone, Mail, Chrome, ArrowRight, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { INDIA_PHONE_RE, isStrongEnoughPassword, isValidEmail } from "@/utils/auth-input"
import { CUSTOMER_SESSION_EVENT, saveCustomerSession } from "@/lib/customer-session-storage"

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/"
  return raw
}

function defaultHomeForRole(role: string) {
  if (role === "admin") return "/admin"
  if (role === "retailer") return "/retailer"
  if (role === "manager") return "/manager"
  return "/"
}

function LoginForm() {
  const searchParams = useSearchParams()
  const next = safeNextPath(searchParams.get("next"))
  const signupHref = `/auth/signup?next=${encodeURIComponent(next)}`
  const preferEmailTab =
    next.startsWith("/admin") || next.startsWith("/retailer") || next.startsWith("/manager")

  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState("")

  const pickPostLoginTarget = (role: string) => {
    const r = role || "customer"
    if (next.startsWith("/admin") && r !== "admin") {
      toast.error("Admin needs email login as an admin user (e.g. admin@revival.local after npm run db:seed).")
      return defaultHomeForRole(r)
    }
    if (next.startsWith("/retailer") && r !== "retailer") {
      toast.error("Open the retailer dashboard with a retailer account.")
      return defaultHomeForRole(r)
    }
    if (next.startsWith("/manager") && r !== "manager") {
      toast.error("Open the manager area with a manager account.")
      return defaultHomeForRole(r)
    }
    if (next !== "/") return next
    return defaultHomeForRole(r)
  }

  const submitEmailLogin = async () => {
    if (!isValidEmail(email)) {
      toast.error("Enter a valid email address.")
      return
    }
    if (!isStrongEnoughPassword(password, 8)) {
      toast.error("Password must be at least 8 characters.")
      return
    }
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(typeof data.error === "string" ? data.error : "Login failed.")
        return
      }
      if (data.user) {
        saveCustomerSession({
          displayName: data.user.displayName ?? email.split("@")[0] ?? "Shopper",
          email: data.user.email ?? email.trim(),
          phone: data.user.phone,
        })
        window.dispatchEvent(new Event(CUSTOMER_SESSION_EVENT))
      }
      toast.success("Login successful!")
      window.location.assign(pickPostLoginTarget(data.user?.role ?? "customer"))
    } catch {
      toast.error("Network error.")
    }
  }

  const emailLoginFields = (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email Address</Label>
        <Input
          id="email"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Link href="#" className="text-xs text-revival-orange hover:underline">
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <Button
        className="w-full bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
        onClick={submitEmailLogin}
      >
        Sign In
        <ArrowRight className="ml-2 h-4 w-4" />
      </Button>
    </div>
  )

  const handlePhoneLogin = async () => {
    if (!otpSent) {
      const digits = phone.replace(/\D/g, "").slice(-10)
      if (!INDIA_PHONE_RE.test(digits)) {
        toast.error("Enter a valid 10-digit mobile number.")
        return
      }
      setPhone(digits)
      try {
        const res = await fetch("/api/auth/otp/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: digits }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          toast.error(typeof data.error === "string" ? data.error : "Could not send OTP.")
          return
        }
        setOtpSent(true)
        toast.success("OTP sent. Check your SMS or server console in development.")
      } catch {
        toast.error("Network error sending OTP.")
      }
    } else {
      if (!/^\d{6}$/.test(otp.trim())) {
        toast.error("Enter the 6-digit OTP.")
        return
      }
      try {
        const res = await fetch("/api/auth/otp/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ phone, code: otp.trim() }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          toast.error(typeof data.error === "string" ? data.error : "Invalid OTP.")
          return
        }
        if (data.user) {
          saveCustomerSession({
            displayName: data.user.displayName ?? `+91 ${phone}`,
            phone: data.user.phone,
            email: data.user.email,
          })
          window.dispatchEvent(new Event(CUSTOMER_SESSION_EVENT))
        }
        toast.success("Login successful!")
        window.location.assign(pickPostLoginTarget(data.user?.role ?? "customer"))
      } catch {
        toast.error("Verification failed.")
      }
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <Image
              src="/images/revival-logo.png"
              alt="Revival"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl"
            />
            <span className="text-2xl font-bold text-revival-deep-blue">Revival</span>
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">
            {preferEmailTab
              ? "Staff sign-in — work email and password only."
              : "Sign in to your customer account"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          {preferEmailTab ? (
            <>
              {emailLoginFields}
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Shopping as a customer?{" "}
                <Link href="/auth/login" className="font-medium text-revival-orange hover:underline">
                  Mobile OTP sign-in
                </Link>
              </p>
            </>
          ) : (
          <Tabs key={next} defaultValue="phone">
            <TabsList className="w-full">
              <TabsTrigger value="phone" className="flex-1">
                <Phone className="mr-1.5 h-3.5 w-3.5" />
                Phone
              </TabsTrigger>
              <TabsTrigger value="email" className="flex-1">
                <Mail className="mr-1.5 h-3.5 w-3.5" />
                Email
              </TabsTrigger>
            </TabsList>

            <TabsContent value="phone" className="mt-4 space-y-4">
              {!otpSent ? (
                <div className="space-y-2">
                  <Label htmlFor="phone">Mobile Number</Label>
                  <div className="flex gap-2">
                    <div className="flex h-10 items-center rounded-md border border-input bg-secondary px-3 text-sm text-foreground">
                      +91
                    </div>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="Enter your mobile number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={10}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="otp">Enter OTP</Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    OTP sent to +91 {phone}
                    <button
                      type="button"
                      className="ml-2 text-revival-orange hover:underline"
                      onClick={() => setOtpSent(false)}
                    >
                      Change
                    </button>
                  </p>
                </div>
              )}
              <Button
                className="w-full bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
                onClick={handlePhoneLogin}
              >
                {otpSent ? "Verify OTP" : "Send OTP"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </TabsContent>

            <TabsContent value="email" className="mt-4">
              {emailLoginFields}
            </TabsContent>
          </Tabs>
          )}

          {!preferEmailTab && (
            <>
              <div className="my-4 flex items-center gap-3">
                <Separator className="flex-1" />
                <span className="text-xs text-muted-foreground">OR</span>
                <Separator className="flex-1" />
              </div>

              <Button
                variant="outline"
                className="w-full"
                type="button"
                onClick={() => {
                  toast.message("Google OAuth is not wired yet — use email/password or OTP.")
                }}
              >
                <Chrome className="mr-2 h-4 w-4" />
                Continue with Google
              </Button>
            </>
          )}

          <p className="mt-4 text-center text-sm text-muted-foreground">
            {"Don't have an account? "}
            <Link href={signupHref} className="font-medium text-revival-orange hover:underline">
              Sign Up
            </Link>
          </p>
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            Secure Login
          </span>
          <span>|</span>
          <span>256-bit Encryption</span>
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="text-sm text-muted-foreground hover:text-revival-deep-blue">
            Back to Homepage
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
