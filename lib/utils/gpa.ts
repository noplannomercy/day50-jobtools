export type GradeScale = '4.5' | '4.3'
export type LetterGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D+' | 'D' | 'D-' | 'F'
export type CourseType = 'major' | 'general'

export interface Course {
  id: string
  name: string
  credits: number
  grade: LetterGrade
  type: CourseType
}

export interface GpaResult {
  totalCredits: number
  totalGpa: number
  majorCredits: number
  majorGpa: number
  generalCredits: number
  generalGpa: number
}

/** 4.5 만점 성적 변환표 */
const GRADE_POINTS_45: Record<LetterGrade, number> = {
  'A+': 4.5,
  'A': 4.0,
  'A-': 3.5,
  'B+': 3.5,
  'B': 3.0,
  'B-': 2.5,
  'C+': 2.5,
  'C': 2.0,
  'C-': 1.5,
  'D+': 1.5,
  'D': 1.0,
  'D-': 0.5,
  'F': 0.0,
}

/** 4.3 만점 성적 변환표 */
const GRADE_POINTS_43: Record<LetterGrade, number> = {
  'A+': 4.3,
  'A': 4.0,
  'A-': 3.7,
  'B+': 3.3,
  'B': 3.0,
  'B-': 2.7,
  'C+': 2.3,
  'C': 2.0,
  'C-': 1.7,
  'D+': 1.3,
  'D': 1.0,
  'D-': 0.7,
  'F': 0.0,
}

/** 성적 문자를 숫자 학점으로 변환 */
export function gradeToPoint(grade: LetterGrade, scale: GradeScale): number {
  const table = scale === '4.5' ? GRADE_POINTS_45 : GRADE_POINTS_43
  return table[grade]
}

/** 전체/전공/교양별 평점 계산 */
export function calculateGpa(courses: Course[], scale: GradeScale): GpaResult {
  const empty: GpaResult = {
    totalCredits: 0,
    totalGpa: 0,
    majorCredits: 0,
    majorGpa: 0,
    generalCredits: 0,
    generalGpa: 0,
  }

  if (courses.length === 0) return empty

  let totalWeighted = 0
  let totalCredits = 0
  let majorWeighted = 0
  let majorCredits = 0
  let generalWeighted = 0
  let generalCredits = 0

  for (const course of courses) {
    const point = gradeToPoint(course.grade, scale)
    const weighted = point * course.credits

    totalWeighted += weighted
    totalCredits += course.credits

    if (course.type === 'major') {
      majorWeighted += weighted
      majorCredits += course.credits
    } else {
      generalWeighted += weighted
      generalCredits += course.credits
    }
  }

  return {
    totalCredits,
    totalGpa: totalCredits > 0 ? Math.round((totalWeighted / totalCredits) * 100) / 100 : 0,
    majorCredits,
    majorGpa: majorCredits > 0 ? Math.round((majorWeighted / majorCredits) * 100) / 100 : 0,
    generalCredits,
    generalGpa: generalCredits > 0 ? Math.round((generalWeighted / generalCredits) * 100) / 100 : 0,
  }
}

/**
 * 목표 평점 달성을 위해 남은 학점에서 필요한 평균 평점을 역산.
 * requiredGpa가 만점(scale)을 초과하면 달성 불가능.
 */
export function simulateTargetGpa(
  currentResult: GpaResult,
  targetGpa: number,
  remainingCredits: number,
  scale: GradeScale
): { requiredGpa: number; isPossible: boolean } {
  const maxPoint = scale === '4.5' ? 4.5 : 4.3
  const totalNeeded = targetGpa * (currentResult.totalCredits + remainingCredits)
  const currentWeighted = currentResult.totalGpa * currentResult.totalCredits
  const remainingNeeded = totalNeeded - currentWeighted

  if (remainingCredits <= 0) {
    return {
      requiredGpa: 0,
      isPossible: currentResult.totalGpa >= targetGpa,
    }
  }

  const requiredGpa = Math.round((remainingNeeded / remainingCredits) * 100) / 100

  return {
    requiredGpa,
    isPossible: requiredGpa <= maxPoint && requiredGpa >= 0,
  }
}

/** 성적 선택 목록 (드롭다운용) */
export const LETTER_GRADES: LetterGrade[] = [
  'A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F',
]
