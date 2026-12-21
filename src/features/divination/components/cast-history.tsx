"use client"

import { useEffect, useId, useRef, useState, type SubmitEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/features/auth/auth-context"
import {
  deleteHistory,
  historyPageSize,
  requestHistory,
  type DivinationHistoryItem,
} from "@/features/divination/history"

import { HistoryBody } from "./history-list"
import { HistoryDialog, DeleteConfirm } from "./history-dialog"
import { HistoryDetail } from "./history-detail"
export function CastHistory({ reloadKey }: { reloadKey: number }) {
  const { isAuthenticated } = useAuth()
  const headingId = useId()
  const searchId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const focusHeading = useRef(false)
  const [page, setPage] = useState(1)
  const [seenReload, setSeenReload] = useState(reloadKey)
  const [attempt, setAttempt] = useState(0)
  const [items, setItems] = useState<DivinationHistoryItem[]>([])
  const [pageSize, setPageSize] = useState(historyPageSize)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(isAuthenticated)
  const [error, setError] = useState("")
  const [draft, setDraft] = useState("")
  const [query, setQuery] = useState("")
  const [pendingDelete, setPendingDelete] = useState<DivinationHistoryItem | null>(null)
  const requestKey = `${page}:${reloadKey}:${attempt}:${query}`
  const [seenRequest, setSeenRequest] = useState("")

  if (reloadKey !== seenReload) {
    setSeenReload(reloadKey)
    setPage(1)
  }

  if (isAuthenticated && requestKey !== seenRequest) {
    setSeenRequest(requestKey)
    setLoading(true)
    setError("")
  }

  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    const controller = new AbortController()
    let active = true

    void requestHistory(page, historyPageSize, query, controller.signal).then((result) => {
      if (!active || (!result.ok && result.aborted)) {
        return
      }

      setLoading(false)
      if (!result.ok) {
        setItems([])
        setTotal(0)
        setError(result.message)
        return
      }

      setItems(result.page.items)
      setPageSize(result.page.pageSize)
      setTotal(result.page.total)
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [isAuthenticated, page, query, reloadKey, attempt])

  function changePage(next: number) {
    focusHeading.current = true
    setPage(next)
  }

  function searchHistory(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuery(draft.trim())
    setPage(1)
  }

  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<DivinationHistoryItem | null>(null)
  const [deletingId, setDeletingId] = useState("")
  const [deleteError, setDeleteError] = useState("")
  const pageCount = Math.max(1, Math.ceil(total / (pageSize || historyPageSize)))
  const showPager = total > 0 && (total > pageSize || page > 1)

  useEffect(() => {
    if (!open || loading || !focusHeading.current) {
      return
    }

    focusHeading.current = false
    headingRef.current?.focus()
  }, [open, loading, items])

  const shown = items.find((item) => item.id === selected?.id) ?? items[0] ?? null

  function closeHistory() {
    setOpen(false)
    setSelected(null)
    setDeleteError("")
  }

  async function removeHistory(item: DivinationHistoryItem) {
    if (deletingId) {
      return
    }

    setDeletingId(item.id)
    setDeleteError("")
    const result = await deleteHistory(item.id)
    setDeletingId("")
    if (!result.ok) {
      setDeleteError(result.message)
      if (result.missing) {
        setAttempt((current) => current + 1)
      }
      return
    }

    toast.success("已删除")
    if (selected?.id === item.id) {
      setSelected(null)
    }
    if (items.length === 1 && page > 1) {
      setPage(page - 1)
      return
    }
    setAttempt((current) => current + 1)
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="fixed top-1/2 left-0 z-40 -translate-y-1/2 rounded-r-xl border border-l-0 border-border bg-card px-2 py-1.5 text-sm text-muted-foreground shadow-(--shadow-panel) outline-none [writing-mode:vertical-rl] hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => setOpen(true)}
      >
        历史记录
      </button>
      <HistoryDialog open={open} titleId={headingId} headingRef={headingRef} onClose={closeHistory}>
        {isAuthenticated ? (
          <div className="flex flex-col gap-4">
            <form className="flex items-center gap-2" role="search" onSubmit={searchHistory}>
              <label htmlFor={searchId} className="sr-only">
                按问题搜索
              </label>
              <Input
                id={searchId}
                type="search"
                name="question"
                maxLength={1000}
                value={draft}
                placeholder="搜索问题"
                className="max-w-xs"
                onChange={(event) => setDraft(event.target.value)}
              />
              <Button type="submit" variant="outline">
                搜索
              </Button>
            </form>
            <div className="flex flex-col gap-4 sm:grid sm:grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)] sm:items-start">
              <div className="flex min-w-0 flex-col gap-3">
                <HistoryBody
                  items={items}
                  loading={loading}
                  error={error}
                  query={query}
                  total={total}
                  page={page}
                  pageCount={pageCount}
                  showPager={showPager}
                  selectedId={shown?.id ?? ""}
                  onPage={changePage}
                  onRetry={() => setAttempt((current) => current + 1)}
                  onOpen={(item) => {
                    setDeleteError("")
                    setSelected(item)
                  }}
                />
              </div>
              <div className="min-w-0 border-t border-border pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                {shown ? (
                  <HistoryDetail
                    item={shown}
                    deleting={deletingId === shown.id}
                    error={deleteError}
                    onDelete={() => {
                      if (!deletingId) {
                        setPendingDelete(shown)
                      }
                    }}
                  />
                ) : null}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">登录后可以查看已保存的起卦。</p>
        )}
      </HistoryDialog>
      <DeleteConfirm
        item={pendingDelete}
        onResult={(item) => {
          setPendingDelete(null)
          if (item) {
            void removeHistory(item)
          }
        }}
      />
    </>
  )
}
