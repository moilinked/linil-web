import type { CastReading } from "@/features/divination/reading"

export function CanonReading({ reading }: { reading: CastReading }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-medium">卦象</h3>
      <p>{reading.rule}</p>
      <p>
        <span className="text-muted-foreground">本卦</span> {reading.primary.fullName}
      </p>
      <p>
        <span className="text-muted-foreground">卦辞</span> {reading.primary.statement}
      </p>
      {reading.changingLines.map((line) => (
        <p key={line.pos}>
          <span className="text-muted-foreground">{line.pos}</span> {line.text}
        </p>
      ))}
      {reading.extra ? (
        <p>
          <span className="text-muted-foreground">附文 {reading.extra.pos}</span> {reading.extra.text}
        </p>
      ) : null}
      {reading.resulting ? (
        <>
          <p>
            <span className="text-muted-foreground">之卦</span> {reading.resulting.fullName}
          </p>
          <p>
            <span className="text-muted-foreground">卦辞</span> {reading.resulting.statement}
          </p>
        </>
      ) : (
        <p>没有变爻，不生成之卦。</p>
      )}
    </div>
  )
}
