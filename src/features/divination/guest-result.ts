import type { CoinThrow } from "@/features/divination/cast"
import type { Explanation } from "@/features/divination/explain"
import { endOfSiteDay } from "@/lib/datetime"

const storageKey = "divination-guest-result:v1"
const storageEvent = "divination-guest-result"
const textLimit = 1000

export const questionLimit = 50

export interface GuestResult {
  lines: CoinThrow[]
  question: string
  supplement: string
  explanation: Explanation | null
  followUp: Explanation | null
}

interface StoredGuestResult extends GuestResult {
  version: 1
  expiresAt: number
}

export function subscribeGuestResult(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange)
  window.addEventListener(storageEvent, onStoreChange)
  return () => {
    window.removeEventListener("storage", onStoreChange)
    window.removeEventListener(storageEvent, onStoreChange)
  }
}

export function readGuestResultSnapshot() {
  try {
    return localStorage.getItem(storageKey) ?? ""
  } catch {
    return ""
  }
}

export function parseGuestResult(snapshot: string, now = Date.now()): GuestResult | null {
  const stored = parseStored(snapshot, now)
  if (!stored) {
    return null
  }
  return {
    lines: stored.lines,
    question: stored.question,
    supplement: stored.supplement,
    explanation: stored.explanation,
    followUp: stored.followUp,
  }
}

export function guestResultExpiry(snapshot: string, now = Date.now()) {
  return parseStored(snapshot, now)?.expiresAt ?? null
}

export function writeGuestResult(result: GuestResult, now = Date.now()) {
  if (result.lines.length !== 6) {
    return false
  }

  const payload: StoredGuestResult = {
    version: 1,
    expiresAt: endOfSiteDay(now),
    lines: result.lines,
    question: clip(result.question, questionLimit),
    supplement: clip(result.supplement),
    explanation: result.explanation,
    followUp: result.followUp,
  }

  try {
    const next = JSON.stringify(payload)
    if (localStorage.getItem(storageKey) === next) {
      return true
    }
    localStorage.setItem(storageKey, next)
    window.dispatchEvent(new Event(storageEvent))
    return true
  } catch {
    return false
  }
}

export function clearGuestResult() {
  try {
    if (localStorage.getItem(storageKey) === null) {
      return
    }
    localStorage.removeItem(storageKey)
    window.dispatchEvent(new Event(storageEvent))
  } catch {
    // Private mode can reject storage access. The page still works without it.
  }
}

function parseStored(snapshot: string, now: number): StoredGuestResult | null {
  if (!snapshot) {
    return null
  }

  try {
    const parsed = JSON.parse(snapshot) as Partial<StoredGuestResult>
    const lines = readLines(parsed.lines)
    if (parsed.version !== 1 || typeof parsed.expiresAt !== "number" || parsed.expiresAt < now || !lines) {
      return null
    }
    return {
      version: 1,
      expiresAt: parsed.expiresAt,
      lines,
      question: clip(typeof parsed.question === "string" ? parsed.question : "", questionLimit),
      supplement: clip(typeof parsed.supplement === "string" ? parsed.supplement : ""),
      explanation: readExplanation(parsed.explanation),
      followUp: readExplanation(parsed.followUp),
    }
  } catch {
    return null
  }
}

function readLines(value: unknown): CoinThrow[] | null {
  if (!Array.isArray(value) || value.length !== 6) {
    return null
  }
  const lines = value.map(readThrow)
  if (lines.some((line) => line === null)) {
    return null
  }
  return lines as CoinThrow[]
}

function readThrow(value: unknown): CoinThrow | null {
  if (!value || typeof value !== "object") {
    return null
  }
  const item = value as Partial<CoinThrow>
  if (!Array.isArray(item.faces) || !Array.isArray(item.values) || item.faces.length !== 3 || item.values.length !== 3) {
    return null
  }
  if (!item.faces.every(isFace) || !item.values.every(isCoinValue)) {
    return null
  }
  const sum = item.values[0] + item.values[1] + item.values[2]
  if ((sum !== 6 && sum !== 7 && sum !== 8 && sum !== 9) || item.sum !== sum) {
    return null
  }
  const facesMatch = item.faces.every((face, index) => (face === "character" ? 3 : 2) === item.values?.[index])
  if (!facesMatch) {
    return null
  }
  return {
    faces: [item.faces[0], item.faces[1], item.faces[2]],
    values: [item.values[0], item.values[1], item.values[2]],
    sum,
  }
}

function readExplanation(value: unknown): Explanation | null {
  if (!value || typeof value !== "object") {
    return null
  }
  const item = value as Partial<Explanation>
  if (
    typeof item.primaryMeaning !== "string" ||
    typeof item.change !== "string" ||
    typeof item.suggestions !== "string"
  ) {
    return null
  }
  if (!item.primaryMeaning && !item.change && !item.suggestions) {
    return null
  }
  return {
    primaryMeaning: item.primaryMeaning,
    change: item.change,
    suggestions: item.suggestions,
  }
}

function isFace(value: unknown): value is CoinThrow["faces"][number] {
  return value === "character" || value === "back"
}

function isCoinValue(value: unknown): value is CoinThrow["values"][number] {
  return value === 2 || value === 3
}

function clip(value: string, limit = textLimit) {
  return value.slice(0, limit)
}
