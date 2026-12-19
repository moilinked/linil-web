import { getFirstNotes } from "../get-published-note"
import { NoteCards } from "./note-cards"
import { MoreNotes } from "./more-notes"

export async function NotesFeed({ tag = "", grid = false }: { tag?: string; grid?: boolean }) {
  const page = await getFirstNotes(tag).catch(() => null)
  if (!page) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Failed to load notes. Please refresh to retry.
      </p>
    )
  }
  if (!page.items.length && !page.hasNextPage)
    return <p className="text-sm text-muted-foreground">{tag ? "No notes with this tag." : "No notes yet."}</p>

  return (
    <div className={grid ? "flex flex-col gap-6" : "flex min-w-0 flex-col gap-4"}>
      <div className={grid ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" : "flex flex-col gap-4"}>
        <NoteCards notes={page.items} grid={grid} />
        {page.hasNextPage && (
          <MoreNotes key={JSON.stringify([tag, page.endCursor])} initialCursor={page.endCursor} tag={tag} grid={grid} />
        )}
      </div>
    </div>
  )
}
