"use client"

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { isChangingLine, isYangLine, lineName, lineTitles, type CoinThrow } from "@/features/divination/cast"
import {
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
  const requestKey = `${page}:${reloadKey}:${attempt}`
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

    void requestHistory(page, historyPageSize, controller.signal).then((result) => {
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
  }, [isAuthenticated, page, reloadKey, attempt])

  function changePage(next: number) {
    focusHeading.current = true
    setPage(next)
  }

  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<DivinationHistoryItem | null>(null)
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
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="fixed top-1/2 left-0 z-40 -translate-y-1/2 rounded-r-xl border border-l-0 border-border bg-card p-2 text-sm text-muted-foreground shadow-(--shadow-panel) outline-none [writing-mode:vertical-rl] hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => setOpen(true)}
      >
        历史记录
      </button>
      <HistoryDialog open={open} titleId={headingId} headingRef={headingRef} onClose={closeHistory}>
        {isAuthenticated ? (
          <div className="flex flex-col gap-4 sm:grid sm:grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)] sm:items-start">
            <div className="flex min-w-0 flex-col gap-3">
              <HistoryBody
                items={items}
                loading={loading}
                error={error}
                total={total}
                page={page}
                pageCount={pageCount}
                showPager={showPager}
                selectedId={shown?.id ?? ""}
                onPage={changePage}
                onRetry={() => setAttempt((current) => current + 1)}
                onOpen={setSelected}
              />
            </div>
            <div className="min-w-0 border-t border-border pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
              {shown ? <HistoryDetail item={shown} /> : null}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">登录后可以查看已保存的起卦。</p>
        )}
      </HistoryDialog>
    </>
  )
}

function HistoryBody({
  items,
  loading,
  error,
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
        <p className="text-sm text-muted-foreground">还没有保存过的卦。</p>
      ) : null}
      {!error && !loading && items.length === 0 && total > 0 ? (
        <p className="text-sm text-muted-foreground">这一页没有记录。</p>
      ) : null}
      {items.length > 0 ? (
        <ul className="flex touch-manipulation snap-x snap-mandatory [scrollbar-width:none] gap-2 overflow-x-auto overscroll-x-contain sm:snap-none sm:[scrollbar-width:auto] sm:flex-col sm:overflow-visible sm:overscroll-x-auto [&::-webkit-scrollbar]:hidden sm:[&::-webkit-scrollbar]:block">
          {items.map((item) => (
            <li key={item.id} className="w-44 max-w-full shrink-0 snap-start sm:w-full sm:shrink">
              <HistoryButton item={item} selected={item.id === selectedId} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      ) : null}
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
        "flex w-full flex-col items-start gap-1 rounded-xl border px-3 py-2 text-left text-sm hover:bg-muted",
        selected ? "border-foreground bg-muted" : "border-border",
      )}
      onClick={() => onOpen(item)}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span className="flex min-w-0 flex-col items-start gap-1">
          {when ? (
            <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
              {when}
            </time>
          ) : null}
          <span className="font-medium">{title}</span>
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
      className="fixed top-15 right-0 bottom-0 left-0 z-50 h-[calc(100dvh-3.75rem)] w-full max-w-full overflow-y-auto overscroll-contain rounded-t-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-black/50 motion-safe:open:animate-in motion-safe:open:duration-300 motion-safe:open:slide-in-from-bottom sm:top-1/2 sm:right-auto sm:bottom-auto sm:left-1/2 sm:h-fit sm:max-h-[calc(100dvh-3rem)] sm:w-[min(48rem,calc(100%-3rem))] sm:max-w-none sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:motion-safe:open:animate-none [&:modal]:overscroll-contain"
      onClose={onClose}
    >
      {open ? (
        <>
          <form method="dialog" className="absolute top-2 right-2">
            <Button type="submit" variant="ghost" size="sm" autoFocus>
              关闭
            </Button>
          </form>
          <h1 id={titleId} ref={headingRef} tabIndex={-1} className="pr-16 text-base font-medium">
            历史记录
          </h1>
          <div className="mt-3">{children}</div>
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

function HistoryDetail({ item }: { item: DivinationHistoryItem }) {
  const reading = readCast(throwsFromSums(item.lines))
  const title = item.fullName || item.name || "未名卦"
  const when = formatDateTime(item.createdAt)

  return (
    <div className="flex flex-col gap-2 leading-7">
      <h2 className="text-base font-medium">{title}</h2>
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
      <ol className="flex flex-col gap-1">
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
          <span className="text-muted-foreground">问题</span> {item.question}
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
