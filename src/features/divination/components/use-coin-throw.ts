"use client"

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react"

import { castThreeCoins, nextCoinRotation, type CoinThrow } from "@/features/divination/cast"
import { castLength, type CastDraft } from "@/features/divination/cast-draft"

const spinMs = 800
const holdMs = 400
const staggerMs = [0, 40, 80]

export function useCoinThrow(
  lines: CoinThrow[],
  setCast: Dispatch<SetStateAction<CastDraft>>,
  mountedRef: { current: boolean },
) {
  const [rotations, setRotations] = useState([0, 0, 0])
  const [mode, setMode] = useState<"manual" | "auto" | null>(null)
  const [spinning, setSpinning] = useState(false)
  const rotationsRef = useRef([0, 0, 0])
  const busyRef = useRef(false)
  const timerRef = useRef<number | null>(null)
  const autoRunning = mode === "auto" && lines.length < castLength

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  function showLastFaces(thrown: CoinThrow[]) {
    const faces = thrown[thrown.length - 1]?.faces ?? []
    const restored = faces.map((face) => (face === "character" ? 0 : 180))
    rotationsRef.current = restored
    setRotations(restored)
    setMode("manual")
  }

  const resetBoard = useCallback(() => {
    setRotations([0, 0, 0])
    rotationsRef.current = [0, 0, 0]
    setMode(null)
  }, [])

  function clearMode() {
    setMode(null)
  }

  function canRestart() {
    return !(busyRef.current || autoRunning || spinning || lines.length < castLength)
  }

  function wait(ms: number) {
    return new Promise<void>((resolve) => {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        resolve()
      }, ms)
    })
  }

  async function playThrow(next: CoinThrow) {
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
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

    setCast((current) => ({ ...current, lines: [...current.lines, next] }))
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
  }

  return {
    rotations,
    mode,
    spinning,
    showLastFaces,
    resetBoard,
    clearMode,
    canRestart,
    throwManually,
    throwAutomatically,
    staggerMs,
  }
}
