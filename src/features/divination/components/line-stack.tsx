import { changedLine, describeThrow, isChangingLine, isYangLine, lineTitles, type CoinThrow } from "@/features/divination/cast"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export function HexagramStack({
  title,
  lines,
  className,
}: {
  title: string
  lines: CoinThrow[]
  className?: string
}) {
  return <LineStack title={title} lines={lines} className={className} />
}

export function ResultingStack({
  title,
  lines,
  className,
}: {
  title: string
  lines: CoinThrow[]
  className?: string
}) {
  return <LineStack title={title} lines={lines} resulting className={className} />
}

function LineStack({
  title,
  lines,
  resulting = false,
  className,
}: {
  title: string
  lines: CoinThrow[]
  resulting?: boolean
  className?: string
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      <ol className="flex flex-col-reverse gap-2">
        {lineTitles.map((label, index) => {
          const line = lines[index]
          const sum = line ? (resulting ? changedLine(line.sum) : line.sum) : null

          return (
            <li
              key={label}
              className="flex min-h-14 flex-col justify-center gap-1 rounded-2xl border border-border px-3 py-2"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{label}</p>
                {sum ? <YaoMark sum={sum} /> : <span className="text-xs text-muted-foreground">未掷</span>}
              </div>
              {line ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 text-sm text-muted-foreground">
                    {resulting ? (isYangLine(changedLine(line.sum)) ? "阳" : "阴") : describeThrow(line)}
                  </p>
                  {!resulting && isChangingLine(line.sum) ? <ChangingMark /> : null}
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function ChangingMark() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label="变爻"
            className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        }
      >
        <span aria-hidden="true" className="size-2 rounded-full border border-current" />
      </TooltipTrigger>
      <TooltipContent>变爻</TooltipContent>
    </Tooltip>
  )
}

function YaoMark({ sum }: { sum: CoinThrow["sum"] | 7 | 8 }) {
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
