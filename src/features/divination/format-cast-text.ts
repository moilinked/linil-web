import { faceLabel, isChangingLine, lineName, lineTitles, type CoinThrow } from "@/features/divination/cast"
import { hasExplanationText } from "@/features/divination/cast-draft"
import type { Explanation, ExplanationSection } from "@/features/divination/explain"
import type { CastReading } from "@/features/divination/reading"

export const explanationSections = [
  ["primary_meaning", "本卦含义"],
  ["change", "变化"],
  ["suggestions", "行动建议"],
] as const satisfies ReadonlyArray<readonly [ExplanationSection, string]>

export function formatCastText(
  reading: CastReading,
  lines: CoinThrow[],
  question: string,
  supplement: string,
  explanation: Explanation | null,
  followUp: Explanation | null,
) {
  const blocks: string[] = []
  const asked = question.trim()
  if (asked) {
    blocks.push(`主问题\n${asked}`)
  }
  const detail = supplement.trim()
  if (detail) {
    blocks.push(`补充说明\n${detail}`)
  }

  const throws = lines
    .map((line, index) => {
      const coins = line.faces.map((face, faceIndex) => `${faceLabel(face)}·${line.values[faceIndex]}`).join(" ")
      const changing = isChangingLine(line.sum) ? " · 变爻" : ""
      return `${lineTitles[index]} ${coins} · ${line.values.join("+")}=${line.sum} · ${lineName(line.sum)}${changing}`
    })
    .join("\n")
  blocks.push(`本卦 ${reading.primary.fullName}\n卦辞 ${reading.primary.statement}\n${throws}`)

  const notes = reading.changingLines.map((line) => `${line.pos} ${line.text}`)
  if (reading.extra) {
    notes.push(`附文 ${reading.extra.pos} ${reading.extra.text}`)
  }
  if (notes.length > 0) {
    blocks.push(notes.join("\n"))
  }
  blocks.push(
    reading.resulting
      ? `之卦 ${reading.resulting.fullName}\n卦辞 ${reading.resulting.statement}`
      : "没有变爻，不生成之卦。",
  )

  if (explanation && hasExplanationText(explanation)) {
    const sections = explanationBlock(explanation)
    if (sections) {
      blocks.push(`主问题的说明\n${sections}`)
    }
  }
  if (followUp && hasExplanationText(followUp)) {
    const sections = explanationBlock(followUp)
    if (sections) {
      blocks.push(`追问的说明\n${sections}`)
    }
  }

  return blocks.join("\n\n")
}

function explanationBlock(explanation: Explanation) {
  const sections = explanationSections
    .map(([section, label]) => {
      const value =
        section === "primary_meaning"
          ? explanation.primaryMeaning
          : section === "change"
            ? explanation.change
            : explanation.suggestions
      const text = value.trim()
      return text ? `${label}\n${text}` : ""
    })
    .filter(Boolean)
  return sections.join("\n\n")
}
