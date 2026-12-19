import Link from "next/link"
import { FileText } from "lucide-react"

import { NoteCover } from "./note-cover"
import { tagLabel } from "@/lib/article-tags"
import type { PublicNote } from "@/features/notes/types"
import { formatDate, isPublishedWithinDays } from "@/lib/datetime"

export function ReadingCard({ note }: { note: PublicNote }) {
  const title = note.title || "Untitled"
  const publishedAt = formatDate(note.publishedAt)

  return (
    <Link
      href={`/notes/${note.slug}`}
      className="group block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <article className="relative flex flex-col gap-5 rounded-2xl border border-border bg-card/80 p-5 shadow-(--shadow-panel) transition duration-200 group-hover:-translate-y-1 group-hover:bg-card group-hover:shadow-(--shadow-panel-strong)">
        {isPublishedWithinDays(note.publishedAt) ? (
          <span className="pointer-events-none absolute -top-px -right-px rounded-tr-2xl rounded-bl-md bg-primary px-2.5 py-1 text-xs font-semibold tracking-wide text-primary-foreground uppercase">
            New
          </span>
        ) : null}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-stretch">
          <div className="flex min-w-0 flex-1 flex-col">
            {publishedAt || note.hasPdf ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {publishedAt ? <time dateTime={note.publishedAt}>{publishedAt}</time> : null}
                {note.hasPdf ? (
                  <span className="inline-flex items-center gap-1">
                    <FileText aria-hidden="true" className="size-3.5" />
                    PDF
                  </span>
                ) : null}
              </div>
            ) : null}
            <h2 className="mt-3 text-lg font-semibold tracking-tight text-balance">{title}</h2>
            {note.summary ? (
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{note.summary}</p>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">-</p>
            )}
          </div>
          <NoteCover key={note.coverFileKey} fileKey={note.coverFileKey} />
        </div>
        {note.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {note.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-muted-foreground bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
              >
                {tagLabel(tag)}
              </span>
            ))}
          </div>
        ) : null}
      </article>
    </Link>
  )
}
