import type { CoinThrow } from "@/features/divination/cast"
import type { Explanation } from "@/features/divination/explain"

export const castLength = 6

export type AnalysisPhase = "idle" | "primary" | "primary-done" | "follow-up" | "follow-up-done"
export type ExplainSource = "question" | "supplement"

export interface CastDraft {
  lines: CoinThrow[]
  question: string
  supplement: string
  explanation: Explanation | null
  followUp: Explanation | null
}

export interface FieldError {
  message: string
  onField: boolean
}

export const emptyCast: CastDraft = {
  lines: [],
  question: "",
  supplement: "",
  explanation: null,
  followUp: null,
}

export const emptyFieldError: FieldError = { message: "", onField: false }

export function hasExplanationText(explanation: Explanation | null) {
  return Boolean(explanation && (explanation.primaryMeaning || explanation.change || explanation.suggestions))
}

export function phaseForGuest(result: Pick<CastDraft, "explanation" | "followUp">): AnalysisPhase {
  if (hasExplanationText(result.followUp)) {
    return "follow-up-done"
  }
  if (hasExplanationText(result.explanation)) {
    return "primary-done"
  }
  return "idle"
}

export function isExplaining(phase: AnalysisPhase) {
  return phase === "primary" || phase === "follow-up"
}

export function isExplained(phase: AnalysisPhase) {
  return phase === "primary-done" || phase === "follow-up" || phase === "follow-up-done"
}
