declare global {
  interface Window {
    Kakao?: {
      isInitialized(): boolean
      Share: {
        sendDefault(params: {
          objectType: string
          content: {
            title: string
            description: string
            imageUrl?: string
            link: { mobileWebUrl: string; webUrl: string }
          }
        }): void
      }
    }
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export async function shareUrl(
  title: string,
  text: string,
  url?: string
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title, text, url })
      return
    } catch {
      // User cancelled or share failed — fall through to clipboard
    }
  }
  await copyToClipboard(url || text)
}

export function shareKakao(
  title: string,
  description: string,
  url: string
): void {
  if (
    typeof window !== 'undefined' &&
    window.Kakao &&
    window.Kakao.isInitialized()
  ) {
    window.Kakao.Share.sendDefault({
      objectType: 'feed',
      content: {
        title,
        description,
        link: { mobileWebUrl: url, webUrl: url },
      },
    })
    return
  }
  shareUrl(title, description, url)
}
