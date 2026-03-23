import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { initials } from '../lib/utils'
import { OPERATOR_COLORS } from '../lib/constants'
import { Send } from 'lucide-react'

export default function ChatPage() {
  const operator  = useAuthStore(s => s.currentOperator)
  const isGuest   = !operator
  const [msgs,    setMsgs]    = useState([])
  const [ops,     setOps]     = useState([])
  const [text,    setText]    = useState('')
  const [sending, setSending] = useState(false)
  const msgsRef = useRef()

  useEffect(() => {
    supabase.from('operators').select('id, name, color_index, role').eq('is_active', true)
      .then(({ data }) => setOps(data ?? []))

    loadMsgs()

    const channel = supabase
      .channel('chat_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, payload => {
        setMsgs(m => [...m, payload.new])
        setTimeout(() => { msgsRef.current?.scrollTo(0, msgsRef.current.scrollHeight) }, 50)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function loadMsgs() {
    const { data } = await supabase.from('chat_messages')
      .select('*').order('created_at').limit(100)
    setMsgs(data ?? [])
    setTimeout(() => { msgsRef.current?.scrollTo(0, msgsRef.current.scrollHeight) }, 50)
  }

  async function send() {
    if (!text.trim() || isGuest || sending) return
    setSending(true)
    await supabase.from('chat_messages').insert({
      operator_id: operator.id,
      operator_name: operator.name,
      text: text.trim(),
    })
    setText('')
    setSending(false)
  }

  function getOpColor(msg) {
    const op = ops.find(o => o.id === msg.operator_id)
    return OPERATOR_COLORS[(op?.color_index ?? 0) % OPERATOR_COLORS.length]
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="text-[17px] font-semibold text-tx">Chat del Equipo</div>
        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />
        <div className="flex items-center gap-2 text-[12px] text-tx3">
          <div className="w-1.5 h-1.5 rounded-full bg-em3 animate-pulse" />
          Los mensajes se sincronizan en tiempo real
        </div>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 320px' }}>
        {/* Chat messages */}
        <div className="bg-card border border-border rounded-2xl p-4 flex flex-col" style={{ minHeight: 480 }}>
          <div
            ref={msgsRef}
            className="flex-1 overflow-y-auto flex flex-col gap-2.5 p-3 bg-[#1f2624] border border-border rounded-xl mb-3 scrollbar-thin"
            style={{ height: 300 }}
          >
            {msgs.length === 0 && (
              <div className="text-center text-tx3 text-sm py-8">Sin mensajes aún. ¡Escribe algo al equipo!</div>
            )}
            {msgs.map((msg, i) => {
              const isMe  = operator && msg.operator_id === operator.id
              const color = getOpColor(msg)
              const ini   = initials(msg.operator_name ?? '')
              const time  = new Date(msg.created_at).toLocaleTimeString('es-PE', { hour12: false, hour: '2-digit', minute: '2-digit' })
              return (
                <div key={i} className={`flex gap-2.5 items-start ${isMe ? 'flex-row-reverse' : ''}`}>
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0 border-2"
                    style={{ background: color.bg, borderColor: color.border, color: color.text }}
                  >
                    {ini}
                  </div>
                  <div className={`max-w-[72%] flex flex-col gap-0.5 ${isMe ? 'items-end' : ''}`}>
                    <div className={`text-[12px] text-tx3 ${isMe ? 'text-right' : ''}`}>{msg.operator_name} · {time}</div>
                    <div className={`px-3 py-2 rounded-[10px] text-[13px] leading-relaxed border ${
                      isMe
                        ? 'bg-[rgba(45,140,110,0.15)] border-em text-tx'
                        : 'bg-card border-border text-tx'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex gap-2 items-center">
            <input
              className="flex-1 bg-surface border border-border rounded-[10px] text-tx text-[13px] px-3.5 py-2.5 outline-none focus:border-em2 transition-colors"
              placeholder={isGuest ? 'Modo invitado — solo lectura' : 'Escribe un mensaje al equipo...'}
              maxLength={300}
              disabled={isGuest || sending}
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') send() }}
            />
            <button
              onClick={send}
              disabled={isGuest || !text.trim() || sending}
              className="flex items-center gap-2 px-4 py-2.5 text-[13px] border border-em text-em3 bg-[rgba(78,203,160,0.08)] rounded-lg hover:bg-[rgba(78,203,160,0.2)] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Enviar
            </button>
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-3.5">
          {/* AI panel */}
          <div className="bg-surface border border-dashed border-border2 rounded-2xl p-5 text-center">
            <div className="text-[40px] mb-3">🤖</div>
            <div className="font-mono text-[16px] font-bold text-em3 tracking-widest mb-2">ASISTENTE IA</div>
            <div className="inline-flex items-center gap-2 bg-[rgba(201,168,76,0.12)] border border-gold rounded-full px-4 py-1.5 mb-3">
              <span className="text-[13px]">⏳</span>
              <span className="text-[13px] font-semibold text-gold2 tracking-wider">PRÓXIMAMENTE</span>
            </div>
            <div className="text-[12px] text-tx3 leading-relaxed">
              El asistente inteligente de GEOTRACK estará disponible pronto.<br />
              Podrás consultarle sobre proyectos, geomática y gestión de tiempo.
            </div>
            <div className="flex justify-center gap-1.5 mt-3.5">
              {[0, 300, 600].map(d => (
                <div key={d} className="w-2 h-2 rounded-full bg-em3 animate-pulse" style={{ animationDelay: d + 'ms' }} />
              ))}
            </div>
          </div>

          {/* Members */}
          <div className="bg-card border border-border rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3 text-[12px] font-semibold text-tx3 uppercase tracking-widest">
              <div className="w-0.5 h-3.5 bg-em rounded-sm" /> Miembros activos
            </div>
            <div className="flex flex-col">
              {ops.map(op => {
                const color = OPERATOR_COLORS[(op.color_index ?? 0) % OPERATOR_COLORS.length]
                const isMe  = operator?.id === op.id
                return (
                  <div key={op.id} className="flex items-center gap-2.5 py-1.5 border-b border-border last:border-0">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold border-2 shrink-0"
                      style={{ background: color.bg, borderColor: color.border, color: color.text }}
                    >
                      {initials(op.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] font-semibold text-tx leading-tight">{op.name}</div>
                      <div className="text-[12px] text-tx3">{op.role?.split('·')[0].trim()}</div>
                    </div>
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${isMe ? 'bg-em3' : 'bg-border2'}`} />
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
