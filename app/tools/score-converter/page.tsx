'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Languages, ArrowRightLeft, CheckCircle, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { addRecentTool } from '@/lib/storage/settings'
import { addHistory } from '@/lib/storage/history'
import {
  convertScore,
  isValidScore,
  SCORE_RANGES,
  CORPORATE_CUTOFFS,
  type TestType,
  type ScoreConversion,
} from '@/lib/utils/score'

const TEST_LABELS: Record<TestType, string> = {
  TOEIC: 'TOEIC',
  TOEFL: 'TOEFL iBT',
  IELTS: 'IELTS',
  TEPS: 'TEPS',
}

const GRADE_STYLES: Record<string, string> = {
  '상': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  '중': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  '하': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

export default function ScoreConverterPage() {
  const [testType, setTestType] = useState<TestType>('TOEIC')
  const [scoreInput, setScoreInput] = useState('')
  const [result, setResult] = useState<ScoreConversion | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    addRecentTool('score-converter')
  }, [])

  const handleConvert = useCallback(() => {
    const score = parseFloat(scoreInput)

    if (isNaN(score)) {
      setError('유효한 점수를 입력해주세요.')
      setResult(null)
      return
    }

    if (!isValidScore(testType, score)) {
      const range = SCORE_RANGES[testType]
      setError(`${TEST_LABELS[testType]} 점수는 ${range.min}~${range.max} 범위여야 합니다.`)
      setResult(null)
      return
    }

    setError(null)
    const conversion = convertScore(testType, score)
    setResult(conversion)

    addHistory(
      'score-converter',
      { testType, score },
      {
        TOEIC: conversion.TOEIC,
        TOEFL: conversion.TOEFL,
        IELTS: conversion.IELTS,
        TEPS: conversion.TEPS,
        grade: conversion.grade,
      }
    )
  }, [testType, scoreInput])

  const shareText = useMemo(() => {
    if (!result) return undefined
    return [
      `[어학점수 변환 결과]`,
      `입력: ${TEST_LABELS[testType]} ${scoreInput}점`,
      `TOEIC: ${result.TOEIC}`,
      `TOEFL iBT: ${result.TOEFL}`,
      `IELTS: ${result.IELTS}`,
      `TEPS: ${result.TEPS}`,
      `등급: ${result.grade}`,
    ].join('\n')
  }, [result, testType, scoreInput])

  const handleReset = useCallback(() => {
    setTestType('TOEIC')
    setScoreInput('')
    setResult(null)
    setError(null)
  }, [])

  return (
    <ToolLayout
      toolId="score-converter"
      title="어학점수 변환기"
      shareText={shareText}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: '#8B5CF620', color: '#8B5CF6' }}
          >
            <Languages className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">어학점수 변환기</h1>
            <p className="text-sm text-muted-foreground">
              TOEIC, TOEFL, IELTS, TEPS 점수 상호 변환 및 기업 커트라인 비교
            </p>
          </div>
        </div>

        {/* Input section */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium">시험 종류</label>
                <Select
                  value={testType}
                  onValueChange={(v) => {
                    setTestType(v as TestType)
                    setResult(null)
                    setError(null)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="시험 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(TEST_LABELS) as TestType[]).map((t) => (
                      <SelectItem key={t} value={t}>
                        {TEST_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium">
                  점수
                  <span className="ml-1 text-xs text-muted-foreground">
                    ({SCORE_RANGES[testType].min}~{SCORE_RANGES[testType].max})
                  </span>
                </label>
                <Input
                  type="number"
                  min={SCORE_RANGES[testType].min}
                  max={SCORE_RANGES[testType].max}
                  step={SCORE_RANGES[testType].step}
                  placeholder={`${SCORE_RANGES[testType].min}~${SCORE_RANGES[testType].max}`}
                  value={scoreInput}
                  onChange={(e) => {
                    setScoreInput(e.target.value)
                    setError(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConvert()
                  }}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleConvert}>
                  <ArrowRightLeft className="mr-2 h-4 w-4" />
                  변환
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  초기화
                </Button>
              </div>
            </div>
            {error && (
              <p className="mt-3 text-sm text-destructive">{error}</p>
            )}
          </CardContent>
        </Card>

        {/* Conversion results */}
        {result && (
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">환산 결과</h2>
              <Badge className={GRADE_STYLES[result.grade]}>
                {result.grade}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(Object.keys(TEST_LABELS) as TestType[]).map((t) => (
                <Card
                  key={t}
                  className={t === testType ? 'border-primary' : ''}
                >
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground mb-1">
                      {TEST_LABELS[t]}
                      {t === testType && (
                        <span className="ml-1 text-primary">(입력)</span>
                      )}
                    </p>
                    <p className="text-2xl font-bold tabular-nums">
                      {result[t]}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Corporate cutoffs comparison */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">기업 커트라인 비교</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 pr-4 font-medium">기업</th>
                        <th className="text-right py-2 px-3 font-medium">TOEIC</th>
                        <th className="text-right py-2 px-3 font-medium">TOEFL</th>
                        <th className="text-right py-2 px-3 font-medium">IELTS</th>
                        <th className="text-right py-2 px-3 font-medium">TEPS</th>
                        <th className="text-center py-2 pl-3 font-medium">충족</th>
                      </tr>
                    </thead>
                    <tbody>
                      {CORPORATE_CUTOFFS.map((cutoff) => {
                        const passes = result.TOEIC >= cutoff.TOEIC
                        return (
                          <tr key={cutoff.company} className="border-b last:border-b-0">
                            <td className="py-2.5 pr-4 font-medium whitespace-nowrap">
                              {cutoff.company}
                            </td>
                            <CutoffCell
                              myScore={result.TOEIC}
                              cutoff={cutoff.TOEIC}
                            />
                            <CutoffCell
                              myScore={result.TOEFL}
                              cutoff={cutoff.TOEFL}
                            />
                            <CutoffCell
                              myScore={result.IELTS}
                              cutoff={cutoff.IELTS}
                            />
                            <CutoffCell
                              myScore={result.TEPS}
                              cutoff={cutoff.TEPS}
                            />
                            <td className="py-2.5 pl-3 text-center">
                              {passes ? (
                                <CheckCircle className="inline h-4 w-4 text-green-600 dark:text-green-400" />
                              ) : (
                                <XCircle className="inline h-4 w-4 text-red-500 dark:text-red-400" />
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </ToolLayout>
  )
}

function CutoffCell({
  myScore,
  cutoff,
}: {
  myScore: number
  cutoff?: number
}) {
  if (cutoff === undefined) {
    return <td className="py-2.5 px-3 text-right text-muted-foreground">-</td>
  }

  const passes = myScore >= cutoff
  return (
    <td
      className={`py-2.5 px-3 text-right tabular-nums ${
        passes
          ? 'text-green-600 dark:text-green-400'
          : 'text-red-500 dark:text-red-400'
      }`}
    >
      {cutoff}
    </td>
  )
}
