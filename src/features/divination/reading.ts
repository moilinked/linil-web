import { changedLine, isChangingLine, type CoinThrow } from "@/features/divination/cast"
import { readHexagram } from "@/features/divination/hexagrams"
import { lineStatements, type LineStatement } from "@/features/divination/line-statements"

export const readingRule =
  "静卦只列出本卦卦辞，不生成之卦。出现变爻时并列本卦卦辞、每一条变爻爻辞和之卦卦辞。多爻同变时这些材料一起呈现，不按某一家的取舍删减，也不把任何一家当成唯一读法。"

const linesByName = new Map(lineStatements.map((entry) => [entry.name, entry]))

export interface HexagramText {
  name: string
  fullName: string
  upper: string
  lower: string
  upperImage: string
  lowerImage: string
  statement: string
}

export interface CastReading {
  rule: string
  primary: HexagramText
  changingLines: LineStatement[]
  extra: LineStatement | null
  resulting: HexagramText | null
}

export function readCast(lines: CoinThrow[]): CastReading | null {
  if (lines.length !== 6) {
    return null
  }

  const primary = readHexagram(lines)
  const entry = primary ? linesByName.get(primary.name) : undefined
  if (!primary || !entry) {
    return null
  }

  const changingLines = lines.flatMap((line, index) => {
    if (!isChangingLine(line.sum)) {
      return []
    }
    const statement = entry.lines[index]
    return statement ? [statement] : []
  })

  if (changingLines.length === 0) {
    return {
      rule: readingRule,
      primary,
      changingLines: [],
      extra: null,
      resulting: null,
    }
  }

  const moved = lines.map((line) => ({ ...line, sum: changedLine(line.sum) }))
  const resulting = readHexagram(moved)
  if (!resulting || changingLines.length !== lines.filter((line) => isChangingLine(line.sum)).length) {
    return null
  }

  return {
    rule: readingRule,
    primary,
    changingLines,
    extra: changingLines.length === 6 ? entry.extra : null,
    resulting,
  }
}
