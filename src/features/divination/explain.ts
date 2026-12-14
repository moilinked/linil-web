import { readingRule, type CastReading } from "@/features/divination/reading"

export interface Explanation {
  primaryMeaning: string
  change: string
  suggestions: string
}

export type ExplanationSection = "primary_meaning" | "change" | "suggestions"

export type ExplanationResult = { ok: true; explanation: Explanation } | { ok: false; message: string; field: boolean }

const emptyExplanation = { primaryMeaning: "", change: "", suggestions: "" }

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
  onDelta: (section: ExplanationSection, text: string) => void,
): Promise<ExplanationResult> {
  try {
    const response = await fetch("/api/divinations/interpret", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({
        rule: readingRule,
        question,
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
      return { ok: false, message: explanationError(response.status, payload?.error), field: response.status === 400 }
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
    const payload = JSON.parse(value) as { interpretation?: { primary_meaning?: unknown; change?: unknown; suggestions?: unknown } }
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

function explanationFromPayload(value: { primary_meaning?: unknown; change?: unknown; suggestions?: unknown } | undefined) {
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
  if (status === 401 && error === "valid Bearer token required") {
    return "请先登录后再使用 AI 分析"
  }
  if (status === 401) {
    return "说明服务没有接受当前登录状态"
  }
  if (status === 400) {
    return "卦象资料无法提交，请重新起卦"
  }
  return "说明暂时无法生成"
}
