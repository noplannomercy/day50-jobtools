/**
 * 온라인 도장 생성기 유틸리티 함수
 * Canvas API 기반 도장 렌더링 (브라우저 환경 전용)
 */

/** 도장 외형 모양 */
export type StampShape = 'circle' | 'square' | 'oval'

/** 도장 잉크 색상 */
export type StampColor = 'red' | 'blue' | 'black'

/** 도장 폰트 스타일 */
export type StampFont = 'serif' | 'sans-serif' | 'gothic' | 'brush'

export interface StampOptions {
  /** 한글 이름 (1-4자) */
  name: string
  shape: StampShape
  color: StampColor
  font: StampFont
  /** 테두리 굵기 (1~10) */
  borderWidth: number
  /** Canvas 크기 (px), 예: 200 */
  size: number
}

/** 색상 코드 매핑 */
const COLOR_MAP: Record<StampColor, string> = {
  red: '#DC2626',
  blue: '#2563EB',
  black: '#111111',
}

/** 폰트 패밀리 매핑 */
const FONT_MAP: Record<StampFont, string> = {
  serif: "'Noto Serif KR', serif",
  'sans-serif': "'Noto Sans KR', sans-serif",
  gothic: "'Gothic A1', sans-serif",
  brush: "'Noto Sans KR', cursive",
}

/**
 * Canvas에 도장을 그린다.
 * 투명 배경 위에 테두리와 텍스트를 렌더링한다.
 *
 * @param canvas - 대상 HTMLCanvasElement (width/height가 options.size로 설정됨)
 * @param options - 도장 렌더링 옵션
 */
export function drawStamp(
  canvas: HTMLCanvasElement,
  options: StampOptions
): void {
  const { name, shape, color, font, borderWidth, size } = options

  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // 전체 캔버스 초기화 (투명 배경)
  ctx.clearRect(0, 0, size, size)

  ctx.save()

  const hex = COLOR_MAP[color]
  const cx = size / 2
  const cy = size / 2
  const padding = borderWidth + 2

  // 테두리 그리기
  ctx.strokeStyle = hex
  ctx.lineWidth = borderWidth

  switch (shape) {
    case 'circle':
      drawCircleBorder(ctx, cx, cy, size, borderWidth)
      break
    case 'square':
      drawSquareBorder(ctx, cx, cy, size, borderWidth)
      break
    case 'oval':
      drawOvalBorder(ctx, cx, cy, size, borderWidth)
      break
  }

  // 텍스트 그리기
  ctx.fillStyle = hex
  const fontFamily = FONT_MAP[font]
  drawStampText(ctx, name, cx, cy, size, padding, fontFamily, shape)

  ctx.restore()
}

/**
 * 원형 테두리 그리기
 */
function drawCircleBorder(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  borderWidth: number
): void {
  const radius = size / 2 - borderWidth / 2 - 1
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.stroke()
}

/**
 * 사각형 테두리 그리기
 */
function drawSquareBorder(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  borderWidth: number
): void {
  const offset = borderWidth / 2 + 1
  const rectSize = size - borderWidth - 2
  ctx.beginPath()
  ctx.rect(offset, offset, rectSize, rectSize)
  ctx.stroke()
}

/**
 * 타원형 테두리 그리기
 */
function drawOvalBorder(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  borderWidth: number
): void {
  const rx = size / 2 - borderWidth / 2 - 1
  const ry = rx * 0.7
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.stroke()
}

/**
 * 도장 텍스트 배치
 * 글자 수에 따라 레이아웃이 달라진다:
 * - 1자: 중앙에 크게
 * - 2자: 세로로 2줄
 * - 3자: 세로로 3줄
 * - 4자: 2x2 그리드
 */
function drawStampText(
  ctx: CanvasRenderingContext2D,
  name: string,
  cx: number,
  cy: number,
  size: number,
  padding: number,
  fontFamily: string,
  shape: StampShape
): void {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const chars = [...name]
  const count = chars.length

  // 타원일 경우 세로 공간이 좁으므로 축소 적용
  const verticalRatio = shape === 'oval' ? 0.7 : 1.0

  // 텍스트 영역 크기 (패딩 제외)
  const areaSize = size - padding * 2

  switch (count) {
    case 1:
      drawSingleChar(ctx, chars[0], cx, cy, areaSize, fontFamily, verticalRatio)
      break
    case 2:
      drawTwoCharsVertical(ctx, chars, cx, cy, areaSize, fontFamily, verticalRatio)
      break
    case 3:
      drawThreeCharsVertical(ctx, chars, cx, cy, areaSize, fontFamily, verticalRatio)
      break
    case 4:
      drawFourCharsGrid(ctx, chars, cx, cy, areaSize, fontFamily, verticalRatio)
      break
  }
}

/**
 * 1자: 중앙에 크게 배치
 */
function drawSingleChar(
  ctx: CanvasRenderingContext2D,
  char: string,
  cx: number,
  cy: number,
  areaSize: number,
  fontFamily: string,
  verticalRatio: number
): void {
  const fontSize = areaSize * 0.6
  ctx.font = `bold ${fontSize}px ${fontFamily}`
  ctx.fillText(char, cx, cy * verticalRatio + cy * (1 - verticalRatio))
}

/**
 * 2자: 세로로 배치
 */
function drawTwoCharsVertical(
  ctx: CanvasRenderingContext2D,
  chars: string[],
  cx: number,
  cy: number,
  areaSize: number,
  fontFamily: string,
  verticalRatio: number
): void {
  const fontSize = areaSize * 0.38
  ctx.font = `bold ${fontSize}px ${fontFamily}`

  const gap = fontSize * 0.6
  const totalHeight = fontSize * 2 + gap
  const startY = cy - totalHeight / 2 + fontSize / 2

  // 타원에서의 세로 압축
  const adjustedStartY = cy + (startY - cy) * verticalRatio
  const adjustedGap = (fontSize + gap) * verticalRatio

  chars.forEach((char, i) => {
    ctx.fillText(char, cx, adjustedStartY + i * adjustedGap)
  })
}

/**
 * 3자: 세로로 3줄 배치
 */
function drawThreeCharsVertical(
  ctx: CanvasRenderingContext2D,
  chars: string[],
  cx: number,
  cy: number,
  areaSize: number,
  fontFamily: string,
  verticalRatio: number
): void {
  const fontSize = areaSize * 0.3
  ctx.font = `bold ${fontSize}px ${fontFamily}`

  const gap = fontSize * 0.35
  const totalHeight = fontSize * 3 + gap * 2
  const startY = cy - totalHeight / 2 + fontSize / 2

  const adjustedStartY = cy + (startY - cy) * verticalRatio
  const adjustedGap = (fontSize + gap) * verticalRatio

  chars.forEach((char, i) => {
    ctx.fillText(char, cx, adjustedStartY + i * adjustedGap)
  })
}

/**
 * 4자: 2x2 그리드 배치
 * 한국 도장 전통에 맞게 오른쪽에서 왼쪽, 위에서 아래로 배치:
 *   [2열][1열]
 *   [1행] 3  1
 *   [2행] 4  2
 */
function drawFourCharsGrid(
  ctx: CanvasRenderingContext2D,
  chars: string[],
  cx: number,
  cy: number,
  areaSize: number,
  fontFamily: string,
  verticalRatio: number
): void {
  const fontSize = areaSize * 0.32
  ctx.font = `bold ${fontSize}px ${fontFamily}`

  const gapX = fontSize * 0.25
  const gapY = fontSize * 0.25

  // 전통 한국 도장 배치: 오른쪽 열 먼저 (위→아래), 왼쪽 열 (위→아래)
  // chars[0] = 우상, chars[1] = 우하, chars[2] = 좌상, chars[3] = 좌하
  const positions = [
    { col: 1, row: 0 },  // chars[0]: 우상
    { col: 1, row: 1 },  // chars[1]: 우하
    { col: 0, row: 0 },  // chars[2]: 좌상
    { col: 0, row: 1 },  // chars[3]: 좌하
  ]

  const halfGapX = gapX / 2
  const halfGapY = gapY / 2

  positions.forEach(({ col, row }, i) => {
    const x = cx + (col === 0 ? -(fontSize / 2 + halfGapX) : (fontSize / 2 + halfGapX))
    const baseY = cy + (row === 0 ? -(fontSize / 2 + halfGapY) : (fontSize / 2 + halfGapY))
    const y = cy + (baseY - cy) * verticalRatio
    ctx.fillText(chars[i], x, y)
  })
}
