import { chromium, Browser, BrowserContext, Page } from 'playwright'
import path from 'path'
import { getDefaultChromeProfilePath } from '../utils/chrome-profile'
import { logger } from '../utils/logger'

interface FacebookPost {
  id: string
  title: string
  body: string
  hashtags: string
  mediaItems: Array<{ media: { path: string; type: string } }>
  page: { fbPageId: string; fbUrl?: string | null } | null
}

interface FacebookGroup {
  fbGroupUrl: string
  name: string
}

let browser: Browser | null = null
let context: BrowserContext | null = null

async function getBrowser(chromeProfilePath?: string): Promise<{ browser: Browser; context: BrowserContext }> {
  const profilePath = chromeProfilePath || getDefaultChromeProfilePath()

  if (!browser || !context) {
    browser = await chromium.launchPersistentContext(profilePath, {
      headless: false,
      channel: 'chrome',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled',
      ],
      viewport: { width: 1280, height: 800 },
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    }) as unknown as Browser

    // launchPersistentContext returns a BrowserContext directly
    context = browser as unknown as BrowserContext
  }

  return { browser, context: browser as unknown as BrowserContext }
}

export async function detectFacebookSession(chromeProfilePath?: string): Promise<boolean> {
  try {
    const ctx = await chromium.launchPersistentContext(chromeProfilePath || getDefaultChromeProfilePath(), {
      headless: true,
      channel: 'chrome',
    })
    const page = await ctx.newPage()
    await page.goto('https://www.facebook.com', { waitUntil: 'domcontentloaded', timeout: 15000 })
    const loggedIn = await page.evaluate(() => {
      return document.cookie.includes('c_user')
    })
    await ctx.close()
    return loggedIn
  } catch (err) {
    logger.error('detectFacebookSession error:', err)
    return false
  }
}

export async function detectPages(chromeProfilePath?: string): Promise<Array<{ name: string; fbPageId: string; fbUrl: string }>> {
  try {
    const ctx = await chromium.launchPersistentContext(chromeProfilePath || getDefaultChromeProfilePath(), {
      headless: false,
      channel: 'chrome',
    })
    const page = await ctx.newPage()
    await page.goto('https://www.facebook.com/bookmarks/pages', { waitUntil: 'networkidle', timeout: 20000 })

    const pages = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll('a[href*="/pages/"]'))
      return items
        .map((a: Element) => {
          const el = a as HTMLAnchorElement
          const href = el.href || ''
          const match = href.match(/\/pages\/[^/]+\/(\d+)/) || href.match(/\/([^/]+)\/?$/)
          return {
            name: el.textContent?.trim() || '',
            fbPageId: match?.[1] || '',
            fbUrl: href,
          }
        })
        .filter((p) => p.name && p.fbPageId)
    })

    await ctx.close()
    return pages
  } catch (err) {
    logger.error('detectPages error:', err)
    return []
  }
}

export async function detectGroups(chromeProfilePath?: string): Promise<Array<{ name: string; fbGroupUrl: string }>> {
  try {
    const ctx = await chromium.launchPersistentContext(chromeProfilePath || getDefaultChromeProfilePath(), {
      headless: false,
      channel: 'chrome',
    })
    const page = await ctx.newPage()
    await page.goto('https://www.facebook.com/groups/feed/', { waitUntil: 'networkidle', timeout: 20000 })

    const groups = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll('a[href*="/groups/"]'))
      return items
        .map((a: Element) => {
          const el = a as HTMLAnchorElement
          const href = el.href || ''
          return {
            name: el.textContent?.trim() || '',
            fbGroupUrl: href,
          }
        })
        .filter((g) => g.name && g.fbGroupUrl && !g.fbGroupUrl.includes('/groups/feed'))
        .slice(0, 50)
    })

    await ctx.close()
    return groups
  } catch (err) {
    logger.error('detectGroups error:', err)
    return []
  }
}

export async function publishPost(
  post: FacebookPost,
  chromeProfilePath?: string
): Promise<{ success: boolean; fbPostUrl?: string; error?: string }> {
  const profilePath = chromeProfilePath || getDefaultChromeProfilePath()

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      logger.info(`Publishing post "${post.title}" - attempt ${attempt}`)

      const ctx = await chromium.launchPersistentContext(profilePath, {
        headless: false,
        channel: 'chrome',
        args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'],
      })

      const page = await ctx.newPage()

      const pageUrl = post.page?.fbUrl || `https://www.facebook.com/${post.page?.fbPageId}`
      await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 20000 })

      // Click "What's on your mind?" or "Create post"
      const createPostBtn = page.locator('[data-testid="page_create_post_button"], [aria-label*="Create post"]').first()
      if (await createPostBtn.isVisible({ timeout: 5000 })) {
        await createPostBtn.click()
      } else {
        // Try clicking on the post composer box
        const composer = page.locator('div[role="textbox"]').first()
        await composer.click({ timeout: 8000 })
      }

      await page.waitForTimeout(1500)

      // Type content
      const hashtags = (() => {
        try { return (JSON.parse(post.hashtags) as string[]).map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ') } catch { return '' }
      })()
      const fullContent = `${post.body}\n\n${hashtags}`.trim()

      const textbox = page.locator('div[role="textbox"]').first()
      await textbox.click()
      await textbox.fill(fullContent)
      await page.waitForTimeout(1000)

      // Upload media
      const mediaPaths = post.mediaItems?.map((m) => m.media.path).filter(Boolean) || []
      if (mediaPaths.length > 0) {
        const photoBtn = page.locator('[aria-label*="Photo"], [aria-label*="photo"]').first()
        if (await photoBtn.isVisible({ timeout: 3000 })) {
          await photoBtn.click()
          await page.waitForTimeout(500)
        }
        const fileInput = page.locator('input[type="file"]').first()
        if (await fileInput.isVisible({ timeout: 3000 })) {
          await fileInput.setInputFiles(mediaPaths)
          await page.waitForTimeout(3000)
        }
      }

      // Click Post button
      const postButton = page.locator('[aria-label="Post"], button:has-text("Post")').last()
      await postButton.click({ timeout: 10000 })
      await page.waitForTimeout(3000)

      const currentUrl = page.url()
      logger.info(`Post published successfully: ${currentUrl}`)

      await ctx.close()

      return { success: true, fbPostUrl: currentUrl }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      logger.error(`Publish attempt ${attempt} failed: ${msg}`)
      if (attempt === 3) {
        return { success: false, error: msg }
      }
      await new Promise((r) => setTimeout(r, 5000 * attempt))
    }
  }

  return { success: false, error: 'Max retries reached' }
}

export async function shareToGroup(
  postUrl: string,
  group: FacebookGroup,
  message: string,
  chromeProfilePath?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const ctx = await chromium.launchPersistentContext(chromeProfilePath || getDefaultChromeProfilePath(), {
      headless: false,
      channel: 'chrome',
    })
    const page = await ctx.newPage()
    await page.goto(group.fbGroupUrl, { waitUntil: 'domcontentloaded', timeout: 15000 })

    // Click on the post composer
    const composer = page.locator('div[role="textbox"]').first()
    await composer.click({ timeout: 8000 })
    await page.waitForTimeout(1000)

    const shareText = message ? `${message}\n\n${postUrl}` : postUrl
    await composer.fill(shareText)
    await page.waitForTimeout(500)

    const postBtn = page.locator('button:has-text("Post"), [aria-label="Post"]').last()
    await postBtn.click({ timeout: 8000 })
    await page.waitForTimeout(2000)

    await ctx.close()
    return { success: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    logger.error(`shareToGroup error: ${msg}`)
    return { success: false, error: msg }
  }
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await (browser as unknown as BrowserContext).close()
    browser = null
    context = null
  }
}
