"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, "0"))
const minutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"))
export function TimeSelect({
  id,
  value,
  disabled = false,
  onChange,
}: {
  id: string
  value: string
  disabled?: boolean
  onChange: (value: string) => void
}) {
  const [hour = "", minute = "", second = ""] = value.split(":")

  function update(nextHour: string, nextMinute: string, nextSecond: string) {
    onChange(`${nextHour}:${nextMinute}:${nextSecond}`)
  }

  return (
    <div className="flex w-full items-center gap-1">
      <TimePart
        id={id}
        label="Hour"
        value={hour}
        options={hours}
        disabled={disabled}
        onChange={(next) => update(next, minute || "00", second || "00")}
      />
      <span className="text-muted-foreground" aria-hidden="true">
        :
      </span>
      <TimePart
        label="Minute"
        value={minute}
        options={minutes}
        disabled={disabled}
        onChange={(next) => update(hour || "00", next, second || "00")}
      />
      <span className="text-muted-foreground" aria-hidden="true">
        :
      </span>
      <TimePart
        label="Second"
        value={second}
        options={minutes}
        disabled={disabled}
        onChange={(next) => update(hour || "00", minute || "00", next)}
      />
    </div>
  )
}

function TimePart({
  id,
  label,
  value,
  options,
  disabled = false,
  onChange,
}: {
  id?: string
  label: string
  value: string
  options: string[]
  disabled?: boolean
  onChange: (value: string) => void
}) {
  return (
    <Select
      value={value || null}
      disabled={disabled}
      onValueChange={(next) => {
        if (next) {
          onChange(next)
        }
      }}
    >
      <SelectTrigger id={id} aria-label={label} className="w-auto min-w-0 flex-1 px-1.5 [&_svg]:size-3">
        <SelectValue placeholder="--" />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
