/**
 * OCR / text extraction for bills. Images: Tesseract. PDF: pdf-parse (text layer only).
 */

function pickPriceFromText(text: string): number | undefined {
  const cleaned = text.replace(/,/g, "")
  const matches = [...cleaned.matchAll(/(?:₹|Rs\.?|INR|total|amount|grand)\s*[:\s]*(\d+(?:\.\d+)?)/gi)]
  let best = 0
  for (const m of matches) {
    const n = Number(m[1])
    if (Number.isFinite(n) && n > best) best = n
  }
  const loose = [...cleaned.matchAll(/\b(\d{3,}(?:\.\d{2})?)\b/g)]
  for (const m of loose) {
    const n = Number(m[1])
    if (Number.isFinite(n) && n > best && n < 1_000_000_000) best = n
  }
  return best > 0 ? best : undefined
}

function pickDateFromText(text: string): string | undefined {
  const m = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/)
  if (m) return m[0]
  const iso = text.match(/\b20\d{2}-\d{2}-\d{2}\b/)
  return iso?.[0]
}

function pickProductNameHint(text: string): string | undefined {
  const lines = text
    .split(/\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3 && s.length < 120)
  return lines.find((l) => !/invoice|bill|tax|gst|total|date/i.test(l))
}

export async function extractTextFromImageBuffer(buf: Buffer): Promise<{ text: string; confidence: number }> {
  const { createWorker } = await import("tesseract.js")
  const worker = await createWorker("eng")
  try {
    const {
      data: { text, confidence },
    } = await worker.recognize(buf)
    return { text: text || "", confidence: typeof confidence === "number" ? confidence / 100 : 0.6 }
  } finally {
    await worker.terminate()
  }
}

export async function extractTextFromPdfBuffer(buf: Buffer): Promise<string> {
  try {
    const pdfParse = (await import("pdf-parse")).default as (b: Buffer) => Promise<{ text: string }>
    const res = await pdfParse(buf)
    return res.text || ""
  } catch {
    return ""
  }
}

export function parseBillHeuristics(
  rawText: string,
  opts: { formPurchase?: number; formSelling?: number; formMrp?: number }
): {
  productName?: string
  price?: number
  date?: string
  grandTotal: number
  lineItems: { description: string; qty: number; rate: number; amount: number }[]
} {
  const price = pickPriceFromText(rawText)
  const date = pickDateFromText(rawText)
  const productName = pickProductNameHint(rawText)
  const grandTotal = price ?? 0

  const { formPurchase, formSelling, formMrp } = opts
  const mismatch =
    formPurchase != null &&
    price != null &&
    Math.abs(price - formPurchase) / Math.max(formPurchase, 1) > 0.15

  const lineItems =
    productName && grandTotal
      ? [{ description: productName, qty: 1, rate: grandTotal, amount: grandTotal }]
      : []

  void mismatch
  void formSelling
  void formMrp

  return {
    productName,
    price,
    date,
    grandTotal,
    lineItems,
  }
}
