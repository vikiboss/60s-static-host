import pangu from 'pangu'

import type { SavedData } from './services/storage'

export function log(...values: unknown[]): void {
  const time = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
  console.log(`[${time}]`, ...values)
}

export function getArg(name: string): string | undefined {
  const prefix = `--${name}=`
  const arg = process.argv.find(a => a.startsWith(prefix))
  return arg?.slice(prefix.length)
}

export function localeDate(ts: number | string | Date = Date.now()): string {
  const date = ts instanceof Date ? ts : new Date(ts)
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Shanghai',
  })
    .format(date)
    .replace(/\//g, '-')
}

export function localeTime(ts: number | string | Date = Date.now()): string {
  const date = ts instanceof Date ? ts : new Date(ts)
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    timeZone: 'Asia/Shanghai',
  }).format(date)
}

export function isValidDateFormat(dateString: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateString)
}

export function formatSavedData(data: SavedData): SavedData {
  return {
    date: data.date,
    news: data.news.map(item => pangu.spaceText(item)),
    cover: data.cover,
    tip: data.tip,
    image: data.image,
    link: data.link,
    created: data.created,
    created_at: data.created_at,
    updated: data.updated,
    updated_at: data.updated_at,
  }
}
