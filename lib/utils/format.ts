function toDate(d: Date | string): Date {
  return typeof d === 'string' ? new Date(d) : d
}

function pad(n: number): string {
  return n.toString().padStart(2, '0')
}

export function formatKRW(amount: number): string {
  return amount.toLocaleString('ko-KR') + '원'
}

export function formatPercent(value: number, digits: number = 2): string {
  return value.toFixed(digits) + '%'
}

export function formatDate(date: Date | string): string {
  const d = toDate(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function formatDateKR(date: Date | string): string {
  const d = toDate(date)
  return `${d.getFullYear()}년 ${pad(d.getMonth() + 1)}월 ${pad(d.getDate())}일`
}

export function getDaysBetween(start: Date | string, end: Date | string): number {
  const s = toDate(start)
  const e = toDate(end)
  const startUTC = Date.UTC(s.getFullYear(), s.getMonth(), s.getDate())
  const endUTC = Date.UTC(e.getFullYear(), e.getMonth(), e.getDate())
  return Math.abs(Math.round((endUTC - startUTC) / (1000 * 60 * 60 * 24)))
}

export function getYearsMonthsDays(
  start: Date | string,
  end: Date | string
): { years: number; months: number; days: number } {
  let s = toDate(start)
  let e = toDate(end)

  if (s > e) {
    const tmp = s
    s = e
    e = tmp
  }

  let years = e.getFullYear() - s.getFullYear()
  let months = e.getMonth() - s.getMonth()
  let days = e.getDate() - s.getDate()

  if (days < 0) {
    months--
    const prevMonth = new Date(e.getFullYear(), e.getMonth(), 0)
    days += prevMonth.getDate()
  }

  if (months < 0) {
    years--
    months += 12
  }

  return { years, months, days }
}
