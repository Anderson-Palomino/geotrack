import { useState } from 'react'
import { Delete } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

const PIN_LENGTH = 4

export default function PinPad({ operator, onSuccess, onBack }) {
  const [pin, setPin]     = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const submitPin         = useAuthStore(s => s.submitPin)
  const isLocked          = useAuthStore(s => s.isLocked)

  async function handlePress(digit) {
    if (loading || isLocked) return
    const next = pin + String(digit)
    setPin(next)
    setError('')
    if (next.length === PIN_LENGTH) await confirm(next)
  }

  function handleDelete() {
    setPin(p => p.slice(0, -1))
    setError('')
  }

  async function confirm(value) {
    setLoading(true)
    try {
      await submitPin(value)
      onSuccess()
    } catch (e) {
      setError(e.message)
      setPin('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={onBack}
          className="bg-transparent border border-border rounded-lg text-tx2 px-3 py-1.5 text-sm cursor-pointer hover:border-em2 transition-colors"
        >
          ←
        </button>
        <div>
          <div className="text-[15px] font-semibold text-tx">{operator?.name}</div>
          <div className="text-[12px] text-tx3">Ingresa tu PIN</div>
        </div>
      </div>

      {/* Dots */}
      <div className="flex justify-center gap-3 mb-2">
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <div
            key={i}
            className={`w-3 h-3 rounded-full border-2 transition-all duration-150 ${
              i < pin.length ? 'bg-em3 border-em3' : 'border-border'
            }`}
          />
        ))}
      </div>

      {/* Error */}
      <div className="text-[12px] text-red-400 text-center min-h-5 mb-3">
        {error}
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-1.5">
        {[1,2,3,4,5,6,7,8,9].map(n => (
          <button
            key={n}
            onClick={() => handlePress(n)}
            disabled={loading || isLocked || pin.length >= PIN_LENGTH}
            className="bg-surface border border-border rounded-lg text-tx text-lg font-semibold py-2.5 cursor-pointer hover:bg-card hover:border-em2 active:scale-95 transition-all font-mono disabled:opacity-40"
          >
            {n}
          </button>
        ))}
        <button
          onClick={handleDelete}
          disabled={loading || !pin}
          className="bg-surface border border-border rounded-lg text-tx3 py-2.5 cursor-pointer hover:bg-card hover:border-border2 active:scale-95 transition-all flex items-center justify-center disabled:opacity-40"
        >
          <Delete size={16} />
        </button>
        <button
          onClick={() => handlePress(0)}
          disabled={loading || isLocked || pin.length >= PIN_LENGTH}
          className="bg-surface border border-border rounded-lg text-tx text-lg font-semibold py-2.5 cursor-pointer hover:bg-card hover:border-em2 active:scale-95 transition-all font-mono disabled:opacity-40"
        >
          0
        </button>
        <button
          onClick={() => pin.length === PIN_LENGTH && confirm(pin)}
          disabled={loading || pin.length < PIN_LENGTH}
          className="bg-em text-black text-sm font-semibold py-2.5 rounded-lg cursor-pointer hover:bg-em2 active:scale-95 transition-all disabled:opacity-40"
        >
          {loading ? '...' : 'OK'}
        </button>
      </div>
    </div>
  )
}
