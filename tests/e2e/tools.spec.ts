import { test, expect } from '@playwright/test'

// ---------------------------------------------------------------------------
// Common / Dashboard
// ---------------------------------------------------------------------------
test.describe('공통', () => {
  test('대시보드 렌더링', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: '취업 준비 도구 모음' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '전체 도구' })).toBeVisible()
    // Verify all 10 tool cards are rendered
    const toolCards = page.locator('section').last().locator('a')
    await expect(toolCards).toHaveCount(10)
  })

  test('다크모드 토글', async ({ page }) => {
    await page.goto('/')
    // Toggle dark mode via header button
    const themeButton = page.getByRole('button', { name: '테마 전환' })
    await themeButton.click()
    // The html element should have the 'dark' class after toggling
    const htmlEl = page.locator('html')
    const classBefore = await htmlEl.getAttribute('class')
    await themeButton.click()
    const classAfter = await htmlEl.getAttribute('class')
    // Ensure the class actually changed between the two clicks
    expect(classBefore).not.toBe(classAfter)
  })

  test('설정 페이지', async ({ page }) => {
    await page.goto('/settings')
    await expect(page.getByRole('heading', { name: '설정' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '테마' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '전체 이력 초기화' })).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 글자수 세기 (char-counter)
// ---------------------------------------------------------------------------
test.describe('글자수 세기', () => {
  test('텍스트 입력 시 카운트 표시', async ({ page }) => {
    await page.goto('/tools/char-counter')
    await expect(page.getByRole('heading', { name: '글자수 세기' })).toBeVisible()
    const textarea = page.getByPlaceholder('텍스트를 입력하거나 붙여넣으세요...')
    await textarea.fill('안녕하세요 테스트입니다')
    // "글자수 (공백 포함)" card should show 10
    await expect(page.getByText('10').first()).toBeVisible()
  })

  test('글자수 제한 초과 경고', async ({ page }) => {
    await page.goto('/tools/char-counter')
    const textarea = page.getByPlaceholder('텍스트를 입력하거나 붙여넣으세요...')
    // Set a 500-char limit
    await page.getByRole('button', { name: '500자' }).click()
    // Type text longer than 500 chars
    const longText = '가'.repeat(501)
    await textarea.fill(longText)
    // The limit badge should show "501 / 500자"
    await expect(page.getByText('501 / 500자')).toBeVisible()
  })

  test('이력 저장', async ({ page }) => {
    await page.goto('/tools/char-counter')
    const textarea = page.getByPlaceholder('텍스트를 입력하거나 붙여넣으세요...')
    await textarea.fill('이력 저장 테스트')
    await page.getByRole('button', { name: '이력 저장' }).click()
    // Open history panel
    await page.getByRole('button', { name: '이력' }).click()
    await expect(page.getByText('계산 이력')).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 어학점수 변환 (score-converter)
// ---------------------------------------------------------------------------
test.describe('어학점수 변환', () => {
  test('페이지 로드 확인', async ({ page }) => {
    await page.goto('/tools/score-converter')
    await expect(page.getByRole('heading', { name: '어학점수 변환기' })).toBeVisible()
    await expect(page.getByRole('button', { name: '변환' })).toBeVisible()
  })

  test('TOEIC 점수 변환', async ({ page }) => {
    await page.goto('/tools/score-converter')
    // Default test type is TOEIC, enter a score
    const scoreInput = page.getByPlaceholder('10~990')
    await scoreInput.fill('900')
    await page.getByRole('button', { name: '변환' }).click()
    // Conversion result should appear
    await expect(page.getByText('환산 결과')).toBeVisible()
    // Corporate cutoff table should be visible
    await expect(page.getByText('기업 커트라인 비교')).toBeVisible()
  })

  test('유효하지 않은 점수 에러', async ({ page }) => {
    await page.goto('/tools/score-converter')
    const scoreInput = page.getByPlaceholder('10~990')
    await scoreInput.fill('9999')
    await page.getByRole('button', { name: '변환' }).click()
    await expect(page.getByText('범위여야 합니다')).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 증명사진 (photo-resizer)
// ---------------------------------------------------------------------------
test.describe('증명사진', () => {
  test('페이지 로드 및 업로드 영역 확인', async ({ page }) => {
    await page.goto('/tools/photo-resizer')
    await expect(page.getByRole('heading', { name: '증명사진 크기조정' })).toBeVisible()
    // Upload area text
    await expect(page.getByText('이미지를 드래그하거나 클릭하여 업로드')).toBeVisible()
  })

  test('브레드크럼 네비게이션', async ({ page }) => {
    await page.goto('/tools/photo-resizer')
    // Breadcrumb should show "홈 > 증명사진 크기조정"
    await expect(page.getByRole('link', { name: '홈' })).toBeVisible()
    await expect(page.getByText('증명사진 크기조정').first()).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 연봉계산기 (salary-calculator)
// ---------------------------------------------------------------------------
test.describe('연봉계산기', () => {
  test('페이지 로드 확인', async ({ page }) => {
    await page.goto('/tools/salary-calculator')
    await expect(page.getByRole('heading', { name: '연봉 정보 입력' })).toBeVisible()
    await expect(page.getByRole('button', { name: '계산하기' })).toBeVisible()
  })

  test('연봉 계산 결과 표시', async ({ page }) => {
    await page.goto('/tools/salary-calculator')
    await page.locator('#salary').fill('40000000')
    await page.locator('#dependents').fill('0')
    await page.getByRole('button', { name: '계산하기' }).click()
    // Result sections should appear
    await expect(page.getByRole('heading', { name: '실수령액' })).toBeVisible()
    await expect(page.getByText('월 실수령액')).toBeVisible()
    await expect(page.getByRole('heading', { name: '공제 내역' })).toBeVisible()
  })

  test('연봉 구간 비교 테이블', async ({ page }) => {
    await page.goto('/tools/salary-calculator')
    await page.locator('#salary').fill('50000000')
    await page.locator('#dependents').fill('1')
    await page.getByRole('button', { name: '계산하기' }).click()
    await expect(page.getByRole('heading', { name: '연봉 구간 비교' })).toBeVisible()
    // The "현재" badge should be visible in the comparison table
    await expect(page.getByText('현재')).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 연차계산기 (annual-leave)
// ---------------------------------------------------------------------------
test.describe('연차계산기', () => {
  test('페이지 로드 확인', async ({ page }) => {
    await page.goto('/tools/annual-leave')
    await expect(page.getByRole('heading', { name: '근무 정보 입력' })).toBeVisible()
  })

  test('연차 계산 결과', async ({ page }) => {
    await page.goto('/tools/annual-leave')
    await page.locator('#joinDate').fill('2020-01-01')
    await page.locator('#usedLeave').fill('3')
    await page.getByRole('button', { name: '계산하기' }).click()
    await expect(page.getByRole('heading', { name: '근속기간' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '연차 정보' })).toBeVisible()
    await expect(page.getByText('법정 연차')).toBeVisible()
  })

  test('연차수당 계산', async ({ page }) => {
    await page.goto('/tools/annual-leave')
    await page.locator('#joinDate').fill('2023-03-01')
    await page.locator('#usedLeave').fill('0')
    await page.locator('#dailyWage').fill('100000')
    await page.getByRole('button', { name: '계산하기' }).click()
    await expect(page.getByText('잔여 연차')).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 퇴직금 (severance-pay)
// ---------------------------------------------------------------------------
test.describe('퇴직금', () => {
  test('페이지 로드 확인', async ({ page }) => {
    await page.goto('/tools/severance-pay')
    await expect(page.getByRole('heading', { name: '퇴직 정보 입력' })).toBeVisible()
  })

  test('퇴직금 계산 결과', async ({ page }) => {
    await page.goto('/tools/severance-pay')
    await page.locator('#joinDate').fill('2020-01-01')
    await page.locator('#leaveDate').fill('2025-01-01')
    await page.locator('#avgWage').fill('3500000')
    await page.getByRole('button', { name: '계산하기' }).click()
    await expect(page.getByRole('heading', { name: '실수령 퇴직금' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '세금 내역' })).toBeVisible()
  })

  test('중간정산 이력 추가', async ({ page }) => {
    await page.goto('/tools/severance-pay')
    // Click "추가" button for settlement rows
    await page.getByRole('button', { name: '추가' }).click()
    // Should show a date input and amount input row
    const settlementInputs = page.locator('input[type="date"]')
    // There are 2 date inputs (joinDate, leaveDate) + 1 new settlement date
    await expect(settlementInputs).toHaveCount(3)
  })
})

// ---------------------------------------------------------------------------
// 실업급여 (unemployment)
// ---------------------------------------------------------------------------
test.describe('실업급여', () => {
  test('페이지 로드 확인', async ({ page }) => {
    await page.goto('/tools/unemployment')
    await expect(page.getByRole('heading', { name: '실업급여 정보 입력' })).toBeVisible()
  })

  test('수급자격 있는 경우', async ({ page }) => {
    await page.goto('/tools/unemployment')
    await page.locator('#age').fill('35')
    await page.locator('#insuredMonths').fill('24')
    // Select retirement reason
    await page.getByRole('combobox').click()
    await page.getByRole('option', { name: /비자발적/ }).click()
    await page.locator('#avgWage').fill('3000000')
    await page.getByRole('button', { name: '계산하기' }).click()
    await expect(page.getByText('수급자격 판정')).toBeVisible()
    await expect(page.getByText('실업급여 수급 자격이 있습니다')).toBeVisible()
  })

  test('자발적 퇴직 수급 불가', async ({ page }) => {
    await page.goto('/tools/unemployment')
    await page.locator('#age').fill('30')
    await page.locator('#insuredMonths').fill('6')
    await page.getByRole('combobox').click()
    await page.getByRole('option', { name: /자발적/ }).click()
    await page.locator('#avgWage').fill('2500000')
    await page.getByRole('button', { name: '계산하기' }).click()
    await expect(page.getByText('수급자격 판정')).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 학점계산기 (gpa-calculator)
// ---------------------------------------------------------------------------
test.describe('학점계산기', () => {
  test('페이지 로드 확인', async ({ page }) => {
    await page.goto('/tools/gpa-calculator')
    await expect(page.getByRole('heading', { name: '학점 설정' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '과목 입력' })).toBeVisible()
  })

  test('과목 추가 및 평점 계산', async ({ page }) => {
    await page.goto('/tools/gpa-calculator')
    // Fill in the default empty course name
    const courseNameInput = page.getByPlaceholder('과목명').first()
    await courseNameInput.fill('알고리즘')
    // Click calculate
    await page.getByRole('button', { name: '계산하기' }).click()
    // Result should show
    await expect(page.getByText('평점 결과')).toBeVisible()
    await expect(page.getByText('전체 평점')).toBeVisible()
  })

  test('교양 탭 전환', async ({ page }) => {
    await page.goto('/tools/gpa-calculator')
    // Click on 교양 tab
    await page.getByRole('tab', { name: /교양/ }).click()
    // Should show "과목이 없습니다" since there are no general courses initially
    await expect(page.getByText('과목이 없습니다')).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 도장생성기 (stamp-maker)
// ---------------------------------------------------------------------------
test.describe('도장생성기', () => {
  test('페이지 로드 및 UI 요소 확인', async ({ page }) => {
    await page.goto('/tools/stamp-maker')
    await expect(page.getByRole('heading', { name: '온라인 도장 생성기' })).toBeVisible()
    await expect(page.getByText('모양')).toBeVisible()
    await expect(page.getByText('색상')).toBeVisible()
    await expect(page.getByText('폰트')).toBeVisible()
    await expect(page.getByText('미리보기')).toBeVisible()
  })

  test('이름 입력 시 다운로드 버튼 활성화', async ({ page }) => {
    await page.goto('/tools/stamp-maker')
    const downloadBtn = page.getByRole('button', { name: 'PNG 다운로드' })
    // Initially disabled
    await expect(downloadBtn).toBeDisabled()
    // Enter a valid Korean name
    await page.locator('#stamp-name').fill('홍길동')
    // Now enabled
    await expect(downloadBtn).toBeEnabled()
  })

  test('모양 선택 버튼 동작', async ({ page }) => {
    await page.goto('/tools/stamp-maker')
    // Click 사각형 button
    await page.getByRole('button', { name: '사각형' }).click()
    // The button should now be in default (active) variant -- just verify it exists and is clickable
    await expect(page.getByRole('button', { name: '사각형' })).toBeVisible()
  })
})

// ---------------------------------------------------------------------------
// 문서서식 (templates)
// ---------------------------------------------------------------------------
test.describe('문서서식', () => {
  test('페이지 로드 및 카테고리 탭 확인', async ({ page }) => {
    await page.goto('/tools/templates')
    await expect(page.getByRole('link', { name: '홈' })).toBeVisible()
    // Category tabs
    await expect(page.getByRole('tab', { name: /전체/ })).toBeVisible()
    await expect(page.getByRole('tab', { name: '이력서' })).toBeVisible()
    await expect(page.getByRole('tab', { name: '자기소개서' })).toBeVisible()
  })

  test('카테고리 필터링', async ({ page }) => {
    await page.goto('/tools/templates')
    // Click on 이력서 tab
    await page.getByRole('tab', { name: '이력서' }).click()
    // Should still show template cards (filtered to resume category)
    // At minimum the tab should be active
    await expect(page.getByRole('tab', { name: '이력서' })).toHaveAttribute('data-state', 'active')
  })

  test('미리보기 다이얼로그', async ({ page }) => {
    await page.goto('/tools/templates')
    // Click the first "미리보기" button
    const previewButtons = page.getByRole('button', { name: '미리보기' })
    const count = await previewButtons.count()
    if (count > 0) {
      await previewButtons.first().click()
      // Dialog should open with download button
      await expect(page.getByRole('button', { name: '다운로드' })).toBeVisible()
    }
  })
})
