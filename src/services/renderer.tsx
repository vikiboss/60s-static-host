import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { renderToStaticMarkup } from 'react-dom/server'
import { NewsCard } from '../components/news'
import { IS_IN_CI, PROJECT_ROOT } from '../constants'

import type { SavedData } from './storage'

const CHROME_PATH = IS_IN_CI
  ? './.chromium/chrome-linux/chrome'
  : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

async function buildHtml(data: SavedData): Promise<string> {
  const [template, font] = await Promise.all([
    fs.readFile(path.join(PROJECT_ROOT, 'src/services/template.html'), 'utf-8'),
    fs.readFile(path.join(PROJECT_ROOT, 'assets/DouyinSansBold.otf')),
  ])

  const fontFace = `
    @font-face {
      font-family: 'DouyinSansBold';
      src: url(data:font/otf;base64,${font.toString('base64')}) format('opentype');
    }
  `

  return template
    .replace('__FONT_FACE__', fontFace)
    .replace('__HTML__', renderToStaticMarkup(<NewsCard data={data} />))
}

export async function renderCard(data: SavedData): Promise<Buffer> {
  const html = await buildHtml(data)

  const browser = await puppeteer.launch({
    headless: 'shell',
    executablePath: CHROME_PATH,
    args: [
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--disable-setuid-sandbox',
      '--no-sandbox',
      '--hide-scrollbars',
      '--font-render-hinting=medium',
      '--lang=zh-CN',
    ],
  })

  try {
    const page = await browser.newPage()
    await page.setViewport({ deviceScaleFactor: 2, height: 2400, width: 1200 })
    await page.setContent(html, { waitUntil: 'load' })
    await page.waitForNetworkIdle({ idleTime: 500 })

    const el = await page.waitForSelector('#main')
    if (!el) throw new Error('未找到 #main 元素')

    const screenshot = await el.screenshot({
      type: 'png',
      encoding: 'binary',
      optimizeForSpeed: false,
    })

    return Buffer.from(screenshot)
  } finally {
    await browser.close()
  }
}
