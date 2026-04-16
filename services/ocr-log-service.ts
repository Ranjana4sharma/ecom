import type { BillAnalysisResult } from "@/services/bill-analysis-service"

export interface OcrLogEntry {
  id: string
  at: string
  fileName: string
  fileSize: number
  ocrConfidence: number
  authenticityScore: number
  priceAnomalySeverity: string
  priceAnomalyMessage: string
  extractedInvoiceNumber?: string
  extractedGrandTotal?: number
  extractedBillDate?: string
  firstLineItemDescription?: string
}

const GLOBAL_KEY = "__revivalOcrLog" as const

function memory(): OcrLogEntry[] {
  const g = globalThis as unknown as { [GLOBAL_KEY]?: OcrLogEntry[] }
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = []
  }
  return g[GLOBAL_KEY]!
}

export function appendOcrLog(params: {
  fileName: string
  fileSize: number
  result: BillAnalysisResult
}): OcrLogEntry {
  const { result, fileName, fileSize } = params
  const firstLine = result.extracted.lineItems[0]?.description
  const row: OcrLogEntry = {
    id: `ocr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    at: new Date().toISOString(),
    fileName,
    fileSize,
    ocrConfidence: result.ocrConfidence,
    authenticityScore: result.authenticityScore,
    priceAnomalySeverity: result.priceAnomaly.severity,
    priceAnomalyMessage: result.priceAnomaly.message,
    extractedInvoiceNumber:
      result.extracted.invoiceNumber && result.extracted.invoiceNumber !== "—"
        ? result.extracted.invoiceNumber
        : undefined,
    extractedGrandTotal: result.extracted.grandTotal > 0 ? result.extracted.grandTotal : undefined,
    extractedBillDate:
      result.extracted.billDate && result.extracted.billDate !== "—" ? result.extracted.billDate : undefined,
    firstLineItemDescription: firstLine || undefined,
  }

  const list = memory()
  list.unshift(row)
  if (list.length > 500) list.length = 500
  return row
}

export function listOcrLogs(limit = 100): OcrLogEntry[] {
  return memory().slice(0, limit)
}
