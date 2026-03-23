import { create } from 'zustand'

let nextId = 1

export const useNotificationStore = create((set, get) => ({
  toasts: [],

  addToast(type, title, message, duration = 4000) {
    const id = nextId++
    set(s => ({ toasts: [...s.toasts, { id, type, title, message }] }))
    setTimeout(() => get().dismissToast(id), duration)
  },

  dismissToast(id) {
    set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }))
  },
}))
