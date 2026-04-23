"use client"

import React, {
  CSSProperties,
  HTMLAttributes,
  useCallback,
  useEffect,
  useRef,
} from "react"

import { cn } from "@/lib/utils"

interface AuroraGradientBackgroundProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  colors?: string[]
  speed?: number
  opacity?: number
  blur?: number
  intensity?: number
}

const DEFAULT_COLORS = ["#6366f1", "#a855f7", "#ec4899", "#06b6d4"]

interface BlobState {
  xPct: number
  yPct: number
  radiusPct: number
  phaseX: number
  phaseY: number
  freqX: number
  freqY: number
  driftX: number
  driftY: number
  color: string
}

function initBlobs(colors: string[]): BlobState[] {
  const configs = [
    {
      xPct: 0.2,
      yPct: 0.2,
      radiusPct: 0.5,
      freqX: 0.3,
      freqY: 0.22,
      driftX: 0.1,
      driftY: 0.08,
    },
    {
      xPct: 0.8,
      yPct: 0.25,
      radiusPct: 0.45,
      freqX: 0.25,
      freqY: 0.28,
      driftX: -0.08,
      driftY: 0.06,
    },
    {
      xPct: 0.5,
      yPct: 0.55,
      radiusPct: 0.55,
      freqX: 0.27,
      freqY: 0.18,
      driftX: 0.07,
      driftY: -0.05,
    },
    {
      xPct: 0.15,
      yPct: 0.65,
      radiusPct: 0.4,
      freqX: 0.32,
      freqY: 0.25,
      driftX: -0.06,
      driftY: 0.09,
    },
    {
      xPct: 0.85,
      yPct: 0.75,
      radiusPct: 0.38,
      freqX: 0.2,
      freqY: 0.3,
      driftX: 0.06,
      driftY: -0.07,
    },
  ]
  return configs.map((c, i) => ({
    ...c,
    phaseX: Math.random() * Math.PI * 2,
    phaseY: Math.random() * Math.PI * 2,
    color: colors[i % colors.length],
  }))
}

const SCALE = 0.5
const FPS = 24
const FRAME_MS = 1000 / FPS

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "")
  return [
    Number.parseInt(h.slice(0, 2), 16),
    Number.parseInt(h.slice(2, 4), 16),
    Number.parseInt(h.slice(4, 6), 16),
  ]
}

export const AuroraGradientBackground: React.FC<
  AuroraGradientBackgroundProps
> = ({
  children,
  colors = DEFAULT_COLORS,
  speed = 1,
  opacity = 0.6,
  blur = 0,
  intensity = 1,
  className,
  ...props
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)
  const lastFrameRef = useRef(0)
  const blobsRef = useRef<BlobState[]>([])
  const sizeRef = useRef({ w: 0, h: 0 })

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      ctx.clearRect(0, 0, w, h)

      for (const blob of blobsRef.current) {
        const bx =
          (blob.xPct +
            Math.sin(t * blob.freqX * speed + blob.phaseX) * blob.driftX) *
          w
        const by =
          (blob.yPct +
            Math.cos(t * blob.freqY * speed + blob.phaseY) * blob.driftY) *
          h
        const r = blob.radiusPct * Math.max(w, h)

        const [cr, cg, cb] = hexToRgb(blob.color)
        const a = intensity
        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, r)
        grad.addColorStop(0, `rgba(${cr},${cg},${cb},${(0.9 * a).toFixed(2)})`)
        grad.addColorStop(
          0.3,
          `rgba(${cr},${cg},${cb},${(0.4 * a).toFixed(2)})`
        )
        grad.addColorStop(
          0.6,
          `rgba(${cr},${cg},${cb},${(0.1 * a).toFixed(2)})`
        )
        grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`)

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(bx, by, r, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    [speed, intensity]
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    blobsRef.current = initBlobs(colors)

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      canvas.width = Math.max(1, Math.round(parent.clientWidth * SCALE))
      canvas.height = Math.max(1, Math.round(parent.clientHeight * SCALE))
      sizeRef.current = { w: canvas.width, h: canvas.height }
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas.parentElement!)

    const loop = (now: number) => {
      if (now - lastFrameRef.current >= FRAME_MS) {
        lastFrameRef.current = now
        const ctx = canvas.getContext("2d")
        if (ctx) {
          draw(ctx, sizeRef.current.w, sizeRef.current.h, now / 1000)
        }
      }
      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(rafRef.current)
      ro.disconnect()
    }
  }, [colors, draw])

  const canvasStyle: CSSProperties = {
    opacity,
    ...(blur > 0 ? { filter: `blur(${blur * SCALE}px)` } : {}),
  }

  return (
    <div
      className={cn("relative overflow-hidden bg-black", className)}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={canvasStyle}
      />
      <div className="relative">{children}</div>
    </div>
  )
}
