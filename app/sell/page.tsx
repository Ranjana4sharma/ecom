import Link from "next/link"
import type { Metadata } from "next"
import { Header } from "@/components/revival/header"
import { Footer } from "@/components/revival/footer"
import { Button } from "@/components/ui/button"
import { Store, ShieldCheck, IndianRupee, ArrowRight } from "lucide-react"

export const metadata: Metadata = {
  title: "Sell on Revival | Retailers & dead stock",
  description:
    "List verified dead stock and clearance inventory on Revival. Sign in to your retailer dashboard or create an account.",
}

export default function SellPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        <section className="border-b border-border bg-linear-to-b from-revival-deep-blue/12 to-background px-4 py-14 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium uppercase tracking-wide text-revival-orange">
              For retailers
            </p>
            <h1 className="mt-3 text-3xl font-bold text-revival-deep-blue md:text-4xl">
              Sell on Revival
            </h1>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Reach buyers for clearance and dead-stock inventory. Use your retailer workspace to
              list products, track orders, and run through verification when enabled.
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Button
                asChild
                size="lg"
                className="bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
              >
                <Link href="/retailer" className="gap-2">
                  Open retailer dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/auth/login?next=/retailer">Retailer login</Link>
              </Button>
              <Button asChild size="lg" variant="ghost" className="text-revival-deep-blue">
                <Link href="/auth/signup?next=/retailer">Create account</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              On <code className="rounded bg-muted px-1 text-[0.7rem]">localhost</code> during{" "}
              <code className="rounded bg-muted px-1 text-[0.7rem]">npm run dev</code>, the dashboard
              opens without login. Production still requires a retailer account.
            </p>
            <p className="mt-6 text-xs text-muted-foreground">
              Demo retailer (after{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[0.7rem]">npm run db:seed</code>):{" "}
              <span className="text-foreground">retailer@revival.local</span> / same seed password.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-14">
          <h2 className="mb-10 text-center text-xl font-semibold text-foreground">
            Why list on Revival
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Store,
                title: "Your catalog",
                desc: "Add SKUs with pricing, stock, and media. Link bill upload when your workflow uses OCR.",
              },
              {
                icon: ShieldCheck,
                title: "Verification",
                desc: "Approvals and fraud checks can be tuned so only trusted listings go live.",
              },
              {
                icon: IndianRupee,
                title: "Pricing control",
                desc: "Set MRP, purchase cost, and selling price so discounts stay clear to shoppers.",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border border-border bg-card p-6 text-center shadow-sm"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-revival-deep-blue/10 text-revival-deep-blue">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
