'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { FileText, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { addRecentTool } from '@/lib/storage/settings'
import { addHistory } from '@/lib/storage/history'
import {
  countCharsWithSpaces,
  countCharsWithoutSpaces,
  countBytes,
  countWords,
  countParagraphs,
} from '@/lib/utils/char'

type LimitPreset = 500 | 1000 | 'custom' | null

export default function CharCounterPage() {
  const [text, setText] = useState('')
  const [limitPreset, setLimitPreset] = useState<LimitPreset>(null)
  const [customLimit, setCustomLimit] = useState('')

  useEffect(() => {
    addRecentTool('char-counter')
  }, [])

  const counts = useMemo(() => ({
    charsWithSpaces: countCharsWithSpaces(text),
    charsWithoutSpaces: countCharsWithoutSpaces(text),
    bytes: countBytes(text),
    words: countWords(text),
    paragraphs: countParagraphs(text),
  }), [text])

  const charLimit = useMemo(() => {
    if (limitPreset === 'custom') {
      const parsed = parseInt(customLimit, 10)
      return parsed > 0 ? parsed : null
    }
    return limitPreset
  }, [limitPreset, customLimit])

  const isOverLimit = charLimit !== null && counts.charsWithSpaces > charLimit

  const shareText = useMemo(() => {
    if (text.trim().length === 0) return undefined
    return [
      `[글자수 세기 결과]`,
      `글자수 (공백 포함): ${counts.charsWithSpaces.toLocaleString()}자`,
      `글자수 (공백 제외): ${counts.charsWithoutSpaces.toLocaleString()}자`,
      `바이트수: ${counts.bytes.toLocaleString()}B`,
      `단어수: ${counts.words.toLocaleString()}개`,
      `문단수: ${counts.paragraphs.toLocaleString()}개`,
      charLimit ? `글자수 제한: ${charLimit.toLocaleString()}자` : '',
    ].filter(Boolean).join('\n')
  }, [counts, charLimit, text])

  const handleTextChange = useCallback((value: string) => {
    setText(value)
  }, [])

  const handleSaveHistory = useCallback(() => {
    if (text.trim().length === 0) return
    addHistory(
      'char-counter',
      { text: text.substring(0, 100) },
      {
        charsWithSpaces: counts.charsWithSpaces,
        charsWithoutSpaces: counts.charsWithoutSpaces,
        bytes: counts.bytes,
        words: counts.words,
        paragraphs: counts.paragraphs,
      }
    )
  }, [text, counts])

  const handleReset = useCallback(() => {
    setText('')
    setLimitPreset(null)
    setCustomLimit('')
  }, [])

  const handleLimitPreset = useCallback((preset: LimitPreset) => {
    setLimitPreset((prev) => (prev === preset ? null : preset))
    if (preset !== 'custom') {
      setCustomLimit('')
    }
  }, [])

  return (
    <ToolLayout
      toolId="char-counter"
      title="글자수 세기"
      shareText={shareText}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: '#3B82F620', color: '#3B82F6' }}
          >
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">글자수 세기</h1>
            <p className="text-sm text-muted-foreground">
              실시간 글자수, 바이트수, 단어수 카운트 및 자소서 글자수 제한 체크
            </p>
          </div>
        </div>

        {/* Limit presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">글자수 제한:</span>
          <Button
            variant={limitPreset === 500 ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleLimitPreset(500)}
          >
            500자
          </Button>
          <Button
            variant={limitPreset === 1000 ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleLimitPreset(1000)}
          >
            1,000자
          </Button>
          <Button
            variant={limitPreset === 'custom' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleLimitPreset('custom')}
          >
            직접입력
          </Button>
          {limitPreset === 'custom' && (
            <Input
              type="number"
              min={1}
              placeholder="글자수 입력"
              value={customLimit}
              onChange={(e) => setCustomLimit(e.target.value)}
              className="w-28 h-8 text-sm"
            />
          )}
          {charLimit !== null && (
            <Badge variant={isOverLimit ? 'destructive' : 'secondary'}>
              {counts.charsWithSpaces.toLocaleString()} / {charLimit.toLocaleString()}자
            </Badge>
          )}
        </div>

        {/* Textarea */}
        <textarea
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="텍스트를 입력하거나 붙여넣으세요..."
          className={`w-full min-h-[240px] rounded-lg border bg-background px-4 py-3 text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-ring resize-y ${
            isOverLimit
              ? 'border-destructive focus:ring-destructive'
              : 'border-input'
          }`}
        />

        {/* Count cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <CountCard
            label="글자수 (공백 포함)"
            value={counts.charsWithSpaces}
            unit="자"
            highlight={isOverLimit}
          />
          <CountCard
            label="글자수 (공백 제외)"
            value={counts.charsWithoutSpaces}
            unit="자"
          />
          <CountCard
            label="바이트수"
            value={counts.bytes}
            unit="B"
          />
          <CountCard
            label="단어수"
            value={counts.words}
            unit="개"
          />
          <CountCard
            label="문단수"
            value={counts.paragraphs}
            unit="개"
          />
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={handleSaveHistory}
            disabled={text.trim().length === 0}
          >
            이력 저장
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            초기화
          </Button>
        </div>
      </div>
    </ToolLayout>
  )
}

function CountCard({
  label,
  value,
  unit,
  highlight = false,
}: {
  label: string
  value: number
  unit: string
  highlight?: boolean
}) {
  return (
    <Card className={highlight ? 'border-destructive' : ''}>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p className={`text-2xl font-bold tabular-nums ${highlight ? 'text-destructive' : ''}`}>
          {value.toLocaleString()}
          <span className="text-sm font-normal text-muted-foreground ml-1">{unit}</span>
        </p>
      </CardContent>
    </Card>
  )
}
