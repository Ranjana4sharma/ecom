/** Client-side checks for demo auth flows (replace with server validation + real auth) */

export const INDIA_PHONE_RE = /^\d{10}$/

export function isValidEmail(value: string): boolean {
  const s = value.trim()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
}

export function isStrongEnoughPassword(value: string, min = 6): boolean {
  return value.length >= min
}
