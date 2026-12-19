"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { listNotes } from "../notes-api"
import type { PublicNote } from "../types"
import { NoteCards } from "./note-cards"

export function MoreNotes({ initialCursor, tag, grid }: { initialCursor: string; tag: string; grid: boolean }) {
  const [notes, setNotes] = useState<PublicNote[]>([])
  const [cursor, setCursor] = useState<string | null>(initialCursor)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const active = useRef<AbortController | null>(null)

  useEffect(
    () => () => {
      active.current?.abort()
    },
    [],
  )

  async function loadMore() {
    if (active.current || cursor === null) return
    const controller = new AbortController()
    active.current = controller
    setError("")
    setLoading(true)
    try {
      const page = await listNotes({ tag, after: cursor, signal: controller.signal })
      if (controller.signal.aborted) return
      setNotes((current) => [...current, ...page.items])
      setCursor(page.hasNextPage ? page.endCursor : null)
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Failed to load notes")
    } finally {
      active.current = null
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  return (
    <>
      <NoteCards notes={notes} grid={grid} />
      {error && (
        <p className="col-span-full text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {cursor !== null && (
        <Button
          type="button"
          variant="outline"
          className="col-span-full self-center justify-self-center"
          disabled={loading}
          onClick={loadMore}
        >
          {loading ? "Loading..." : "Load more"}
        </Button>
      )}
    </>
  )
}
