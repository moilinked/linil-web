"use client"

import { ArrowUp } from "lucide-react"
import { useEffect, type FocusEvent } from "react"

export function BackToTop() {
  useEffect(() => {
    if (CSS.supports("container-type", "scroll-state")) {
      return
    }

    const sentinel = document.querySelector(".scroll-sentinel")
    if (!sentinel) {
      return
    }

    const root = document.documentElement
    root.classList.add("back-to-top-fallback")
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      if (!entry) {
        return
      }
      root.classList.toggle("scrolled", !entry.isIntersecting)
    })
    observer.observe(sentinel)

    return () => {
      observer.disconnect()
      root.classList.remove("back-to-top-fallback", "scrolled")
    }
  }, [])

  function handleBlur(event: FocusEvent<HTMLButtonElement>) {
    if (event.relatedTarget instanceof Element) {
      return
    }

    const scroller = document.scrollingElement
    if (!(scroller instanceof HTMLElement)) {
      return
    }

    if (!scroller.hasAttribute("tabindex")) {
      scroller.tabIndex = -1
    }
    scroller.focus({ preventScroll: true })
  }

  return (
    <>
      <div className="scroll-sentinel" />
      <button
        type="button"
        aria-label="Back to Top"
        className="back-to-top group fixed right-4 bottom-4 z-40 h-14.5 w-14.5 cursor-pointer rounded-full border-none p-1 font-semibold transition-[width,border-radius,opacity,visibility] duration-300 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary hover:w-37 hover:rounded-[29px] sm:right-6 sm:bottom-6"
        style={{
          background:
            "conic-gradient(var(--primary) calc(var(--scroll-progress, 0) * 1turn), color-mix(in srgb, var(--primary) 25%, transparent) calc(var(--scroll-progress, 0) * 1turn))",
        }}
        onClick={() => {
          const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
          window.scrollTo({ top: 0, behavior })
        }}
        onBlur={handleBlur}
      >
        <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[rgb(20,20,20)] transition-[border-radius,background-color] duration-300 group-hover:rounded-[25px] group-hover:bg-primary">
          <ArrowUp
            aria-hidden="true"
            className="size-6 text-white transition-transform duration-300 group-hover:translate-y-[-400%]"
          />
          <span className="pointer-events-none absolute -bottom-5 text-[0px] whitespace-nowrap text-primary-foreground transition-all duration-300 group-hover:bottom-auto group-hover:text-[13px]">
            Back to Top
          </span>
        </span>
      </button>
    </>
  )
}
