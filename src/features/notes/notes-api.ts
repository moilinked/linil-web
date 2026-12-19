import { notifyIfUnauthorized } from "@/features/auth/session-expiry"
import { normalizePublicNotePage, type PublicNotePage } from "@/features/notes/types"

import { notesPath } from "./notes-path"

async function readError(response: Response, fallback: string): Promise<never> {
  notifyIfUnauthorized(response.status)
  const payload = (await response.json().catch(() => null)) as { error?: string } | null
  throw new Error(payload?.error || fallback)
}

interface ListNotesOptions {
  after?: string
  tag?: string
  signal?: AbortSignal
}

export async function listNotes({ after, tag, signal }: ListNotesOptions = {}): Promise<PublicNotePage> {
  const response = await fetch(notesPath({ after, tag }), { cache: "no-store", signal })
  if (!response.ok) {
    return readError(response, "Failed to load notes")
  }

  const page = normalizePublicNotePage(await response.json().catch(() => null))
  if (!page) {
    throw new Error("The article service returned an invalid response")
  }

  return page
}
