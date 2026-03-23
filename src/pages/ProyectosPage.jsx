import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'

const PROJ_COLORS = ['#4ecba0','#6db8e8','#c9a84c','#e07a5f','#9b89c4','#7ecba0','#8db8e8','#e8946a','#a4c84c','#c86db8']

export default function ProyectosPage() {
  const operator  = useAuthStore(s => s.currentOperator)
  const [projects, setProjects] = useState([])
  const [slotMap,  setSlotMap]  = useState({})  // { projectCode: slotCount }
  const [showAdd,  setShowAdd]  = useState(false)
  const [newCode,  setNewCode]  = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    const [{ data: projs }, { data: slots }] = await Promise.all([
      supabase.from('timesheet_projects').select('*').order('created_at'),
      supabase.from('timesheet_slots').select('project_code'),
    ])
    setProjects(projs ?? [])
    const map = {}
    for (const s of slots ?? []) {
      map[s.project_code] = (map[s.project_code] ?? 0) + 1
    }
    setSlotMap(map)
  }

  async function handleAdd() {
    const code = newCode.trim().toUpperCase()
    if (!code) return
    if (projects.find(p => p.code.toLowerCase() === code.toLowerCase())) {
      alert('Ese código ya existe')
      return
    }
    const color = PROJ_COLORS[projects.length % PROJ_COLORS.length]
    await supabase.from('timesheet_projects').insert({ code, color, created_by: operator?.id })
    setNewCode(''); setShowAdd(false)
    load()
  }

  async function handleDelete(proj) {
    if (!confirm(`¿Eliminar "${proj.code}"?\nSe mantendrán los slots registrados.`)) return
    await supabase.from('timesheet_projects').delete().eq('id', proj.id)
    load()
  }

  const maxSlots = Math.max(...projects.map(p => slotMap[p.code] ?? 0), 1)

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="text-[17px] font-semibold text-tx">Proyectos</div>
        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />
        <button
          onClick={() => setShowAdd(s => !s)}
          className="flex items-center gap-2 px-4 py-2 text-[12px] border border-em text-em3 bg-[rgba(78,203,160,0.08)] rounded-lg hover:bg-[rgba(78,203,160,0.18)] transition-all"
        >
          <Plus size={13} /> Agregar código
        </button>
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="bg-card border border-border2 rounded-xl p-4 mb-4 flex gap-2 items-end">
          <div className="flex-1">
            <div className="text-[12px] text-tx3 mb-1">Código del proyecto</div>
            <input
              autoFocus
              className="w-full bg-surface border border-border rounded-lg text-tx text-[13px] px-3 py-2 outline-none font-mono focus:border-em2 transition-colors"
              placeholder="Ej: AS-0333-01_2025-REPSOL"
              value={newCode}
              onChange={e => setNewCode(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setShowAdd(false) }}
            />
          </div>
          <button onClick={handleAdd} className="px-4 py-2 text-[12px] border border-em text-em3 bg-[rgba(78,203,160,0.08)] rounded-lg hover:bg-[rgba(78,203,160,0.18)] transition-all">
            Agregar
          </button>
          <button onClick={() => setShowAdd(false)} className="px-4 py-2 text-[12px] border border-border text-tx2 rounded-lg hover:border-border2 transition-all">
            Cancelar
          </button>
        </div>
      )}

      {/* Bar chart */}
      <div className="bg-card border border-border rounded-2xl p-5 mb-4">
        <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
          <div className="w-0.5 h-3.5 bg-em rounded-sm" /> Slots totales por proyecto
        </div>
        {projects.length === 0
          ? <div className="text-center text-tx3 text-sm py-6">Sin proyectos aún</div>
          : (
          <div className="flex flex-col gap-3">
            {projects.map(p => {
              const slots = slotMap[p.code] ?? 0
              return (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
                  <div className="text-[12px] font-mono w-44 shrink-0 overflow-hidden text-ellipsis whitespace-nowrap" style={{ color: p.color }}>{p.code}</div>
                  <div className="flex-1 h-5 bg-surface border border-border rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${(slots / maxSlots) * 100}%`, background: p.color, opacity: 0.7 }}
                    />
                  </div>
                  <div className="text-[12px] font-semibold font-mono w-14 text-right" style={{ color: p.color }}>{slots}h</div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* List */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
          <div className="w-0.5 h-3.5 bg-em rounded-sm" /> Lista de códigos
        </div>
        <div className="flex flex-col gap-2">
          {projects.length === 0 && (
            <div className="text-center text-tx3 text-sm py-6">Sin proyectos. Agrega un código arriba.</div>
          )}
          {projects.map(p => {
            const slots = slotMap[p.code] ?? 0
            return (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3 bg-surface border border-border rounded-xl hover:border-border2 transition-all group">
                <div className="w-3 h-3 rounded-full shrink-0" style={{ background: p.color }} />
                <div className="flex-1 font-mono text-[13px] overflow-hidden text-ellipsis whitespace-nowrap" style={{ color: p.color }}>
                  {p.code}
                </div>
                <div className="text-[12px] text-tx3 shrink-0">{slots} slot{slots !== 1 ? 's' : ''}</div>
                <button
                  onClick={() => handleDelete(p)}
                  className="opacity-0 group-hover:opacity-100 text-tx3 hover:text-red-400 transition-all p-1 shrink-0"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
