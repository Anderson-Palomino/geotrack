import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { getWeekKey } from '../stores/timerStore'
import { initials } from '../lib/utils'
import { OPERATOR_COLORS } from '../lib/constants'

function StatCard({ label, value, sub, gold }) {
  return (
    <div className="relative bg-surface border border-border rounded-xl p-4 overflow-hidden">
      <div className="text-[12px] text-tx3 font-medium mb-2">{label}</div>
      <div className={`text-[30px] font-bold leading-none ${gold ? 'text-gold2' : 'text-tx'}`}>{value}</div>
      {sub && <div className="text-[12px] text-tx3 mt-1.5">{sub}</div>}
      <div className={`absolute bottom-0 left-0 right-0 h-[3px] rounded-b-xl bg-gradient-to-r ${gold ? 'from-gold to-gold2' : 'from-em to-em3'}`} />
    </div>
  )
}

const TODAY_DAY = { 1:'Lunes',2:'Martes',3:'Miércoles',4:'Jueves',5:'Viernes',6:'Sábado' }[new Date().getDay()]

export default function DashboardPage() {
  const operator = useAuthStore(s => s.currentOperator)
  const [stats,  setStats]  = useState({ today: 0, week: 0, projects: 0 })
  const [team,   setTeam]   = useState([])
  const [recent, setRecent] = useState([])

  const weekKey = getWeekKey(0)

  useEffect(() => {
    if (!operator) return
    load()
  }, [operator?.id])

  async function load() {
    const [{ data: teamData }, { data: mySlots }, { data: recentSlots }] = await Promise.all([
      supabase.from('operators').select('id, name, color_index, role').eq('is_active', true).order('name'),
      supabase.from('timesheet_slots')
        .select('day, hour_slot, project_code')
        .eq('operator_id', operator.id)
        .eq('week_key', weekKey),
      supabase.from('timesheet_slots')
        .select('operator_id, day, hour_slot, project_code, updated_at, operators(name, color_index)')
        .eq('week_key', weekKey)
        .order('updated_at', { ascending: false })
        .limit(10),
    ])

    const todaySlots   = (mySlots ?? []).filter(s => s.day === TODAY_DAY).length
    const weekSlots    = (mySlots ?? []).length
    const projCodes    = [...new Set((mySlots ?? []).map(s => s.project_code))].length

    setStats({ today: todaySlots, week: weekSlots, projects: projCodes })
    setTeam(teamData ?? [])
    setRecent(recentSlots ?? [])
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="text-[17px] font-semibold text-tx tracking-wide">Dashboard del Equipo</div>
        <div className="text-[12px] px-2.5 py-1 rounded-full bg-[rgba(78,203,160,0.12)] text-em3 border border-em">{weekKey}</div>
        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        <StatCard label="Slots hoy"         value={stats.today}    sub="bloques registrados hoy" />
        <StatCard label="Slots semana"      value={stats.week}     sub="acumulado personal" />
        <StatCard label="Proyectos activos" value={stats.projects} sub="esta semana" gold />
        <StatCard label="Equipo activo"     value={team.length}    sub="operadores" />
      </div>

      {/* Team */}
      <div className="bg-card border border-border rounded-2xl p-5 mb-4">
        <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
          <div className="w-0.5 h-3.5 bg-em rounded-sm" /> Operadores — Estado actual
        </div>
        <div className="grid grid-cols-5 gap-3">
          {team.map(op => {
            const color = OPERATOR_COLORS[(op.color_index ?? 0) % OPERATOR_COLORS.length]
            const ini   = initials(op.name)
            const isMe  = op.id === operator?.id
            return (
              <div
                key={op.id}
                className={`border rounded-xl p-3 text-center transition-all cursor-default ${
                  isMe ? 'border-em bg-[rgba(45,140,110,0.08)]' : 'border-border bg-surface'
                }`}
              >
                <div
                  className="w-11 h-11 rounded-full mx-auto mb-2.5 flex items-center justify-center text-sm font-bold border-2"
                  style={{ background: color.bg, borderColor: color.border, color: color.text }}
                >
                  {ini}
                </div>
                <div className="text-[13px] font-semibold text-tx mb-0.5 leading-tight">{op.name.split(' ')[0]}</div>
                <div className="text-[12px] text-tx3 leading-tight">{op.role}</div>
                {isMe && (
                  <div className="flex items-center justify-center gap-1 mt-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-em3 animate-pulse" />
                    <span className="text-[12px] text-em3">tú</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Recent activity */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
          <div className="w-0.5 h-3.5 bg-em rounded-sm" /> Actividad reciente
        </div>
        <div className="flex flex-col gap-2">
          {recent.length === 0 && (
            <div className="text-center text-tx3 text-sm py-6">Sin actividad registrada aún</div>
          )}
          {recent.map((r, i) => {
            const color = OPERATOR_COLORS[(r.operators?.color_index ?? 0) % OPERATOR_COLORS.length]
            const ini   = initials(r.operators?.name ?? '')
            return (
              <div key={i} className="flex items-center gap-3 px-3 py-2.5 bg-surface rounded-xl border border-border hover:border-border2 transition-colors">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0 border"
                  style={{ background: color.bg, borderColor: color.border, color: color.text }}
                >
                  {ini}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-tx leading-tight">{r.operators?.name}</div>
                  <div className="text-[12px] text-em2 font-mono">{r.project_code}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[12px] text-em3 font-mono">{r.hour_slot}</div>
                  <div className="text-[12px] text-tx3">{r.day}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
