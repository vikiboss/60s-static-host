import fs from 'node:fs'
import { hasImage, loadData, saveImage } from '../src/services/storage'
import { renderCard } from '../src/services/renderer'
import { PATHS } from '../src/constants'
import { log } from '../src/utils'

const dates = fs
  .readdirSync(PATHS.STATIC_60S)
  .filter(file => file.endsWith('.json'))
  .map(file => file.replace('.json', ''))
  .filter(date => !hasImage(date))
  .sort()

if (!dates.length) {
  log('All images already exist!')
  process.exit(0)
}

log(`Generating ${dates.length} missing images...`)

for (const date of dates) {
  const data = await loadData(date)
  if (!data) continue

  try {
    await saveImage(date, await renderCard(data))
  } catch (error) {
    console.error(`Failed to generate image for ${date}:`, error)
  }
}
