import mongoose from "mongoose"

const MONGODB_URI = process.env.MONGODB_URI

interface Cache {
  conn: typeof mongoose | null
  promise: Promise<typeof mongoose> | null
}

const g = globalThis as unknown as { __revivalMongo?: Cache }

function cache(): Cache {
  if (!g.__revivalMongo) g.__revivalMongo = { conn: null, promise: null }
  return g.__revivalMongo
}

/** Call from API routes / seed before using models. */
export async function connectMongo(): Promise<typeof mongoose> {
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not set")
  }
  const c = cache()
  if (c.conn) return c.conn
  if (!c.promise) {
    c.promise = mongoose.connect(MONGODB_URI).then(() => mongoose)
  }
  c.conn = await c.promise
  return c.conn
}
