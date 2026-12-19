import { notesPath } from "./notes-path"
import { cache } from "react"

import { resolveBackendUrl } from "@/app/api/backend"
import { readPageAccessToken } from "@/features/auth/session"
import {
  normalizePublicNotePage,
  normalizePublicNoteDetail,
  noteSlugPattern,
  type PublicNoteDetail,
} from "@/features/notes/types"

async function requestNote(path: string) {
  const resolved = resolveBackendUrl("site", path)
  if (!resolved.ok) {
    throw new Error("Unable to connect to the site backend")
  }
  const token = await readPageAccessToken()
  const headers = { Accept: "application/json" }
  try {
    const fetchNote = (accessToken?: string) =>
      fetch(resolved.url, {
        headers: accessToken ? { ...headers, Authorization: "Bearer " + accessToken } : headers,
        cache: "no-store",
      })
    if (!token) return await fetchNote()
    const response = await fetchNote(token)
    // Let the backend enforce public visibility when the session has expired.
    return response.status === 401 ? await fetchNote() : response
  } catch {
    throw new Error("Unable to connect to the site backend")
  }
}

export async function getFirstNotes(tag: string) {
  const response = await requestNote(notesPath({ tag }))
  if (!response.ok) throw new Error("Failed to load notes")
  const page = normalizePublicNotePage(await response.json())
  if (!page) throw new Error("Invalid article page")
  return page
}

export const getPublishedNote = cache(async (slug: string): Promise<PublicNoteDetail | null> => {
  if (!noteSlugPattern.test(slug)) {
    return null
  }

  const response = await requestNote("/api/articles/" + slug)
  if ([401, 403, 404].includes(response.status)) {
    return null
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(payload?.error || "Failed to load the note")
  }

  const note = normalizePublicNoteDetail(await response.json().catch(() => null))
  if (!note) {
    throw new Error("The article service returned an invalid response")
  }

  return note
})
