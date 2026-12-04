import pangu from 'pangu'

console.log(
  pangu.spaceText('日本小林制药“保健品事件”最新研究：超3400人就医，仅三成患者肾功能基本恢复'),
)

async function getRealURL(url: string) {
  const html = await (
    await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
      },
    })
  ).text()

  const biz = html.match(/biz: "(?<biz>[^"]+)"/)?.groups?.biz ?? ''
  const mid = html.match(/mid: "(?<mid>[^"]+)"/)?.groups?.mid ?? ''
  const idx = html.match(/idx: "(?<idx>[^"]+)"/)?.groups?.idx ?? ''
  const sn = html.match(/sn: "(?<sn>[^"]+)"/)?.groups?.sn ?? ''

  return `http://mp.weixin.qq.com/s?__biz=${biz}&mid=${mid}&idx=${idx}&sn=${sn}`
}
