import { explanationSections } from "@/features/divination/format-cast-text"
import type { Explanation, ExplanationSection } from "@/features/divination/explain"

export function ExplanationReading({
  title,
  explanation,
  settled,
  activeSection,
  notice,
}: {
  title: string
  explanation: Explanation
  settled: boolean
  activeSection: ExplanationSection | null
  notice?: string
}) {
  const text = {
    primary_meaning: explanation.primaryMeaning,
    change: explanation.change,
    suggestions: explanation.suggestions,
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3" role={settled ? "status" : undefined}>
      <h3 className="font-medium">{title}</h3>
      {notice ? <p>{notice}</p> : null}
      {explanationSections.map(([section, label]) => {
        const value = text[section]
        if (!value && activeSection !== section) {
          return null
        }

        return (
          <p key={section}>
            <span className="text-muted-foreground">{label}</span> {value}
            {!settled && activeSection === section ? (
              <span
                aria-hidden="true"
                className="ml-px inline-block h-4 w-px translate-y-0.5 animate-pulse bg-foreground motion-reduce:hidden"
              />
            ) : null}
          </p>
        )
      })}
    </div>
  )
}
