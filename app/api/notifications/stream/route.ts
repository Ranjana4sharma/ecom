import { jsonInternalError } from "@/lib/api/http"
import { appendActivity } from "@/services/activity-log-service"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Server-Sent Events stream for marketplace notifications.
 * Next.js serverless is better suited to SSE than hosting Socket.io on the same process;
 * add a dedicated WebSocket gateway when you split microservices.
 */
export async function GET(req: Request) {
  try {
    const rl = rateLimit(clientKey(req, "sse-notifications"), 15, 60_000)
    if (!rl.ok) {
      return new Response("Too Many Requests", { status: 429 })
    }

    try {
      appendActivity({
        actorRole: "system",
        action: "notifications.stream.open",
        target: "sse",
        severity: "info",
      })
    } catch {
      /* non-fatal */
    }

    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      start(controller) {
        const send = (data: unknown) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
        }

        send({ type: "connected", at: new Date().toISOString() })

        const ping = setInterval(() => {
          send({ type: "heartbeat", at: new Date().toISOString() })
        }, 25_000)

        const close = () => {
          clearInterval(ping)
          try {
            controller.close()
          } catch {
            /* ignore */
          }
        }

        req.signal.addEventListener("abort", close)
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    })
  } catch {
    return jsonInternalError()
  }
}
