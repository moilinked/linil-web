import type { AdminArticleDetail, ArticleAudience, ArticleContentType } from "@/features/admin/articles/types"

function toTimeValue(date: Date) {
  const pad = (part: number) => String(part).padStart(2, "0")
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function combinePublishTime(date: Date, time: string) {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(time)
  if (!match) {
    return null
  }

  const hour = Number(match[1])
  const minute = Number(match[2])
  const second = Number(match[3] ?? "0")
  if (hour > 23 || minute > 59 || second > 59) {
    return null
  }

  const next = new Date(date)
  next.setHours(hour, minute, second, 0)
  return Number.isNaN(next.getTime()) ? null : next
}

export function isSamePublishTime(saved: string | null, date: Date | undefined, time: string) {
  const next = date ? combinePublishTime(date, time) : null
  if (!saved) {
    return !date && time === ""
  }

  const savedDate = new Date(saved)
  if (Number.isNaN(savedDate.getTime()) || !next) {
    return false
  }

  return savedDate.getTime() === next.getTime()
}

export interface NoteForm {
  article: AdminArticleDetail | null
  title: string
  slug: string
  contentType: ArticleContentType
  audience: ArticleAudience
  tags: string[]
  summary: string
  markdown: string
  coverFileKey: string
  coverFile: File | null
  coverPreviewUrl: string
  publishDate: Date | undefined
  publishTime: string
}

export const emptyForm: NoteForm = {
  article: null,
  title: "",
  slug: "",
  contentType: "markdown",
  audience: "public",
  tags: [],
  summary: "",
  markdown: "",
  coverFileKey: "",
  coverFile: null,
  coverPreviewUrl: "",
  publishDate: undefined,
  publishTime: "",
}

export function formFromArticle(next: AdminArticleDetail): NoteForm {
  const publishedAt = next.publishedAt ? new Date(next.publishedAt) : null
  const validPublishedAt = publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null

  return {
    article: next,
    title: next.draft.title,
    slug: next.slug,
    contentType: next.contentType,
    audience: next.audience,
    tags: next.tags,
    summary: next.draft.summary,
    markdown: next.draft.markdown,
    coverFileKey: next.draft.coverFileKey,
    coverFile: null,
    coverPreviewUrl: "",
    publishDate: validPublishedAt ?? undefined,
    publishTime: validPublishedAt ? toTimeValue(validPublishedAt) : "",
  }
}
