import fs from 'node:fs'
import { renderCard } from '../src/services/renderer'
import { loadData } from '../src/services/storage'

const data = await loadData('2026-12-21')
if (!data) throw new Error('No data found')

fs.writeFileSync('test/screenshot.png', await renderCard(data))
