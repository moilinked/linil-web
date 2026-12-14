export type CoinFace = "character" | "back"

export interface CoinThrow {
  faces: [CoinFace, CoinFace, CoinFace]
  values: [2 | 3, 2 | 3, 2 | 3]
  sum: 6 | 7 | 8 | 9
}

const lineNames = {
  6: "老阴",
  7: "少阳",
  8: "少阴",
  9: "老阳",
} as const

export function lineName(sum: CoinThrow["sum"]) {
  return lineNames[sum]
}

export const lineTitles = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"] as const

export function faceLabel(face: CoinFace) {
  return face === "character" ? "字" : "背"
}

export function isChangingLine(sum: CoinThrow["sum"]) {
  return sum === 6 || sum === 9
}

export function isYangLine(sum: CoinThrow["sum"]) {
  return sum === 7 || sum === 9
}

export function changedLine(sum: CoinThrow["sum"]): 7 | 8 {
  if (sum === 6) {
    return 7
  }

  if (sum === 9) {
    return 8
  }

  return sum === 7 ? 7 : 8
}

export function describeThrow(result: CoinThrow) {
  return `${result.faces.map(faceLabel).join(" ")} · ${result.values.join(" + ")} = ${result.sum} · ${lineName(result.sum)}`
}

export function nextCoinRotation(current: number, face: CoinFace, animate: boolean) {
  const target = face === "character" ? 0 : 180
  const currentMod = ((current % 360) + 360) % 360
  const turn = (target - currentMod + 360) % 360

  return current + (animate ? 720 + turn : turn)
}

export function castThreeCoins(): CoinThrow {
  const bytes = new Uint8Array(1)
  crypto.getRandomValues(bytes)
  const bits = bytes[0] ?? 0
  const faces = [0, 1, 2].map((index) => (((bits >> index) & 1) === 1 ? "character" : "back")) as CoinThrow["faces"]
  const values = faces.map((face) => (face === "character" ? 3 : 2)) as CoinThrow["values"]
  const sum = (values[0] + values[1] + values[2]) as CoinThrow["sum"]

  return { faces, values, sum }
}
