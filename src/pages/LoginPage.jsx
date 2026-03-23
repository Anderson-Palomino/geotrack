import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import UserSelector from '../components/auth/UserSelector'
import PinPad from '../components/auth/PinPad'

export default function LoginPage() {
  const [step, setStep]         = useState('select') // 'select' | 'pin' | 'guest'
  const [operator, setOperator] = useState(null)
  const navigate                = useNavigate()

  function handleSelect(op) {
    setOperator(op)
    setStep('pin')
  }

  function handleSuccess() {
    navigate('/')
  }

  function handleBack() {
    setOperator(null)
    setStep('select')
  }

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#141918] via-[#1a2420] to-[#151c1a] flex items-center justify-center">
      <div className="w-[360px] max-w-[95vw]">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🌿</div>
          <div className="text-[28px] font-bold text-tx tracking-wide">GEOTRACK</div>
          <div className="text-[12px] text-tx3 mt-1.5">GEOMATICA · SUGLE · Sistema de Gestión de Tiempo</div>
        </div>

        {/* Box */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
          {step === 'select' && (
            <>
              <div className="text-[12px] font-semibold text-tx3 uppercase tracking-widest mb-4">
                Seleccionar operador
              </div>
              <UserSelector onSelect={handleSelect} />
              <div className="relative text-center text-[12px] text-tx3 my-4">
                <span className="relative z-10 bg-card px-3">acceso rápido</span>
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full h-px bg-border" />
                </div>
              </div>
              <button
                onClick={() => setStep('guest')}
                className="w-full py-2.5 text-[13px] bg-transparent border border-border2 rounded-lg text-tx2 hover:border-em2 hover:text-em3 transition-all"
              >
                👤 Ingresar como invitado
              </button>
            </>
          )}

          {step === 'pin' && (
            <PinPad operator={operator} onSuccess={handleSuccess} onBack={handleBack} />
          )}

          {step === 'guest' && (
            <>
              <div className="flex items-center gap-3 mb-5">
                <button
                  onClick={handleBack}
                  className="bg-transparent border border-border rounded-lg text-tx2 px-3 py-1.5 text-sm hover:border-em2 transition-colors"
                >
                  ←
                </button>
                <div>
                  <div className="text-[15px] font-semibold text-tx">Acceso Invitado</div>
                  <div className="text-[12px] text-tx3">Solo visualización</div>
                </div>
              </div>
              <input
                className="w-full bg-surface border border-border rounded-xl text-tx text-[14px] px-4 py-2.5 outline-none mb-3 focus:border-em2 transition-colors"
                placeholder="Tu nombre (opcional)..."
                maxLength={30}
              />
              <button
                onClick={handleSuccess}
                className="w-full py-2.5 text-[13px] border border-em text-em3 bg-[rgba(78,203,160,0.08)] rounded-lg hover:bg-[rgba(78,203,160,0.18)] transition-all"
              >
                Entrar como invitado →
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
