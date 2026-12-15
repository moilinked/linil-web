import { NextResponse } from "next/server"

import { proxyAuthenticatedRequest } from "@/app/api/backend"

const divinationIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  if (!divinationIdPattern.test(id)) {
    return NextResponse.json({ error: "id is invalid" }, { status: 400 })
  }

  return proxyAuthenticatedRequest(request, `/api/divinations/${id}`, {
    service: "yigua",
    method: "DELETE",
    clearSessionOnUnauthorized: false,
    unauthorizedError: "history service rejected the login token",
  })
}
