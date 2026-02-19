'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Stamp, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { addRecentTool, addHistory } from '@/lib/storage'
import {
  drawStamp,
  type StampShape,
  type StampColor,
  type StampFont,
} from '@/lib/utils/stamp'

/** 한글 이름 유효성 검사 (1-4자 한글만 허용) */
function isValidName(value: string): boolean {
  return /^[가-힣]{1,4}$/.test(value)
}

/** 모양 옵션 정의 */
const SHAPE_OPTIONS: { value: StampShape; label: string }[] = [
  { value: 'circle', label: '원형' },
  { value: 'square', label: '사각형' },
  { value: 'oval', label: '타원' },
]

/** 색상 옵션 정의 */
const COLOR_OPTIONS: { value: StampColor; label: string; hex: string }[] = [
  { value: 'red', label: '빨강', hex: '#DC2626' },
  { value: 'blue', label: '파랑', hex: '#2563EB' },
  { value: 'black', label: '검정', hex: '#111111' },
]

/** 폰트 옵션 정의 */
const FONT_OPTIONS: { value: StampFont; label: string }[] = [
  { value: 'serif', label: '명조' },
  { value: 'sans-serif', label: '고딕' },
  { value: 'gothic', label: '돋움' },
  { value: 'brush', label: '붓글씨' },
]

const CANVAS_SIZE = 200

export default function StampMakerPage() {
  const [name, setName] = useState('')
  const [shape, setShape] = useState<StampShape>('circle')
  const [color, setColor] = useState<StampColor>('red')
  const [font, setFont] = useState<StampFont>('serif')
  const [borderWidth, setBorderWidth] = useState(3)

  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    addRecentTool('stamp-maker')
  }, [])

  // Canvas 실시간 미리보기 (Task #15)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (!isValidName(name)) {
      // 이름이 유효하지 않으면 안내 텍스트 표시
      canvas.width = CANVAS_SIZE
      canvas.height = CANVAS_SIZE
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
      ctx.fillStyle = '#9CA3AF'
      ctx.font = '14px "Noto Sans KR", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('한글 이름을 입력하세요', CANVAS_SIZE / 2, CANVAS_SIZE / 2)
      return
    }

    drawStamp(canvas, { name, shape, color, font, borderWidth, size: CANVAS_SIZE })
  }, [name, shape, color, font, borderWidth])

  const nameValid = isValidName(name)

  const shareText = useMemo(() => {
    if (!nameValid) return undefined
    const shapeLabel = SHAPE_OPTIONS.find((s) => s.value === shape)?.label ?? shape
    const colorLabel = COLOR_OPTIONS.find((c) => c.value === color)?.label ?? color
    const fontLabel = FONT_OPTIONS.find((f) => f.value === font)?.label ?? font
    return [
      '[온라인 도장 생성 결과]',
      `이름: ${name}`,
      `모양: ${shapeLabel}`,
      `색상: ${colorLabel}`,
      `폰트: ${fontLabel}`,
      `테두리: ${borderWidth}px`,
    ].join('\n')
  }, [nameValid, name, shape, color, font, borderWidth])

  // PNG 다운로드 (Task #17)
  const handleDownload = useCallback(() => {
    if (!canvasRef.current || !nameValid) return

    const dataUrl = canvasRef.current.toDataURL('image/png')
    const anchor = document.createElement('a')
    anchor.href = dataUrl
    anchor.download = `stamp_${name}_${Date.now()}.png`
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)

    // 이력 저장
    addHistory(
      'stamp-maker',
      { name, shape, color, font, borderWidth },
      {
        name,
        shape,
        color,
        font,
        borderWidth,
        format: 'PNG',
      }
    )
  }, [nameValid, name, shape, color, font, borderWidth])

  // 이름 입력 핸들러: 한글만 허용, 최대 4자
  const handleNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    // 4자를 초과하는 입력은 잘라냄
    if (value.length > 4) return
    setName(value)
  }, [])

  return (
    <ToolLayout
      toolId="stamp-maker"
      title="온라인 도장 생성기"
      shareText={shareText}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: '#EF444420', color: '#EF4444' }}
          >
            <Stamp className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">온라인 도장 생성기</h1>
            <p className="text-sm text-muted-foreground">
              원형/사각형 도장 생성, 폰트/색상 선택, PNG 다운로드
            </p>
          </div>
        </div>

        {/* 이름 입력 */}
        <Card>
          <CardContent className="p-4 space-y-2">
            <label className="text-sm font-semibold" htmlFor="stamp-name">
              이름 입력
            </label>
            <Input
              id="stamp-name"
              type="text"
              placeholder="한글 이름 (1-4자)"
              value={name}
              onChange={handleNameChange}
              maxLength={4}
              className="text-lg"
            />
            {name.length > 0 && !nameValid && (
              <p className="text-xs text-destructive">
                한글 1-4자만 입력할 수 있습니다.
              </p>
            )}
          </CardContent>
        </Card>

        {/* 옵션 + 미리보기 */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* 왼쪽: 옵션 패널 */}
          <div className="space-y-4">
            {/* 모양 선택 */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <h3 className="text-sm font-semibold">모양</h3>
                <div className="flex gap-2">
                  {SHAPE_OPTIONS.map((opt) => (
                    <Button
                      key={opt.value}
                      variant={shape === opt.value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setShape(opt.value)}
                      className="flex-1"
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 색상 선택 */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <h3 className="text-sm font-semibold">색상</h3>
                <div className="flex gap-2">
                  {COLOR_OPTIONS.map((opt) => (
                    <Button
                      key={opt.value}
                      variant={color === opt.value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setColor(opt.value)}
                      className="flex-1 gap-2"
                    >
                      <span
                        className="inline-block h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: opt.hex }}
                      />
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 폰트 선택 */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <h3 className="text-sm font-semibold">폰트</h3>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_OPTIONS.map((opt) => (
                    <Button
                      key={opt.value}
                      variant={font === opt.value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFont(opt.value)}
                      className="w-full"
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 테두리 굵기 슬라이더 (Task #16) */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">테두리 굵기</h3>
                  <span className="text-sm text-muted-foreground">{borderWidth}px</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={borderWidth}
                  onChange={(e) => setBorderWidth(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1px</span>
                  <span>10px</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 오른쪽: Canvas 미리보기 */}
          <div className="space-y-4">
            <Card>
              <CardContent className="p-4 space-y-3">
                <h3 className="text-sm font-semibold">미리보기</h3>
                <div className="flex items-center justify-center rounded-lg border bg-muted/30 p-6">
                  {/* 체크무늬 배경으로 투명 영역 표시 */}
                  <div
                    className="inline-block"
                    style={{
                      backgroundImage:
                        'repeating-conic-gradient(#e5e7eb 0% 25%, transparent 0% 50%)',
                      backgroundSize: '16px 16px',
                    }}
                  >
                    <canvas
                      ref={canvasRef}
                      width={CANVAS_SIZE}
                      height={CANVAS_SIZE}
                      className="block"
                      style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* PNG 다운로드 버튼 (Task #17) */}
            <Button
              onClick={handleDownload}
              disabled={!nameValid}
              className="w-full"
              size="lg"
            >
              <Download className="mr-2 h-4 w-4" />
              PNG 다운로드
            </Button>
          </div>
        </div>
      </div>
    </ToolLayout>
  )
}
