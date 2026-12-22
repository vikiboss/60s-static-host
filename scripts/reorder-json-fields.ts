import fs from 'node:fs'
import path from 'node:path'
import { PATHS } from '../src/constants'
import { formatSavedData } from '../src/utils'

import type { SavedData } from '../src/services/storage'

const files = fs.readdirSync(PATHS.STATIC_60S).filter(f => f.endsWith('.json')).sort()

for (const file of files) {
  const filePath = path.join(PATHS.STATIC_60S, file)
  const data: SavedData = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
  fs.writeFileSync(filePath, JSON.stringify(formatSavedData(data), null, 2), 'utf-8')
}

console.log(`Reordered ${files.length} files`)
