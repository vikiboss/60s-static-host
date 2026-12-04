import path from 'node:path'

export const IS_IN_CI = !!process.env.CI

export const USER_AGENT =
  'MMozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'

export const PROJECT_ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '')

export const PATHS = {
  STATIC_60S: path.resolve(PROJECT_ROOT, 'static/60s'),
  STATIC_IMAGES: path.resolve(PROJECT_ROOT, 'static/images'),
}
