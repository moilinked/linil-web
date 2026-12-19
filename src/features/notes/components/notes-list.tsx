import Link from "next/link"
import { FileText } from "lucide-react"

import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { NoteCover } from "./note-cover"
import type { PublicNote } from "@/features/notes/types"
import { formatDate } from "@/lib/datetime"

export function NoteCard({ note }: { note: PublicNote }) {
  const title = note.title || "Untitled"
  const publishedAt = formatDate(note.publishedAt)

  return (
    <Link
      href={`/notes/${note.slug}`}
      className="block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full pt-0">
        <NoteCover key={note.coverFileKey} fileKey={note.coverFileKey} grid />
        <CardHeader>
          <CardTitle className="line-clamp-2">{title}</CardTitle>
          {note.summary ? <CardDescription className="line-clamp-3">{note.summary}</CardDescription> : null}
        </CardHeader>
        <CardFooter className="mt-auto justify-between gap-3">
          {note.hasPdf ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <FileText aria-hidden="true" className="size-3.5" />
              PDF
            </span>
          ) : (
            <span />
          )}
          {publishedAt ? (
            <time className="shrink-0 text-xs text-muted-foreground" dateTime={note.publishedAt}>
              {publishedAt}
            </time>
          ) : null}
        </CardFooter>
      </Card>
    </Link>
  )
}
