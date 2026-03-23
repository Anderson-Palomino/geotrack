import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getWeekKey } from '../stores/timerStore'
import { initials } from '../lib/utils'
import { OPERATOR_COLORS } from '../lib/constants'

const MAX_HOURS = 50

function getStatus(h) {
  if (h >= 35) return { label: 'Alta carga', cls: 'text-red-400 border-red-400 bg-[rgba(224,122,95,0.1)]' }
  if (h >= 20) return { label: 'Carga media', cls: 'text-gold2 border-gold bg-[rgba(201,168,76,0.1)]' }
  return { label: 'Disponible', cls: 'text-em3 border-em bg-[rgba(78,203,160,0.1)]' }
}

function getFillColor(h) {
  if (h >= 35) return '#e07a5f'
  if (h >= 20) return '#c9a84c'
  return '#4ecba0'
}

export default function CargaPage() {
  const [operators, setOperators] = useState([])
  const [teamData,  setTeamData]  = useState([])

  const weekKey = getWeekKey(0)

  useEffect(() => { load() }, [])

  async function load() {
    const [{ data: ops }, { data: slots }] = await Promise.all([
      supabase.from('operators').select('id, name, color_index, role').eq('is_active', true).order('name'),
      supabase.from('timesheet_slots').select('operator_id, project_code').eq('week_key', weekKey),
    ])

    const opList = ops ?? []
    const slotList = slots ?? []

    const data = opList.map(op => {
      const mySlots = slotList.filter(s => s.operator_id === op.id)
      const total   = mySlots.length
      const projMap = {}
      for (const s of mySlots) {
        if (s.project_code) projMap[s.project_code] = (projMap[s.project_code] ?? 0) + 1
      }
      return { ...op, total, projMap }
    })

    setOperators(opList)
    setTeamData(data)
  }

  const maxH = Math.max(1, ...teamData.map(u => u.total))

  // Project detail across team
  const allProjs = {}
  for (const u of teamData) {
    for (const [proj, h] of Object.entries(u.projMap)) {
      if (!allProjs[proj]) allProjs[proj] = {}
      allProjs[proj][u.id] = h
    }
  }
  const sortedProjs = Object.entries(allProjs)
    .map(([proj, persons]) => ({ proj, persons, total: Object.values(persons).reduce((s, v) => s + v, 0) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8)

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="text-[17px] font-semibold text-tx">Carga Laboral del Equipo</div>
        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />
        <span className="text-[12px] text-tx3">{weekKey}</span>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {teamData.map(u => {
          const color  = OPERATOR_COLORS[(u.color_index ?? 0) % OPERATOR_COLORS.length]
          const st     = getStatus(u.total)
          const fill   = getFillColor(u.total)
          const pct    = Math.round(u.total / MAX_HOURS * 100)
          const topProjs = Object.entries(u.projMap).sort((a, b) => b[1] - a[1]).slice(0, 4)
          return (
            <div key={u.id} className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 shrink-0"
                  style={{ background: color.bg, borderColor: color.border, color: color.text }}
                >
                  {initials(u.name)}
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-tx leading-tight">{u.name}</div>
                  <div className="text-[12px] text-tx3">{u.role}</div>
                </div>
              </div>
              <span className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-full border inline-block mb-3 ${st.cls}`}>
                {st.label}
              </span>
              <div className="text-[30px] font-bold leading-none mb-0.5" style={{ color: fill }}>
                {u.total}<span className="text-[14px] font-normal text-tx3"> horas</span>
              </div>
              <div className="text-[12px] text-tx3 mb-3">{pct}% de carga estimada (máx {MAX_HOURS}h)</div>
              <div className="h-2 bg-surface border border-border rounded-full overflow-hidden mb-3">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, pct)}%`, background: fill }}
                />
              </div>
              {topProjs.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {topProjs.map(([code, h]) => (
                    <div key={code} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color.border }} />
                      <div className="flex-1 text-[12px] text-tx2 font-mono overflow-hidden text-ellipsis whitespace-nowrap">{code.substring(0, 28)}</div>
                      <div className="text-[12px] text-tx3 shrink-0">{h}h</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[12px] text-tx3">Sin proyectos registrados aún</div>
              )}
            </div>
          )
        })}
      </div>

      {/* Comparative bar chart */}
      <div className="bg-card border border-border rounded-2xl p-5 mb-4">
        <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
          <div className="w-0.5 h-3.5 bg-em rounded-sm" /> Comparativo del equipo
        </div>
        <div className="flex flex-col gap-3">
          {[...teamData].sort((a, b) => b.total - a.total).map(u => {
            const color = OPERATOR_COLORS[(u.color_index ?? 0) % OPERATOR_COLORS.length]
            return (
              <div key={u.id} className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 border"
                  style={{ background: color.bg, borderColor: color.border, color: color.text }}
                >
                  {initials(u.name).substring(0, 2)}
                </div>
                <div className="text-[12px] text-tx2 w-24 shrink-0">{u.name.split(' ')[0]}</div>
                <div className="flex-1 h-5 bg-surface border border-border rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${Math.round(u.total / maxH * 100)}%`, background: `linear-gradient(to right, ${color.border}88, ${color.border})` }}
                  />
                </div>
                <div className="text-[12px] font-semibold font-mono w-10 text-right" style={{ color: color.border }}>{u.total}h</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Project detail */}
      {sortedProjs.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
            <div className="w-0.5 h-3.5 bg-gold rounded-sm" /> Distribución por proyecto
          </div>
          <div className="flex flex-col gap-4">
            {sortedProjs.map(({ proj, persons, total }) => (
              <div key={proj}>
                <div className="flex justify-between mb-2">
                  <span className="text-[12px] font-semibold text-tx font-mono">{proj.substring(0, 32)}</span>
                  <span className="text-[12px] text-em3 font-semibold">{total}h total</span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {Object.entries(persons).map(([opId, h]) => {
                    const op    = operators.find(o => o.id === opId)
                    const color = OPERATOR_COLORS[(op?.color_index ?? 0) % OPERATOR_COLORS.length]
                    return (
                      <div key={opId} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border"
                        style={{ background: color.bg, borderColor: color.border + '44' }}
                      >
                        <div className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold"
                          style={{ background: color.bg, border: `1px solid ${color.border}`, color: color.text }}
                        >
                          {initials(op?.name ?? '').substring(0, 2)}
                        </div>
                        <span className="text-[12px] font-semibold" style={{ color: color.text }}>{h}h</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
