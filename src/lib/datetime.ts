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

export function formatDateTime(value?: string | number | Date | null) {
  if (!value) {
    return ""
  }

  try {
    const epoch = value instanceof Date ? value.getTime() : typeof value === "number" ? value : Date.parse(value)
    if (!Number.isFinite(epoch)) {
      return ""
    }

    const zoned = temporalApi().Instant.fromEpochMilliseconds(epoch).toZonedDateTimeISO(siteTimeZone)
    return `${zoned.year}/${pad(zoned.month)}/${pad(zoned.day)} ${pad(zoned.hour)}:${pad(zoned.minute)}`
  } catch {
    return ""
  }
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

export function isPublishedWithinDays(value?: string | number | Date | null, days = 7) {
  if (!value || days < 0) {
    return false
  }

  try {
    const api = temporalApi()
    const published = plainDateFromValue(value, api)
    if (!published) {
      return false
    }

    const today = api.Now.zonedDateTimeISO(siteTimeZone).toPlainDate()
    const elapsed = today.since(published, { largestUnit: "day" })
    return elapsed.days >= 0 && elapsed.days <= days
  } catch {
    return false
  }
}

export function endOfSiteDay(epoch = Date.now()) {
  const api = temporalApi()
  const zoned = api.Instant.fromEpochMilliseconds(epoch).toZonedDateTimeISO(siteTimeZone)
  const end = zoned
    .toPlainDate()
    .toPlainDateTime(api.PlainTime.from({ hour: 23, minute: 59, second: 59 }))
    .toZonedDateTime(siteTimeZone)
  return end.add({ seconds: 1 }).epochMilliseconds - 1
}
