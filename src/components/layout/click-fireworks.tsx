"use client"

import { useEffect, useRef } from "react"

const interactive = [
  "a, button, input, textarea, select, option, label, summary, audio, video, iframe",
  "[contenteditable], [draggable=true], [tabindex]:not([tabindex='-1']), [onclick], .cursor-pointer",
  "[role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab]",
  "[role^=menuitem], [role=option], [role=slider], [role=combobox], [role=textbox], [role=spinbutton]",
].join(",")

function launch(layer: HTMLElement, x: number, y: number, particles = 32) {
  const hue = Math.random() * 360
  const flight = 280 + Math.random() * 120
  const height = Math.min(120 + Math.random() * 150, Math.max(y * 0.4, y - 100))
  const spread = height * 0.3
  const drift = Math.min(spread, window.innerWidth - x) * Math.random() - Math.min(spread, x) * Math.random()

  function spark(color: number, length: number, frames: Keyframe[], timing: KeyframeAnimationOptions) {
    const dot = document.createElement("span")
    dot.style.cssText = `
      position:absolute; left:${x + drift - length / 2}px; top:${y - height - 1.5}px;
      width:${length}px; height:3px; border-radius:100%;
      background:currentColor; color:hsl(${color} 95% 58%);
      box-shadow:0 0 5px currentColor, 0 0 10px currentColor;
    `
    layer.append(dot)
    dot.animate(frames, { ...timing, fill: "both" }).onfinish = () => dot.remove()
  }

  spark(
    hue,
    14,
    [
      { transform: `translate(${-drift}px, ${height}px) rotate(-90deg)`, opacity: 1 },
      { transform: `translate(${-drift * 0.8}px, ${height * 0.45}px) rotate(-90deg)`, opacity: 1 },
      { transform: `translate(0, 0) rotate(${-90 + drift / 2}deg) scale(0.5)`, opacity: 1 },
    ],
    { duration: flight, easing: "ease-out" },
  )

  const rotation = Math.random() * Math.PI * 2
  for (let i = 0; i < particles; i++) {
    const angle = rotation + (i * Math.PI * 2) / particles
    const radius = 38 + Math.random() * 78
    const dx = Math.cos(angle) * radius
    const dy = Math.sin(angle) * radius
    spark(
      hue + Math.random() * 80 - 40,
      5 + Math.random() * 7,
      [
        { transform: `translate(0, 0) rotate(${angle}rad) scale(0)`, opacity: 0 },
        { transform: `translate(${dx * 0.25}px, ${dy * 0.25}px) rotate(${angle}rad)`, opacity: 1, offset: 0.12 },
        {
          transform: `translate(${dx * 0.9}px, ${dy * 0.9 + 12}px) rotate(${angle}rad) scale(0.7)`,
          opacity: 0.9,
          offset: 0.65,
        },
        { transform: `translate(${dx}px, ${dy + 44}px) rotate(${angle}rad) scale(0)`, opacity: 0 },
      ],
      { delay: flight, duration: 580 + Math.random() * 400 },
    )
  }
}

export function ClickFireworks() {
  const layerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const interval = 250
    let timer: number | undefined
    let press: PointerEvent | undefined
    let frame = 0
    let held = false

    function stopPress() {
      cancelAnimationFrame(frame)
      if (press?.target instanceof Element) press.target.removeAttribute("data-fireworks-touch")
      press = undefined
    }

    function reset() {
      stopPress()
      window.clearTimeout(timer)
      timer = undefined
      layer?.replaceChildren()
    }

    function canLaunch(event: MouseEvent) {
      return (
        !reducedMotion.matches &&
        !event.defaultPrevented &&
        !event.shiftKey &&
        event.button === 0 &&
        event.target instanceof Element &&
        !event.target.closest(interactive)
      )
    }

    function startPress(event: PointerEvent) {
      stopPress()
      held = false
      if (!event.isPrimary || !canLaunch(event)) return
      press = event
      if (event.pointerType === "touch" && event.target instanceof Element) {
        event.target.setAttribute("data-fireworks-touch", "")
      }

      let last = performance.now()
      let frames = 0
      let delay = interval
      function tick(now: number) {
        if (!press || !layer) return
        frames++
        const elapsed = now - last
        if (elapsed >= delay) {
          // Sample the previous interval and skip missed launches instead of catching up.
          const slow = frames * 1000 < elapsed * 30
          delay = slow ? interval * 2 : interval
          last = now
          frames = 0
          if (!held) {
            held = true
            window.clearTimeout(timer)
            timer = undefined
          }
          launch(layer, press.clientX, press.clientY, slow ? 12 : 20)
        }
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }

    function movePress(event: PointerEvent) {
      if (!press || event.pointerId !== press.pointerId) return
      if (Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 10) stopPress()
    }

    function handleContextMenu(event: MouseEvent) {
      if (press?.pointerType === "touch") event.preventDefault()
    }

    function handleMouseDown(event: MouseEvent) {
      // Prevent native word/paragraph selection on repeated clicks, while keeping drag selection.
      if (event.detail > 1 && canLaunch(event)) event.preventDefault()
    }

    function handleClick(event: MouseEvent) {
      if (held || !layer || event.detail === 0 || !canLaunch(event)) return
      if (event.detail === 1 && window.getSelection()?.isCollapsed === false) return

      const { clientX, clientY } = event
      // Fire immediately, then keep only the last additional click in a burst.
      const repeated = timer !== undefined
      if (!repeated) launch(layer, clientX, clientY)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        timer = undefined
        if (repeated) launch(layer, clientX, clientY)
      }, interval)
    }

    const controller = new AbortController()
    const { signal } = controller
    document.addEventListener("pointerdown", startPress, { signal })
    document.addEventListener("pointermove", movePress, { signal, passive: true })
    document.addEventListener("pointerup", stopPress, { signal, capture: true })
    document.addEventListener("pointercancel", stopPress, { signal, capture: true })
    document.addEventListener("pointerleave", stopPress, { signal })
    document.addEventListener("contextmenu", handleContextMenu, { signal })
    document.addEventListener("mousedown", handleMouseDown, { signal })
    document.addEventListener("click", handleClick, { signal })
    document.addEventListener("visibilitychange", reset, { signal })
    window.addEventListener("blur", reset, { signal })
    reducedMotion.addEventListener("change", reset, { signal })
    return () => {
      controller.abort()
      reset()
    }
  }, [])

  return <div ref={layerRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden" />
}
