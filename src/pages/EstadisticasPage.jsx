import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getWeekKey } from '../stores/timerStore'

function BarChart({ data, color = 'em' }) {
  const max = Math.max(...data.map(d => d.value), 0.1)
  return (
    <div className="flex flex-col gap-2.5">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="text-[12px] text-tx2 w-36 shrink-0 overflow-hidden text-ellipsis whitespace-nowrap">{d.label}</div>
          <div className="flex-1 h-5 bg-surface border border-border rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${color === 'gold' ? 'bg-gradient-to-r from-gold to-gold2' : 'bg-gradient-to-r from-em to-em3'}`}
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
          <div className={`text-[12px] font-semibold font-mono w-12 text-right ${color === 'gold' ? 'text-gold2' : 'text-em3'}`}>
            {d.value}h
          </div>
        </div>
      ))}
    </div>
  )
}

export default function EstadisticasPage() {
  const [range, setRange]   = useState('week')
  const [slots, setSlots]   = useState([])
  const [ops,   setOps]     = useState([])

  useEffect(() => {
    supabase.from('operators').select('id, name').eq('is_active', true).then(({ data }) => setOps(data ?? []))
  }, [])

  useEffect(() => { loadSlots() }, [range])

  async function loadSlots() {
    let q = supabase.from('timesheet_slots').select('operator_id, project_code, week_key')
    if (range === 'week') {
      q = q.eq('week_key', getWeekKey(0))
    } else if (range === 'month') {
      // Last 4 weeks
      const keys = [getWeekKey(0), getWeekKey(-1), getWeekKey(-2), getWeekKey(-3)]
      q = q.in('week_key', keys)
    }
    const { data } = await q
    setSlots(data ?? [])
  }

  // Slots por persona (cada slot = 1h)
  const byPerson = ops.map(op => ({
    label: op.name,
    value: slots.filter(s => s.operator_id === op.id).length,
  })).filter(d => d.value > 0).sort((a, b) => b.value - a.value)

  // Slots por proyecto
  const projMap = {}
  for (const s of slots) {
    if (s.project_code) projMap[s.project_code] = (projMap[s.project_code] ?? 0) + 1
  }
  const byProject = Object.entries(projMap)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 12)

  const totalSlots = slots.length
  const topPerson  = byPerson[0]
  const topProject = byProject[0]

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="text-[17px] font-semibold text-tx">Estadísticas del Equipo</div>
        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />
        <select value={range} onChange={e => setRange(e.target.value)} className="bg-surface border border-border rounded-lg text-tx2 text-[12px] px-3 py-1.5 outline-none cursor-pointer">
          <option value="week">Esta semana</option>
          <option value="month">Últimas 4 semanas</option>
          <option value="all">Todo el tiempo</option>
        </select>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: 'Total equipo',         value: `${totalSlots}h`, sub: `${totalSlots} slots registrados` },
          { label: 'Proyecto más activo',  value: topProject?.label?.substring(0, 18) ?? '—', sub: topProject ? `${topProject.value}h` : '', gold: true },
          { label: 'Persona más activa',   value: topPerson?.label?.split(' ')[0] ?? '—', sub: topPerson ? `${topPerson.value}h` : '' },
        ].map((c, i) => (
          <div key={i} className="relative bg-surface border border-border rounded-xl p-4 overflow-hidden">
            <div className="text-[12px] text-tx3 font-medium mb-2">{c.label}</div>
            <div className={`text-[30px] font-bold leading-tight ${c.gold ? 'text-gold2' : 'text-tx'}`}>{c.value}</div>
            <div className="text-[12px] text-tx3 mt-1">{c.sub}</div>
            <div className={`absolute bottom-0 left-0 right-0 h-[3px] rounded-b-xl bg-gradient-to-r ${c.gold ? 'from-gold to-gold2' : 'from-em to-em3'}`} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
            <div className="w-0.5 h-3.5 bg-em rounded-sm" /> Horas por persona
          </div>
          {byPerson.length === 0
            ? <div className="text-center text-tx3 text-sm py-6">Sin datos para el período seleccionado</div>
            : <BarChart data={byPerson} />}
        </div>

        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
            <div className="w-0.5 h-3.5 bg-gold rounded-sm" /> Horas por proyecto
          </div>
          {byProject.length === 0
            ? <div className="text-center text-tx3 text-sm py-6">Sin datos para el período seleccionado</div>
            : <BarChart data={byProject} color="gold" />}
        </div>
      </div>
    </div>
  )
}
