/**
 * 증명사진 크기조정 유틸리티 함수
 * Canvas API 기반 이미지 처리 (브라우저 환경 전용)
 */

/** 증명사진 프리셋 타입 */
export type PhotoPreset = 'passport' | 'resume' | 'visa' | 'custom'

export interface PhotoPresetConfig {
  id: PhotoPreset
  name: string
  widthCm: number
  heightCm: number
}

/** 크롭 영역 (원본 이미지 기준 0~1 비율) */
export interface CropArea {
  x: number
  y: number
  width: number
  height: number
}

/** 사전 정의된 증명사진 크기 프리셋 */
export const PHOTO_PRESETS: PhotoPresetConfig[] = [
  { id: 'passport', name: '여권', widthCm: 3.5, heightCm: 4.5 },
  { id: 'resume', name: '이력서', widthCm: 3, heightCm: 4 },
  { id: 'visa', name: '비자', widthCm: 5, heightCm: 5 },
]

/**
 * cm를 px로 변환
 * @param cm - 센티미터 값
 * @param dpi - 해상도 (dots per inch)
 * @returns 픽셀 값 (정수로 반올림)
 */
export function cmToPx(cm: number, dpi: number): number {
  return Math.round((cm / 2.54) * dpi)
}

/**
 * Canvas를 사용하여 이미지를 크롭하고 지정된 크기로 리사이즈
 * @param imageElement - 원본 이미지 HTML 요소
 * @param crop - 크롭 영역 (0~1 비율)
 * @param targetWidthPx - 목표 너비 (px)
 * @param targetHeightPx - 목표 높이 (px)
 * @param format - 출력 포맷 ('image/jpeg' | 'image/png')
 * @param quality - JPEG 품질 (0~1, PNG에서는 무시)
 * @returns 크롭+리사이즈된 이미지 Blob
 */
export async function cropAndResize(
  imageElement: HTMLImageElement,
  crop: CropArea,
  targetWidthPx: number,
  targetHeightPx: number,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.92
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = targetWidthPx
  canvas.height = targetHeightPx

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D 컨텍스트를 생성할 수 없습니다.')
  }

  // 원본 이미지에서 크롭할 영역 계산 (비율 -> 실제 픽셀)
  const sx = crop.x * imageElement.naturalWidth
  const sy = crop.y * imageElement.naturalHeight
  const sw = crop.width * imageElement.naturalWidth
  const sh = crop.height * imageElement.naturalHeight

  // PNG일 때 투명 배경 유지, JPEG일 때 흰색 배경 채우기
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, targetWidthPx, targetHeightPx)
  }

  ctx.drawImage(imageElement, sx, sy, sw, sh, 0, 0, targetWidthPx, targetHeightPx)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('이미지 변환에 실패했습니다.'))
        }
      },
      format,
      quality
    )
  })
}

/**
 * Blob을 파일로 다운로드
 * @param blob - 다운로드할 Blob 데이터
 * @param filename - 저장할 파일명
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
