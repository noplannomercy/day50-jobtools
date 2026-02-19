'use client'

import { useState, useEffect, useMemo } from 'react'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { addRecentTool, addHistory } from '@/lib/storage'
import {
  calculateGpa,
  simulateTargetGpa,
  gradeToPoint,
  LETTER_GRADES,
  type Course,
  type GradeScale,
  type LetterGrade,
  type CourseType,
  type GpaResult,
} from '@/lib/utils/gpa'
import { Plus, Trash2, Target } from 'lucide-react'

const TOOL_ID = 'gpa-calculator'

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

function createEmptyCourse(type: CourseType): Course {
  return {
    id: generateId(),
    name: '',
    credits: 3,
    grade: 'A' as LetterGrade,
    type,
  }
}

function formatGpa(gpa: number, scale: GradeScale): string {
  return `${gpa.toFixed(2)} / ${scale}`
}

function formatShareText(result: GpaResult, scale: GradeScale, semesterLabel: string): string {
  const lines = [
    `[학점계산기 결과]`,
    semesterLabel ? `학기: ${semesterLabel}` : '',
    `만점 기준: ${scale}`,
    ``,
    `전체 평점: ${result.totalGpa.toFixed(2)} / ${scale} (${result.totalCredits}학점)`,
    `전공 평점: ${result.majorGpa.toFixed(2)} / ${scale} (${result.majorCredits}학점)`,
    `교양 평점: ${result.generalGpa.toFixed(2)} / ${scale} (${result.generalCredits}학점)`,
  ]
  return lines.filter(Boolean).join('\n')
}

export default function GpaCalculatorPage() {
  const [scale, setScale] = useState<GradeScale>('4.5')
  const [semesterLabel, setSemesterLabel] = useState('')
  const [courses, setCourses] = useState<Course[]>([
    createEmptyCourse('major'),
  ])
  const [targetGpa, setTargetGpa] = useState('')
  const [remainingCredits, setRemainingCredits] = useState('')
  const [simulation, setSimulation] = useState<{
    requiredGpa: number
    isPossible: boolean
  } | null>(null)
  const [activeTab, setActiveTab] = useState<'major' | 'general'>('major')

  useEffect(() => {
    addRecentTool(TOOL_ID)
  }, [])

  /** 과목 목록/만점 기준이 변경될 때마다 실시간으로 평점 재계산 */
  const result = useMemo(() => {
    const validCourses = courses.filter((c) => c.name.trim() !== '')
    if (validCourses.length === 0) return null
    return calculateGpa(validCourses, scale)
  }, [courses, scale])

  const addCourse = (type: CourseType) => {
    setCourses((prev) => [...prev, createEmptyCourse(type)])
  }

  const removeCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id))
  }

  const updateCourse = (id: string, field: keyof Course, value: string | number) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    )
  }

  const handleCalculate = () => {
    if (!result || result.totalCredits <= 0) return
    addHistory(
      TOOL_ID,
      {
        courseCount: courses.filter((c) => c.name.trim() !== '').length,
        scale,
        semesterLabel,
      },
      {
        totalGpa: result.totalGpa,
        majorGpa: result.majorGpa,
        generalGpa: result.generalGpa,
        totalCredits: result.totalCredits,
      }
    )
  }

  const handleSimulate = () => {
    if (!result) return
    const target = parseFloat(targetGpa)
    const remaining = parseInt(remainingCredits, 10)
    if (isNaN(target) || isNaN(remaining) || remaining <= 0) return

    const sim = simulateTargetGpa(result, target, remaining, scale)
    setSimulation(sim)
  }

  const majorCourses = courses.filter((c) => c.type === 'major')
  const generalCourses = courses.filter((c) => c.type === 'general')

  const shareText = result ? formatShareText(result, scale, semesterLabel) : undefined

  return (
    <ToolLayout title="학점계산기" toolId={TOOL_ID} shareText={shareText}>
      {/* 설정 영역 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">학점 설정</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">만점 기준</label>
              <Select value={scale} onValueChange={(v) => setScale(v as GradeScale)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="4.5">4.5 만점</SelectItem>
                  <SelectItem value="4.3">4.3 만점</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="semester-label" className="block text-sm font-medium mb-1">
                학기 (선택)
              </label>
              <Input
                id="semester-label"
                placeholder="예: 2024-1학기"
                value={semesterLabel}
                onChange={(e) => setSemesterLabel(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 과목 입력 영역 */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-lg">과목 입력</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'major' | 'general')}>
            <TabsList className="w-full">
              <TabsTrigger value="major" className="flex-1">
                전공 ({majorCourses.length})
              </TabsTrigger>
              <TabsTrigger value="general" className="flex-1">
                교양 ({generalCourses.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="major">
              <CourseTable
                courses={majorCourses}
                scale={scale}
                onUpdate={updateCourse}
                onRemove={removeCourse}
              />
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full"
                onClick={() => addCourse('major')}
              >
                <Plus className="mr-2 h-4 w-4" />
                전공 과목 추가
              </Button>
            </TabsContent>

            <TabsContent value="general">
              <CourseTable
                courses={generalCourses}
                scale={scale}
                onUpdate={updateCourse}
                onRemove={removeCourse}
              />
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full"
                onClick={() => addCourse('general')}
              >
                <Plus className="mr-2 h-4 w-4" />
                교양 과목 추가
              </Button>
            </TabsContent>
          </Tabs>

          <Button onClick={handleCalculate} className="w-full mt-4">
            계산하기
          </Button>
        </CardContent>
      </Card>

      {/* 결과 영역 */}
      {result && result.totalCredits > 0 && (
        <div className="mt-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">평점 결과</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-lg bg-primary/10 p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">전체 평점</p>
                  <p className="text-2xl font-bold text-primary">
                    {formatGpa(result.totalGpa, scale)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {result.totalCredits}학점
                  </p>
                </div>
                <div className="rounded-lg bg-muted p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">전공 평점</p>
                  <p className="text-xl font-bold">
                    {result.majorCredits > 0
                      ? formatGpa(result.majorGpa, scale)
                      : '-'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {result.majorCredits}학점
                  </p>
                </div>
                <div className="rounded-lg bg-muted p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">교양 평점</p>
                  <p className="text-xl font-bold">
                    {result.generalCredits > 0
                      ? formatGpa(result.generalGpa, scale)
                      : '-'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {result.generalCredits}학점
                  </p>
                </div>
              </div>

              {/* 과목별 상세 */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="pb-2 pr-4 font-medium">과목명</th>
                      <th className="pb-2 pr-4 font-medium">구분</th>
                      <th className="pb-2 pr-4 font-medium">학점</th>
                      <th className="pb-2 pr-4 font-medium">성적</th>
                      <th className="pb-2 font-medium">환산점수</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses
                      .filter((c) => c.name.trim() !== '')
                      .map((course) => (
                        <tr key={course.id} className="border-b">
                          <td className="py-2 pr-4">{course.name}</td>
                          <td className="py-2 pr-4">
                            <Badge variant="secondary">
                              {course.type === 'major' ? '전공' : '교양'}
                            </Badge>
                          </td>
                          <td className="py-2 pr-4">{course.credits}</td>
                          <td className="py-2 pr-4">{course.grade}</td>
                          <td className="py-2">
                            {gradeToPoint(course.grade, scale).toFixed(1)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* 목표 평점 시뮬레이션 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="h-5 w-5" />
                목표 평점 시뮬레이션
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="target-gpa" className="block text-sm font-medium mb-1">
                    목표 평점
                  </label>
                  <Input
                    id="target-gpa"
                    type="number"
                    step="0.01"
                    min="0"
                    max={scale}
                    placeholder={`예: 3.50 (${scale} 만점)`}
                    value={targetGpa}
                    onChange={(e) => setTargetGpa(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="remaining-credits" className="block text-sm font-medium mb-1">
                    남은 이수 학점
                  </label>
                  <Input
                    id="remaining-credits"
                    type="number"
                    min="1"
                    placeholder="예: 30"
                    value={remainingCredits}
                    onChange={(e) => setRemainingCredits(e.target.value)}
                  />
                </div>
              </div>
              <Button variant="outline" onClick={handleSimulate} className="w-full">
                시뮬레이션 실행
              </Button>

              {simulation && (
                <div
                  className={`rounded-lg p-4 text-center ${
                    simulation.isPossible
                      ? 'bg-green-50 dark:bg-green-950/30'
                      : 'bg-red-50 dark:bg-red-950/30'
                  }`}
                >
                  {simulation.isPossible ? (
                    <>
                      <p className="text-sm text-muted-foreground mb-1">
                        남은 {remainingCredits}학점에서 필요한 평균 평점
                      </p>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {simulation.requiredGpa.toFixed(2)} / {scale}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        목표 평점 달성이 가능합니다
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground mb-1">
                        필요 평점: {simulation.requiredGpa.toFixed(2)}
                      </p>
                      <p className="text-lg font-bold text-red-600 dark:text-red-400">
                        만점({scale})을 초과하여 달성이 불가능합니다
                      </p>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            * 성적 환산 기준은 학교마다 다를 수 있습니다. 참고용으로 활용해 주세요.
          </p>
        </div>
      )}
    </ToolLayout>
  )
}

/** 과목 입력 테이블 */
function CourseTable({
  courses,
  scale,
  onUpdate,
  onRemove,
}: {
  courses: Course[]
  scale: GradeScale
  onUpdate: (id: string, field: keyof Course, value: string | number) => void
  onRemove: (id: string) => void
}) {
  if (courses.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        과목이 없습니다. 아래 버튼을 눌러 추가하세요.
      </p>
    )
  }

  return (
    <div className="space-y-3 mt-3">
      {courses.map((course) => (
        <div
          key={course.id}
          className="flex flex-col sm:flex-row items-start sm:items-center gap-2 rounded-lg border p-3"
        >
          <Input
            placeholder="과목명"
            value={course.name}
            onChange={(e) => onUpdate(course.id, 'name', e.target.value)}
            className="flex-1 min-w-0"
          />
          <Select
            value={course.credits.toString()}
            onValueChange={(v) => onUpdate(course.id, 'credits', parseInt(v, 10))}
          >
            <SelectTrigger className="w-20 shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1학점</SelectItem>
              <SelectItem value="2">2학점</SelectItem>
              <SelectItem value="3">3학점</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={course.grade}
            onValueChange={(v) => onUpdate(course.id, 'grade', v)}
          >
            <SelectTrigger className="w-24 shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LETTER_GRADES.map((g) => (
                <SelectItem key={g} value={g}>
                  {g} ({gradeToPoint(g, scale).toFixed(1)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => onRemove(course.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </div>
  )
}
