import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { useTimerStore } from '../../stores/timerStore'
import { useAuthStore } from '../../stores/authStore'
import { useNotificationStore } from '../../stores/notificationStore'
import { supabase } from '../../lib/supabase'
import { secondsToHMS } from '../../lib/utils'

const PROJ_COLORS = ['#4ecba0','#6db8e8','#c9a84c','#e07a5f','#9b89c4','#7ecba0','#8db8e8']

export default function TimerPanel() {
  const operator   = useAuthStore(s => s.currentOperator)
  const addToast   = useNotificationStore(s => s.addToast)
  const [projects, setProjects]   = useState([])
  const [search,   setSearch]     = useState('')
  const [showAdd,  setShowAdd]    = useState(false)
  const [newCode,  setNewCode]    = useState('')

  const {
    activeProject, isPaused, elapsedSeconds,
    activateProject, closeSession, togglePause, tickSecond,
  } = useTimerStore()

  useEffect(() => {
    loadProjects()
    const id = setInterval(tickSecond, 1000)
    return () => clearInterval(id)
  }, [])

  async function loadProjects() {
    const { data } = await supabase.from('timesheet_projects').select('*').order('created_at')
    setProjects(data ?? [])
  }

  async function handleActivate(proj) {
    await activateProject(proj, operator.id)
    addToast('success', 'Registrando', proj.code.substring(0, 24))
  }

  async function handleAddProject() {
    const code = newCode.trim().toUpperCase()
    if (!code) return
    if (projects.find(p => p.code.toLowerCase() === code.toLowerCase())) {
      addToast('error', 'Ya existe', 'Ese código ya está en la lista')
      return
    }
    const color = PROJ_COLORS[projects.length % PROJ_COLORS.length]
    await supabase.from('timesheet_projects').insert({ code, color, created_by: operator?.id })
    setNewCode(''); setShowAdd(false)
    loadProjects()
    addToast('success', 'Proyecto agregado', code.substring(0, 24))
  }

  const filtered = projects.filter(p =>
    p.code.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <aside className="w-72 bg-bg2 border-l border-border flex flex-col shrink-0 overflow-hidden">
      {/* Timer display */}
      <div className="p-4 border-b border-border">
        <div className="text-[12px] font-semibold text-tx3 uppercase tracking-widest mb-3">Proyecto activo</div>
        <div className="text-center py-2">
          <div className="font-mono text-[32px] font-bold text-em3 tracking-widest">
            {secondsToHMS(elapsedSeconds)}
          </div>
          <div className="text-[12px] mt-1.5 leading-snug">
            {activeProject
              ? <span className="text-em2">{activeProject.code}</span>
              : <span className="text-tx3">Sin proyecto activo</span>}
          </div>
        </div>
        {activeProject && (
          <div className="flex gap-2 mt-3">
            <button
              onClick={togglePause}
              className="flex-1 py-2 text-xs rounded-lg border border-border2 text-tx2 hover:border-em2 hover:text-em3 transition-all"
            >
              {isPaused ? '▶ Reanudar' : '⏸ Pausar'}
            </button>
            <button
              onClick={closeSession}
              className="px-3 py-2 text-xs rounded-lg border border-border2 text-tx3 hover:border-red-400 hover:text-red-400 transition-all"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Project list */}
      <div className="flex flex-col flex-1 overflow-hidden p-3">
        <div className="text-[12px] font-semibold text-tx3 uppercase tracking-widest mb-2">Seleccionar proyecto</div>
        <input
          type="text"
          placeholder="Buscar proyecto..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-surface border border-border rounded-lg text-tx text-[12px] px-3 py-1.5 outline-none font-mono mb-2 focus:border-em2 transition-colors"
        />
        <div className="overflow-y-auto flex-1 scrollbar-thin flex flex-col gap-1 mb-2">
          {filtered.length === 0 && (
            <div className="text-[12px] text-tx3 px-2">
              {search ? `Sin resultados para "${search}"` : 'Sin proyectos. Agrega uno abajo.'}
            </div>
          )}
          {filtered.map(p => (
            <button
              key={p.id}
              onClick={() => handleActivate(p)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-all border ${
                activeProject?.code === p.code
                  ? 'bg-[rgba(45,140,110,0.08)] border-em'
                  : 'border-transparent hover:bg-surface hover:border-border'
              }`}
            >
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
              <span className="text-[12px] font-mono flex-1 overflow-hidden text-ellipsis whitespace-nowrap"
                style={{ color: activeProject?.code === p.code ? p.color : '#8db5a8' }}
                dangerouslySetInnerHTML={{ __html: search
                  ? p.code.replace(new RegExp(search, 'gi'), m => `<span style="background:rgba(201,168,76,0.35);color:#e8c46a">${m}</span>`)
                  : p.code
                }}
              />
            </button>
          ))}
        </div>

        {/* Add project */}
        {showAdd ? (
          <div className="flex flex-col gap-1.5">
            <input
              autoFocus
              type="text"
              placeholder="Ej: AS-0333-01_2025-REPSOL"
              value={newCode}
              onChange={e => setNewCode(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAddProject(); if (e.key === 'Escape') setShowAdd(false) }}
              className="w-full bg-surface border border-em2 rounded-lg text-tx text-[12px] px-3 py-1.5 outline-none font-mono"
            />
            <div className="flex gap-1.5">
              <button onClick={handleAddProject} className="flex-1 py-1.5 text-[12px] border border-em text-em3 bg-[rgba(78,203,160,0.08)] rounded-lg hover:bg-[rgba(78,203,160,0.18)] transition-all">
                Agregar
              </button>
              <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 text-[12px] border border-border text-tx3 rounded-lg hover:border-border2 transition-all">
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center justify-center gap-1.5 w-full py-2 text-[12px] border border-border text-tx3 rounded-lg hover:border-em2 hover:text-em3 transition-all"
          >
            <Plus size={11} /> Agregar código del proyecto
          </button>
        )}
      </div>

      {/* Mini log */}
      <MiniLog operatorId={operator?.id} />
    </aside>
  )
}

function MiniLog({ operatorId }) {
  const [logs, setLogs] = useState([])
  const activeProject = useTimerStore(s => s.activeProject)

  useEffect(() => {
    if (!operatorId) return
    supabase.from('timesheet_slots').select('hour_slot, day, project_code, updated_at')
      .eq('operator_id', operatorId)
      .order('updated_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setLogs(data ?? []))
  }, [operatorId, activeProject])

  return (
    <div className="border-t border-border p-3">
      <div className="text-[12px] font-semibold text-tx3 uppercase tracking-widest mb-2">Log de hoy</div>
      <div className="overflow-y-auto max-h-36 scrollbar-thin flex flex-col">
        {logs.length === 0 && <div className="text-[12px] text-tx3">Sin registros aún</div>}
        {logs.map((l, i) => (
          <div key={i} className="flex gap-2 items-center py-1 border-b border-border last:border-0 text-[12px]">
            <span className="text-tx3 font-mono shrink-0">{l.hour_slot}</span>
            <span className="text-em2 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{l.project_code}</span>
            <span className="text-tx3 shrink-0">{l.day?.substring(0, 3)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
