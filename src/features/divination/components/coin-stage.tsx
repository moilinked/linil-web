"use client"

import { faceLabel, lineName, lineTitles, type CoinThrow } from "@/features/divination/cast"
import { castLength } from "@/features/divination/cast-draft"
import { Button } from "@/components/ui/button"
import { CoinPlaceholder } from "@/features/divination/components/coin-face"

export function CoinStage({
  lines,
  rotations,
  spinning,
  mode,
  staggerMs,
  onThrow,
  onThrowAll,
  onRestart,
}: {
  lines: CoinThrow[]
  rotations: number[]
  spinning: boolean
  mode: "manual" | "auto" | null
  staggerMs: number[]
  onThrow: () => void
  onThrowAll: () => void
  onRestart: () => void
}) {
  const complete = lines.length === castLength
  const autoRunning = mode === "auto" && !complete
  const lastThrow = lines[lines.length - 1] ?? null
  const activeLineTitle = lineTitles[lines.length] ?? ""
  const settledLineTitle = lineTitles[lines.length - 1] ?? ""

  return (
    <>
      <div className="flex flex-col items-center gap-3" aria-busy={spinning || autoRunning}>
        <div className="flex items-end justify-center gap-4 sm:gap-8">
          {rotations.map((rotation, index) => (
            <CoinPlaceholder key={index} rotation={rotation} delay={spinning ? (staggerMs[index] ?? 0) : 0} />
          ))}
        </div>
        <div className="flex min-h-5 justify-center gap-4 sm:gap-8">
          {lastThrow && !spinning
            ? lastThrow.faces.map((face, index) => (
                <p key={face + index} className="w-24 text-center text-sm text-muted-foreground">
                  {faceLabel(face)}·{lastThrow.values[index]}
                </p>
              ))
            : rotations.map((_, index) => <span key={index} className="w-24" />)}
        </div>
        <p className="min-h-5 text-center text-sm text-muted-foreground" role="status" aria-live="polite">
          {spinning
            ? `正在掷${activeLineTitle}`
            : lastThrow
              ? `${settledLineTitle} · ${lastThrow.values.join("+")}=${lastThrow.sum} · ${lineName(lastThrow.sum)}`
              : ""}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {mode !== "auto" && !complete ? (
          <Button type="button" size="lg" disabled={spinning} aria-busy={spinning} onClick={onThrow}>
            投掷
          </Button>
        ) : null}
        {mode === null ? (
          <Button type="button" size="lg" variant="outline" onClick={onThrowAll}>
            一键起卦
          </Button>
        ) : null}
        {autoRunning ? (
          <Button type="button" size="lg" disabled aria-busy>
            正在起卦
          </Button>
        ) : null}
        {complete ? (
          <Button type="button" size="lg" variant="outline" onClick={onRestart}>
            重新开始
          </Button>
        ) : null}
      </div>
    </>
  )
}
