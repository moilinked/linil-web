"use client"

import { useCallback, useEffect, useId, useRef, useState, type Dispatch, type SubmitEvent, type SetStateAction } from "react"

import { isTurnstileChallengeError, type TurnstileChallengeError } from "@/features/auth/turnstile-challenge"
import {
  emptyFieldError,
  hasExplanationText,
  isExplaining,
  phaseForGuest,
  type AnalysisPhase,
  type CastDraft,
  type ExplainSource,
} from "@/features/divination/cast-draft"
import { appendExplanation, requestExplanation, type Explanation, type ExplanationSection } from "@/features/divination/explain"
import type { CastReading } from "@/features/divination/reading"

const revealMs = 32

function challengeMessage(error: TurnstileChallengeError) {
  if (error === "loading") {
    return "人机校验还在加载，请再试一次"
  }
  if (error === "domain") {
    return "当前域名不能完成人机校验"
  }
  if (error === "expired") {
    return "人机校验已过期，请再试一次"
  }
  if (error === "timeout") {
    return "人机校验超时，请再试一次"
  }
  return "人机校验没有通过，请再试一次"
}

export function useCastExplanation({
  cast,
  setCast,
  reading,
  execute,
  castId,
  mountedRef,
}: {
  cast: CastDraft
  setCast: Dispatch<SetStateAction<CastDraft>>
  reading: CastReading | null
  execute: () => Promise<string>
  castId: () => string
  mountedRef: { current: boolean }
}) {
  const [phase, setPhase] = useState<AnalysisPhase>("idle")
  const [activeSection, setActiveSection] = useState<ExplanationSection | null>(null)
  const [explainError, setExplainError] = useState(emptyFieldError)
  const explainingRef = useRef(false)
  const explainRequestRef = useRef(0)
  const revealQueueRef = useRef<Array<{ section: ExplanationSection; text: string }>>([])
  const revealTimerRef = useRef<number | null>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const supplementRef = useRef<HTMLTextAreaElement>(null)
  const explainErrorId = useId()
  const explaining = isExplaining(phase)

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current)
      }
    }
  }, [])

  function adoptGuest(result: Pick<CastDraft, "explanation" | "followUp">) {
    setPhase(phaseForGuest(result))
  }

  const abandon = useCallback(() => {
    explainRequestRef.current += 1
    explainingRef.current = false
    setPhase("idle")
    setActiveSection(null)
    setExplainError(emptyFieldError)
    revealQueueRef.current = []
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
  }, [])

  function stopReveal() {
    revealQueueRef.current = []
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
  }

  function patchExplanation(
    source: ExplainSource,
    value: Explanation | null | ((current: Explanation | null) => Explanation | null),
  ) {
    setCast((current) => {
      const previous = source === "supplement" ? current.followUp : current.explanation
      const next = typeof value === "function" ? value(previous) : value
      if (source === "supplement") {
        return { ...current, followUp: next }
      }
      return { ...current, explanation: next }
    })
  }

  function pumpReveal(requestID: number, source: ExplainSource) {
    if (revealTimerRef.current !== null) {
      return
    }

    const tick = () => {
      if (!mountedRef.current || explainRequestRef.current !== requestID) {
        stopReveal()
        return
      }

      const next = revealQueueRef.current.shift()
      if (!next) {
        revealTimerRef.current = null
        return
      }

      setActiveSection(next.section)
      patchExplanation(source, (current) => appendExplanation(current, next.section, next.text))
      revealTimerRef.current = window.setTimeout(tick, revealMs)
    }

    tick()
  }

  function enqueueReveal(requestID: number, source: ExplainSource, section: ExplanationSection, text: string) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setActiveSection(section)
      patchExplanation(source, (current) => appendExplanation(current, section, text))
      return
    }

    for (const character of text) {
      revealQueueRef.current.push({ section, text: character })
    }
    pumpReveal(requestID, source)
  }

  function waitForReveal(requestID: number) {
    return new Promise<void>((resolve) => {
      const check = () => {
        if (!mountedRef.current || explainRequestRef.current !== requestID) {
          resolve()
          return
        }
        if (revealQueueRef.current.length === 0 && revealTimerRef.current === null) {
          resolve()
          return
        }
        window.setTimeout(check, revealMs)
      }
      check()
    })
  }

  async function runExplanation(source: ExplainSource) {
    if (!reading || explainingRef.current) {
      return
    }
    if (source === "question" && phase !== "idle") {
      return
    }
    if (source === "supplement" && phase !== "primary-done") {
      return
    }
    const detail = cast.supplement.trim()
    if (source === "supplement" && !detail) {
      setExplainError({ message: "请先写上要补充的内容", onField: true })
      supplementRef.current?.focus()
      return
    }

    explainingRef.current = true
    setExplainError(emptyFieldError)
    setPhase(source === "supplement" ? "follow-up" : "primary")
    let turnstileToken = ""
    try {
      turnstileToken = await execute()
    } catch (requestError) {
      explainingRef.current = false
      if (!mountedRef.current) {
        return
      }
      setPhase(source === "supplement" ? "primary-done" : "idle")
      setExplainError({
        message: isTurnstileChallengeError(requestError) ? challengeMessage(requestError) : "人机校验没有通过，请再试一次",
        onField: false,
      })
      return
    }
    if (!mountedRef.current) {
      return
    }

    const requestID = explainRequestRef.current + 1
    explainRequestRef.current = requestID
    stopReveal()
    setActiveSection(null)
    patchExplanation(source, { primaryMeaning: "", change: "", suggestions: "" })
    const result = await requestExplanation(
      reading,
      cast.question.trim(),
      turnstileToken,
      (section, text) => {
        if (!mountedRef.current || explainRequestRef.current !== requestID) {
          return
        }
        enqueueReveal(requestID, source, section, text)
      },
      castId(),
      source === "supplement" ? detail : "",
      source === "supplement" ? cast.explanation : null,
    )
    if (!mountedRef.current || explainRequestRef.current !== requestID) {
      return
    }

    await waitForReveal(requestID)
    if (!mountedRef.current || explainRequestRef.current !== requestID) {
      return
    }

    explainingRef.current = false
    setActiveSection(null)
    if (!result.ok) {
      setPhase(source === "supplement" ? "primary-done" : "idle")
      patchExplanation(source, (current) => (hasExplanationText(current) ? current : null))
      setExplainError({ message: result.message, onField: result.field })
      if (result.field) {
        if (source === "supplement") {
          supplementRef.current?.focus()
        } else {
          questionRef.current?.focus()
        }
      }
      return
    }

    patchExplanation(source, result.explanation)
    setPhase(source === "supplement" ? "follow-up-done" : "primary-done")
  }

  function onExplain(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void runExplanation("question")
  }

  function onSupplement(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void runExplanation("supplement")
  }

  function changeQuestion(value: string) {
    setCast((current) => ({ ...current, question: value }))
    setExplainError(emptyFieldError)
  }

  function changeSupplement(value: string) {
    setCast((current) => ({ ...current, supplement: value }))
    setExplainError(emptyFieldError)
  }

  return {
    phase,
    activeSection,
    explainError,
    explainErrorId,
    explaining,
    questionRef,
    supplementRef,
    adoptGuest,
    abandon,
    onExplain,
    onSupplement,
    changeQuestion,
    changeSupplement,
  }
}
