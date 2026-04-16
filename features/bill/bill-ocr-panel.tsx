"use client"

import { useCallback, useState } from "react"
import Image from "next/image"
import { Upload, FileImage, Loader2, ScanLine, Shield, AlertTriangle } from "lucide-react"
import type { BillAnalysisResult } from "@/services/bill-analysis-service"
import { validateBillFile } from "@/utils/file-validation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { toast } from "sonner"

type FormHints = { mrp: string; purchasePrice: string; sellingPrice: string }

export function BillOcrPanel({ form }: { form: FormHints }) {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<BillAnalysisResult | null>(null)

  const onPick = useCallback((f: File | null) => {
    setResult(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    if (!f) {
      setFile(null)
      setPreviewUrl(null)
      return
    }
    const v = validateBillFile(f)
    if (!v.ok) {
      toast.error(v.error)
      return
    }
    setFile(f)
    if (f.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(f))
    } else {
      setPreviewUrl(null)
    }
  }, [previewUrl])

  const analyze = async () => {
    if (!file) {
      toast.error("Choose a bill file first")
      return
    }
    setAnalyzing(true)
    try {
      const body = new FormData()
      body.set("bill", file)
      body.set("mrp", form.mrp)
      body.set("purchasePrice", form.purchasePrice)
      body.set("sellingPrice", form.sellingPrice)
      const res = await fetch("/api/bill/analyze", { method: "POST", body })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || "Analysis failed")
        return
      }
      setResult(data as BillAnalysisResult)
      toast.success("Bill scan complete — review extracted fields before submit.")
    } catch {
      toast.error("Network error")
    } finally {
      setAnalyzing(false)
    }
  }

  const anomalyVariant = result?.priceAnomaly.severity

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ScanLine className="h-4 w-4 text-revival-deep-blue" />
          Step 1: Upload purchase bill
        </CardTitle>
        <CardDescription>
          Live preview + OCR extraction runs after you pick a file. PDFs skip image preview.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-secondary/30 p-6"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const f = e.dataTransfer.files?.[0]
            if (f) onPick(f)
          }}
        >
          {previewUrl ? (
            <div className="relative mb-4 h-48 w-full max-w-md overflow-hidden rounded-lg border bg-background">
              <Image src={previewUrl} alt="Bill preview" fill className="object-contain" unoptimized />
            </div>
          ) : (
            <Upload className="mb-3 h-10 w-10 text-muted-foreground" />
          )}
          <p className="text-sm font-medium text-foreground">
            Drop your bill or choose a file
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            JPG, PNG, WebP, PDF · max 10MB
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Button variant="outline" type="button" asChild>
              <label className="cursor-pointer">
                <FileImage className="mr-2 inline h-4 w-4" />
                Choose file
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => onPick(e.target.files?.[0] ?? null)}
                />
              </label>
            </Button>
            <Button
              type="button"
              className="bg-revival-deep-blue text-primary-foreground hover:bg-revival-deep-blue/90"
              onClick={analyze}
              disabled={!file || analyzing}
            >
              {analyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scanning bill…
                </>
              ) : (
                <>
                  <ScanLine className="mr-2 h-4 w-4" />
                  Run OCR preview
                </>
              )}
            </Button>
          </div>
        </div>

        {result && (
          <div className="space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="gap-1 bg-revival-deep-blue text-primary-foreground">
                <Shield className="h-3 w-3" />
                Authenticity {result.authenticityScore}%
              </Badge>
              <Badge variant="outline" className="gap-1 border-revival-badge-green text-revival-badge-green">
                OCR confidence {result.ocrConfidence}%
              </Badge>
            </div>

            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Supplier</p>
                <p className="font-medium">{result.extracted.supplierName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Invoice</p>
                <p className="font-medium">{result.extracted.invoiceNumber}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Bill date</p>
                <p className="font-medium">{result.extracted.billDate}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">GSTIN</p>
                <p className="font-medium">{result.extracted.gstin ?? "—"}</p>
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs text-muted-foreground">Line items</p>
              <div className="rounded-md border bg-secondary/40 p-2 text-xs">
                {result.extracted.lineItems.length === 0 ? (
                  <p className="py-1 text-muted-foreground">No line items extracted.</p>
                ) : (
                  result.extracted.lineItems.map((li, i) => (
                    <div key={i} className="flex justify-between gap-2 py-0.5">
                      <span className="line-clamp-1">{li.description}</span>
                      <span className="shrink-0 font-medium">₹{li.amount}</span>
                    </div>
                  ))
                )}
                <div className="mt-1 flex justify-between border-t pt-1 font-semibold">
                  <span>Grand total</span>
                  <span>₹{result.extracted.grandTotal}</span>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Authenticity model confidence</span>
                <span>{result.authenticityScore}%</span>
              </div>
              <Progress value={result.authenticityScore} className="h-1.5" />
            </div>

            {anomalyVariant && anomalyVariant !== "none" && (
              <Alert
                variant={anomalyVariant === "high" ? "destructive" : "default"}
                className={
                  anomalyVariant === "medium"
                    ? "border-revival-orange/40 bg-revival-orange/5"
                    : anomalyVariant === "low"
                      ? "border-border"
                      : ""
                }
              >
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Price anomaly: {anomalyVariant}</AlertTitle>
                <AlertDescription>{result.priceAnomaly.message}</AlertDescription>
                {result.priceAnomaly.suggestedMaxSellingPrice != null && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Suggested ceiling: ₹
                    {result.priceAnomaly.suggestedMaxSellingPrice.toLocaleString("en-IN")}
                  </p>
                )}
              </Alert>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
