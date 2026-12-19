"use client"

import { useId, type RefObject } from "react"

import { Textarea } from "@/components/ui/textarea"
import { isExplained, isExplaining, type AnalysisPhase, type FieldError } from "@/features/divination/cast-draft"
import { questionLimit } from "@/features/divination/guest-result"

export function QuestionField({
  value,
  phase,
  error,
  errorId,
  inputRef,
  onChange,
}: {
  value: string
  phase: AnalysisPhase
  error: FieldError
  errorId: string
  inputRef: RefObject<HTMLTextAreaElement | null>
  onChange: (value: string) => void
}) {
  const questionId = useId()
  const hintId = useId()
  const locked = isExplained(phase)
  const invalid = error.onField && !locked

  return (
    <div className="relative flex w-full max-w-3xl flex-col gap-1">
      <label htmlFor={questionId}>说出你的问题</label>
      <Textarea
        ref={inputRef}
        id={questionId}
        name="question"
        placeholder="请输入"
        maxLength={questionLimit}
        value={value}
        disabled={isExplaining(phase) || locked}
        aria-describedby={invalid ? `${hintId} ${errorId}` : hintId}
        aria-invalid={invalid || undefined}
        onChange={(event) => onChange(event.target.value.slice(0, questionLimit))}
      />
      <p id={hintId} className="absolute right-1 bottom-2 text-xs text-muted-foreground select-none">
        {`${value.length} / 50`}
      </p>
    </div>
  )
}
