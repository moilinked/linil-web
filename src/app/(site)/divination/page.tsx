import type { Metadata } from "next"

import { ContentPlaceholder } from "@/components/content/content-placeholder"

export const metadata: Metadata = {
  title: "Divination",
  description: "One hexagram a day",
}

export default function DivinationPage() {
  return (
    <ContentPlaceholder
      eyebrow="Divination"
      title="Coming soon"
      description="Content coming soon."
    />
  )
}
