import type { PublicNote } from "../types"
import { ReadingCard } from "./notes-reading"
import { NoteCard } from "./notes-list"

export function NoteCards({ notes, grid }: { notes: PublicNote[]; grid: boolean }) {
  const Card = grid ? NoteCard : ReadingCard
  return notes.map((note) => <Card key={note.id} note={note} />)
}
