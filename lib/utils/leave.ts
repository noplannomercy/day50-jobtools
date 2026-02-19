/**
 * 연차/근속연수 계산 유틸리티
 *
 * 근로기준법 제60조에 따른 법정 연차 계산 및 연차수당 산정.
 */

export interface LeaveCalculation {
  yearsOfService: number
  monthsOfService: number
  daysOfService: number
  totalDays: number
  annualLeave: number
  remainingLeave: number
  leaveAllowance: number
}

/**
 * 두 날짜 사이의 전체 개월 수를 계산한다.
 * 입사일로부터 만 몇 개월이 경과했는지 판단하는 데 사용.
 */
function getFullMonths(start: Date, end: Date): number {
  const years = end.getFullYear() - start.getFullYear()
  const months = end.getMonth() - start.getMonth()
  const dayDiff = end.getDate() - start.getDate()

  let total = years * 12 + months
  if (dayDiff < 0) total--

  return Math.max(0, total)
}

/**
 * 두 날짜 사이의 일수 차이 (UTC 기준)
 */
function daysBetween(start: Date, end: Date): number {
  const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())
  const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate())
  return Math.max(0, Math.round((endUTC - startUTC) / (1000 * 60 * 60 * 24)))
}

/**
 * 년/월/일 분해 (입사일 기준 근속 기간)
 */
function decompose(start: Date, end: Date): { years: number; months: number; days: number } {
  let s = new Date(start)
  let e = new Date(end)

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

/**
 * 입사일 기준 법정 연차 일수를 계산한다.
 *
 * 근로기준법 제60조:
 * - 1년 미만 근로자: 1개월 개근 시 1일, 최대 11일
 * - 1년 이상 ~ 3년 미만: 15일
 * - 3년 이상: 15일 + floor((근속연수 - 1) / 2) 추가, 최대 25일
 *
 * @param joinDate - 입사일
 * @param today - 기준일 (보통 오늘)
 * @returns 법정 연차 일수
 */
export function getLegalAnnualLeave(joinDate: Date, today: Date): number {
  const fullMonths = getFullMonths(joinDate, today)

  if (fullMonths < 12) {
    // 1년 미만: 만근 개월 수만큼 (최대 11일)
    return Math.min(fullMonths, 11)
  }

  const fullYears = Math.floor(fullMonths / 12)

  if (fullYears < 3) {
    return 15
  }

  // 3년 이상: 15일 + 2년마다 1일 추가
  const extraDays = Math.floor((fullYears - 1) / 2)
  return Math.min(15 + extraDays, 25)
}

/**
 * 연차 계산 상세 결과를 반환한다.
 *
 * @param joinDate - 입사일
 * @param today - 기준일
 * @param usedLeave - 사용한 연차 일수
 * @param dailyWage - 통상일급 (연차수당 계산용, 0이면 수당 미계산)
 * @returns 근속 기간, 법정 연차, 잔여 연차, 연차수당
 */
export function calculateLeave(
  joinDate: Date,
  today: Date,
  usedLeave: number,
  dailyWage: number
): LeaveCalculation {
  const { years, months, days } = decompose(joinDate, today)
  const totalDays = daysBetween(joinDate, today)
  const annualLeave = getLegalAnnualLeave(joinDate, today)
  const remainingLeave = Math.max(0, annualLeave - usedLeave)
  const leaveAllowance = dailyWage > 0 ? remainingLeave * dailyWage : 0

  return {
    yearsOfService: years,
    monthsOfService: months,
    daysOfService: days,
    totalDays,
    annualLeave,
    remainingLeave,
    leaveAllowance: Math.round(leaveAllowance),
  }
}
