import { NextResponse } from "next/server"

import { backendConfigName, getBackendBaseUrl, type BackendService } from "@/config/api"
import { clearAuthCookies, readOptionalAccessToken, requireAccessToken } from "@/features/auth/session"

interface ProxyAuthenticatedRequestInit {
  method?: string
  body?: BodyInit
  headers?: Record<string, string>
  service?: BackendService
  // 上游拒绝令牌时是否清掉本站登录。说明服务的验签配置可能和登录服务不一致，不能据此注销。
  clearSessionOnUnauthorized?: boolean
  unauthorizedError?: string
}

// Per the fetch spec these statuses must not carry a body; constructing one would throw.
const bodilessStatuses = new Set([204, 205, 304])

const connectionErrors: Record<BackendService, string> = {
  chat: "Unable to connect to the Chat Agent backend",
  site: "Unable to connect to the site backend",
  yigua: "Unable to connect to the yigua backend",
}

type BackendUrlResult = { ok: true; url: URL } | { ok: false; error: NextResponse }

function joinBackendUrl(base: string, pathname: string) {
  const normalizedBase = base.endsWith("/") ? base : `${base}/`
  const relativePath = pathname.replace(/^\/+/, "")
  return new URL(relativePath, normalizedBase)
}

export function resolveBackendUrl(service: BackendService, pathname: string): BackendUrlResult {
  const apiBaseURL = getBackendBaseUrl(service)
  if (!apiBaseURL) {
    return {
      ok: false,
      error: NextResponse.json(
        { error: `The server is missing the ${backendConfigName(service)} configuration` },
        { status: 500 },
      ),
    }
  }

  try {
    return { ok: true, url: joinBackendUrl(apiBaseURL, pathname) }
  } catch {
    return {
      ok: false,
      error: NextResponse.json(
        { error: `The ${backendConfigName(service)} configuration is invalid` },
        { status: 500 },
      ),
    }
  }
}

export async function proxyAuthenticatedRequest(
  request: Request,
  pathname: string,
  init?: ProxyAuthenticatedRequestInit,
) {
  const service = init?.service ?? "chat"
  const resolved = resolveBackendUrl(service, pathname)
  if (!resolved.ok) {
    return resolved.error
  }

  const access = await requireAccessToken()
  if (!access.ok) {
    return access.response
  }

  try {
    const response = await fetch(resolved.url, {
      method: init?.method ?? request.method,
      headers: {
        Authorization: `Bearer ${access.token}`,
        Accept: "application/json",
        ...init?.headers,
      },
      body: init?.body,
      cache: "no-store",
      signal: request.signal,
    })

    if (response.status === 401 && init?.clearSessionOnUnauthorized !== false) {
      await clearAuthCookies()
    }

    if (response.status === 401 && init?.unauthorizedError) {
      await response.body?.cancel()
      return NextResponse.json(
        { error: init.unauthorizedError },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      )
    }

    const responseBody = bodilessStatuses.has(response.status) ? null : await response.text()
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

    return NextResponse.json({ error: connectionErrors[service] }, { status: 502 })
  }
}

export async function proxyPublicSiteRequest(request: Request, pathname: string) {
  const resolved = resolveBackendUrl("site", pathname)
  if (!resolved.ok) {
    return resolved.error
  }

  const token = await readOptionalAccessToken()

  try {
    const response = await fetch(resolved.url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
      signal: request.signal,
    })

    if (response.status === 401 && token) {
      await clearAuthCookies()
    }

    const responseBody = bodilessStatuses.has(response.status) ? null : await response.text()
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

    return NextResponse.json({ error: connectionErrors.site }, { status: 502 })
  }
}
