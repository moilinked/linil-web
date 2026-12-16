"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Script from "next/script"

export const turnstileScriptSrc = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

export type TurnstileChallengeError = "loading" | "domain" | "failed" | "expired" | "timeout"

const challengeErrors = new Set<TurnstileChallengeError>(["loading", "domain", "failed", "expired", "timeout"])

export function isTurnstileChallengeError(error: unknown): error is TurnstileChallengeError {
  return typeof error === "string" && challengeErrors.has(error as TurnstileChallengeError)
}

interface TurnstileRenderOptions {
  sitekey: string
  execution: "execute"
  appearance: "interaction-only"
  callback: (token: string) => void
  "error-callback"?: (errorCode?: string) => void
  "expired-callback"?: () => void
  "timeout-callback"?: () => void
}

interface TurnstileApi {
  render: (element: HTMLElement, options: TurnstileRenderOptions) => string
  execute: (id: string) => void
  reset: (id: string) => void
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

export function TurnstileScript() {
  return <Script src={turnstileScriptSrc} strategy="afterInteractive" />
}

export function useTurnstileChallenge(siteKey: string) {
  const elementRef = useRef<HTMLDivElement | null>(null)
  const widgetId = useRef("")
  const pendingRef = useRef<{
    resolve: (token: string) => void
    reject: (error: TurnstileChallengeError) => void
  } | null>(null)
  const [containerEpoch, setContainerEpoch] = useState(0)

  const containerRef = useCallback((node: HTMLDivElement | null) => {
    if (elementRef.current === node) {
      return
    }
    elementRef.current = node
    setContainerEpoch((value) => value + 1)
  }, [])

  useEffect(() => {
    const element = elementRef.current
    if (!siteKey || !element) {
      return
    }

    let active = true
    let renderedId = ""
    let timer = 0

    function resetWidget() {
      if (!renderedId) {
        return
      }
      try {
        window.turnstile?.reset(renderedId)
      } catch {
        // 重置失败时控件会再报一次错。这次提交已经结束，不能让它挡住下一次。
      }
    }

    function rejectPending(error: TurnstileChallengeError) {
      const pending = pendingRef.current
      pendingRef.current = null
      pending?.reject(error)
      resetWidget()
    }

    function mountWidget() {
      const container = elementRef.current
      const turnstile = window.turnstile
      if (!active || renderedId || !turnstile || !container || container !== element) {
        return
      }

      renderedId = turnstile.render(container, {
        sitekey: siteKey,
        execution: "execute",
        appearance: "interaction-only",
        callback: (token) => {
          const pending = pendingRef.current
          pendingRef.current = null
          pending?.resolve(token)
          resetWidget()
        },
        "error-callback": (errorCode) => {
          rejectPending(errorCode === "110200" ? "domain" : "failed")
        },
        "expired-callback": () => rejectPending("expired"),
        "timeout-callback": () => rejectPending("timeout"),
      })
      widgetId.current = renderedId
    }

    mountWidget()
    if (!window.turnstile) {
      timer = window.setInterval(() => {
        if (!window.turnstile) {
          return
        }
        window.clearInterval(timer)
        mountWidget()
      }, 50)
    }

    return () => {
      active = false
      window.clearInterval(timer)
      pendingRef.current = null
      if (renderedId) {
        window.turnstile?.remove(renderedId)
      }
      if (widgetId.current === renderedId) {
        widgetId.current = ""
      }
    }
  }, [siteKey, containerEpoch])

  function execute() {
    const widget = widgetId.current
    if (!widget || !window.turnstile) {
      return Promise.reject("loading" as TurnstileChallengeError)
    }

    return new Promise<string>((resolve, reject) => {
      let timer = 0
      function settleResolve(token: string) {
        window.clearTimeout(timer)
        resolve(token)
      }
      function settleReject(error: TurnstileChallengeError) {
        window.clearTimeout(timer)
        reject(error)
      }
      timer = window.setTimeout(() => {
        if (pendingRef.current?.reject !== settleReject) {
          return
        }
        pendingRef.current = null
        reject("timeout" as TurnstileChallengeError)
      }, 60000)
      pendingRef.current = { resolve: settleResolve, reject: settleReject }
      try {
        window.turnstile?.execute(widget)
      } catch {
        pendingRef.current = null
        window.clearTimeout(timer)
        reject("failed" as TurnstileChallengeError)
      }
    })
  }

  return { containerRef, execute }
}
