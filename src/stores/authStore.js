import { create } from 'zustand'
import { SESSION_KEY, SESSION_HOURS } from '../lib/constants'
import { supabase } from '../lib/supabase'

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw)
    if (new Date(session.expiresAt) < new Date()) {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
    return session
  } catch {
    return null
  }
}

const saved = loadSession()

export const useAuthStore = create((set, get) => ({
  currentOperator:    saved?.operator ?? null,
  isAuthenticated:    !!saved,
  pendingOperatorId:  null,
  loginAttempts:      0,
  isLocked:           false,
  lockUntil:          null,

  selectOperator(operatorId) {
    set({ pendingOperatorId: operatorId, loginAttempts: 0 })
  },

  clearPending() {
    set({ pendingOperatorId: null })
  },

  async submitPin(pin) {
    const { pendingOperatorId, loginAttempts } = get()

    if (get().isLocked && new Date() < new Date(get().lockUntil)) {
      throw new Error('Demasiados intentos. Espera unos minutos.')
    }

    // Verificar PIN via RPC (server-side, pin_hash nunca llega al cliente)
    const { data: valid, error: rpcError } = await supabase
      .rpc('verify_operator_pin', { p_operator_id: pendingOperatorId, p_pin: pin })

    if (rpcError || !valid) {
      const attempts = loginAttempts + 1
      const locked   = attempts >= 3
      set({
        loginAttempts: attempts,
        isLocked:      locked,
        lockUntil:     locked ? new Date(Date.now() + 5 * 60 * 1000).toISOString() : null,
      })
      throw new Error('PIN incorrecto')
    }

    // Obtener datos del operador
    const { data: operator } = await supabase
      .from('operators')
      .select('id, name, display_name, role, color_index')
      .eq('id', pendingOperatorId)
      .single()

    // Actualizar last_seen_at
    await supabase.from('operators').update({ last_seen_at: new Date().toISOString() }).eq('id', pendingOperatorId)

    const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600 * 1000).toISOString()
    const session   = { operator, expiresAt }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))

    set({
      currentOperator:   operator,
      isAuthenticated:   true,
      pendingOperatorId: null,
      loginAttempts:     0,
      isLocked:          false,
      lockUntil:         null,
    })
  },

  logout() {
    localStorage.removeItem(SESSION_KEY)
    set({
      currentOperator:   null,
      isAuthenticated:   false,
      pendingOperatorId: null,
      loginAttempts:     0,
    })
  },
}))
