/**
 * Simple in-memory rate limiter for API routes (single Node instance).
 * For production at scale, use Redis (Upstash) or your API gateway.
 */

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number }

export function rateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()
  const bucket = buckets.get(key)
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true }
  }
  if (bucket.count >= maxRequests) {
    const retryAfterSec = Math.ceil((bucket.resetAt - now) / 1000)
    return { ok: false, retryAfterSec }
  }
  bucket.count += 1
  return { ok: true }
}

export function clientKey(req: Request, bucket: string): string {
  const forwarded = req.headers.get("x-forwarded-for")
  const ip = forwarded?.split(",")[0]?.trim() || "local"
  return `${bucket}:${ip}`
}
