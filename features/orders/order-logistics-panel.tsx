"use client"

import { CheckCircle2, Circle, Package, Truck } from "lucide-react"
import type { OrderTimelineStep } from "@/services/order-logistics-service"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export function OrderTimelinePanel({
  timeline,
  pickup,
  returnWindowDays,
  orderId,
}: {
  timeline: OrderTimelineStep[]
  pickup: { partner: string; pickupWindow: string; trackingId: string }
  returnWindowDays: number
  orderId: string
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Truck className="h-4 w-4 text-revival-deep-blue" />
          Delivery timeline
        </CardTitle>
        <CardDescription>Connect your carrier to show live pickup and tracking.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="rounded-lg border bg-secondary/30 p-3 text-sm">
          <p className="font-medium text-foreground">{pickup.partner}</p>
          <p className="text-xs text-muted-foreground">
            Pickup {pickup.pickupWindow} · Tracking{" "}
            <span className="font-mono">{pickup.trackingId}</span>
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-2"
            onClick={() => toast.success("Pickup scheduling is not wired to a carrier yet.")}
          >
            <Package className="mr-2 h-3.5 w-3.5" />
            Confirm auto pickup slot
          </Button>
        </div>

        <ol className="space-y-4">
          {timeline.map((step, i) => (
            <li key={step.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                {step.state === "done" ? (
                  <CheckCircle2 className="h-5 w-5 text-revival-badge-green" />
                ) : step.state === "current" ? (
                  <Circle className="h-5 w-5 fill-revival-orange text-revival-orange" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground/40" />
                )}
                {i < timeline.length - 1 && (
                  <span className="mt-1 h-8 w-px bg-border" aria-hidden />
                )}
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-foreground">{step.label}</p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] capitalize",
                      step.state === "done" && "border-revival-badge-green text-revival-badge-green",
                      step.state === "current" && "border-revival-orange text-revival-orange"
                    )}
                  >
                    {step.state}
                  </Badge>
                </div>
                {step.at && (
                  <p className="text-xs text-muted-foreground">{step.at}</p>
                )}
                {step.detail && (
                  <p className="text-xs text-muted-foreground">{step.detail}</p>
                )}
              </div>
            </li>
          ))}
        </ol>

        <div className="rounded-lg border border-dashed p-3 text-sm">
          <p className="font-medium text-foreground">Returns & refunds</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {returnWindowDays}-day return window on eligible SKUs. Initiate a return and our logistics partner
            will pick up from the buyer address.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() =>
              toast.message("Return request logged", {
                description: `Order ${orderId} — manager will verify eligibility.`,
              })
            }
          >
            Request return / refund
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
