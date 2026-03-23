import { startOfWeek, endOfWeek, format, addWeeks, subWeeks, eachDayOfInterval } from 'date-fns'
import { es } from 'date-fns/locale'

export function getWeekDays(weekStart) {
  return eachDayOfInterval({
    start: weekStart,
    end:   endOfWeek(weekStart, { weekStartsOn: 1 }),
  })
}

export function getMondayOf(date = new Date()) {
  return startOfWeek(date, { weekStartsOn: 1 })
}

export function nextWeek(date) { return addWeeks(date, 1) }
export function prevWeek(date) { return subWeeks(date, 1) }

export function fmtDate(date, fmt = 'dd/MM') {
  return format(date, fmt, { locale: es })
}

export function fmtDateTime(date) {
  return format(new Date(date), 'dd MMM · HH:mm', { locale: es })
}

export function secondsToHMS(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [h, m, s].map(v => String(v).padStart(2, '0')).join(':')
}

export function hoursToHM(hours) {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

export function initials(name = '') {
  return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
}
