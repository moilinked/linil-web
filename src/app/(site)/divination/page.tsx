import type { Metadata } from "next"

import { getTurnstileSiteKey } from "@/config/turnstile"
import { CoinCast } from "@/features/divination/components/coin-cast"

export const metadata: Metadata = {
  title: "Divination",
  description: "Cast three coins and read the line.",
}

export default function DivinationPage() {
  return <CoinCast siteKey={getTurnstileSiteKey()} />
}
