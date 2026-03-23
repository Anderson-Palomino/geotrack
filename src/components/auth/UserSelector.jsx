import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'
import { OPERATOR_COLORS } from '../../lib/constants'

export default function UserSelector({ onSelect }) {
  const [operators, setOperators] = useState([])
  const [loading, setLoading]     = useState(true)
  const selectOperator            = useAuthStore(s => s.selectOperator)

  useEffect(() => {
    supabase
      .from('operators')
      .select('id, name, display_name, role, color_index')
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => { setOperators(data ?? []); setLoading(false) })
  }, [])

  function handleSelect(op) {
    selectOperator(op.id)
    onSelect(op)
  }

  if (loading) return <div className="text-center text-tx3 py-8 text-sm">Cargando operadores...</div>

  return (
    <div className="flex flex-col gap-2">
      {operators.map(op => {
        const color = OPERATOR_COLORS[(op.color_index ?? 0) % OPERATOR_COLORS.length]
        const ini   = op.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
        return (
          <button
            key={op.id}
            onClick={() => handleSelect(op)}
            className="flex items-center gap-4 px-4 py-3 bg-surface border border-border rounded-xl cursor-pointer transition-all hover:border-em2 hover:bg-[rgba(45,140,110,0.08)] hover:translate-x-1 text-left"
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 shrink-0"
              style={{ background: color.bg, borderColor: color.border, color: color.text }}
            >
              {ini}
            </div>
            <div>
              <div className="text-[14px] font-semibold text-tx">{op.name}</div>
              <div className="text-[12px] text-tx3 mt-0.5 capitalize">{op.role}</div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
