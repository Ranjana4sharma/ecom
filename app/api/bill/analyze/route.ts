import { NextResponse } from "next/server"
import { jsonInternalError } from "@/lib/api/http"
import { analyzeBillMock, analyzeBillDocument } from "@/services/bill-analysis-service"
import { validateBillFile, BILL_MAX_BYTES } from "@/utils/file-validation"
import { rateLimit, clientKey } from "@/utils/rate-limit"
import { appendActivity } from "@/services/activity-log-service"
import { appendOcrLog } from "@/services/ocr-log-service"
import { connectMongo } from "@/lib/db/connection"
import { OcrLog } from "@/lib/db/models"

export const runtime = "nodejs"

export async function POST(req: Request) {
  try {
    const rl = rateLimit(clientKey(req, "bill-analyze"), 30, 60_000)
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many requests", retryAfterSec: rl.retryAfterSec },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      )
    }

    let form: FormData
    try {
      form = await req.formData()
    } catch {
      return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 })
    }

    const file = form.get("bill")
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing bill file field" }, { status: 400 })
    }

    const v = validateBillFile(file)
    if (!v.ok) {
      try {
        appendActivity({
          actorRole: "api",
          action: "bill.analyze.reject",
          target: file.name,
          severity: "warning",
          meta: { reason: v.error },
        })
      } catch {
        /* non-fatal */
      }
      return NextResponse.json({ error: v.error }, { status: 400 })
    }

    const formMrp = Number(form.get("mrp") || "")
    const formPurchase = Number(form.get("purchasePrice") || "")
    const formSelling = Number(form.get("sellingPrice") || "")
    const productId = typeof form.get("productId") === "string" ? (form.get("productId") as string) : undefined

    const mime = file.type || "application/octet-stream"
    const buffer = Buffer.from(await file.arrayBuffer())

    let result
    try {
      result = await analyzeBillDocument({
        fileName: file.name,
        fileSize: file.size,
        mime,
        buffer,
        formMrp: Number.isFinite(formMrp) ? formMrp : undefined,
        formPurchase: Number.isFinite(formPurchase) ? formPurchase : undefined,
        formSelling: Number.isFinite(formSelling) ? formSelling : undefined,
      })
    } catch {
      result = analyzeBillMock({
        fileName: file.name,
        fileSize: file.size,
        formMrp: Number.isFinite(formMrp) ? formMrp : undefined,
        formPurchase: Number.isFinite(formPurchase) ? formPurchase : undefined,
        formSelling: Number.isFinite(formSelling) ? formSelling : undefined,
      })
    }

    try {
      appendActivity({
        actorRole: "retailer",
        action: "bill.analyze.success",
        target: file.name,
        severity: "info",
        meta: {
          authenticity: result.authenticityScore,
          ocr: result.ocrConfidence,
          anomaly: result.priceAnomaly.severity,
          size: file.size,
          maxBytes: BILL_MAX_BYTES,
        },
      })
    } catch {
      /* non-fatal */
    }

    try {
      appendOcrLog({ fileName: file.name, fileSize: file.size, result })
    } catch {
      /* non-fatal */
    }

    try {
      if (productId) {
        await connectMongo()
        await OcrLog.create({
          productId,
          fileName: file.name,
          fileSize: file.size,
          extractedJson: JSON.stringify(result.extracted),
          ocrConfidence: result.ocrConfidence,
          authenticityScore: result.authenticityScore,
          anomalySeverity: result.priceAnomaly.severity,
          anomalyMessage: result.priceAnomaly.message,
        })
      }
    } catch {
      /* non-fatal */
    }

    return NextResponse.json(result)
  } catch {
    return jsonInternalError()
  }
}
