import { NextResponse } from "next/server"

import { proxyAuthenticatedRequest, resolveBackendUrl } from "@/app/api/backend"
import { requireAccessToken } from "@/features/auth/session"
import { isValidIdempotencyKey } from "@/features/chat/types"

export async function GET(request: Request) {
  const question = new URL(request.url).searchParams.get("question")?.trim() ?? ""
  if ([...question].length > 1000) {
    return NextResponse.json({ error: "text field is too long" }, { status: 400 })
  }

  const query = historyQuery(request)
  if (!query) {
    return NextResponse.json({ error: "page or page_size is invalid" }, { status: 400 })
  }

  return proxyAuthenticatedRequest(request, query, {
    service: "yigua",
    method: "GET",
    clearSessionOnUnauthorized: false,
    unauthorizedError: "history service rejected the login token",
  })
}

function historyQuery(request: Request) {
  const source = new URL(request.url)
  const params = new URLSearchParams()
  for (const key of ["page", "page_size"] as const) {
    const value = source.searchParams.get(key)
    if (!value) {
      continue
    }
    if (!/^[1-9]\d*$/.test(value)) {
      return null
    }
    params.set(key, value)
  }

  const question = source.searchParams.get("question")?.trim() ?? ""
  if (question) {
    params.set("question", question)
  }

  const query = params.toString()
  return query ? `/api/divinations?${query}` : "/api/divinations"
}

interface SubmittedDivination {
  hexagram?: {
    name?: unknown
    full_name?: unknown
    upper?: unknown
    lower?: unknown
    upper_image?: unknown
    lower_image?: unknown
    lines?: unknown
  }
  statement?: unknown
  question?: unknown
  supplement?: unknown
  analysis?: unknown
}

export async function POST(request: Request) {
  const idempotencyKey = request.headers.get("Idempotency-Key")?.trim() ?? ""
  if (!isValidIdempotencyKey(idempotencyKey)) {
    return NextResponse.json({ error: "Idempotency-Key must be a UUID" }, { status: 400 })
  }

  const submitted = (await request.json().catch(() => null)) as SubmittedDivination | null
  const hexagram = submitted?.hexagram
  if (!hexagram || !Array.isArray(hexagram.lines)) {
    return NextResponse.json({ error: "hexagram is incomplete" }, { status: 400 })
  }

  const resolved = resolveBackendUrl("yigua", "/api/divinations")
  if (!resolved.ok) {
    return resolved.error
  }

  const access = await requireAccessToken()
  if (!access.ok) {
    return access.response
  }

  const account = readTokenAccount(access.token)
  if (!account) {
    return NextResponse.json({ error: "valid Bearer token required" }, { status: 401 })
  }

  try {
    const response = await fetch(resolved.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${access.token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        user: account,
        hexagram: {
          name: hexagram.name,
          full_name: hexagram.full_name,
          upper: hexagram.upper,
          lower: hexagram.lower,
          upper_image: hexagram.upper_image,
          lower_image: hexagram.lower_image,
          lines: hexagram.lines,
        },
        statement: submitted.statement ?? "",
        question: submitted.question ?? "",
        supplement: submitted.supplement ?? "",
        analysis: submitted.analysis ?? "",
      }),
      cache: "no-store",
      signal: request.signal,
    })
    const responseBody = await response.text()
    return new NextResponse(responseBody, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("Content-Type") || "application/json",
        "Cache-Control": "no-store",
      },
    })
  } catch {
    if (request.signal.aborted) {
      return new Response(null, { status: 499 })
    }
    return NextResponse.json({ error: "Unable to connect to the yigua backend" }, { status: 502 })
  }
}

function readTokenAccount(token: string) {
  const encoded = token.split(".")[1]
  if (!encoded) {
    return null
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      sub?: unknown
      username?: unknown
    }
    const id = typeof payload.sub === "string" ? payload.sub.trim() : ""
    const username = typeof payload.username === "string" ? payload.username.trim() : ""
    if (!id || !username) {
      return null
    }
    return { id, username }
  } catch {
    return null
  }
}
