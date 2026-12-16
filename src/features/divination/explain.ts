import { readingRule, type CastReading } from "@/features/divination/reading"

export interface Explanation {
  primaryMeaning: string
  change: string
  suggestions: string
}

export type ExplanationSection = "primary_meaning" | "change" | "suggestions"

export type ExplanationResult = { ok: true; explanation: Explanation } | { ok: false; message: string; field: boolean }

const emptyExplanation = { primaryMeaning: "", change: "", suggestions: "" }
const devicePattern = /^[A-Za-z0-9_-]{16,128}$/

let fingerprintPromise: Promise<string> | null = null

function readDeviceFingerprint() {
  fingerprintPromise ??= loadDeviceFingerprint().catch((error: unknown) => {
    fingerprintPromise = null
    throw error
  })
  return fingerprintPromise
}

async function loadDeviceFingerprint() {
  const { default: FingerprintJS } = await import("@fingerprintjs/fingerprintjs")
  const agent = await FingerprintJS.load()
  const { visitorId } = await agent.get()
  const fingerprint = visitorId.trim()
  if (!devicePattern.test(fingerprint)) {
    throw new Error("device fingerprint is invalid")
  }
  return fingerprint
}

function followUpFields(supplement: string, previous: Explanation | null) {
  const detail = supplement.trim()
  if (!detail) {
    return {}
  }

  const prior = previousSections(previous)
  return prior ? { supplement: detail, previous: prior } : { supplement: detail }
}

function previousSections(previous: Explanation | null) {
  if (!previous) {
    return null
  }

  const primaryMeaning = previous.primaryMeaning.trim()
  const change = previous.change.trim()
  const suggestions = previous.suggestions.trim()
  if (!primaryMeaning && !change && !suggestions) {
    return null
  }

  return {
    primary_meaning: primaryMeaning,
    change,
    suggestions,
  }
}

export function appendExplanation(current: Explanation | null, section: ExplanationSection, text: string): Explanation {
  const base = current ?? emptyExplanation
  if (section === "primary_meaning") {
    return { ...base, primaryMeaning: base.primaryMeaning + text }
  }
  if (section === "change") {
    return { ...base, change: base.change + text }
  }
  return { ...base, suggestions: base.suggestions + text }
}

export async function requestExplanation(
  reading: CastReading,
  question: string,
  turnstileToken: string,
  onDelta: (section: ExplanationSection, text: string) => void,
  castId: string,
  supplement = "",
  previous: Explanation | null = null,
): Promise<ExplanationResult> {
  let fingerprint = ""
  try {
    fingerprint = await readDeviceFingerprint()
  } catch {
    return { ok: false, message: "请先完成设备识别后再分析", field: false }
  }

  try {
    const response = await fetch("/api/divinations/interpret", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...(turnstileToken ? { "CF-Turnstile-Response": turnstileToken } : {}),
        "X-Device-Fingerprint": fingerprint,
      },
      body: JSON.stringify({
        rule: readingRule,
        cast_id: castId,
        question,
        ...followUpFields(supplement, previous),
        primary: {
          full_name: reading.primary.fullName,
          statement: reading.primary.statement,
        },
        changing_lines: reading.changingLines.map((line) => ({ label: line.pos, text: line.text })),
        extra: reading.extra ? { label: reading.extra.pos, text: reading.extra.text } : null,
        resulting: reading.resulting
          ? { full_name: reading.resulting.fullName, statement: reading.resulting.statement }
          : null,
      }),
    })
    const contentType = response.headers.get("Content-Type") ?? ""
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: unknown } | null
      return {
        ok: false,
        message: explanationError(response.status, payload?.error),
        field: explanationErrorOnField(response.status, payload?.error),
      }
    }

    if (!contentType.includes("text/event-stream")) {
      const payload = (await response.json().catch(() => null)) as {
        interpretation?: { primary_meaning?: unknown; change?: unknown; suggestions?: unknown }
      } | null
      const explanation = explanationFromPayload(payload?.interpretation)
      if (!explanation) {
        return { ok: false, message: "说明暂时无法生成", field: false }
      }
      emitExplanation(explanation, onDelta)
      return { ok: true, explanation }
    }

    const explanation = await readExplanationStream(response, onDelta)
    if (!explanation) {
      return { ok: false, message: "说明暂时无法生成", field: false }
    }
    return { ok: true, explanation }
  } catch {
    return { ok: false, message: "说明暂时无法生成", field: false }
  }
}

async function readExplanationStream(response: Response, onDelta: (section: ExplanationSection, text: string) => void) {
  const reader = response.body?.getReader()
  if (!reader) {
    return null
  }

  const decoder = new TextDecoder()
  let buffer = ""
  let explanation = emptyExplanation
  let failed = false
  let done = false
  while (true) {
    const chunk = await reader.read()
    buffer += decoder.decode(chunk.value ?? new Uint8Array(), { stream: !chunk.done })
    buffer = consumeEvents(buffer, (event, data) => {
      if (event === "error") {
        failed = true
        return
      }
      if (event === "done") {
        done = true
        return
      }
      if (event !== "delta") {
        return
      }
      const payload = JSON.parse(data) as { section?: unknown; text?: unknown }
      if (!isSection(payload.section) || typeof payload.text !== "string" || payload.text === "") {
        return
      }
      explanation = appendExplanation(explanation, payload.section, payload.text)
      onDelta(payload.section, payload.text)
    })
    if (chunk.done) {
      break
    }
  }

  if (!failed && !done) {
    const assembled = explanationFromPayload(readInterpretation(buffer))
    if (assembled) {
      emitExplanation(assembled, onDelta)
      return assembled
    }
  }

  if (failed || !done) {
    return null
  }
  return explanation
}

function readInterpretation(value: string) {
  try {
    const payload = JSON.parse(value) as {
      interpretation?: { primary_meaning?: unknown; change?: unknown; suggestions?: unknown }
    }
    return payload.interpretation
  } catch {
    return undefined
  }
}

function consumeEvents(buffer: string, onEvent: (event: string, data: string) => void) {
  const parts = buffer.split("\n\n")
  const rest = parts.pop() ?? ""
  for (const part of parts) {
    let event = "message"
    const data: string[] = []
    for (const line of part.split("\n")) {
      if (line.startsWith("event:")) {
        event = line.slice("event:".length).trim()
      } else if (line.startsWith("data:")) {
        data.push(line.slice("data:".length).trim())
      }
    }
    if (data.length > 0) {
      onEvent(event, data.join("\n"))
    }
  }
  return rest
}

function explanationFromPayload(
  value: { primary_meaning?: unknown; change?: unknown; suggestions?: unknown } | undefined,
) {
  if (!value || !isText(value.primary_meaning) || !isText(value.change) || !isText(value.suggestions)) {
    return null
  }

  return {
    primaryMeaning: value.primary_meaning,
    change: value.change,
    suggestions: value.suggestions,
  }
}

function emitExplanation(explanation: Explanation, onDelta: (section: ExplanationSection, text: string) => void) {
  onDelta("primary_meaning", explanation.primaryMeaning)
  onDelta("change", explanation.change)
  onDelta("suggestions", explanation.suggestions)
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== ""
}

function isSection(value: unknown): value is ExplanationSection {
  return value === "primary_meaning" || value === "change" || value === "suggestions"
}

function explanationError(status: number, error: unknown) {
  if (error === "too many explanation requests") {
    return "五分钟内请求次数过多，请稍后再试"
  }
  if (error === "this cast was already explained") {
    return "这一卦已经分析过了，可以补充说明后再分析一次"
  }
  if (error === "this cast was already followed up") {
    return "这一卦只能补充追问一次"
  }
  if (error === "follow-up requires the cast analysis") {
    return "请先完成这一卦的分析"
  }
  if (error === "free explanation was already used today") {
    return "今天的免费起卦分析已经用过了"
  }
  if (status === 429) {
    return "今天的免费起卦分析已经用过了"
  }
  if (error === "human verification is not configured") {
    return "人机校验暂时不可用"
  }
  if (error === "human verification is required") {
    return "请先完成人机校验"
  }
  if (error === "human verification failed" || status === 403) {
    return "人机校验没有通过，请再试一次"
  }
  if (error === "device fingerprint is invalid") {
    return "请先完成设备识别后再分析"
  }
  if (error === "client address is invalid") {
    return "无法确认网络来源，请稍后再试"
  }
  if (error === "explanation quota is not configured" || error === "explanation quota is unavailable") {
    return "免费说明暂时不可用"
  }
  if (status === 401) {
    return "说明服务没有接受当前登录状态"
  }
  if (status === 400) {
    return "卦象资料无法提交，请重新起卦"
  }
  return "说明暂时无法生成"
}

function explanationErrorOnField(status: number, error: unknown) {
  return (
    status === 400 &&
    error !== "human verification is required" &&
    error !== "device fingerprint is invalid" &&
    error !== "client address is invalid"
  )
}
