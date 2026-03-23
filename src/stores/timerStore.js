import { create } from 'zustand'
import { supabase } from '../lib/supabase'

function getWeekKey(offset = 0) {
  const now = new Date()
  now.setDate(now.getDate() + offset * 7)
  const day = now.getDay() || 7
  const mon = new Date(now)
  mon.setDate(now.getDate() - day + 1)
  const yr  = mon.getFullYear()
  const jan4 = new Date(yr, 0, 4)
  const w   = Math.ceil(((mon - jan4) / 86400000 + jan4.getDay() + 1) / 7)
  return `${yr}-W${String(w).padStart(2, '0')}`
}

function getCurrentDay() {
  return { 1:'Lunes', 2:'Martes', 3:'Miércoles', 4:'Jueves', 5:'Viernes', 6:'Sábado' }[new Date().getDay()] || 'Lunes'
}

function getCurrentHourSlot() {
  const h = new Date().getHours()
  const SLOTS = ['8-9AM','9-10AM','10-11AM','11-12AM','12-1PM','1-2PM','2-3PM','3-4PM','4-5PM','5-6PM']
  return (h >= 8 && h < 18) ? SLOTS[h - 8] : null
}

export { getWeekKey, getCurrentDay, getCurrentHourSlot }

export const useTimerStore = create((set, get) => ({
  activeProject:  null,   // { code, color }
  isPaused:       false,
  sessionStart:   null,
  elapsedSeconds: 0,

  setProject(project) {
    set({ activeProject: project })
  },

  tickSecond() {
    const { activeProject, isPaused, sessionStart } = get()
    if (!activeProject || isPaused || !sessionStart) return
    set({ elapsedSeconds: Math.floor((Date.now() - sessionStart) / 1000) })
  },

  async activateProject(project, operatorId) {
    const { activeProject, sessionStart } = get()
    if (activeProject && sessionStart) get().closeSession()

    const day  = getCurrentDay()
    const slot = getCurrentHourSlot()

    set({ activeProject: project, isPaused: false, sessionStart: Date.now(), elapsedSeconds: 0 })

    // Auto-fill current slot
    if (day && slot) {
      await supabase.from('timesheet_slots').upsert({
        operator_id:  operatorId,
        week_key:     getWeekKey(0),
        day,
        hour_slot:    slot,
        project_code: project.code,
        updated_at:   new Date().toISOString(),
      }, { onConflict: 'operator_id,week_key,day,hour_slot' })
    }
  },

  closeSession() {
    set({ activeProject: null, sessionStart: null, elapsedSeconds: 0, isPaused: false })
  },

  togglePause() {
    const { isPaused, sessionStart, elapsedSeconds } = get()
    if (!isPaused) {
      set({ isPaused: true })
    } else {
      set({ isPaused: false, sessionStart: Date.now() - elapsedSeconds * 1000 })
    }
  },
}))
