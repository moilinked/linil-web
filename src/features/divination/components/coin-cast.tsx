"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { TooltipProvider } from "@/components/ui/tooltip"
import { isChangingLine } from "@/features/divination/cast"
import { castLength, emptyCast } from "@/features/divination/cast-draft"
import { CastHistory } from "@/features/divination/components/cast-history"
import { CastResult } from "@/features/divination/components/cast-result"
import { CoinStage } from "@/features/divination/components/coin-stage"
import { HexagramStack, ResultingStack } from "@/features/divination/components/line-stack"
import { QuestionField } from "@/features/divination/components/question-field"
import { useCastExplanation } from "@/features/divination/components/use-cast-explanation"
import { useCoinThrow } from "@/features/divination/components/use-coin-throw"
import { formatCastText } from "@/features/divination/format-cast-text"
import {
  clearGuestResult,
  guestResultExpiry,
  parseGuestResult,
  readGuestResultSnapshot,
  subscribeGuestResult,
  writeGuestResult,
} from "@/features/divination/guest-result"
import { readCast } from "@/features/divination/reading"
import { requestSave } from "@/features/divination/save"
import { useAuth } from "@/features/auth/auth-context"
import { useTurnstileChallenge } from "@/features/auth/turnstile-challenge"

function emptyGuestSnapshot() {
  return ""
}

function subscribeReady() {
  return () => {}
}

function clientReadySnapshot() {
  return true
}

function serverReadySnapshot() {
  return false
}

export function CoinCast({ siteKey }: { siteKey: string }) {
  const { isAuthenticated } = useAuth()
  const { containerRef, execute } = useTurnstileChallenge(siteKey)
  const [cast, setCast] = useState(emptyCast)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [copyMessage, setCopyMessage] = useState("")
  const [historyVersion, setHistoryVersion] = useState(0)
  const [guestApplied, setGuestApplied] = useState(false)
  const guestSnapshot = useSyncExternalStore(subscribeGuestResult, readGuestResultSnapshot, emptyGuestSnapshot)
  const clientReady = useSyncExternalStore(subscribeReady, clientReadySnapshot, serverReadySnapshot)
  const guestResult = !isAuthenticated ? parseGuestResult(guestSnapshot) : null
  const { lines, question, supplement, explanation, followUp } = cast
  const mountedRef = useRef(true)
  const copyTimerRef = useRef<number | null>(null)
  const saveKeyRef = useRef<string | null>(null)
  const complete = lines.length === castLength
  const reading = complete ? readCast(lines) : null
  const throwing = useCoinThrow(lines, setCast, mountedRef)
  const analysis = useCastExplanation({
    cast,
    setCast,
    reading,
    execute,
    castId,
    mountedRef,
  })
  const { abandon } = analysis
  const { resetBoard } = throwing

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  if (clientReady && !guestApplied) {
    setGuestApplied(true)
    if (guestResult) {
      throwing.showLastFaces(guestResult.lines)
      setCast({
        lines: guestResult.lines,
        question: guestResult.question,
        supplement: guestResult.supplement,
        explanation: guestResult.explanation,
        followUp: guestResult.followUp,
      })
      analysis.adoptGuest(guestResult)
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      clearGuestResult()
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!guestApplied || isAuthenticated) {
      return
    }
    if (analysis.explaining) {
      return
    }
    if (cast.lines.length !== castLength) {
      clearGuestResult()
      return
    }

    writeGuestResult(cast)
  }, [guestApplied, isAuthenticated, analysis.explaining, cast])

  useEffect(() => {
    const expiresAt = guestResultExpiry(guestSnapshot)
    if (!expiresAt || isAuthenticated) {
      return
    }

    const expire = () => {
      clearGuestResult()
      abandon()
      setCast(emptyCast)
      resetBoard()
      setSaving(false)
      setSaveError("")
      saveKeyRef.current = null
    }

    const delay = expiresAt - Date.now()
    if (delay <= 0) {
      return
    }

    const timer = window.setTimeout(expire, delay)
    return () => window.clearTimeout(timer)
  }, [guestSnapshot, isAuthenticated, abandon, resetBoard])

  function castId() {
    saveKeyRef.current ??= crypto.randomUUID()
    return saveKeyRef.current
  }

  function restart() {
    if (!throwing.canRestart()) {
      return
    }

    analysis.abandon()
    setCast((current) => ({ ...emptyCast, question: current.question }))
    throwing.clearMode()
    setSaving(false)
    setSaveError("")
    saveKeyRef.current = null
  }

  async function onSave() {
    if (!reading || saving || analysis.explaining) {
      return
    }

    setSaving(true)
    setSaveError("")
    const result = await requestSave(
      reading,
      lines,
      question.trim(),
      supplement.trim(),
      explanation,
      followUp,
      castId(),
    )
    if (!mountedRef.current) {
      return
    }

    setSaving(false)
    if (!result.ok) {
      setSaveError(result.message)
      return
    }

    toast.success("已保存")
    setHistoryVersion((current) => current + 1)
  }

  function reportCopy(message: string) {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
    }
    setCopyMessage("")
    window.requestAnimationFrame(() => {
      if (mountedRef.current) {
        setCopyMessage(message)
      }
    })
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null
      if (mountedRef.current) {
        setCopyMessage("")
      }
    }, 2000)
  }

  async function copyResult() {
    if (!reading) {
      return
    }

    const text = formatCastText(reading, lines, question, supplement, explanation, followUp)
    if (!text) {
      return
    }

    try {
      await navigator.clipboard.writeText(text)
      reportCopy("已复制")
    } catch {
      reportCopy("复制失败")
    }
  }

  return (
    <TooltipProvider>
      <CastHistory reloadKey={historyVersion} />
      <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 px-4 py-12 sm:px-6">
        <div className="text-center">
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">每日瞎说</h1>
          <Link
            href="/divination/guide"
            className="mt-3 inline-block text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            怎么成卦
          </Link>
        </div>

        <QuestionField
          value={question}
          phase={analysis.phase}
          error={analysis.explainError}
          errorId={analysis.explainErrorId}
          inputRef={analysis.questionRef}
          onChange={analysis.changeQuestion}
        />
        <CoinStage
          lines={lines}
          rotations={throwing.rotations}
          spinning={throwing.spinning}
          mode={throwing.mode}
          staggerMs={throwing.staggerMs}
          onThrow={() => void throwing.throwManually()}
          onThrowAll={() => void throwing.throwAutomatically()}
          onRestart={restart}
        />

        {complete ? (
          <p className="min-h-6 text-center text-sm text-muted-foreground" role="status" aria-live="polite">
            六爻已成，可点击分析。
          </p>
        ) : null}

        <div className="flex w-full items-start justify-center gap-4 sm:gap-8">
          <HexagramStack title="本卦" lines={lines} className="w-full max-w-72 flex-1" />
          {complete && lines.some((line) => isChangingLine(line.sum)) ? (
            <ResultingStack title="之卦" lines={lines} className="w-full max-w-72 flex-1" />
          ) : null}
        </div>

        {complete && reading ? (
          <CastResult
            reading={reading}
            supplement={supplement}
            explanation={explanation}
            followUp={followUp}
            phase={analysis.phase}
            activeSection={analysis.activeSection}
            explainError={analysis.explainError}
            explainErrorId={analysis.explainErrorId}
            supplementRef={analysis.supplementRef}
            saving={saving}
            saveError={saveError}
            copyMessage={copyMessage}
            siteKey={siteKey}
            containerRef={containerRef}
            showGuestNote={Boolean(guestResult) && complete}
            onExplain={analysis.onExplain}
            onSupplement={analysis.onSupplement}
            onSupplementChange={analysis.changeSupplement}
            onSave={() => void onSave()}
            onCopy={() => void copyResult()}
          />
        ) : null}

        <p className="mx-auto w-full max-w-2xl text-center text-xs leading-5 text-balance text-muted-foreground">
          本功能仅供娱乐，不做专业意见，也不是预言，不得作为重大事项的决策依据。一切以自身情况为准。
        </p>
      </section>
    </TooltipProvider>
  )
}
