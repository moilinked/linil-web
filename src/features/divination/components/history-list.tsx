"use client"

import { useEffect, useRef } from "react"

import { isChangingLine, isYangLine, lineName, lineTitles, type CoinThrow } from "@/features/divination/cast"
import { Button } from "@/components/ui/button"
import { type DivinationHistoryItem } from "@/features/divination/history"
import { formatDateTime } from "@/lib/datetime"
import { cn } from "@/lib/utils"

export function HistoryBody({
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
