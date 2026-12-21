"use client"

import { useId, type SubmitEvent, type RefObject } from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { TurnstileScript } from "@/features/auth/turnstile-challenge"
import { isExplained, isExplaining, type AnalysisPhase, type FieldError } from "@/features/divination/cast-draft"
import { CanonReading } from "@/features/divination/components/canon-reading"
import { ExplanationReading } from "@/features/divination/components/explanation-reading"
import type { Explanation, ExplanationSection } from "@/features/divination/explain"
import type { CastReading } from "@/features/divination/reading"

export function CastResult({
  reading,
  supplement,
  explanation,
  followUp,
  phase,
  activeSection,
  explainError,
  explainErrorId,
  supplementRef,
  saving,
  saveError,
  copyMessage,
  siteKey,
  containerRef,
  showGuestNote,
  onExplain,
  onSupplement,
  onSupplementChange,
  onSave,
  onCopy,
}: {
  reading: CastReading
  supplement: string
  explanation: Explanation | null
  followUp: Explanation | null
  phase: AnalysisPhase
  activeSection: ExplanationSection | null
  explainError: FieldError
  explainErrorId: string
  supplementRef: RefObject<HTMLTextAreaElement | null>
  saving: boolean
  saveError: string
  copyMessage: string
  siteKey: string
  containerRef: (node: HTMLDivElement | null) => void
  showGuestNote: boolean
  onExplain: (event: SubmitEvent<HTMLFormElement>) => void
  onSupplement: (event: SubmitEvent<HTMLFormElement>) => void
  onSupplementChange: (value: string) => void
  onSave: () => void
  onCopy: () => void
}) {
  const supplementId = useId()
  const supplementHintId = useId()
  const explaining = isExplaining(phase)
  const explained = isExplained(phase)
  const supplemented = phase === "follow-up-done"
  const supplementInvalid = explainError.onField && explained

  return (
    <article className="flex w-full max-w-3xl flex-col gap-4 rounded-2xl border border-border px-4 py-4 text-sm leading-7">
      <CanonReading reading={reading} />
      <form
        className="flex flex-col gap-3 border-t border-border pt-3"
        method="post"
        action="/api/divinations/interpret"
        aria-label="AI 分析"
        onSubmit={onExplain}
      >
        <TurnstileScript />
        <div className="flex flex-wrap items-center gap-3">
          <div ref={containerRef} />
          <Button type="submit" disabled={explaining || explained || !siteKey} aria-busy={explaining && !explained}>
            AI 分析
          </Button>
          <Button type="button" variant="outline" disabled={explaining || saving} aria-busy={saving} onClick={onSave}>
            保存
          </Button>
          <Button type="button" variant="outline" onClick={onCopy}>
            复制
          </Button>
          <span role="status" className="min-w-12 text-xs text-muted-foreground">
            {copyMessage}
          </span>
        </div>
      </form>
      {explanation ? (
        <ExplanationReading
          title="主问题的说明"
          explanation={explanation}
          settled={!explaining || explained}
          activeSection={explaining && !explained ? activeSection : null}
          notice="以下根据卦象整理，不是确定的预言。"
        />
      ) : null}
      {explained ? (
        <form className="flex flex-col gap-3 border-t border-border pt-3" onSubmit={onSupplement}>
          <div className="flex flex-col gap-1">
            <label htmlFor={supplementId}>补充说明</label>
            <Textarea
              ref={supplementRef}
              id={supplementId}
              name="supplement"
              maxLength={1000}
              value={supplement}
              disabled={explaining || supplemented}
              aria-describedby={supplementInvalid ? `${supplementHintId} ${explainErrorId}` : supplementHintId}
              aria-invalid={supplementInvalid || undefined}
              onChange={(event) => onSupplementChange(event.target.value)}
            />
            <p id={supplementHintId} className="text-xs text-muted-foreground">
              可以补充细节，尽量不与主问题相悖。
            </p>
          </div>
          <Button type="submit" disabled={explaining || supplemented || !siteKey} aria-busy={explaining && explained}>
            再次分析
          </Button>
        </form>
      ) : null}
      {explainError.message ? (
        <p id={explainErrorId} role="alert">
          {explainError.message}
        </p>
      ) : null}
      {saveError ? <p role="alert">{saveError}</p> : null}
      {showGuestNote ? <p className="text-xs text-muted-foreground">未登录时，这次结果保留到今天 23:59:59。</p> : null}
      {followUp ? (
        <ExplanationReading
          title="追问的说明"
          explanation={followUp}
          settled={!explaining || supplemented}
          activeSection={explaining && explained ? activeSection : null}
        />
      ) : null}
    </article>
  )
}
