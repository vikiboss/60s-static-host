import fs from 'node:fs'
import path from 'node:path'
import { IMAGE_CDN_BASE, PATHS } from '../src/constants'

import type { SavedData } from '../src/services/storage'

const files = fs.readdirSync(PATHS.STATIC_60S).filter(f => f.endsWith('.json')).sort()
let updated = 0

for (const file of files) {
  const filePath = path.join(PATHS.STATIC_60S, file)
  const date = file.replace('.json', '')
  const data: SavedData = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
  const expected = `${IMAGE_CDN_BASE}/${date}.png`

  if (data.image === expected) continue

  data.image = expected
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
  updated++
}

console.log(`Total: ${files.length}, updated: ${updated}`)
