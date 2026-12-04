import { NewsCard } from './components/news'
import { parsePostViaLLM } from './services/parser'
import { renderer } from './services/renderer'
import { storage, type SavedData } from './services/storage'
import { debug, formatSavedData, getInputArgValue, localeDate, localeTime, log } from './utils'

update60s().catch(error => {
  console.error('Error updating 60s:', error)
  process.exit(1)
})

export async function update60s(): Promise<void> {
  const url = getInputArgValue('url')

  debug('inputURL', url || '[EMPTY URL]')

  if (!url) {
    debug('error', 'URL 不能为空')
    process.exit(1)
  }

  await updateWithDataUrl(url)
}

async function saveImage(data: SavedData): Promise<void> {
  await renderer.prepare()
  const buffer = await renderer.render(NewsCard, { data: formatSavedData(data) })
  await renderer.destroy()
  await storage.saveImage(data.date, buffer)
}

async function updateWithDataUrl(url: string) {
  const date = localeDate()

  if (storage.hasData(date) && storage.hasImage(date)) {
    log(`Data & Image of [${date}] already exists, skipped`)
    process.exit(0)
  }

  if (storage.hasData(date)) {
    const data = await storage.loadData(date)

    if (!data) {
      console.warn(`No data found for date: ${date}`)
      process.exit(1)
    }

    log(`Data of [${date}] found, generating image...`)

    await saveImage(data)

    process.exit(0)
  }

  const parsed = await parsePostViaLLM(url).catch(async error => {
    console.warn(`LLM parser failed, retrying... error:`, error)

    try {
      return await parsePostViaLLM(url)
    } catch (error) {
      console.warn(`LLM parser retry failed. error:`, error)
      return null
    }
  })

  if (!parsed) {
    console.warn(`Parse failed, link: ${url}`)
    process.exit(1)
  }

  if (!parsed.news.length) {
    console.warn(`No news found for link: ${url}`)
    process.exit(1)
  }

  debug('parsed', parsed)

  const now = new Date()

  const data: SavedData = {
    date: date,
    ...parsed,
    image: `https://cdn.jsdmirror.com/gh/vikiboss/60s-static-host@main/static/images/${date}.png`,
    cover: parsed.cover,
    link: url,
    created: localeTime(now),
    created_at: now.getTime(),
    updated: localeTime(now),
    updated_at: now.getTime(),
  }

  debug('data', data)

  await storage.saveData(data)
  await saveImage(data)

  log('Update 60s completed')
}
