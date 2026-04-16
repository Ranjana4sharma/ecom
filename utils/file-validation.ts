/** Bill / upload validation — tune limits for your infra */

export const BILL_MAX_BYTES = 10 * 1024 * 1024 // 10MB

export const ALLOWED_BILL_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
])

export type FileValidationResult =
  | { ok: true }
  | { ok: false; error: string }

export function validateBillFile(file: File): FileValidationResult {
  if (!file || file.size === 0) {
    return { ok: false, error: "Empty file" }
  }
  if (file.size > BILL_MAX_BYTES) {
    return { ok: false, error: `File too large (max ${BILL_MAX_BYTES / 1024 / 1024}MB)` }
  }
  const type = file.type || "application/octet-stream"
  if (!ALLOWED_BILL_TYPES.has(type)) {
    return {
      ok: false,
      error: "Invalid type. Upload JPG, PNG, WebP, or PDF only.",
    }
  }
  return { ok: true }
}
