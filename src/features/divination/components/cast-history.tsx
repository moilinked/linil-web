"use client"

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/features/auth/auth-context"
import { isChangingLine, isYangLine, lineName, lineTitles, type CoinThrow } from "@/features/divination/cast"
import {
  deleteHistory,
  historyPageSize,
  requestHistory,
  throwsFromSums,
  type DivinationHistoryItem,
} from "@/features/divination/history"
import { readCast } from "@/features/divination/reading"
import { formatDateTime } from "@/lib/datetime"
import { cn } from "@/lib/utils"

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

  function searchHistory(event: FormEvent<HTMLFormElement>) {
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

function HistoryBody({
  items,
  loading,
  error,
  query,
  total,
  page,
  pageCount,
  showPager,
  selectedId,
  onPage,
  onRetry,
  onOpen,
}: {
  items: DivinationHistoryItem[]
  loading: boolean
  error: string
  query: string
  total: number
  page: number
  pageCount: number
  showPager: boolean
  selectedId: string
  onPage: (page: number) => void
  onRetry: () => void
  onOpen: (item: DivinationHistoryItem) => void
}) {
  if (loading && items.length === 0 && !error) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        正在读取历史
      </p>
    )
  }

  return (
    <>
      {error ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm" role="alert">
            {error}
          </p>
          <Button type="button" variant="outline" disabled={loading} onClick={onRetry}>
            重试
          </Button>
        </div>
      ) : null}
      {!error && !loading && items.length === 0 && total === 0 ? (
        <p className="text-sm text-muted-foreground">
          {query ? "没有找到和这个问题相关的记录。" : "还没有保存过的卦。"}
        </p>
      ) : null}
      {!error && !loading && items.length === 0 && total > 0 ? (
        <p className="text-sm text-muted-foreground">这一页没有记录。</p>
      ) : null}
      {items.length > 0 ? <HistoryStrip items={items} selectedId={selectedId} onOpen={onOpen} /> : null}
      {showPager ? (
        <nav aria-label="历史分页" className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={loading || page <= 1} onClick={() => onPage(page - 1)}>
            上一页
          </Button>
          <p className="text-sm text-muted-foreground">
            第 {page} 页，共 {pageCount} 页
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={loading || page >= pageCount}
            onClick={() => onPage(page + 1)}
          >
            下一页
          </Button>
        </nav>
      ) : null}
    </>
  )
}

function HistoryStrip({
  items,
  selectedId,
  onOpen,
}: {
  items: DivinationHistoryItem[]
  selectedId: string
  onOpen: (item: DivinationHistoryItem) => void
}) {
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const scroller = listRef.current
    if (!scroller) {
      return
    }

    let pointerId = -1
    let startX = 0
    let startScroll = 0
    let moved = false

    const finish = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) {
        return
      }

      pointerId = -1
      if (scroller.hasPointerCapture(event.pointerId)) {
        scroller.releasePointerCapture(event.pointerId)
      }
      if (!moved) {
        return
      }

      const stopClick = (clickEvent: MouseEvent) => {
        clickEvent.preventDefault()
        clickEvent.stopPropagation()
      }
      scroller.addEventListener("click", stopClick, { capture: true, once: true })
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || scroller.scrollWidth <= scroller.clientWidth) {
        return
      }

      pointerId = event.pointerId
      startX = event.clientX
      startScroll = scroller.scrollLeft
      moved = false
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) {
        return
      }

      const distance = event.clientX - startX
      if (!moved && Math.abs(distance) <= 4) {
        return
      }

      if (!moved) {
        moved = true
        try {
          scroller.setPointerCapture(event.pointerId)
        } catch {
          // A mouse drag still scrolls when capture is unavailable.
        }
      }
      scroller.scrollLeft = startScroll - distance
    }

    scroller.addEventListener("pointerdown", onPointerDown)
    scroller.addEventListener("pointermove", onPointerMove)
    scroller.addEventListener("pointerup", finish)
    scroller.addEventListener("pointercancel", finish)
    return () => {
      scroller.removeEventListener("pointerdown", onPointerDown)
      scroller.removeEventListener("pointermove", onPointerMove)
      scroller.removeEventListener("pointerup", finish)
      scroller.removeEventListener("pointercancel", finish)
    }
  }, [])

  return (
    <ul
      ref={listRef}
      className="flex cursor-grab touch-pan-x scrollbar-none gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain select-none active:cursor-grabbing sm:cursor-auto sm:touch-auto sm:scrollbar-auto sm:flex-col sm:overflow-x-visible sm:overflow-y-visible sm:overscroll-x-auto sm:select-auto sm:active:cursor-auto [&::-webkit-scrollbar]:hidden sm:[&::-webkit-scrollbar]:block"
    >
      {items.map((item) => (
        <li key={item.id} className="w-47 max-w-full min-w-47 shrink-0 sm:w-full sm:shrink">
          <HistoryButton item={item} selected={item.id === selectedId} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  )
}

function HistoryButton({
  item,
  selected,
  onOpen,
}: {
  item: DivinationHistoryItem
  selected: boolean
  onOpen: (item: DivinationHistoryItem) => void
}) {
  const title = item.fullName || item.name || "未名卦"
  const summary = item.question.replace(/\s+/g, " ").trim()
  const when = formatDateTime(item.createdAt)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const button = buttonRef.current
    const scroller = button?.closest("ul")
    if (
      !selected ||
      !button ||
      !(scroller instanceof HTMLUListElement) ||
      scroller.scrollWidth <= scroller.clientWidth
    ) {
      return
    }

    const scrollerRect = scroller.getBoundingClientRect()
    const buttonRect = button.getBoundingClientRect()
    if (buttonRect.left < scrollerRect.left) {
      scroller.scrollLeft -= scrollerRect.left - buttonRect.left
    } else if (buttonRect.right > scrollerRect.right) {
      scroller.scrollLeft += buttonRect.right - scrollerRect.right
    }
  }, [selected])

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex h-full w-full touch-pan-x flex-col items-start gap-1 rounded-xl border px-3 py-2 text-left text-sm hover:bg-muted sm:touch-auto",
        selected ? "border-foreground bg-muted" : "border-border",
      )}
      onClick={() => onOpen(item)}
    >
      <span className="flex w-full items-start justify-between gap-2">
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
          {when ? (
            <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
              {when}
            </time>
          ) : null}
          <span className="font-medium">{title}</span>
          <span className="w-full min-w-0 truncate text-xs text-muted-foreground">{summary || "未写问题"}</span>
        </span>
        <HexagramFigure lines={item.lines} />
      </span>
    </button>
  )
}

function HistoryDialog({
  open,
  titleId,
  headingRef,
  onClose,
  children,
}: {
  open: boolean
  titleId: string
  headingRef: RefObject<HTMLHeadingElement | null>
  onClose: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
      return
    }
    if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open) {
      return
    }

    const root = document.documentElement
    const previousOverflow = root.style.overflow
    const previousPadding = root.style.paddingRight
    const scrollbar = window.innerWidth - root.clientWidth
    root.style.overflow = "hidden"
    if (scrollbar > 0) {
      root.style.paddingRight = `${scrollbar}px`
    }

    return () => {
      root.style.overflow = previousOverflow
      root.style.paddingRight = previousPadding
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) {
      return
    }

    let pressedOutside = false
    const outside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect()
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
    }
    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = outside(event)
    }
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && outside(event)) {
        dialog.close()
      }
    }

    dialog.addEventListener("pointerdown", onPointerDown)
    dialog.addEventListener("pointerup", onPointerUp)
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown)
      dialog.removeEventListener("pointerup", onPointerUp)
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby="any"
      className="fixed top-15 right-0 bottom-0 left-0 z-50 h-[calc(100dvh-3.75rem)] w-full max-w-full overflow-hidden overscroll-contain rounded-t-xl bg-popover text-sm text-popover-foreground ring-1 ring-foreground/10 backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-black/50 open:flex open:flex-col max-sm:motion-safe:open:[translate:0_0] max-sm:motion-safe:open:transition-[translate] max-sm:motion-safe:open:duration-300 max-sm:motion-safe:open:ease-out sm:top-1/2 sm:right-auto sm:bottom-auto sm:left-1/2 sm:h-fit sm:max-h-[calc(100dvh-3rem)] sm:w-[min(48rem,calc(100%-3rem))] sm:max-w-none sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl max-sm:motion-safe:open:starting:[translate:0_100%] [&:modal]:overscroll-contain"
      onClose={onClose}
    >
      {open ? (
        <>
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-4">
            <h1 id={titleId} ref={headingRef} tabIndex={-1} className="text-base font-medium">
              历史记录
            </h1>
            <form method="dialog">
              <Button type="submit" variant="ghost" size="sm" autoFocus>
                关闭
              </Button>
            </form>
          </div>
          <div className="mt-3 min-h-0 overflow-y-auto overscroll-contain">
            <div className="px-4 pb-4">{children}</div>
          </div>
        </>
      ) : null}
    </dialog>
  )
}

function DeleteConfirm({
  item,
  onResult,
}: {
  item: DivinationHistoryItem | null
  onResult: (item: DivinationHistoryItem | null) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !item || dialog.open) {
      return
    }
    dialog.returnValue = ""
    dialog.showModal()
  }, [item])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed top-1/2 left-1/2 z-50 w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 overscroll-contain rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 backdrop:overscroll-contain backdrop:bg-black/50 [&:modal]:overscroll-contain"
      onClose={() => {
        const dialog = dialogRef.current
        const confirmed = dialog?.returnValue === "confirm"
        if (dialog) {
          dialog.returnValue = ""
        }
        onResult(confirmed ? item : null)
      }}
    >
      {item ? (
        <>
          <h1 id={titleId} className="text-base font-medium">
            删除这条记录？
          </h1>
          <p className="mt-2 text-muted-foreground">删除后不能恢复。</p>
          <form method="dialog" className="mt-4 flex justify-end gap-2">
            <button type="submit" className={buttonVariants({ variant: "outline" })} autoFocus>
              取消
            </button>
            <button type="submit" className={buttonVariants({ variant: "destructive" })} value="confirm">
              删除
            </button>
          </form>
        </>
      ) : null}
    </dialog>
  )
}

function YaoMark({ sum }: { sum: CoinThrow["sum"] }) {
  if (isYangLine(sum)) {
    return <span aria-hidden="true" className="h-1.5 w-16 rounded-full bg-foreground" />
  }

  return (
    <span aria-hidden="true" className="flex w-16 justify-between">
      <span className="h-1.5 w-6 rounded-full bg-foreground" />
      <span className="h-1.5 w-6 rounded-full bg-foreground" />
    </span>
  )
}

function HexagramFigure({ lines }: { lines: CoinThrow["sum"][] }) {
  const label = lines
    .map((sum, index) => `${lineTitles[index] ?? ""} ${lineName(sum)}${isChangingLine(sum) ? " 变爻" : ""}`)
    .join("，")

  return (
    <span role="img" aria-label={label} className="flex shrink-0 flex-col-reverse gap-0.5">
      {lines.map((sum, index) => (
        <span key={lineTitles[index] ?? index} className="flex items-center gap-1">
          {isYangLine(sum) ? (
            <span className="h-1 w-8 rounded-full bg-foreground" />
          ) : (
            <span className="flex w-8 justify-between">
              <span className="h-1 w-3 rounded-full bg-foreground" />
              <span className="h-1 w-3 rounded-full bg-foreground" />
            </span>
          )}
          {isChangingLine(sum) ? (
            <span className="size-1.5 rounded-full border border-current" />
          ) : (
            <span className="size-1.5" />
          )}
        </span>
      ))}
    </span>
  )
}

function HistoryDetail({
  item,
  deleting,
  error,
  onDelete,
}: {
  item: DivinationHistoryItem
  deleting: boolean
  error: string
  onDelete: () => void
}) {
  const reading = readCast(throwsFromSums(item.lines))
  const title = item.fullName || item.name || "未名卦"
  const when = formatDateTime(item.createdAt)

  return (
    <div className="flex flex-col gap-2 leading-7">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-medium">{title}</h2>
        <Button type="button" variant="destructive" size="sm" disabled={deleting} onClick={onDelete}>
          删除
        </Button>
      </div>
      {error ? (
        <p className="text-sm" role="alert">
          {error}
        </p>
      ) : null}
      {when ? (
        <p className="text-muted-foreground">
          <time dateTime={item.createdAt}>{when}</time>
        </p>
      ) : null}
      {item.statement ? (
        <p>
          <span className="text-muted-foreground">卦辞</span> {item.statement}
        </p>
      ) : null}
      <ol className="flex flex-col-reverse gap-1">
        {item.lines.map((sum, index) => (
          <li key={lineTitles[index]} className="flex items-center justify-between gap-3">
            <span>
              <span className="text-muted-foreground">{lineTitles[index]}</span> {lineName(sum)}
              {isChangingLine(sum) ? " · 变爻" : ""}
            </span>
            <YaoMark sum={sum} />
          </li>
        ))}
      </ol>
      {reading?.changingLines.map((line) => (
        <p key={line.pos}>
          <span className="text-muted-foreground">{line.pos}</span> {line.text}
        </p>
      ))}
      {reading?.extra ? (
        <p>
          <span className="text-muted-foreground">附文 {reading.extra.pos}</span> {reading.extra.text}
        </p>
      ) : null}
      {reading?.resulting ? (
        <p>
          <span className="text-muted-foreground">之卦</span> {reading.resulting.fullName}
          <span className="text-muted-foreground"> 卦辞</span> {reading.resulting.statement}
        </p>
      ) : reading ? (
        <p>没有变爻，不生成之卦。</p>
      ) : null}
      {item.question ? (
        <p>
          <span className="text-muted-foreground">主问题</span> {item.question}
        </p>
      ) : null}
      {item.supplement ? (
        <p>
          <span className="text-muted-foreground">追问</span> {item.supplement}
        </p>
      ) : null}
      {item.analysis ? (
        <p className="whitespace-pre-wrap">
          <span className="text-muted-foreground">AI 分析</span>
          {"\n"}
          {item.analysis}
        </p>
      ) : (
        <p className="text-muted-foreground">-</p>
      )}
    </div>
  )
}
