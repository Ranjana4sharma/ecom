"use client"

import { useEffect, useState } from "react"
import { BookOpen, CheckCircle2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

const STORAGE_KEY = "revival-retailer-onboarding-v1"

export function RetailerOnboardingGuide() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      if (typeof window === "undefined") return
      const seen = window.localStorage.getItem(STORAGE_KEY)
      if (seen !== "1") {
        setOpen(true)
      }
    } catch {
      setOpen(true)
    }
  }, [])

  const dismiss = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1")
    } catch {
      /* ignore */
    }
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) dismiss()
        else setOpen(next)
      }}
    >
      <DialogContent className="sm:max-w-lg" showCloseButton>
        <DialogHeader>
          <div className="mb-1 flex items-center gap-2 text-revival-orange">
            <BookOpen className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wide">Quick start</span>
          </div>
          <DialogTitle>Welcome to your retailer dashboard</DialogTitle>
          <DialogDescription className="text-left">
            Verified Dead Stock helps you list surplus inventory with bill-backed trust.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-3 text-sm text-foreground">
          {[
            "Complete KYC when prompted so buyers see you as verified.",
            "Use Add Product to enter details, purchase price, and upload bill (PDF or image).",
            "Track verification status under Verifications — you'll get updates when items are approved or need changes.",
            "Fulfill orders from the Orders page; aim to pack within the stated window.",
          ].map((line) => (
            <li key={line} className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-revival-badge-green" aria-hidden />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={dismiss}
            className="border-border"
          >
            Skip for now
          </Button>
          <Button
            type="button"
            className="bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
            onClick={dismiss}
          >
            Got it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
