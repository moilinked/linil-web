import { NextResponse } from "next/server"

import { resolveBackendUrl } from "@/app/api/backend"
import { readOptionalAccessToken } from "@/features/auth/session"

export async function POST(request: Request) {
  const body = await request.text()
  const resolved = resolveBackendUrl("yigua", "/api/divinations/interpret")
  if (!resolved.ok) {
    return resolved.error
  }

  const headers = new Headers()
  headers.set("Accept", "text/event-stream")
  headers.set("Content-Type", "application/json")
  const accessToken = await readOptionalAccessToken()
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`)
  }
  const turnstile = request.headers.get("cf-turnstile-response")
  const fingerprint = request.headers.get("x-device-fingerprint")
  if (turnstile) {
    headers.set("CF-Turnstile-Response", turnstile)
  }
  if (fingerprint) {
    headers.set("X-Device-Fingerprint", fingerprint)
  }
  const ip = clientIP(request)
  if (ip) {
    headers.set("CF-Connecting-IP", ip)
  }

  try {
    const response = await fetch(resolved.url, {
      method: "POST",
      headers,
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

function clientIP(request: Request) {
  const cloudflare = request.headers.get("cf-connecting-ip")?.trim()
  if (cloudflare) {
    return cloudflare
  }
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  if (forwarded) {
    return forwarded
  }
  return request.headers.get("x-real-ip")?.trim() ?? ""
}
