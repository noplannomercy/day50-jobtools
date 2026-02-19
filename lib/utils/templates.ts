export type TemplateCategory = 'resume' | 'cover-letter' | 'career'

export interface TemplateInfo {
  id: string
  title: string
  category: TemplateCategory
  description: string
  fileName: string
  fileType: 'docx' | 'pdf'
  previewText?: string
}

/** 카테고리 한글 라벨 */
export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  'resume': '이력서',
  'cover-letter': '자기소개서',
  'career': '경력기술서',
}

const FAVORITES_KEY = 'templates-favorites'

/** 즐겨찾기 목록 조회 */
export function getFavorites(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(FAVORITES_KEY)
    if (!raw) return []
    return JSON.parse(raw)
  } catch {
    return []
  }
}

/** 즐겨찾기 토글 (추가/제거) 후 갱신된 목록 반환 */
export function toggleFavorite(id: string): string[] {
  const current = getFavorites()
  const next = current.includes(id)
    ? current.filter((fav) => fav !== id)
    : [...current, id]
  if (typeof window !== 'undefined') {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next))
  }
  return next
}

/** 전체 템플릿 목록 */
export const TEMPLATES: TemplateInfo[] = [
  {
    id: 'resume-basic',
    title: '기본 이력서',
    category: 'resume',
    description: '깔끔하고 간결한 기본 이력서 양식입니다. 신입/경력 모두 사용 가능합니다.',
    fileName: 'resume-basic.docx',
    fileType: 'docx',
    previewText: '인적사항, 학력, 경력, 자격증, 자기소개 항목으로 구성된 표준 이력서 양식입니다.',
  },
  {
    id: 'resume-creative',
    title: '디자인 이력서',
    category: 'resume',
    description: '시각적 요소를 활용한 이력서 양식입니다. 디자인/마케팅 직군에 적합합니다.',
    fileName: 'resume-creative.docx',
    fileType: 'docx',
    previewText: '프로필 사진, 스킬 차트, 프로젝트 포트폴리오 섹션이 포함된 이력서 양식입니다.',
  },
  {
    id: 'resume-it',
    title: 'IT 개발자 이력서',
    category: 'resume',
    description: '기술 스택과 프로젝트 경험을 강조한 개발자용 이력서 양식입니다.',
    fileName: 'resume-it.docx',
    fileType: 'docx',
    previewText: '기술 스택, GitHub, 프로젝트 경험, 오픈소스 기여 항목이 포함된 개발자 맞춤 양식입니다.',
  },
  {
    id: 'cover-letter-basic',
    title: '기본 자기소개서',
    category: 'cover-letter',
    description: '성장과정, 지원동기, 입사 후 포부 등 기본 항목을 담은 자기소개서 양식입니다.',
    fileName: 'cover-letter-basic.docx',
    fileType: 'docx',
    previewText: '1. 성장과정 2. 성격의 장단점 3. 지원동기 4. 입사 후 포부 4개 항목 구성입니다.',
  },
  {
    id: 'cover-letter-experience',
    title: '경험 중심 자기소개서',
    category: 'cover-letter',
    description: '직무 관련 경험과 역량을 중심으로 작성하는 자기소개서 양식입니다.',
    fileName: 'cover-letter-experience.docx',
    fileType: 'docx',
    previewText: '1. 직무 관련 경험 2. 문제 해결 사례 3. 협업 경험 4. 지원동기 구성입니다.',
  },
  {
    id: 'cover-letter-new-grad',
    title: '신입 자기소개서',
    category: 'cover-letter',
    description: '사회 경험이 적은 신입 지원자를 위한 자기소개서 양식입니다.',
    fileName: 'cover-letter-new-grad.docx',
    fileType: 'docx',
    previewText: '1. 학업 및 교외활동 2. 인턴/아르바이트 경험 3. 지원동기 4. 포부 구성입니다.',
  },
  {
    id: 'career-description',
    title: '경력기술서',
    category: 'career',
    description: '프로젝트별 역할과 성과를 체계적으로 정리하는 경력기술서 양식입니다.',
    fileName: 'career-description.docx',
    fileType: 'docx',
    previewText: '회사명, 재직기간, 담당업무, 주요성과, 사용기술 항목별로 정리하는 양식입니다.',
  },
  {
    id: 'career-portfolio',
    title: '포트폴리오 경력기술서',
    category: 'career',
    description: '포트폴리오 형식으로 프로젝트 성과를 시각적으로 정리하는 양식입니다.',
    fileName: 'career-portfolio.docx',
    fileType: 'docx',
    previewText: '프로젝트 개요, 기여도, 정량적 성과, 기술스택을 카드 형식으로 정리하는 양식입니다.',
  },
]
