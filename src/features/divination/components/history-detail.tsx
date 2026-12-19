"use client"

import { Button } from "@/components/ui/button"
import { isChangingLine, isYangLine, lineName, lineTitles, type CoinThrow } from "@/features/divination/cast"
import { throwsFromSums, type DivinationHistoryItem } from "@/features/divination/history"
import { readCast } from "@/features/divination/reading"
import { formatDateTime } from "@/lib/datetime"

function YaoMark({ sum }: { sum: CoinThrow["sum"] }) {
  if (isYangLine(sum)) {
    return <span aria-hidden="true" className="h-1.5 w-16 rounded-full bg-foreground" />
  }

  return (
    <span aria-hidden="true" className="flex w-16 justify-between">
      <span className="h-1.5 w-6 rounded-full bg-foreground" />
      <span className="h-1.5 w-6 rounded-full bg-foreground" />
    </span>
  )
}

export function HistoryDetail({
  item,
  deleting,
  error,
  onDelete,
}: {
  item: DivinationHistoryItem
  deleting: boolean
  error: string
  onDelete: () => void
}) {
  const reading = readCast(throwsFromSums(item.lines))
  const title = item.fullName || item.name || "未名卦"
  const when = formatDateTime(item.createdAt)

  return (
    <div className="flex flex-col gap-2 leading-7">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-medium">{title}</h2>
        <Button type="button" variant="destructive" size="sm" disabled={deleting} onClick={onDelete}>
          删除
        </Button>
      </div>
      {error ? (
        <p className="text-sm" role="alert">
          {error}
        </p>
      ) : null}
      {when ? (
        <p className="text-muted-foreground">
          <time dateTime={item.createdAt}>{when}</time>
        </p>
      ) : null}
      {item.statement ? (
        <p>
          <span className="text-muted-foreground">卦辞</span> {item.statement}
        </p>
      ) : null}
      <ol className="flex flex-col-reverse gap-1">
        {item.lines.map((sum, index) => (
          <li key={lineTitles[index]} className="flex items-center justify-between gap-3">
            <span>
              <span className="text-muted-foreground">{lineTitles[index]}</span> {lineName(sum)}
              {isChangingLine(sum) ? " · 变爻" : ""}
            </span>
            <YaoMark sum={sum} />
          </li>
        ))}
      </ol>
      {reading?.changingLines.map((line) => (
        <p key={line.pos}>
          <span className="text-muted-foreground">{line.pos}</span> {line.text}
        </p>
      ))}
      {reading?.extra ? (
        <p>
          <span className="text-muted-foreground">附文 {reading.extra.pos}</span> {reading.extra.text}
        </p>
      ) : null}
      {reading?.resulting ? (
        <p>
          <span className="text-muted-foreground">之卦</span> {reading.resulting.fullName}
          <span className="text-muted-foreground"> 卦辞</span> {reading.resulting.statement}
        </p>
      ) : reading ? (
        <p>没有变爻，不生成之卦。</p>
      ) : null}
      {item.question ? (
        <p>
          <span className="text-muted-foreground">主问题</span> {item.question}
        </p>
      ) : null}
      {item.supplement ? (
        <p>
          <span className="text-muted-foreground">追问</span> {item.supplement}
        </p>
      ) : null}
      {item.analysis ? (
        <p className="whitespace-pre-wrap">
          <span className="text-muted-foreground">AI 分析</span>
          {"\n"}
          {item.analysis}
        </p>
      ) : (
        <p className="text-muted-foreground">-</p>
      )}
    </div>
  )
}
