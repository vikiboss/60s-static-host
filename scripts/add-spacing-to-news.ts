import fs from 'node:fs'
import path from 'node:path'
import pangu from 'pangu'
import { PATHS } from '../src/constants'

import type { SavedData } from '../src/services/storage'

const files = fs.readdirSync(PATHS.STATIC_60S).filter(f => f.endsWith('.json')).sort()
let updated = 0

for (const file of files) {
  const filePath = path.join(PATHS.STATIC_60S, file)
  const data: SavedData = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
  const news = data.news.map(item => pangu.spaceText(item))

  if (news.every((item, i) => item === data.news[i])) continue

  data.news = news
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
  updated++
}

console.log(`Total: ${files.length}, updated: ${updated}`)
