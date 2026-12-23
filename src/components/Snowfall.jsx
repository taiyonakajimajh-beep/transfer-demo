import { useEffect, useRef, useState } from 'react'
import { snowSeason } from '../lib/snowSeason.js'
import { useSeasonal } from '../lib/seasonal.js'
import './Snowfall.css'

function createFlake(index) {
  const depth = Math.random()
  return {
    x: Math.random(),
    y: Math.random(),
    shape: ['branch', 'diamond', 'fern'][index % 3],
    radius: 7.5 + depth * 3,
    speed: 13 + depth * 18,
    opacity: 0.36 + depth * 0.18,
    rotation: Math.random() * Math.PI,
    spin: (index % 2 ? -1 : 1) * (0.12 + Math.random() * 0.16),
    phase: Math.random() * Math.PI * 2,
    sway: 0.4 + Math.random() * 0.5,
  }
}

function drawBranches(ctx, distance, size) {
  ctx.moveTo(-size, -distance - size)
  ctx.lineTo(0, -distance)
  ctx.lineTo(size, -distance - size)
}

function drawCrystal(ctx, x, y, flake) {
  const { radius, shape } = flake
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(flake.rotation)
  ctx.scale(radius, radius)
  ctx.lineWidth = 1.25 / radius
  ctx.beginPath()
  for (let arm = 0; arm < 6; arm++) {
    ctx.moveTo(0, 0)
    if (shape === 'diamond') {
      ctx.lineTo(0, -0.28)
      ctx.lineTo(-0.21, -0.58)
      ctx.lineTo(0, -1)
      ctx.lineTo(0.21, -0.58)
      ctx.lineTo(0, -0.28)
    } else {
      ctx.lineTo(0, -1)
      if (shape === 'fern') {
        drawBranches(ctx, 0.32, 0.2)
        drawBranches(ctx, 0.64, 0.23)
      } else {
        drawBranches(ctx, 0.5, 0.3)
      }
    }
    ctx.rotate(Math.PI / 3)
  }
  ctx.stroke()
  ctx.restore()
}

export default function Snowfall() {
  const [active, setActive] = useState(() => snowSeason().active)
  // 設定メニューの「冬の演出」がオフなら、12月でも雪を降らせない
  const seasonal = useSeasonal()

  useEffect(() => {
    let timer
    function checkDate() {
      clearTimeout(timer)
      const season = snowSeason()
      setActive(season.active)
      timer = setTimeout(checkDate, season.untilMidnight)
    }
    checkDate()
    document.addEventListener('visibilitychange', checkDate)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', checkDate)
    }
  }, [])

  return active && seasonal ? <SnowCanvas /> : null
}

function SnowCanvas() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const flakes = []
    let width, height, frame, previous

    function resize() {
      width = window.innerWidth
      height = window.innerHeight
      const scale = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      const count = Math.min(42, Math.max(10, Math.round(width * height / 31000)))
      while (flakes.length < count) flakes.push(createFlake(flakes.length))
      flakes.length = count
    }

    function draw(now) {
      frame = requestAnimationFrame(draw)
      if (now - previous < 1000 / 30) return
      const dt = Math.min((now - previous) / 1000, 0.1)
      previous = now
      const dark = document.documentElement.dataset.theme === 'dark'
      ctx.clearRect(0, 0, width, height)
      ctx.shadowColor = dark ? '#a5d6ff' : 'transparent'
      ctx.shadowBlur = dark ? 6 : 0
      ctx.strokeStyle = dark ? '#e2f3ff' : '#287bb6'
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      for (const flake of flakes) {
        flake.phase += flake.sway * dt
        flake.rotation += flake.spin * dt
        flake.y += flake.speed * dt / (height + 24)
        if (flake.y >= 1) {
          flake.y -= 1
          flake.x = Math.random()
        }
        const x = flake.x * width + Math.sin(flake.phase) * 12
        const y = flake.y * (height + 24) - 12
        // 中央の操作領域では文字や金額の上を通る雪を薄くする。
        const overPanel = Math.abs(x - width / 2) < 220
        const opacity = dark ? flake.opacity * 0.8 : flake.opacity
        ctx.globalAlpha = opacity * (overPanel ? 0.7 : 1)
        drawCrystal(ctx, x, y, flake)
      }
    }

    function updateMotion() {
      cancelAnimationFrame(frame)
      if (reducedMotion.matches || document.hidden) {
        ctx.clearRect(0, 0, width, height)
        return
      }
      previous = performance.now()
      frame = requestAnimationFrame(draw)
    }

    resize()
    updateMotion()
    window.addEventListener('resize', resize)
    reducedMotion.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateMotion)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      reducedMotion.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', updateMotion)
    }
  }, [])

  return <canvas ref={ref} className="snowfall" aria-hidden="true" />
}
