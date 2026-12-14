import { NextResponse } from "next/server"

import { resolveBackendUrl } from "@/app/api/backend"
import { requireAccessToken } from "@/features/auth/session"

export async function POST(request: Request) {
  const body = await request.text()
  const resolved = resolveBackendUrl("yigua", "/api/divinations/interpret")
  if (!resolved.ok) {
    return resolved.error
  }

  const access = await requireAccessToken()
  if (!access.ok) {
    return access.response
  }

  try {
    const response = await fetch(resolved.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${access.token}`,
        Accept: "text/event-stream",
        "Content-Type": "application/json",
      },
      body,
      cache: "no-store",
      signal: request.signal,
    })
    const contentType = response.headers.get("Content-Type") ?? ""
    if (!response.ok || !contentType.includes("text/event-stream") || !response.body) {
      const errorBody = await response.text()
      return new NextResponse(errorBody, {
        status: response.status,
        headers: {
          "Content-Type": contentType || "application/json",
          "Cache-Control": "no-store",
        },
      })
    }

    return new Response(response.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    })
  } catch {
    if (request.signal.aborted) {
      return new Response(null, { status: 499 })
    }
    return NextResponse.json({ error: "Unable to connect to the yigua backend" }, { status: 502 })
  }
}
