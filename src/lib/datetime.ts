import { Temporal as TemporalPolyfill } from "temporal-polyfill"

const siteTimeZone = "Asia/Shanghai"
const plainDatePattern = /^(\d{4})-(\d{2})-(\d{2})$/

type TemporalApi = typeof TemporalPolyfill

function temporalApi(): TemporalApi {
  const native = (globalThis as { Temporal?: TemporalApi }).Temporal
  return native ?? TemporalPolyfill
}

function pad(value: number) {
  return String(value).padStart(2, "0")
}

function plainDateFromValue(value: string | number | Date, api: TemporalApi) {
  if (typeof value === "string" && plainDatePattern.test(value)) {
    return api.PlainDate.from(value)
  }

  const epoch = value instanceof Date ? value.getTime() : typeof value === "number" ? value : Date.parse(value)
  if (!Number.isFinite(epoch)) {
    return null
  }

  return api.Instant.fromEpochMilliseconds(epoch).toZonedDateTimeISO(siteTimeZone).toPlainDate()
}

export function formatDate(value?: string | number | Date | null) {
  if (!value) {
    return ""
  }

  try {
    const plain = plainDateFromValue(value, temporalApi())
    if (!plain) {
      return ""
    }

    return `${plain.year}/${pad(plain.month)}/${pad(plain.day)}`
  } catch {
    return ""
  }
}
