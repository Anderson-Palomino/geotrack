import { useEffect, useRef } from 'react'
import { Outlet } from 'react-router-dom'
import TopBar from './TopBar'
import Sidebar from './Sidebar'
import TimerPanel from '../timer/TimerPanel'
import ToastContainer from '../notifications/ToastContainer'
import { useAuthStore } from '../../stores/authStore'

function ParticlesCanvas() {
  const canvasRef = useRef()

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    let W, H, raf
    const particles = []

    function resize() {
      W = c.width  = window.innerWidth
      H = c.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    for (let i = 0; i < 55; i++) {
      particles.push({
        x:    Math.random() * 1400,
        y:    Math.random() * 800,
        vx:   (Math.random() - 0.5) * 0.3,
        vy:   -0.2 - Math.random() * 0.4,
        r:    Math.random() * 3 + 1,
        o:    Math.random() * 0.5 + 0.1,
        type: Math.floor(Math.random() * 3),
      })
    }

    function draw() {
      ctx.clearRect(0, 0, W, H)
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy
        if (p.y < -10) p.y = H + 10
        if (p.x < 0)   p.x = W
        if (p.x > W)   p.x = 0
        ctx.save()
        ctx.globalAlpha = p.o
        if (p.type === 0) {
          ctx.fillStyle = '#3aaa85'
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill()
        } else if (p.type === 1) {
          ctx.fillStyle = '#c9a84c'
          ctx.fillRect(p.x, p.y, p.r * 1.5, p.r * 1.5)
        } else {
          ctx.strokeStyle = '#4ecba0'; ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(p.x - p.r, p.y); ctx.lineTo(p.x + p.r, p.y)
          ctx.moveTo(p.x, p.y - p.r); ctx.lineTo(p.x, p.y + p.r)
          ctx.stroke()
        }
        ctx.restore()
      })
      raf = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none"
      style={{ opacity: 0.55 }}
    />
  )
}

export default function AppLayout() {
  const operator = useAuthStore(s => s.currentOperator)
  const isGuest  = !operator

  return (
    <div className="h-screen flex flex-col overflow-hidden relative">
      <ParticlesCanvas />
      <div className="relative z-10 flex flex-col h-full">
        <TopBar />
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
            <Outlet />
          </main>
          <TimerPanel />
        </div>
      </div>
      <ToastContainer />
      {isGuest && (
        <div className="fixed bottom-3 left-[72px] z-50 bg-surface border border-border rounded-full px-4 py-1 text-[12px] text-tx3 pointer-events-none">
          Modo invitado — Solo lectura
        </div>
      )}
    </div>
  )
}
