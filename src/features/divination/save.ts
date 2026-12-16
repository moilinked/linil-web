import type { CoinThrow } from "@/features/divination/cast"
import type { Explanation } from "@/features/divination/explain"
import type { CastReading } from "@/features/divination/reading"

export type SaveResult = { ok: true } | { ok: false; message: string }

export async function requestSave(
  reading: CastReading,
  lines: CoinThrow[],
  question: string,
  supplement: string,
  explanation: Explanation | null,
  followUp: Explanation | null,
  idempotencyKey: string,
): Promise<SaveResult> {
  try {
    const response = await fetch("/api/divinations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        hexagram: {
          name: reading.primary.name,
          full_name: reading.primary.fullName,
          upper: reading.primary.upper,
          lower: reading.primary.lower,
          upper_image: reading.primary.upperImage,
          lower_image: reading.primary.lowerImage,
          lines: lines.map((line) => line.sum),
        },
        statement: reading.primary.statement,
        question,
        supplement,
        analysis: analysisText(explanation, followUp),
      }),
    })
    const payload = (await response.json().catch(() => null)) as { error?: unknown } | null
    if (response.status === 201 || response.status === 200) {
      return { ok: true }
    }
    return { ok: false, message: saveError(response.status, payload?.error) }
  } catch {
    return { ok: false, message: "保存没有完成，可以再试一次" }
  }
}

function analysisText(explanation: Explanation | null, followUp: Explanation | null) {
  const main = sectionBlock(explanation)
  const extra = sectionBlock(followUp)
  if (main && extra) {
    return `主问题的说明\n${main}\n\n追问的说明\n${extra}`
  }
  if (extra) {
    return `追问的说明\n${extra}`
  }
  return main
}

function sectionBlock(explanation: Explanation | null) {
  if (!explanation) {
    return ""
  }

  const parts = [
    sectionText("本卦含义", explanation.primaryMeaning),
    sectionText("变化", explanation.change),
    sectionText("行动建议", explanation.suggestions),
  ].filter((part) => part !== "")

  return parts.join("\n\n")
}

function sectionText(label: string, value: string) {
  const text = value.trim()
  return text ? `${label}\n${text}` : ""
}

function saveError(status: number, error: unknown) {
  if (status === 401 && error === "valid Bearer token required") {
    return "请先登录后再保存"
  }
  if (status === 401) {
    return "保存服务没有接受当前登录状态"
  }
  if (status === 409) {
    return "这次起卦已经保存过另一份内容，没有覆盖"
  }
  if (status === 400) {
    return "卦象资料无法保存"
  }
  return "保存没有完成，可以再试一次"
}
