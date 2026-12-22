import { existsSync } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { PATHS } from '../constants'
import { log } from '../utils'

export interface ParsedArticle {
  link: string
  news: string[]
  tip: string
  cover: string
}

export interface SavedData extends ParsedArticle {
  date: string
  image: string
  created: string
  created_at: number
  updated: string
  updated_at: number
}

const dataPath = (date: string) => path.join(PATHS.STATIC_60S, `${date}.json`)
const imagePath = (date: string) => path.join(PATHS.STATIC_IMAGES, `${date}.png`)

export const hasData = (date: string) => existsSync(dataPath(date))
export const hasImage = (date: string) => existsSync(imagePath(date))

export async function loadData(date: string): Promise<SavedData | null> {
  if (!hasData(date)) return null
  return JSON.parse(await fs.readFile(dataPath(date), 'utf-8'))
}

export async function saveData(data: SavedData): Promise<void> {
  await fs.mkdir(PATHS.STATIC_60S, { recursive: true })
  await fs.writeFile(dataPath(data.date), JSON.stringify(data, null, 2))
  log(`Data of [${data.date}] saved`)
}

export async function saveImage(date: string, image: Buffer): Promise<void> {
  await fs.mkdir(PATHS.STATIC_IMAGES, { recursive: true })

  const optimized = await sharp(image)
    .png({ compressionLevel: 9, quality: 95, palette: true, effort: 10 })
    .toBuffer()

  await fs.writeFile(imagePath(date), optimized)

  const mb = (n: number) => (n / 1024 / 1024).toFixed(2)
  log(`Image of [${date}] saved (${mb(image.length)}MB → ${mb(optimized.length)}MB)`)
}
