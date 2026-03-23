import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const CACHE_KEY = 'geotrack_news_v4'
const CACHE_TTL = 60 * 60 * 1000

function fmtDate(dateStr) {
  try {
    const d = new Date(dateStr)
    if (isNaN(d)) return ''
    return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch { return '' }
}

function SkeletonCard() {
  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden animate-pulse">
      <div className="h-44 bg-surface" />
      <div className="p-4 flex flex-col gap-2.5">
        <div className="h-3 w-24 bg-surface rounded-full" />
        <div className="h-4 bg-surface rounded" />
        <div className="h-4 w-3/4 bg-surface rounded" />
        <div className="h-3 w-1/3 bg-surface rounded mt-2" />
      </div>
    </div>
  )
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border last:border-0 animate-pulse">
      <div className="w-9 h-9 rounded-lg bg-surface shrink-0" />
      <div className="flex-1 flex flex-col gap-1.5">
        <div className="h-3 w-20 bg-surface rounded-full" />
        <div className="h-4 w-4/5 bg-surface rounded" />
      </div>
      <div className="h-3 w-16 bg-surface rounded-full shrink-0" />
    </div>
  )
}

export default function NoticiasPage() {
  const [articles,   setArticles]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [errorMsg,   setErrorMsg]   = useState(null)

  useEffect(() => { load() }, [])

  async function load(forceRefresh = false) {
    setLoading(true)
    setErrorMsg(null)

    if (!forceRefresh) {
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
        if (cached && Date.now() - cached.ts < CACHE_TTL && cached.articles?.length) {
          setArticles(cached.articles)
          setLastUpdate(new Date(cached.ts))
          setLoading(false)
          return
        }
      } catch {}
    }

    try {
      const { data, error } = await supabase.functions.invoke('fetch-rss')
      if (error) throw error

      const all = data?.articles ?? []
      if (all.length > 0) {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ articles: all, ts: Date.now() }))
        setArticles(all)
        setLastUpdate(new Date())
        if (data.errors?.length) {
          console.warn('[noticias] feeds parcialmente fallidos:', data.errors)
        }
      } else {
        const errList = (data?.errors ?? []).map(e => e.source ? `${e.source}: ${e.reason}` : e.reason).join(' | ')
        console.error('[noticias] todos los feeds fallaron:', errList)
        setErrorMsg(`No se pudo cargar ningún feed. Intenta actualizar más tarde.`)
      }
    } catch (err) {
      console.error('[noticias] error invocando Edge Function:', err)
      setErrorMsg(`Error de conexión: ${err.message ?? err}`)
    }

    setLoading(false)
  }

  const featured = articles.slice(0, 2)
  const rest     = articles.slice(2, 8)

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="text-[17px] font-semibold text-tx">Noticias — Geomática & IA Ambiental</div>
        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />
        {lastUpdate && (
          <span className="text-[12px] text-tx3">
            Actualizado {lastUpdate.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
        <button
          onClick={() => load(true)}
          disabled={loading}
          className="text-[12px] px-3 py-1.5 border border-border text-tx2 rounded-lg hover:border-border2 transition-all disabled:opacity-40"
        >
          ↺ Actualizar
        </button>
      </div>

      {errorMsg && (
        <div className="bg-surface border border-border rounded-xl px-4 py-3 mb-4 text-[12px] text-tx3">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Grid 2 columnas */}
      <div className="grid grid-cols-2 gap-5 mb-4">
        {loading
          ? [0, 1].map(i => <SkeletonCard key={i} />)
          : featured.map((n, i) => (
            <a
              key={i}
              href={n.link}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-card border border-border rounded-2xl overflow-hidden hover:border-em hover:shadow-[0_8px_24px_rgba(0,0,0,0.3)] hover:-translate-y-1 transition-all cursor-pointer block"
            >
              {n.image
                ? <img src={n.image} alt="" className="w-full h-44 object-cover bg-surface" onError={e => { e.currentTarget.style.display = 'none' }} />
                : <div className="h-44 flex items-center justify-center text-[52px] bg-gradient-to-br from-surface to-[#242c2a]">🛰️</div>
              }
              <div className="p-4">
                <span className="inline-block text-[12px] font-semibold px-2 py-0.5 rounded-full mb-2 tracking-wide"
                  style={{ color: n.color, background: n.color + '22', border: `1px solid ${n.color}44` }}>
                  {n.tag}
                </span>
                <div className="text-[15px] font-semibold text-tx leading-snug mb-2 line-clamp-2">{n.title}</div>
                {n.summary && <div className="text-[12px] text-tx3 leading-relaxed mb-3 line-clamp-3">{n.summary}</div>}
                <div className="flex items-center justify-between text-[12px] text-tx3">
                  <span>{n.source}</span>
                  <span>{fmtDate(n.date)}</span>
                </div>
              </div>
            </a>
          ))
        }
      </div>

      {/* Lista */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
          <div className="w-0.5 h-3.5 bg-em rounded-sm" /> Más noticias
        </div>
        <div className="flex flex-col">
          {loading
            ? [0, 1, 2, 3].map(i => <SkeletonRow key={i} />)
            : rest.length === 0
              ? <div className="text-[12px] text-tx3 py-4 text-center">—</div>
              : rest.map((n, i) => (
                <a key={i} href={n.link} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-3 py-2.5 border-b border-border last:border-0 hover:pl-1 transition-all cursor-pointer">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-surface border border-border overflow-hidden text-lg">
                    {n.image
                      ? <img src={n.image} alt="" className="w-full h-full object-cover" onError={e => { e.currentTarget.parentElement.innerHTML = '📰' }} />
                      : '📰'
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-semibold mb-0.5" style={{ color: n.color }}>{n.tag}</div>
                    <div className="text-[14px] font-medium text-tx leading-snug truncate">{n.title}</div>
                  </div>
                  <div className="text-[12px] text-tx3 shrink-0">{fmtDate(n.date)}</div>
                </a>
              ))
          }
        </div>
      </div>
    </div>
  )
}
