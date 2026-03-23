import { useEffect, useRef, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'

// ── Constants ──────────────────────────────────────────────────────────────────
const W = 420
const H = 520

const TARGET_COLORS = [
  { fill: '#ff5252', glow: 'rgba(255,82,82,0.5)',   pts: 30 },
  { fill: '#40c4ff', glow: 'rgba(64,196,255,0.5)',  pts: 10 },
  { fill: '#69ff47', glow: 'rgba(105,255,71,0.5)',  pts: 10 },
  { fill: '#ffd740', glow: 'rgba(255,215,64,0.5)',  pts: 20 },
  { fill: '#e040fb', glow: 'rgba(224,64,251,0.5)',  pts: 20 },
]
const STAR_COLORS = ['#ff5252', '#ffd740', '#40c4ff', '#69ff47', '#e040fb', '#ff6d00', '#00e5ff']
const MEDALS = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣']

function coordLabel() {
  const lat = (Math.random() * 20 - 15).toFixed(3)
  return (lat > 0 ? 'N' : 'S') + Math.abs(lat) + '°'
}

// ── Audio ──────────────────────────────────────────────────────────────────────
function playShoot() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)()
    const o = ac.createOscillator(), g = ac.createGain()
    o.connect(g); g.connect(ac.destination); o.type = 'square'
    o.frequency.setValueAtTime(660, ac.currentTime)
    o.frequency.exponentialRampToValueAtTime(220, ac.currentTime + 0.08)
    g.gain.setValueAtTime(0.1, ac.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.1)
    o.start(); o.stop(ac.currentTime + 0.1)
  } catch (_) {}
}
function playHit(pts) {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)()
    const o = ac.createOscillator(), g = ac.createGain()
    o.connect(g); g.connect(ac.destination)
    o.type = pts >= 20 ? 'square' : 'sawtooth'
    const f = pts >= 30 ? 680 : pts >= 20 ? 440 : 320
    o.frequency.setValueAtTime(f, ac.currentTime)
    o.frequency.exponentialRampToValueAtTime(f * 1.5, ac.currentTime + 0.06)
    g.gain.setValueAtTime(pts >= 20 ? 0.18 : 0.12, ac.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.15)
    o.start(); o.stop(ac.currentTime + 0.16)
  } catch (_) {}
}

// ── Draw helpers ───────────────────────────────────────────────────────────────
function drawShip(ctx, x, y, scale = 1, color = '#4ecba0') {
  ctx.save()
  ctx.translate(x, y); ctx.scale(scale, scale)
  const mg = ctx.createRadialGradient(0, 18, 0, 0, 18, 16)
  mg.addColorStop(0, 'rgba(255,150,0,0.9)'); mg.addColorStop(0.4, 'rgba(255,80,0,0.5)'); mg.addColorStop(1, 'transparent')
  ctx.fillStyle = mg; ctx.fillRect(-14, 10, 28, 24)
  ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 12
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(12, 14); ctx.lineTo(0, 8); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#e0f7ff'; ctx.beginPath(); ctx.arc(0, -4, 6, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#40c4ff'; ctx.beginPath(); ctx.arc(0, -4, 3, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#1565c0'
  ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(-22, 18); ctx.lineTo(-8, 14); ctx.closePath(); ctx.fill()
  ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(22, 18); ctx.lineTo(8, 14); ctx.closePath(); ctx.fill()
  ctx.restore()
}

function drawTarget(ctx, t) {
  const col = TARGET_COLORS[t.colorIdx]
  const rg = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.r * 2.2)
  rg.addColorStop(0, col.glow); rg.addColorStop(1, 'transparent')
  ctx.fillStyle = rg; ctx.fillRect(t.x - t.r * 2.2, t.y - t.r * 2.2, t.r * 4.4, t.r * 4.4)
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2)
  ctx.strokeStyle = col.fill; ctx.lineWidth = 2; ctx.shadowColor = col.fill; ctx.shadowBlur = 10; ctx.stroke()
  ctx.shadowBlur = 0
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2)
  ctx.fillStyle = col.fill + '33'; ctx.fill()
  ctx.strokeStyle = col.fill; ctx.lineWidth = 1; ctx.shadowColor = col.fill; ctx.shadowBlur = 6
  ctx.beginPath(); ctx.moveTo(t.x - t.r + 3, t.y); ctx.lineTo(t.x + t.r - 3, t.y); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(t.x, t.y - t.r + 3); ctx.lineTo(t.x, t.y + t.r - 3); ctx.stroke()
  ctx.shadowBlur = 0
  ctx.fillStyle = col.fill; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'
  ctx.fillText(t.label, t.x, t.y + t.r + 14)
}

function drawBullet(ctx, b) {
  const grad = ctx.createLinearGradient(b.x, b.y + 8, b.x, b.y - 8)
  grad.addColorStop(0, 'transparent'); grad.addColorStop(0.3, '#ffd740'); grad.addColorStop(1, '#ffffff')
  ctx.fillStyle = grad; ctx.shadowColor = '#ffd740'; ctx.shadowBlur = 8
  ctx.fillRect(b.x - 2, b.y - 8, 4, 14); ctx.shadowBlur = 0
}

function drawExplosion(ctx, ex) {
  const prog = 1 - ex.life / ex.maxLife
  const r = ex.maxR * prog
  ctx.globalAlpha = 1 - prog
  for (const [i, c] of [[0, ex.color], [1, '#ffffff'], [2, '#ffd740']]) {
    ctx.beginPath(); ctx.arc(ex.x, ex.y, r * (0.6 + i * 0.25), 0, Math.PI * 2)
    ctx.strokeStyle = c; ctx.lineWidth = 3 - i; ctx.shadowColor = c; ctx.shadowBlur = 12; ctx.stroke()
  }
  ctx.shadowBlur = 0
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + prog * 2
    ctx.beginPath(); ctx.arc(ex.x + Math.cos(ang) * r * 0.9, ex.y + Math.sin(ang) * r * 0.9, 2, 0, Math.PI * 2)
    ctx.fillStyle = ex.color; ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawIdle(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, '#0a0015'); grad.addColorStop(0.5, '#0d1b2a'); grad.addColorStop(1, '#0a1628')
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 120; i++) {
    const sx = (i * 137 + 53) % W, sy = (i * 97 + 41) % H
    ctx.beginPath(); ctx.arc(sx, sy, Math.random() * 1.5 + 0.3, 0, Math.PI * 2)
    ctx.fillStyle = STAR_COLORS[i % STAR_COLORS.length]; ctx.globalAlpha = 0.4 + Math.random() * 0.6; ctx.fill()
  }
  ctx.globalAlpha = 1
  drawShip(ctx, W / 2, H / 2 + 60, 1.4, '#40c4ff')
  ctx.shadowColor = '#40c4ff'; ctx.shadowBlur = 20
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center'
  ctx.fillText('GEOBREAK', W / 2, H / 2 - 60); ctx.shadowBlur = 0
  ctx.fillStyle = '#ffd740'; ctx.font = '13px monospace'
  ctx.fillText('Captura coordenadas GPS', W / 2, H / 2 - 30)
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '12px monospace'
  ctx.fillText('Presiona INICIO para jugar', W / 2, H / 2 - 8)
  const coords = ['S12.046°', 'W77.042°', 'S8.112°', 'W74.930°', 'N9.190°', 'W75.015°']
  ctx.font = '10px monospace'
  coords.forEach((c, i) => {
    ctx.fillStyle = STAR_COLORS[i % STAR_COLORS.length]; ctx.globalAlpha = 0.5
    ctx.fillText(c, 40 + (i * 60) % 320, 60 + i * 55)
  })
  ctx.globalAlpha = 1
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function GeoBreakPage() {
  const operator  = useAuthStore(s => s.currentOperator)
  const canvasRef = useRef()
  const gsRef     = useRef(null)         // mutable game state
  const [status,  setStatus]  = useState('idle')   // idle | playing | paused | over
  const [score,   setScore]   = useState(0)
  const [lives,   setLives]   = useState(3)
  const [level,   setLevel]   = useState(1)
  const [combo,   setCombo]   = useState(0)
  const [board,   setBoard]   = useState([])

  // Load leaderboard
  useEffect(() => {
    loadBoard()
    // Draw idle screen after mount
    const id = setTimeout(() => {
      const canvas = canvasRef.current
      if (canvas) drawIdle(canvas.getContext('2d'))
    }, 50)
    return () => clearTimeout(id)
  }, [])

  async function loadBoard() {
    const { data } = await supabase
      .from('geobreak_scores')
      .select('operator_name, score')
      .order('score', { ascending: false })
      .limit(5)
    setBoard(data ?? [])
  }

  async function saveScore(finalScore) {
    if (!operator || finalScore === 0) return
    // Check existing best
    const { data } = await supabase
      .from('geobreak_scores')
      .select('id, score')
      .eq('operator_id', operator.id)
      .order('score', { ascending: false })
      .limit(1)
    if (data?.length > 0) {
      if (finalScore > data[0].score) {
        await supabase.from('geobreak_scores').update({ score: finalScore }).eq('id', data[0].id)
      }
    } else {
      await supabase.from('geobreak_scores').insert({ operator_id: operator.id, operator_name: operator.name, score: finalScore })
    }
    loadBoard()
  }

  const startGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    // Cancel any existing loop
    if (gsRef.current?.raf) cancelAnimationFrame(gsRef.current.raf)

    const GS = {
      ctx, score: 0, lives: 3, level: 1,
      ship: { x: W / 2, y: H - 50 },
      targets: [], bullets: [], explosions: [], particles: [],
      stars: Array.from({ length: 140 }, (_, i) => ({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() * 1.5 + 0.3,
        spd: Math.random() * 0.4 + 0.1,
        color: STAR_COLORS[i % STAR_COLORS.length],
        alpha: 0.4 + Math.random() * 0.6,
      })),
      tick: 0, spawnRate: 90, mouseX: W / 2,
      shootCooldown: 0, combo: 0, comboTimer: 0,
      running: true, paused: false, raf: null,
    }
    gsRef.current = GS

    setScore(0); setLives(3); setLevel(1); setCombo(0); setStatus('playing')

    canvas.onmousemove = e => {
      const rect = canvas.getBoundingClientRect()
      GS.mouseX = (e.clientX - rect.left) * (W / rect.width)
    }
    canvas.onclick = () => shoot(GS)

    function loop() {
      if (!GS.running || GS.paused) return
      GS.raf = requestAnimationFrame(loop)
      updateGame(GS)
      renderGame(GS)
    }
    loop()
  }, [])

  function togglePause() {
    const GS = gsRef.current
    if (!GS || !GS.running) return
    GS.paused = !GS.paused
    setStatus(GS.paused ? 'paused' : 'playing')
    if (!GS.paused) {
      function loop() { if (!GS.running || GS.paused) return; GS.raf = requestAnimationFrame(loop); updateGame(GS); renderGame(GS) }
      loop()
    }
  }

  function shoot(GS) {
    if (!GS || !GS.running || GS.paused) return
    if (GS.shootCooldown > 0) return
    GS.bullets.push({ x: GS.ship.x, y: GS.ship.y - 20, spd: 11 })
    GS.shootCooldown = 8
    playShoot()
  }

  function updateGame(GS) {
    GS.tick++
    if (GS.shootCooldown > 0) GS.shootCooldown--
    if (GS.comboTimer > 0) GS.comboTimer--
    else GS.combo = 0

    GS.ship.x += (GS.mouseX - GS.ship.x) * 0.18
    GS.ship.x = Math.max(20, Math.min(W - 20, GS.ship.x))
    GS.stars.forEach(s => { s.y += s.spd; if (s.y > H) s.y = -4 })

    // Spawn
    if (GS.tick % GS.spawnRate === 0) {
      const ci = Math.random() < 0.18 ? 0 : Math.floor(Math.random() * (TARGET_COLORS.length - 1)) + 1
      const r = 18 + Math.random() * 8
      GS.targets.push({
        x: r + Math.random() * (W - r * 2), y: -r, r,
        spd: 0.8 + GS.level * 0.25 + Math.random() * 0.8,
        colorIdx: ci, pts: TARGET_COLORS[ci].pts,
        label: coordLabel(),
        wobble: Math.random() * Math.PI * 2,
        wobbleSpd: (Math.random() - 0.5) * 0.04,
      })
    }

    // Level up every 300 pts
    const newLevel = Math.floor(GS.score / 300) + 1
    if (newLevel > GS.level) {
      GS.level = newLevel
      GS.spawnRate = Math.max(28, 90 - GS.level * 8)
      setLevel(newLevel)
    }

    // Move targets
    for (let i = GS.targets.length - 1; i >= 0; i--) {
      const t = GS.targets[i]
      t.wobble += t.wobbleSpd; t.x += Math.sin(t.wobble) * 0.8; t.y += t.spd
      if (t.y > H + t.r) {
        GS.targets.splice(i, 1); GS.lives--; setLives(GS.lives)
        spawnHitParticles(GS, W / 2, H - 20, '#ff5252')
        if (GS.lives <= 0) { gameOver(GS); return }
      }
    }

    // Move bullets
    for (let i = GS.bullets.length - 1; i >= 0; i--) {
      GS.bullets[i].y -= GS.bullets[i].spd
      if (GS.bullets[i].y < -10) GS.bullets.splice(i, 1)
    }

    // Collisions
    for (let bi = GS.bullets.length - 1; bi >= 0; bi--) {
      const b = GS.bullets[bi]
      for (let ti = GS.targets.length - 1; ti >= 0; ti--) {
        const t = GS.targets[ti]
        const dx = b.x - t.x, dy = b.y - t.y
        if (Math.sqrt(dx * dx + dy * dy) < t.r + 4) {
          GS.combo++; GS.comboTimer = 90
          const pts = t.pts * (GS.combo > 2 ? Math.min(GS.combo, 5) : 1)
          GS.score += pts; setScore(GS.score); setCombo(GS.combo)
          const col = TARGET_COLORS[t.colorIdx]
          GS.explosions.push({ x: t.x, y: t.y, life: 22, maxLife: 22, maxR: t.r * 2.8, color: col.fill })
          spawnHitParticles(GS, t.x, t.y, col.fill)
          GS.particles.push({ type: 'text', x: t.x, y: t.y - 10, vy: -1.2, text: '+' + pts + (GS.combo > 2 ? ' x' + GS.combo : ''), color: col.fill, life: 40, maxLife: 40 })
          GS.targets.splice(ti, 1); GS.bullets.splice(bi, 1)
          playHit(t.pts); break
        }
      }
    }

    // Explosions + particles
    for (let i = GS.explosions.length - 1; i >= 0; i--) { GS.explosions[i].life--; if (GS.explosions[i].life <= 0) GS.explosions.splice(i, 1) }
    for (let i = GS.particles.length - 1; i >= 0; i--) {
      const p = GS.particles[i]
      p.y += p.vy || 0; p.x += p.vx || 0; p.life--
      if (p.type === 'dot') p.vy += 0.12
      if (p.life <= 0) GS.particles.splice(i, 1)
    }
  }

  function spawnHitParticles(GS, x, y, color) {
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2, spd = 1.5 + Math.random() * 3
      GS.particles.push({ type: 'dot', x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1, color, life: 28, maxLife: 28, r: 2 + Math.random() * 2 })
    }
  }

  function renderGame(GS) {
    const ctx = GS.ctx
    // Background
    const grad = ctx.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, '#050010'); grad.addColorStop(0.5, '#080d1a'); grad.addColorStop(1, '#050f1f')
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H)

    // Stars
    GS.stars.forEach(s => {
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fillStyle = s.color; ctx.globalAlpha = s.alpha; ctx.fill()
    }); ctx.globalAlpha = 1

    // Nebula
    const nb = ctx.createRadialGradient(W * 0.7, H * 0.3, 0, W * 0.7, H * 0.3, 160)
    nb.addColorStop(0, 'rgba(100,0,180,0.07)'); nb.addColorStop(1, 'transparent')
    ctx.fillStyle = nb; ctx.fillRect(0, 0, W, H)

    GS.targets.forEach(t => drawTarget(ctx, t))
    GS.explosions.forEach(ex => drawExplosion(ctx, ex))
    GS.bullets.forEach(b => drawBullet(ctx, b))

    // Particles
    GS.particles.forEach(p => {
      ctx.globalAlpha = p.life / p.maxLife
      if (p.type === 'text') {
        ctx.fillStyle = p.color; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'
        ctx.shadowColor = p.color; ctx.shadowBlur = 8
        ctx.fillText(p.text, p.x, p.y); ctx.shadowBlur = 0
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 2, 0, Math.PI * 2)
        ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 6; ctx.fill(); ctx.shadowBlur = 0
      }
    }); ctx.globalAlpha = 1

    // Ship flame
    const flameH = 12 + Math.sin(GS.tick * 0.4) * 5
    const fg = ctx.createLinearGradient(GS.ship.x, GS.ship.y + 10, GS.ship.x, GS.ship.y + 10 + flameH)
    fg.addColorStop(0, 'rgba(255,200,0,0.95)'); fg.addColorStop(0.5, 'rgba(255,80,0,0.7)'); fg.addColorStop(1, 'transparent')
    ctx.fillStyle = fg
    ctx.beginPath(); ctx.moveTo(GS.ship.x - 6, GS.ship.y + 10); ctx.lineTo(GS.ship.x, GS.ship.y + 10 + flameH); ctx.lineTo(GS.ship.x + 6, GS.ship.y + 10); ctx.closePath(); ctx.fill()
    drawShip(ctx, GS.ship.x, GS.ship.y, 1, '#40c4ff')

    // Combo
    if (GS.combo > 2 && GS.comboTimer > 0) {
      ctx.globalAlpha = Math.min(1, GS.comboTimer / 20)
      ctx.fillStyle = '#ffd740'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'
      ctx.shadowColor = '#ffd740'; ctx.shadowBlur = 14
      ctx.fillText('COMBO x' + GS.combo + '!', W / 2, 55); ctx.shadowBlur = 0; ctx.globalAlpha = 1
    }

    // HUD bottom bar
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, H - 28, W, 28)
    for (let i = 0; i < GS.lives; i++) {
      ctx.fillStyle = ['#ff5252', '#ff6d00', '#ffd740'][i] || '#ff5252'
      ctx.font = '16px monospace'; ctx.textAlign = 'left'
      ctx.fillText('♥', 10 + i * 22, H - 9)
    }
    ctx.fillStyle = '#40c4ff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'
    ctx.fillText('NVL ' + GS.level, W / 2, H - 9)
    ctx.fillStyle = '#ffd740'; ctx.textAlign = 'right'
    ctx.fillText(GS.score + ' pts', W - 10, H - 9)
  }

  function gameOver(GS) {
    GS.running = false
    cancelAnimationFrame(GS.raf)
    setStatus('over')
    saveScore(GS.score)
    const ctx = GS.ctx
    const og = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.8)
    og.addColorStop(0, 'rgba(80,0,0,0.85)'); og.addColorStop(1, 'rgba(0,0,0,0.92)')
    ctx.fillStyle = og; ctx.fillRect(0, 0, W, H)
    ctx.shadowColor = '#ff5252'; ctx.shadowBlur = 30
    ctx.fillStyle = '#ff5252'; ctx.font = 'bold 38px monospace'; ctx.textAlign = 'center'
    ctx.fillText('GAME OVER', W / 2, H / 2 - 28); ctx.shadowBlur = 0
    ctx.fillStyle = '#ffd740'; ctx.font = '18px monospace'
    ctx.fillText('Puntaje: ' + GS.score, W / 2, H / 2 + 14)
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '12px monospace'
    ctx.fillText('Presiona INICIO para reiniciar', W / 2, H / 2 + 46)
  }

  // Keyboard handler
  useEffect(() => {
    function onKey(e) {
      if (e.code === 'Space') { e.preventDefault(); if (gsRef.current) shoot(gsRef.current) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="text-[17px] font-semibold text-tx">GeoBreak — Zona de Descanso</div>
        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />
        <span className="text-[11px] text-tx3">
          {status === 'idle' && 'Presiona INICIO para jugar'}
          {status === 'playing' && 'En juego...'}
          {status === 'paused' && '⏸ Pausado'}
          {status === 'over' && '💀 GAME OVER — Presiona INICIO para reiniciar'}
        </span>
      </div>

      <div className="flex gap-5 items-start">
        {/* Game canvas */}
        <div className="flex flex-col gap-3">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="rounded-xl block cursor-crosshair"
            style={{ border: '1px solid #3a4f48' }}
          />
          <div className="flex gap-2">
            <button
              onClick={startGame}
              className="flex-1 py-2 text-[12px] border border-em text-em3 bg-[rgba(78,203,160,0.08)] rounded-lg hover:bg-[rgba(78,203,160,0.18)] transition-all"
            >
              {status === 'idle' || status === 'over' ? '▶ Inicio' : '↺ Reiniciar'}
            </button>
            <button
              onClick={togglePause}
              disabled={status !== 'playing' && status !== 'paused'}
              className="px-4 py-2 text-[12px] border border-border text-tx2 rounded-lg hover:border-border2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {status === 'paused' ? '▶ Reanudar' : '⏸ Pausa'}
            </button>
          </div>
        </div>

        {/* Side panel */}
        <div className="flex flex-col gap-4 w-52 shrink-0">
          {/* HUD */}
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="text-[12px] font-semibold text-tx3 uppercase tracking-widest mb-3">Estado</div>
            <div className="flex flex-col gap-2">
              {[
                { label: 'Puntaje', value: score, color: '#ffd740' },
                { label: 'Vidas',   value: '♥'.repeat(lives), color: '#ff5252' },
                { label: 'Nivel',   value: level, color: '#40c4ff' },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-[11px] text-tx3">{label}</span>
                  <span className="font-mono font-bold text-[14px]" style={{ color }}>{value}</span>
                </div>
              ))}
              {combo > 2 && status === 'playing' && (
                <div className="text-center text-[12px] font-bold text-gold2 animate-pulse">COMBO x{combo}!</div>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="text-[12px] font-semibold text-tx3 uppercase tracking-widest mb-3">Targets</div>
            <div className="flex flex-col gap-1.5">
              {TARGET_COLORS.map((c, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ background: c.fill, boxShadow: `0 0 6px ${c.fill}` }} />
                    <span className="text-[11px] text-tx2">Coord.</span>
                  </div>
                  <span className="text-[11px] font-mono font-bold" style={{ color: c.fill }}>+{c.pts}pts</span>
                </div>
              ))}
            </div>
          </div>

          {/* Leaderboard */}
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="text-[12px] font-semibold text-tx3 uppercase tracking-widest mb-3">Top 5</div>
            {board.length === 0
              ? <div className="text-[11px] text-tx3">Sin puntajes aún</div>
              : board.map((s, i) => (
                <div key={i} className="flex items-center gap-2 py-1.5 border-b border-border last:border-0">
                  <span className="text-[13px]">{MEDALS[i]}</span>
                  <div className="flex-1 text-[11px] font-semibold text-tx truncate">{s.operator_name}</div>
                  <div className="font-mono text-[13px] font-bold text-gold2">{s.score}</div>
                </div>
              ))
            }
          </div>

          {/* Controls hint */}
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="text-[12px] font-semibold text-tx3 uppercase tracking-widest mb-2">Controles</div>
            <div className="text-[11px] text-tx3 flex flex-col gap-1">
              <div>🖱 Mover nave con mouse</div>
              <div>🖱 Clic para disparar</div>
              <div>⎵ Espacio para disparar</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
