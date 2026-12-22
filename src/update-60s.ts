import { IMAGE_CDN_BASE } from './constants'
import { parsePostViaLLM } from './services/parser'
import { renderCard } from './services/renderer'
import { hasData, hasImage, loadData, saveData, saveImage } from './services/storage'
import { formatSavedData, getArg, isValidDateFormat, localeDate, localeTime, log } from './utils'

import type { SavedData } from './services/storage'

async function createData(url: string, date: string): Promise<SavedData> {
  const parsed = await parsePostViaLLM(url)
  if (!parsed.news.length) throw new Error('未解析到任何新闻')

  const now = new Date()
  const data = formatSavedData({
    ...parsed,
    date,
    image: `${IMAGE_CDN_BASE}/${date}.png`,
    created: localeTime(now),
    created_at: now.getTime(),
    updated: localeTime(now),
    updated_at: now.getTime(),
  })

  await saveData(data)
  return data
}

async function main(): Promise<void> {
  const url = getArg('url')
  const date = getArg('date') || localeDate()

  if (!url) throw new Error('缺少 --url 参数')
  if (!isValidDateFormat(date)) throw new Error(`无效的日期格式: ${date}，应为 YYYY-MM-DD`)

  if (hasData(date) && hasImage(date)) {
    log(`[${date}] 数据与图片已存在，跳过`)
    return
  }

  if (hasData(date)) log(`[${date}] 数据已存在，仅生成图片`)

  const data = (await loadData(date)) ?? (await createData(url, date))

  await saveImage(date, await renderCard(data))
  log(`[${date}] 更新完成`)
}

main().catch(error => {
  console.error('更新失败:', error instanceof Error ? error.message : error)
  process.exit(1)
})
