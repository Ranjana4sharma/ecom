/**
 * Bill analysis: OCR / PDF text + rule-based checks. Falls back gracefully on failure.
 */

import { extractTextFromImageBuffer, extractTextFromPdfBuffer, parseBillHeuristics } from "./invoice-ocr-engine"

export interface ExtractedBillFields {
  invoiceNumber: string
  supplierName: string
  billDate: string
  lineItems: { description: string; qty: number; rate: number; amount: number }[]
  gstin?: string
  subtotal: number
  tax: number
  grandTotal: number
}

export interface BillAnalysisResult {
  extracted: ExtractedBillFields
  ocrConfidence: number
  authenticityScore: number
  priceAnomaly: {
    severity: "none" | "low" | "medium" | "high"
    message: string
    suggestedMaxSellingPrice?: number
  }
  fraudFlags?: string[]
}

export function analyzeBillMock(params: {
  fileName: string
  fileSize: number
  formMrp?: number
  formPurchase?: number
  formSelling?: number
}): BillAnalysisResult {
  void params
  return {
    extracted: {
      invoiceNumber: "—",
      supplierName: "—",
      billDate: "—",
      lineItems: [],
      subtotal: 0,
      tax: 0,
      grandTotal: 0,
    },
    ocrConfidence: 0,
    authenticityScore: 0,
    priceAnomaly: {
      severity: "none",
      message: "Analysis skipped.",
    },
  }
}

export async function analyzeBillDocument(params: {
  fileName: string
  fileSize: number
  mime: string
  buffer: Buffer
  formMrp?: number
  formPurchase?: number
  formSelling?: number
}): Promise<BillAnalysisResult> {
  const fraudFlags: string[] = []
  let raw = ""
  let ocrConfidence = 0

  try {
    if (params.mime === "application/pdf") {
      raw = await extractTextFromPdfBuffer(params.buffer)
      ocrConfidence = raw.length > 20 ? 0.75 : 0.25
      if (raw.length < 10) {
        fraudFlags.push("pdf_text_layer_empty_or_scanned")
      }
    } else if (params.mime.startsWith("image/")) {
      const o = await extractTextFromImageBuffer(params.buffer)
      raw = o.text
      ocrConfidence = Math.min(0.98, Math.max(0.2, o.confidence))
    } else {
      return analyzeBillMock(params)
    }
  } catch {
    fraudFlags.push("ocr_engine_error")
    return {
      ...analyzeBillMock(params),
      fraudFlags,
      priceAnomaly: {
        severity: "low",
        message: "OCR could not complete; verify the bill manually.",
      },
    }
  }

  const parsed = parseBillHeuristics(raw, {
    formMrp: params.formMrp,
    formPurchase: params.formPurchase,
    formSelling: params.formSelling,
  })

  if (!parsed.productName && !parsed.price) {
    fraudFlags.push("missing_key_fields_after_ocr")
  }

  const gstin = raw.match(/\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]{3}\b/i)?.[0]

  let priceSeverity: "none" | "low" | "medium" | "high" = "none"
  let priceMsg = "No major price mismatch vs form."
  if (
    params.formPurchase != null &&
    parsed.price != null &&
    params.formPurchase > 0 &&
    Math.abs(parsed.price - params.formPurchase) / params.formPurchase > 0.2
  ) {
    priceSeverity = "high"
    priceMsg = `Extracted total (${parsed.price}) differs from declared purchase (${params.formPurchase}) by more than 20%.`
    fraudFlags.push("price_mismatch_form_vs_bill")
  } else if (
    params.formPurchase != null &&
    parsed.price != null &&
    params.formPurchase > 0 &&
    Math.abs(parsed.price - params.formPurchase) / params.formPurchase > 0.08
  ) {
    priceSeverity = "medium"
    priceMsg = "Moderate difference between OCR total and purchase price on form."
    fraudFlags.push("price_drift")
  }

  const authenticityScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (gstin ? 25 : 0) +
          (parsed.date ? 20 : 0) +
          (parsed.productName ? 20 : 0) +
          (parsed.price ? 25 : 0) +
          (raw.length > 80 ? 10 : 0) -
          fraudFlags.length * 12
      )
    )
  )

  return {
    extracted: {
      invoiceNumber: "—",
      supplierName: "—",
      billDate: parsed.date ?? "—",
      lineItems: parsed.lineItems,
      gstin,
      subtotal: parsed.grandTotal,
      tax: 0,
      grandTotal: parsed.grandTotal,
    },
    ocrConfidence,
    authenticityScore,
    fraudFlags: fraudFlags.length ? fraudFlags : undefined,
    priceAnomaly: {
      severity: priceSeverity,
      message: priceMsg,
      suggestedMaxSellingPrice: params.formMrp,
    },
  }
}
