import { useEffect, useState, useRef } from 'react'
import { ChevronLeft, ChevronRight, Copy, Download, Trash2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { getWeekKey } from '../stores/timerStore'

const DAYS  = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado']
const HOURS = ['8-9AM','9-10AM','10-11AM','11-12AM','12-1PM','1-2PM','2-3PM','3-4PM','4-5PM','5-6PM']

function weekKeyToLabel(key) {
  const m = key.match(/(\d+)-W(\d+)/)
  if (!m) return key
  const yr = parseInt(m[1]), wn = parseInt(m[2])
  const jan4 = new Date(yr, 0, 4)
  const mon  = new Date(jan4.getTime() + (wn - 1) * 7 * 86400000)
  mon.setDate(mon.getDate() - ((mon.getDay() || 7) - 1))
  const sat  = new Date(mon); sat.setDate(mon.getDate() + 5)
  const fmt  = d => d.toLocaleDateString('es-PE', { day:'2-digit', month:'short' })
  return `Sem ${wn} · ${fmt(mon)} – ${fmt(sat)} ${yr}`
}

// Modal para editar celda
function CellModal({ cell, projects, onSave, onClose }) {
  const [value, setValue] = useState(cell.current || '')
  const inpRef = useRef()

  useEffect(() => { setTimeout(() => inpRef.current?.focus(), 100) }, [])

  function handleKey(e) {
    if (e.key === 'Enter') onSave(value.trim())
    if (e.key === 'Escape') onClose()
  }

  return (
    <div className="fixed inset-0 z-30 bg-black/70 flex items-center justify-center" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-card border border-border2 rounded-2xl p-6 w-[420px] max-w-[95vw] shadow-2xl">
        <div className="text-[15px] font-semibold text-tx mb-1">Editar celda</div>
        <div className="text-[12px] text-tx3 mb-4">{cell.user} · {cell.day} · {cell.slot}</div>
        <input
          ref={inpRef}
          className="w-full bg-surface border border-border rounded-lg text-tx text-[13px] px-3 py-2 outline-none font-mono focus:border-em2 transition-colors mb-3"
          placeholder="Código de proyecto..."
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKey}
        />
        {/* Suggestions */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {projects.slice(0, 8).map(p => (
            <button
              key={p.id}
              onClick={() => setValue(p.code)}
              className="text-[12px] px-2.5 py-1 bg-surface border border-border rounded-full cursor-pointer font-mono transition-all hover:border-em2"
              style={{ color: p.color }}
            >
              {p.code.substring(0, 18)}
            </button>
          ))}
        </div>
        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-[12px] border border-border text-tx2 rounded-lg hover:border-border2 transition-all">Cancelar</button>
          <button onClick={() => onSave(value.trim())} className="px-4 py-2 text-[12px] border border-em text-em3 bg-[rgba(78,203,160,0.08)] rounded-lg hover:bg-[rgba(78,203,160,0.18)] transition-all">Guardar</button>
        </div>
      </div>
    </div>
  )
}

export default function TimesheetPage() {
  const operator = useAuthStore(s => s.currentOperator)
  const [operators, setOperators] = useState([])
  const [projects,  setProjects]  = useState([])
  const [grid,      setGrid]      = useState({})   // { "operatorId__weekKey__day__slot": code }
  const [weekKey,   setWeekKey]   = useState(getWeekKey(0))
  const [filterUser, setFilterUser] = useState('')
  const [availWeeks, setAvailWeeks] = useState([getWeekKey(0)])
  const [editCell,  setEditCell]  = useState(null)
  const [isGuest]                 = useState(!operator)

  const isCurrentWeek = weekKey === getWeekKey(0)

  useEffect(() => {
    supabase.from('operators').select('id, name, color_index').eq('is_active', true).order('name')
      .then(({ data }) => {
        setOperators(data ?? [])
        if (data?.length && !filterUser) setFilterUser(operator?.id ?? data[0]?.id)
      })
    supabase.from('timesheet_projects').select('*').order('created_at').then(({ data }) => setProjects(data ?? []))
  }, [])

  useEffect(() => { if (filterUser) loadWeeks() }, [filterUser])
  useEffect(() => { if (filterUser) loadGrid()  }, [filterUser, weekKey])

  async function loadWeeks() {
    const { data } = await supabase.from('timesheet_slots')
      .select('week_key').eq('operator_id', filterUser)
    const keys = [...new Set((data ?? []).map(r => r.week_key))]
    if (!keys.includes(getWeekKey(0))) keys.unshift(getWeekKey(0))
    setAvailWeeks(keys.sort().reverse())
  }

  async function loadGrid() {
    const { data } = await supabase.from('timesheet_slots')
      .select('day, hour_slot, project_code')
      .eq('operator_id', filterUser)
      .eq('week_key', weekKey)
    const map = {}
    for (const r of data ?? []) map[`${r.day}__${r.hour_slot}`] = r.project_code
    setGrid(map)
  }

  async function saveCell(day, slot, value) {
    if (isGuest) return
    if (value) {
      await supabase.from('timesheet_slots').upsert({
        operator_id: filterUser, week_key: weekKey, day, hour_slot: slot, project_code: value,
        updated_at: new Date().toISOString()
      }, { onConflict: 'operator_id,week_key,day,hour_slot' })
      setGrid(g => ({ ...g, [`${day}__${slot}`]: value }))
    } else {
      await supabase.from('timesheet_slots').delete()
        .eq('operator_id', filterUser).eq('week_key', weekKey).eq('day', day).eq('hour_slot', slot)
      setGrid(g => { const n = { ...g }; delete n[`${day}__${slot}`]; return n })
    }
    setEditCell(null)
  }

  function openCell(day, slot) {
    if (!isCurrentWeek) return
    const user = operators.find(o => o.id === filterUser)?.name ?? ''
    setEditCell({ day, slot, user, current: grid[`${day}__${slot}`] ?? '' })
  }

  async function copyTimesheet() {
    let tsv = 'DÍA\t' + HOURS.join('\t') + '\n'
    DAYS.forEach(day => {
      tsv += day
      HOURS.forEach(h => { tsv += '\t' + (grid[`${day}__${h}`] ?? '') })
      tsv += '\n'
    })
    await navigator.clipboard.writeText(tsv)
    alert('Tabla copiada → pega en Excel con Ctrl+V')
  }

  async function exportCSV() {
    const user = operators.find(o => o.id === filterUser)?.name ?? 'operador'
    let csv = 'DÍA,' + HOURS.join(',') + '\n'
    DAYS.forEach(day => {
      csv += day
      HOURS.forEach(h => { csv += ',' + (grid[`${day}__${h}`] ? `"${grid[`${day}__${h}`]}"` : '') })
      csv += '\n'
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }))
    a.download = `timesheet_${user.replace(' ', '_')}_${weekKey}.csv`
    a.click()
  }

  async function clearSheet() {
    if (!confirm('¿Limpiar tu timesheet de esta semana?')) return
    await supabase.from('timesheet_slots').delete()
      .eq('operator_id', filterUser).eq('week_key', weekKey)
    setGrid({})
  }

  const todayDay = { 1:'Lunes',2:'Martes',3:'Miércoles',4:'Jueves',5:'Viernes',6:'Sábado' }[new Date().getDay()]

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <div className="text-[17px] font-semibold text-tx">Timesheet Semanal</div>
        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />

        <select value={filterUser} onChange={e => setFilterUser(e.target.value)}
          className="bg-surface border border-border rounded-lg text-tx2 text-[12px] px-3 py-1.5 outline-none cursor-pointer">
          {operators.map(op => <option key={op.id} value={op.id}>{op.name}</option>)}
        </select>

        <select value={weekKey} onChange={e => setWeekKey(e.target.value)}
          className="bg-surface border border-border rounded-lg text-tx2 text-[12px] px-3 py-1.5 outline-none cursor-pointer">
          {availWeeks.map(w => (
            <option key={w} value={w}>{weekKeyToLabel(w)}{w === getWeekKey(0) ? ' ★' : ''}</option>
          ))}
        </select>
      </div>

      {!isCurrentWeek && (
        <div className="text-[12px] text-tx3 bg-surface border border-border rounded-lg px-4 py-2 mb-4">
          📅 Semana histórica — solo lectura
        </div>
      )}

      {/* Grid */}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full border-collapse" style={{ minWidth: 820 }}>
          <thead>
            <tr className="bg-bg3">
              <th className="border border-border px-3 py-2.5 text-left text-[12px] font-semibold text-tx min-w-[120px]">DÍA</th>
              {HOURS.map(h => (
                <th key={h} className="border border-border px-1 py-2.5 text-center text-[12px] font-semibold text-tx2 min-w-[88px]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map(day => (
              <tr key={day} className={day === todayDay && isCurrentWeek ? 'bg-[rgba(78,203,160,0.03)]' : ''}>
                <th className={`border border-border px-3 py-0 text-left text-[12px] font-semibold bg-bg3 min-w-[120px] ${day === todayDay && isCurrentWeek ? 'text-em3' : 'text-tx'}`}>
                  {day}
                </th>
                {HOURS.map(slot => {
                  const val = grid[`${day}__${slot}`]
                  return (
                    <td key={slot} className="border border-border p-0 h-[38px]">
                      <div
                        onClick={() => openCell(day, slot)}
                        className={`h-full flex items-center justify-center text-center text-[12px] leading-tight px-1 transition-all
                          ${isCurrentWeek ? 'cursor-pointer' : 'cursor-default'}
                          ${val
                            ? 'text-em3 font-semibold bg-[rgba(45,140,110,0.15)] hover:bg-[rgba(45,140,110,0.25)]'
                            : 'text-tx3 hover:bg-[rgba(78,203,160,0.06)]'}
                        `}
                        title={val || ''}
                      >
                        {val ? (val.length > 16 ? val.substring(0, 16) + '…' : val) : (isCurrentWeek ? '·' : '')}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-4 flex-wrap">
        <button onClick={copyTimesheet} className="flex items-center gap-2 px-4 py-2 text-[12px] border border-em text-em3 bg-[rgba(78,203,160,0.08)] rounded-lg hover:bg-[rgba(78,203,160,0.15)] transition-all">
          <Copy size={13} /> Copiar para Excel
        </button>
        <button onClick={exportCSV} className="flex items-center gap-2 px-4 py-2 text-[12px] border border-border text-tx2 rounded-lg hover:border-border2 transition-all">
          <Download size={13} /> Exportar CSV
        </button>
        {isCurrentWeek && (
          <button onClick={clearSheet} className="flex items-center gap-2 px-4 py-2 text-[12px] border border-border text-tx3 rounded-lg hover:border-red-400 hover:text-red-400 transition-all">
            <Trash2 size={13} /> Limpiar semana actual
          </button>
        )}
      </div>

      {editCell && (
        <CellModal
          cell={editCell}
          projects={projects}
          onSave={v => saveCell(editCell.day, editCell.slot, v)}
          onClose={() => setEditCell(null)}
        />
      )}
    </div>
  )
}
