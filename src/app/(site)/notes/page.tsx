import type { Metadata } from "next"
import Link from "next/link"

import { tagLabel } from "@/lib/article-tags"
import { NotesFeed } from "@/features/notes/components/notes-feed"
import { readNoteTag } from "@/features/notes/note-tag"

const notesDescription = "Just some notes, not for reading, just for writing"

export async function generateMetadata({ searchParams }: PageProps<"/notes">): Promise<Metadata> {
  const tag = readNoteTag((await searchParams).tag)
  if (!tag) {
    return {
      title: "Notes",
      description: notesDescription,
    }
  }

  const label = tagLabel(tag)
  return {
    title: label,
    description: `Notes tagged ${label}`,
  }
}

export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  const tag = readNoteTag((await searchParams).tag)

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-8 sm:px-6 sm:py-12">
      {tag ? (
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tagLabel(tag)}</h1>
          <Link href="/notes" className="text-sm text-muted-foreground hover:text-foreground">
            All notes
          </Link>
        </div>
      ) : null}
      <NotesFeed tag={tag} />
    </div>
  )
}
