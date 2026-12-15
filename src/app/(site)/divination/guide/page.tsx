import type { Metadata } from "next"

import { MethodGuide } from "@/features/divination/components/method-guide"

export const metadata: Metadata = {
  title: "起卦说明",
  description: "从三枚铜钱的排列，说明八卦、上下卦和六十四卦是怎样组成的。",
}

export default function DivinationGuidePage() {
  return <MethodGuide />
}
