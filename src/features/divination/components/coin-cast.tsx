"use client"

import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  castThreeCoins,
  changedLine,
  describeThrow,
  isChangingLine,
  isYangLine,
  lineTitles,
  nextCoinRotation,
  type CoinThrow,
} from "@/features/divination/cast"
import {
  appendExplanation,
  requestExplanation,
  type Explanation,
  type ExplanationSection,
} from "@/features/divination/explain"
import { CastHistory } from "@/features/divination/components/cast-history"
import { readCast, type CastReading } from "@/features/divination/reading"
import { requestSave } from "@/features/divination/save"
import {
  isTurnstileChallengeError,
  TurnstileScript,
  useTurnstileChallenge,
  type TurnstileChallengeError,
} from "@/features/auth/turnstile-challenge"
import { cn } from "@/lib/utils"

const spinMs = 800
const holdMs = 400
const staggerMs = [0, 40, 80]
const castLength = 6
const revealMs = 32

const explanationSections = [
  ["primary_meaning", "本卦含义"],
  ["change", "变化"],
  ["suggestions", "行动建议"],
] as const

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

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function CoinPlaceholder({ rotation, delay }: { rotation: number; delay: number }) {
  return (
    <div className="perspective-midrange">
      <div
        className="relative size-24 transform-3d motion-safe:transition-transform motion-safe:duration-800 motion-safe:ease-out motion-reduce:transition-none"
        style={{ transform: `rotateY(${rotation}deg)`, transitionDelay: `${delay}ms` }}
      >
        <CoinSide label="字" />
        <CoinSide label="背" flipped />
      </div>
    </div>
  )
}

function CoinSide({ label, flipped = false }: { label: string; flipped?: boolean }) {
  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center rounded-full border-4 border-[#8a6a32] bg-[#c4a15a] text-lg font-semibold text-[#3f2d10] backface-hidden",
        flipped && "transform-[rotateY(180deg)]",
      )}
    >
      <span className="absolute top-4">{label}</span>
      <span aria-hidden="true" className="size-5 rotate-45 bg-background" />
    </div>
  )
}

function ChangingMark() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label="变爻"
            className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        }
      >
        <span aria-hidden="true" className="size-2 rounded-full border border-current" />
      </TooltipTrigger>
      <TooltipContent>变爻</TooltipContent>
    </Tooltip>
  )
}

function YaoMark({ sum }: { sum: CoinThrow["sum"] | 7 | 8 }) {
  if (isYangLine(sum)) {
    return <span aria-hidden="true" className="h-1.5 w-16 rounded-full bg-foreground" />
  }

  return (
    <span aria-hidden="true" className="flex w-16 justify-between">
      <span className="h-1.5 w-6 rounded-full bg-foreground" />
      <span className="h-1.5 w-6 rounded-full bg-foreground" />
    </span>
  )
}

function LineStack({
  title,
  lines,
  changed = false,
  className,
}: {
  title: string
  lines: CoinThrow[]
  changed?: boolean
  className?: string
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      <ol className="flex flex-col-reverse gap-2">
        {lineTitles.map((label, index) => {
          const line = lines[index]
          const sum = line ? (changed ? changedLine(line.sum) : line.sum) : null

          return (
            <li
              key={label}
              className="flex min-h-14 flex-col justify-center gap-1 rounded-2xl border border-border px-3 py-2"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{label}</p>
                {sum ? <YaoMark sum={sum} /> : <span className="text-xs text-muted-foreground">未掷</span>}
              </div>
              {line ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 text-sm text-muted-foreground">
                    {changed ? (isYangLine(changedLine(line.sum)) ? "阳" : "阴") : describeThrow(line)}
                  </p>
                  {!changed && isChangingLine(line.sum) ? <ChangingMark /> : null}
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function CanonReading({ reading }: { reading: CastReading }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-medium">卦象</h3>
      <p>{reading.rule}</p>
      <p>
        <span className="text-muted-foreground">本卦</span> {reading.primary.fullName}
      </p>
      <p>
        <span className="text-muted-foreground">卦辞</span> {reading.primary.statement}
      </p>
      {reading.changingLines.map((line) => (
        <p key={line.pos}>
          <span className="text-muted-foreground">{line.pos}</span> {line.text}
        </p>
      ))}
      {reading.extra ? (
        <p>
          <span className="text-muted-foreground">附文 {reading.extra.pos}</span> {reading.extra.text}
        </p>
      ) : null}
      {reading.resulting ? (
        <>
          <p>
            <span className="text-muted-foreground">之卦</span> {reading.resulting.fullName}
          </p>
          <p>
            <span className="text-muted-foreground">卦辞</span> {reading.resulting.statement}
          </p>
        </>
      ) : (
        <p>没有变爻，不生成之卦。</p>
      )}
    </div>
  )
}

function hasExplanationText(explanation: Explanation | null) {
  return Boolean(explanation && (explanation.primaryMeaning || explanation.change || explanation.suggestions))
}

function ExplanationReading({
  explanation,
  settled,
  activeSection,
}: {
  explanation: Explanation
  settled: boolean
  activeSection: ExplanationSection | null
}) {
  const text = {
    primary_meaning: explanation.primaryMeaning,
    change: explanation.change,
    suggestions: explanation.suggestions,
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3" role={settled ? "status" : undefined}>
      <h3 className="font-medium">白话说明</h3>
      <p>以下根据卦象整理，不是确定的预言。</p>
      {explanationSections.map(([section, label]) => {
        const value = text[section]
        if (!value && activeSection !== section) {
          return null
        }

        return (
          <p key={section}>
            <span className="text-muted-foreground">{label}</span> {value}
            {!settled && activeSection === section ? (
              <span
                aria-hidden="true"
                className="ml-px inline-block h-4 w-px translate-y-0.5 animate-pulse bg-foreground motion-reduce:hidden"
              />
            ) : null}
          </p>
        )
      })}
    </div>
  )
}

export function CoinCast({ siteKey }: { siteKey: string }) {
  const { containerRef, execute } = useTurnstileChallenge(siteKey)
  const [rotations, setRotations] = useState([0, 0, 0])
  const [lines, setLines] = useState<CoinThrow[]>([])
  const [mode, setMode] = useState<"manual" | "auto" | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [autoRunning, setAutoRunning] = useState(false)
  const [showAnalysis, setShowAnalysis] = useState(false)
  const [question, setQuestion] = useState("")
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [explainError, setExplainError] = useState("")
  const [explainErrorOnField, setExplainErrorOnField] = useState(false)
  const [explaining, setExplaining] = useState(false)
  const [explained, setExplained] = useState(false)
  const [activeSection, setActiveSection] = useState<ExplanationSection | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [historyVersion, setHistoryVersion] = useState(0)
  const rotationsRef = useRef([0, 0, 0])
  const busyRef = useRef(false)
  const mountedRef = useRef(true)
  const timerRef = useRef<number | null>(null)
  const explainRequestRef = useRef(0)
  const explainingRef = useRef(false)
  const revealQueueRef = useRef<Array<{ section: ExplanationSection; text: string }>>([])
  const revealTimerRef = useRef<number | null>(null)
  const saveKeyRef = useRef<string | null>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const questionId = useId()
  const questionHintId = useId()
  const explainErrorId = useId()
  const explainFormId = useId()

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current)
      }
    }
  }, [])

  function wait(ms: number) {
    return new Promise<void>((resolve) => {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        resolve()
      }, ms)
    })
  }

  async function playThrow(next: CoinThrow) {
    const animate = !prefersReducedMotion()
    const [first = 0, second = 0, third = 0] = rotationsRef.current
    const [left, middle, right] = next.faces
    const updated = [
      nextCoinRotation(first, left, animate),
      nextCoinRotation(second, middle, animate),
      nextCoinRotation(third, right, animate),
    ]
    rotationsRef.current = updated
    setRotations(updated)

    if (animate) {
      setSpinning(true)
      await wait(spinMs + (staggerMs[2] ?? 0))
      if (!mountedRef.current) {
        return
      }
      setSpinning(false)
    }

    if (!mountedRef.current) {
      return
    }

    setLines((current) => [...current, next])
  }

  async function throwManually() {
    if (busyRef.current || mode === "auto" || lines.length >= castLength) {
      return
    }

    busyRef.current = true
    setMode("manual")
    await playThrow(castThreeCoins())
    busyRef.current = false
  }

  async function throwAutomatically() {
    if (busyRef.current || mode !== null || lines.length > 0) {
      return
    }

    busyRef.current = true
    setMode("auto")
    setAutoRunning(true)

    for (let index = 0; index < castLength; index += 1) {
      await playThrow(castThreeCoins())
      if (!mountedRef.current) {
        return
      }
      if (index < castLength - 1) {
        await wait(holdMs)
        if (!mountedRef.current) {
          return
        }
      }
    }

    if (!mountedRef.current) {
      return
    }

    busyRef.current = false
    setAutoRunning(false)
  }

  function restart() {
    if (busyRef.current || autoRunning || spinning || lines.length < castLength) {
      return
    }

    explainRequestRef.current += 1
    explainingRef.current = false
    setLines([])
    setMode(null)
    setShowAnalysis(false)
    setQuestion("")
    setExplanation(null)
    setExplainError("")
    setExplainErrorOnField(false)
    setExplaining(false)
    setExplained(false)
    setActiveSection(null)
    setSaving(false)
    setSaveError("")
    saveKeyRef.current = null
    revealQueueRef.current = []
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
  }

  const complete = lines.length === castLength
  const hasChangingLine = lines.some((line) => isChangingLine(line.sum))
  const reading = complete ? readCast(lines) : null

  function stopReveal() {
    revealQueueRef.current = []
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
  }

  function pumpReveal(requestID: number) {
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
      setExplanation((current) => appendExplanation(current, next.section, next.text))
      revealTimerRef.current = window.setTimeout(tick, revealMs)
    }

    tick()
  }

  function enqueueReveal(requestID: number, section: ExplanationSection, text: string) {
    if (prefersReducedMotion()) {
      setActiveSection(section)
      setExplanation((current) => appendExplanation(current, section, text))
      return
    }

    for (const character of text) {
      revealQueueRef.current.push({ section, text: character })
    }
    pumpReveal(requestID)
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

  async function onExplain(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reading || explainingRef.current || explained) {
      return
    }

    explainingRef.current = true
    setExplainError("")
    setExplainErrorOnField(false)
    setExplaining(true)
    let turnstileToken = ""
    try {
      turnstileToken = await execute()
    } catch (requestError) {
      explainingRef.current = false
      if (!mountedRef.current) {
        return
      }
      setExplaining(false)
      setExplainError(
        isTurnstileChallengeError(requestError) ? challengeMessage(requestError) : "人机校验没有通过，请再试一次",
      )
      return
    }
    if (!mountedRef.current) {
      return
    }

    const requestID = explainRequestRef.current + 1
    explainRequestRef.current = requestID
    stopReveal()
    setActiveSection(null)
    setExplanation({ primaryMeaning: "", change: "", suggestions: "" })
    const result = await requestExplanation(reading, question.trim(), turnstileToken, (section, text) => {
      if (!mountedRef.current || explainRequestRef.current !== requestID) {
        return
      }
      enqueueReveal(requestID, section, text)
    })
    if (!mountedRef.current || explainRequestRef.current !== requestID) {
      return
    }

    await waitForReveal(requestID)
    if (!mountedRef.current || explainRequestRef.current !== requestID) {
      return
    }

    explainingRef.current = false
    setExplaining(false)
    setActiveSection(null)
    if (!result.ok) {
      setExplanation((current) => (hasExplanationText(current) ? current : null))
      setExplainError(result.message)
      setExplainErrorOnField(result.field)
      if (result.field) {
        questionRef.current?.focus()
      }
      return
    }

    setExplanation(result.explanation)
    setExplained(true)
  }

  async function onSave() {
    if (!reading || saving || explaining) {
      return
    }

    const idempotencyKey = saveKeyRef.current ?? crypto.randomUUID()
    saveKeyRef.current = idempotencyKey
    setSaving(true)
    setSaveError("")
    const result = await requestSave(reading, lines, question.trim(), explanation, idempotencyKey)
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

  return (
    <TooltipProvider>
      <CastHistory reloadKey={historyVersion} />
      <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 px-4 py-12 sm:px-6">
        <div className="text-center">
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">投掷铜钱起卦</h1>
          <Link
            href="/divination/guide"
            className="mt-3 inline-block text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            怎么成卦
          </Link>
        </div>

        <div className="flex items-end justify-center gap-4 sm:gap-8" aria-busy={spinning || autoRunning}>
          {rotations.map((rotation, index) => (
            <CoinPlaceholder key={index} rotation={rotation} delay={spinning ? (staggerMs[index] ?? 0) : 0} />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {mode !== "auto" && !complete ? (
            <Button
              type="button"
              size="lg"
              disabled={spinning}
              aria-busy={spinning}
              onClick={() => void throwManually()}
            >
              投掷
            </Button>
          ) : null}
          {mode === null ? (
            <Button type="button" size="lg" variant="outline" onClick={() => void throwAutomatically()}>
              一键起卦
            </Button>
          ) : null}
          {autoRunning ? (
            <Button type="button" size="lg" disabled aria-busy>
              投掷
            </Button>
          ) : null}
          {complete ? (
            <Button type="button" size="lg" variant="outline" onClick={restart}>
              重新开始
            </Button>
          ) : null}
        </div>

        <p className="max-w-md text-center text-sm text-muted-foreground">
          本功能仅供娱乐，不构成专业意见，亦不作预言，不作为重大事项的决策依据。一切以自身情况为准。
        </p>

        {complete && (
          <p className="min-h-6 text-center text-sm text-muted-foreground" role="status" aria-live="polite">
            六爻已成，可点击分析。
          </p>
        )}

        <div className="flex w-full items-start justify-center gap-4 sm:gap-8">
          <LineStack title="本卦" lines={lines} className="w-full max-w-72 flex-1" />
          {complete && hasChangingLine ? (
            <LineStack title="之卦" lines={lines} changed className="w-full max-w-72 flex-1" />
          ) : null}
        </div>

        {complete && reading ? (
          <div className="flex w-full max-w-3xl flex-col items-center gap-4">
            <Button type="button" variant="outline" aria-expanded={showAnalysis} onClick={() => setShowAnalysis(true)}>
              分析
            </Button>
            {showAnalysis ? (
              <article className="flex w-full flex-col gap-4 rounded-2xl border border-border px-4 py-4 text-sm leading-7">
                <CanonReading reading={reading} />
                <form
                  className="flex flex-col gap-3 border-t border-border pt-3"
                  method="post"
                  action="/api/divinations/interpret"
                  aria-labelledby={explainFormId}
                  onSubmit={(event) => void onExplain(event)}
                >
                  <TurnstileScript />
                  <div className="flex flex-col gap-1">
                    <label htmlFor={questionId}>问题</label>
                    <Textarea
                      ref={questionRef}
                      id={questionId}
                      name="question"
                      maxLength={1000}
                      value={question}
                      disabled={explaining || explained}
                      aria-describedby={explainError ? `${questionHintId} ${explainErrorId}` : questionHintId}
                      aria-invalid={explainErrorOnField || undefined}
                      onChange={(event) => {
                        setQuestion(event.target.value)
                        setExplainError("")
                        setExplainErrorOnField(false)
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div ref={containerRef} />
                    <Button
                      type="submit"
                      disabled={explaining || saving || explained || !siteKey}
                      aria-busy={explaining}
                    >
                      AI 分析
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={saving || explaining}
                      aria-busy={saving}
                      onClick={() => void onSave()}
                    >
                      保存
                    </Button>
                  </div>
                  {explainError ? (
                    <p id={explainErrorId} role="alert">
                      {explainError}
                    </p>
                  ) : null}
                  {saveError ? <p role="alert">{saveError}</p> : null}
                </form>
                {explanation ? (
                  <ExplanationReading explanation={explanation} settled={!explaining} activeSection={activeSection} />
                ) : null}
              </article>
            ) : null}
          </div>
        ) : null}
      </section>
    </TooltipProvider>
  )
}
