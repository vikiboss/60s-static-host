import { createDeepSeek } from '@ai-sdk/deepseek'
import { generateText, Output } from 'ai'
import { load } from 'cheerio'
import { z } from 'zod'
import { USER_AGENT } from '../constants'
import { log } from '../utils'

import type { ParsedArticle } from './storage'

const DEEPSEEK_MODEL = 'deepseek-flash'

const SYSTEM_PROMPT = `
# 你是一个 HTML 结构解析工具，能够熟练、完美的完成 HTML 内容解析和文本优化目标。接下来你需要解析一个微信公众号文章的 HTML，并按照要求通过指定的 JSON 格式返回指定的内容。

## 返回 JSON 字段说明

- news: 新闻列表，string[] 类型，大概 15 条，以具实际况决定，是 html 里正文的主要内容。
- cover: 新闻封面图片 URL，string 类型，在 "今日简报" 标题下面方、农历等信息的上面的长方形封面图片，如果不存在则返回空字符串。
- tip: 每日一句，string 类型，可能是【微语】、【每日一句】、【每日金句】 等 prefix 文本的后面，通常是文章的最后一段。

## 针对每一项新闻文本的要求

- 移除每条新闻的前缀序号和标点或其他标记和末尾的标点符号。
- 移除可能出现在新闻后面的广告，如"；公众号：每天100秒看世界"类似格式。
- 移除可能存在的异常字符、转义字符，如 "\\n"、"\\t"、"&nbsp;" 等。
- 保持原文内容，不要添加或删除空格，文本格式化将在后续处理中完成。

你完全遵循原始 HTML 文本内容，不会添加、构造任何不存在的新闻和 URL 链接。 以下是示例解析结果的格式和 URL 格式，仅供参考。请以实际 HTML 为准。

## 示例格式

请不要返回示例数据或基于这个数据进行生成。请遵循原文进行解析。

{
  "news": [
      "中央气象台：25日至29日寒潮来袭，我国大部地区降温剧烈，大部地区气温下降 8～12℃，局地最高降幅超 20℃",
      "民政部：截至2024年底，我国60岁及以上老年人口达到3.1亿，占总人口22%",
      "海南10岁小孩哥出海钓鱼从陵水漂流一夜到三亚，邻居：捕鱼遇风浪被漂走，系疍家人水性好，家长：回家怕挨打又躲起来了",
      "加拿大、德国、英国、芬兰、丹麦等国提醒本国赴美公民：小心被捕",
      "宇树科技发布 H2 仿生人形机器人：身高180cm，重70kg，能跳舞会武术还能走猫步",
      "统计局：今年前三季度国内GDP 1015036亿元，同比增长5.2%；专家分析完成全年5%左右的目标概率较大"
  ],
  "cover": "https://mmbiz.qpic.cn/sz_mmbiz_png/O3P1rGdfJibIX7H04XgRWzlvibEHuj3rBSEoIElyBGOumg51zy9okALUEia96Ezqc66jccSzgNnUPBNHvnXKSowqg/640?wx_fmt=png&from=appmsg&tp=webp&wxfrom=5&wx_lazy=1",
  "tip": "人生中有些事，不竭尽全力，你永远无法知晓自己的出色"
}
`

const RESULT_SCHEMA = z.object({
  news: z.array(z.string()),
  cover: z.string(),
  tip: z.string(),
})

export async function parsePostViaLLM(link: string): Promise<ParsedArticle> {
  const apiKey = process.env.DEEPSEEK_API_KEY
  if (!apiKey) throw new Error('未配置 DEEPSEEK_API_KEY')

  const html = await fetch(link, { headers: { 'User-Agent': USER_AGENT } })
    .then((r) => r.text())
    .catch(() => fetch(link).then((r) => r.text()))

  if (html.includes('wappoc_appmsgcaptcha') || html.includes('环境异常')) {
    throw new Error(
      '该链接被微信环境验证拦截，请改用永久链接（如 https://mp.weixin.qq.com/s/xxxx）',
    )
  }

  const mainHtml = load(html)('#page-content').html()
  if (!mainHtml) throw new Error('未找到文章正文 #page-content')

  const startedAt = performance.now()
  const deepseek = createDeepSeek({ apiKey })

  const { output } = await generateText({
    model: deepseek(DEEPSEEK_MODEL),
    system: SYSTEM_PROMPT,
    prompt: mainHtml,
    output: Output.object({ schema: RESULT_SCHEMA }),
    maxRetries: 3,
    // DeepSeek 不支持原生 JSON schema，AI SDK 会把 schema 注入 system prompt 走兼容模式，该 warning 可忽略
    onWarning: () => {},
    providerOptions: {
      deepseek: { thinking: { type: 'disabled' } },
    },
  })

  log(`LLM parsed in ${Math.round(performance.now() - startedAt)}ms`)

  return { link: getRealLink(html, link), ...output }
}

function getRealLink(html: string, fallback: string): string {
  const block = html.match(/window\.__moon_initcallback\s*=\s*function[\s\S]*?<\/script>/)?.[0]
  if (!block) return fallback

  const field = (name: string) => block.match(new RegExp(`${name}:\\s*"([^"]*)"`))?.[1] ?? ''
  const biz = field('biz')
  const mid = field('mid')
  const idx = field('idx')
  const sn = field('sn')

  if (!biz || !mid || !idx || !sn) return fallback

  try {
    const url = new URL(`https://mp.weixin.qq.com/s?__biz=${biz}&mid=${mid}&idx=${idx}&sn=${sn}`)
    const valid =
      url.protocol === 'https:' &&
      url.hostname === 'mp.weixin.qq.com' &&
      /^[A-Za-z0-9+/=]+$/.test(biz) &&
      /^\d+$/.test(mid) &&
      /^\d+$/.test(idx) &&
      /^[0-9a-f]+$/i.test(sn)

    return valid ? url.href : fallback
  } catch {
    return fallback
  }
}
