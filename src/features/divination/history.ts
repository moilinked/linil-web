import type { CoinThrow } from "@/features/divination/cast"

export const historyPageSize = 10

export interface DivinationHistoryItem {
  id: string
  createdAt: string
  fullName: string
  name: string
  lines: Array<CoinThrow["sum"]>
  statement: string
  question: string
  supplement: string
  analysis: string
}

export interface DivinationHistoryPage {
  items: DivinationHistoryItem[]
  page: number
  pageSize: number
  total: number
}

export type HistoryResult =
  | { ok: true; page: DivinationHistoryPage }
  | { ok: false; aborted: boolean; message: string }

export type DeleteHistoryResult = { ok: true } | { ok: false; missing: boolean; message: string }

export async function deleteHistory(id: string): Promise<DeleteHistoryResult> {
  try {
    const response = await fetch(`/api/divinations/${encodeURIComponent(id)}`, { method: "DELETE" })
    if (response.ok) {
      return { ok: true }
    }

    const payload = (await response.json().catch(() => null)) as { error?: unknown } | null
    return {
      ok: false,
      missing: response.status === 404,
      message: deleteHistoryError(response.status, payload?.error),
    }
  } catch {
    return { ok: false, missing: false, message: "删除失败，请稍后再试" }
  }
}

export async function requestHistory(
  page: number,
  pageSize: number,
  question: string,
  signal?: AbortSignal,
): Promise<HistoryResult> {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  })
  const trimmed = question.trim()
  if (trimmed) {
    params.set("question", trimmed)
  }

  try {
    const response = await fetch(`/api/divinations?${params}`, {
      headers: { Accept: "application/json" },
      signal,
    })
    const payload = (await response.json().catch(() => null)) as {
      error?: unknown
      items?: unknown
      page?: unknown
      page_size?: unknown
      total?: unknown
    } | null
    if (!response.ok) {
      return { ok: false, aborted: false, message: historyError(response.status, payload?.error) }
    }

    const history = readHistoryPage(payload)
    if (!history) {
      return { ok: false, aborted: false, message: "历史暂时无法读取" }
    }
    return { ok: true, page: history }
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return { ok: false, aborted: true, message: "" }
    }
    return { ok: false, aborted: false, message: "历史暂时无法读取" }
  }
}

export function throwsFromSums(lines: Array<CoinThrow["sum"]>): CoinThrow[] {
  return lines.map((sum) => ({
    faces: ["back", "back", "back"],
    values: [2, 2, 2],
    sum,
  }))
}

function readHistoryPage(payload: { items?: unknown; page?: unknown; page_size?: unknown; total?: unknown } | null) {
  if (
    !payload ||
    !Array.isArray(payload.items) ||
    !isCount(payload.page) ||
    !isCount(payload.page_size) ||
    !isCount(payload.total)
  ) {
    return null
  }

  const items: DivinationHistoryItem[] = []
  for (const item of payload.items) {
    const record = readHistoryItem(item)
    if (!record) {
      return null
    }
    items.push(record)
  }

  return {
    items,
    page: payload.page,
    pageSize: payload.page_size,
    total: payload.total,
  }
}

function readHistoryItem(value: unknown): DivinationHistoryItem | null {
  if (!value || typeof value !== "object") {
    return null
  }

  const item = value as {
    id?: unknown
    created_at?: unknown
    hexagram?: {
      name?: unknown
      full_name?: unknown
      lines?: unknown
    }
    statement?: unknown
    question?: unknown
    supplement?: unknown
    analysis?: unknown
  }
  const lines = item.hexagram?.lines
  if (typeof item.id !== "string" || typeof item.created_at !== "string" || !Array.isArray(lines) || lines.length !== 6) {
    return null
  }
  if (!lines.every(isLineSum)) {
    return null
  }

  return {
    id: item.id,
    createdAt: item.created_at,
    fullName: text(item.hexagram?.full_name),
    name: text(item.hexagram?.name),
    lines,
    statement: text(item.statement),
    question: text(item.question),
    supplement: text(item.supplement),
    analysis: text(item.analysis),
  }
}

function isLineSum(value: unknown): value is CoinThrow["sum"] {
  return value === 6 || value === 7 || value === 8 || value === 9
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
}

function text(value: unknown) {
  return typeof value === "string" ? value : ""
}

function deleteHistoryError(status: number, error: unknown) {
  if (status === 401 && error === "valid Bearer token required") {
    return "请先登录后再删除"
  }
  if (status === 401) {
    return "历史服务没有接受当前登录状态"
  }
  if (status === 400) {
    return "记录编号不正确"
  }
  if (status === 404) {
    return "这条记录已经不在"
  }
  return "删除失败，请稍后再试"
}

function historyError(status: number, error: unknown) {
  if (status === 401 && error === "valid Bearer token required") {
    return "请先登录后再查看历史"
  }
  if (status === 401) {
    return "历史服务没有接受当前登录状态"
  }
  if (error === "text field is too long") {
    return "搜索的问题太长"
  }
  if (status === 400) {
    return "页码不正确"
  }
  return "历史暂时无法读取"
}
