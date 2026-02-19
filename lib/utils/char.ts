/**
 * 글자수 세기 유틸리티 함수
 * 모든 함수는 순수 함수 (부수효과 없음)
 */

/** 글자수 (공백 포함) */
export function countCharsWithSpaces(text: string): number {
  return text.length
}

/** 글자수 (공백 제외) */
export function countCharsWithoutSpaces(text: string): number {
  return text.replace(/\s/g, '').length
}

/**
 * 바이트수 계산
 * 한글(가-힣, ㄱ-ㅎ, ㅏ-ㅣ) 2바이트, 그 외(영문/숫자/특수문자/공백) 1바이트
 */
export function countBytes(text: string): number {
  let bytes = 0
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    // 한글 음절(가-힣), 한글 자모(ㄱ-ㅎ, ㅏ-ㅣ)
    if (
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0x3131 && code <= 0x314e) ||
      (code >= 0x314f && code <= 0x3163)
    ) {
      bytes += 2
    } else {
      bytes += 1
    }
  }
  return bytes
}

/** 단어수 (공백/줄바꿈 구분, 연속 공백은 무시) */
export function countWords(text: string): number {
  const trimmed = text.trim()
  if (trimmed.length === 0) return 0
  return trimmed.split(/\s+/).length
}

/** 문단수 (빈 줄 기준, 내용이 있는 문단만 카운트) */
export function countParagraphs(text: string): number {
  const trimmed = text.trim()
  if (trimmed.length === 0) return 0
  return trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
}
