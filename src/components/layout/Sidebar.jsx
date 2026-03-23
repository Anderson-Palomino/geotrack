import { LayoutDashboard, CalendarDays, FolderOpen, BarChart2, Clock, MessageSquare, Globe, Gamepad2 } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import { initials } from '../../lib/utils'
import { OPERATOR_COLORS } from '../../lib/constants'

const NAV = [
  { path: '/',             icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/timesheet',    icon: CalendarDays,    label: 'Timesheet' },
  { path: '/proyectos',    icon: FolderOpen,      label: 'Proyectos' },
  { path: '/estadisticas', icon: BarChart2,       label: 'Estadísticas' },
  { path: '/carga',        icon: Clock,           label: 'Carga Laboral' },
  null,
  { path: '/chat',         icon: MessageSquare,   label: 'Chat Equipo' },
  { path: '/noticias',     icon: Globe,           label: 'Noticias' },
  null,
  { path: '/geobreak',     icon: Gamepad2,        label: 'GeoBreak' },
]

export default function Sidebar() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const operator  = useAuthStore(s => s.currentOperator)
  const colorIdx  = operator?.color_index ?? 0
  const color     = OPERATOR_COLORS[colorIdx % OPERATOR_COLORS.length]

  return (
    <nav className="w-16 bg-bg2 border-r border-border flex flex-col items-center py-4 gap-1 shrink-0">
      {NAV.map((item, i) => {
        if (item === null) return <div key={i} className="w-7 h-px bg-border my-1" />
        const Icon   = item.icon
        const active = location.pathname === item.path
        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            title={item.label}
            className={`
              group relative w-11 h-11 rounded-xl flex items-center justify-center
              transition-all duration-200 cursor-pointer
              ${active
                ? 'bg-surface text-em3 shadow-[0_0_12px_rgba(78,203,160,0.12)]'
                : 'text-tx3 hover:bg-surface hover:text-em3'}
            `}
          >
            <Icon size={22} strokeWidth={1.5} />
            <span className="
              absolute left-14 top-1/2 -translate-y-1/2
              bg-card border border-border2 rounded-lg text-tx text-xs px-3 py-1.5
              whitespace-nowrap opacity-0 pointer-events-none
              group-hover:opacity-100 transition-opacity duration-150
              shadow-lg z-50
            ">
              {item.label}
            </span>
          </button>
        )
      })}

      <div className="mt-auto">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border-2 cursor-pointer"
          style={{ background: color.bg, borderColor: color.border, color: color.text }}
          title={operator?.name}
        >
          {initials(operator?.name)}
        </div>
      </div>
    </nav>
  )
}
