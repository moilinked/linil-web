"use client"

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import { type DivinationHistoryItem } from "@/features/divination/history"

export function HistoryDialog({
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

export function DeleteConfirm({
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
