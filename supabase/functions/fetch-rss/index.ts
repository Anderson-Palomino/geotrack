const corsHeaders = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const FEEDS = [
  { url: 'https://www.gislounge.com/feed/',            source: 'GIS Lounge',       tag: 'GIS · Geomática',    color: '#4ecba0' },
  { url: 'https://blog.qgis.org/feed/',                source: 'QGIS Blog',        tag: 'QGIS · Open Source', color: '#6db8e8' },
  { url: 'https://geospatialworld.net/feed/',          source: 'Geospatial World',  tag: 'Geoespacial',        color: '#c9a84c' },
  { url: 'https://www.esri.com/arcgis-blog/feed/',     source: 'ESRI Blog',        tag: 'ArcGIS · ESRI',      color: '#9b89c4' },
]

function getText(xml: string, tag: string): string {
  const m = xml.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`, 'i'))
    || xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  return m?.[1]?.trim() ?? ''
}

function getAttr(xml: string, tag: string, attr: string): string {
  const m = xml.match(new RegExp(`<${tag}[^>]+${attr}=["']([^"']+)["']`, 'i'))
  return m?.[1] ?? ''
}

function getImage(itemXml: string): string | null {
  // media:content url
  let m = itemXml.match(/<media:content[^>]+url=["']([^"']+)["']/i)
  if (m) return m[1]
  // enclosure url
  m = itemXml.match(/<enclosure[^>]+url=["']([^"']+)["']/i)
  if (m) return m[1]
  // media:thumbnail url
  m = itemXml.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)
  if (m) return m[1]
  // img in description
  const desc = getText(itemXml, 'description')
  m = desc.match(/<img[^>]+src=["']([^"']+)["']/i)
  return m?.[1] ?? null
}

function parseItems(xml: string, feed: typeof FEEDS[0]) {
  const itemMatches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)]
  return itemMatches.slice(0, 4).map(m => {
    const itemXml = m[1]
    const title   = getText(itemXml, 'title').replace(/&#\d+;/g, '').trim()
    const desc    = getText(itemXml, 'description').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').substring(0, 220)
    const link    = getText(itemXml, 'link') || getAttr(itemXml, 'link', 'href') || ''
    const date    = getText(itemXml, 'pubDate') || getText(itemXml, 'published') || ''
    const image   = getImage(itemXml)
    return { title, summary: desc, link, date, image, source: feed.source, tag: feed.tag, color: feed.color }
  }).filter(a => a.title && a.link)
}

async function fetchFeed(feed: typeof FEEDS[0]) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GeoTrack/1.0)' },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const xml = await res.text()
    const items = parseItems(xml, feed)
    if (items.length === 0) throw new Error('Sin items')
    return items
  } finally {
    clearTimeout(timer)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const results = await Promise.allSettled(FEEDS.map(fetchFeed))

    const articles = results
      .filter(r => r.status === 'fulfilled')
      .flatMap(r => (r as PromiseFulfilledResult<ReturnType<typeof parseItems>>).value)
      .filter(a => a.title)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    const errors = results.filter(r => r.status === 'rejected').map((r, i) => ({
      source: FEEDS[i]?.source,
      reason: (r as PromiseRejectedResult).reason?.message,
    }))

    return new Response(
      JSON.stringify({ articles, errors }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ articles: [], errors: [{ reason: String(err) }] }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
