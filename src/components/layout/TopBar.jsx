import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { LogOut } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import { useNavigate } from 'react-router-dom'
import { getWeekKey } from '../../stores/timerStore'
import { supabase } from '../../lib/supabase'

const DAYS  = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado']
const HOURS = ['8-9AM','9-10AM','10-11AM','11-12AM','12-1PM','1-2PM','2-3PM','3-4PM','4-5PM','5-6PM']

export default function TopBar() {
  const [time, setTime] = useState(new Date())
  const operator        = useAuthStore(s => s.currentOperator)
  const logout          = useAuthStore(s => s.logout)
  const navigate        = useNavigate()

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  function handleLogout() {
    logout()
    navigate('/login')
  }

  async function handleExport() {
    if (!operator) return
    const { data } = await supabase
      .from('timesheet_slots')
      .select('day, hour_slot, project_code')
      .eq('operator_id', operator.id)
      .eq('week_key', getWeekKey(0))

    const grid = {}
    for (const r of data ?? []) grid[`${r.day}__${r.hour_slot}`] = r.project_code

    const name = (operator.display_name ?? operator.name ?? 'operador').replace(/\s+/g, '_')
    let csv = 'DÍA,' + HOURS.join(',') + '\n'
    DAYS.forEach(day => {
      csv += day
      HOURS.forEach(h => { csv += ',' + (grid[`${day}__${h}`] ? `"${grid[`${day}__${h}`]}"` : '') })
      csv += '\n'
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }))
    a.download = `timesheet_${name}_${getWeekKey(0)}.csv`
    a.click()
  }

  return (
    <header className="h-[58px] bg-bg2 border-b border-border flex items-center justify-between px-6 shrink-0 shadow-[0_2px_16px_rgba(0,0,0,0.3)]">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-em to-em2 flex items-center justify-center text-lg shadow-[0_0_16px_rgba(78,203,160,0.12)]">
          🌿
        </div>
        <div>
          <div className="text-[15px] font-bold tracking-wide text-tx">GEOTRACK</div>
          <div className="text-[12px] text-tx3">GEOMATICA / SUGLE</div>
        </div>
      </div>

      {/* Clock */}
      <div className="flex flex-col items-center">
        <div className="font-mono text-xl font-semibold text-em3 tracking-widest">
          {format(time, 'HH:mm:ss')}
        </div>
        <div className="text-[12px] text-tx3 mt-0.5 capitalize">
          {format(time, "EEEE dd 'de' MMMM", { locale: es })}
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-surface border border-border rounded-full text-[12px] text-tx2">
          <div className="w-2 h-2 rounded-full bg-em3 shadow-[0_0_6px_#4ecba0]" />
          {operator?.display_name ?? operator?.name ?? 'Invitado'}
        </div>
        {operator && (
          <button
            onClick={handleExport}
            title="Exportar timesheet de esta semana"
            className="px-3 py-1.5 border border-border2 rounded-lg text-[12px] text-tx2 hover:border-gold hover:text-gold transition-all"
          >
            ↓ Exportar
          </button>
        )}
        <button
          onClick={handleLogout}
          title="Cerrar sesión"
          className="w-8 h-8 rounded-full bg-transparent border border-border flex items-center justify-center text-tx3 hover:border-red-400 hover:text-red-400 transition-all"
        >
          <LogOut size={14} />
        </button>
      </div>
    </header>
  )
}
