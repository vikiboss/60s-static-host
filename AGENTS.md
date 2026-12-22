# AGENTS.md

## Project Overview

This is a news aggregation service that manually accepts an article URL, parses it using DeepSeek LLM, and generates static JSON data and PNG images for hosting. Updates are triggered manually via CLI or GitHub Actions `workflow_dispatch` and uses Bun as the runtime.

## Core Architecture

### Main Update Flow (src/update-60s.ts)

The entry point orchestrates the entire update process in one linear flow:

1. **Input Handling**: Requires `--url=<article URL>`, accepts optional `--date=YYYY-MM-DD` (defaults to current date)
2. **Data Check**: Skips if both JSON and PNG already exist for the date; regenerates only the image if JSON exists
3. **Article Parsing**: Fetches the article HTML and parses it with DeepSeek LLM
4. **Render & Save**: Formats with pangu spacing, writes JSON to `static/60s/`, renders PNG to `static/images/`

### Service Modules

- **parser.ts**: Fetches the article HTML and extracts news array, cover image, and daily tip using DeepSeek (Vercel AI SDK) with a Zod schema
- **renderer.tsx**: Renders `NewsCard` to static HTML, inlines the local font, and screenshots it with Puppeteer (2x device scale factor)
- **storage.ts**: Plain functions for reading/writing JSON and optimized PNG files (Sharp, compression level 9, palette mode)

### Component Structure

- **components/news.tsx**: React component for news card rendering (used by renderer service)

## Development Commands

```bash
# Run update with article URL (uses current date)
bun run update --url=https://mp.weixin.qq.com/s/xxxxx

# Run update for specific date
bun run update --url=https://mp.weixin.qq.com/s/xxxxx --date=2025-10-08

# Parse only and print result (for debugging)
bun run debug [url]
```

## Environment Variables

Required for production:
- `DEEPSEEK_API_KEY`: DeepSeek official API key for LLM parsing

## CI/CD (GitHub Actions)

The `.github/workflows/update.yaml` workflow:
- Runs manually via `workflow_dispatch` with a required `url` input and optional `date` input (defaults to today)
- Installs Bun and caches Chromium binary
- Commits and pushes changes under `static/` if any are produced

## Data Format

All data follows this structure (see README.md for full example):
- `date`: YYYY-MM-DD string
- `news`: Array of 15 news items (cleaned, no prefixes/suffixes)
- `cover`: Article cover image URL
- `image`: CDN URL pointing to generated PNG in this repo
- `tip`: Daily inspirational quote
- `link`: Article URL (cleaned)
- `created`/`updated`: Human-readable timestamps
- `created_at`/`updated_at`: Unix milliseconds

## Key Constants (src/constants.ts)

- Static paths: `static/60s` for JSON, `static/images` for PNG
- User agent string for fetching article HTML
- `IMAGE_CDN_BASE`: CDN base URL written to the `image` field

## API Endpoints & CDN Distribution

The service provides public CDN access for both JSON and PNG files:

**JSON Data:**
- jsDelivr: `https://cdn.jsdelivr.net/gh/vikiboss/60s-static-host@main/static/60s/[date].json`
- jsDelivr Mirror: `https://cdn.jsdmirror.com/gh/vikiboss/60s-static-host@main/static/60s/[date].json`

**PNG Images:**
- jsDelivr: `https://cdn.jsdelivr.net/gh/vikiboss/60s-static-host@main/static/images/[date].png`
- jsDelivr Mirror: `https://cdn.jsdmirror.com/gh/vikiboss/60s-static-host@main/static/images/[date].png`

Replace `[date]` with `YYYY-MM-DD` format (e.g., `2025-01-15`)

## Static Homepage (static/index.html)

The project homepage features:
- Modern dark theme with gradient backgrounds and hover effects
- Real-time data preview with date selector (loads from jsDelivr CDN)
- Interactive JSON and image viewer
- One-click copy buttons for API endpoints
- Responsive design with mobile support
- Auto-loads today's data on page load

## Troubleshooting

- LLM parsing requires DeepSeek API key
- Chromium executable path differs between CI (`.chromium/chrome-linux/chrome`) and local (`/Applications/Google Chrome.app`)
- The homepage loads data from jsDelivr CDN for better performance and caching
