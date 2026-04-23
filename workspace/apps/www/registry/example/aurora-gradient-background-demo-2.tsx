"use client"

import { useState } from "react"

import { AuroraGradientBackground } from "@/registry/magicui/aurora-gradient-background"

export default function AuroraGradientBackgroundDemo2() {
  const [opacity, setOpacity] = useState(0.6)
  const [blur, setBlur] = useState(0)
  const [intensity, setIntensity] = useState(1)
  const [speed, setSpeed] = useState(1)

  return (
    <div className="flex w-full flex-col gap-4">
      <AuroraGradientBackground
        opacity={opacity}
        blur={blur}
        intensity={intensity}
        speed={speed}
        className="min-h-[350px] w-full rounded-md"
      >
        <div className="flex h-full min-h-[350px] flex-col items-center justify-center gap-2 px-4 text-center">
          <h3 className="text-2xl font-semibold text-white">
            Aurora Gradient Background
          </h3>
          <p className="text-sm text-white/60">
            Adjust the sliders below to customize the effect
          </p>
        </div>
      </AuroraGradientBackground>
      <div className="grid w-full grid-cols-2 gap-4 rounded-md border border-zinc-300 bg-zinc-100 p-4 dark:border-zinc-700 dark:bg-zinc-900 md:grid-cols-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            Opacity: {opacity.toFixed(1)}
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            整体背景透明度，越低越淡
          </span>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.1"
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="accent-violet-500"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            Blur: {blur}px
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            模糊程度，0 为清晰，越大越柔和
          </span>
          <input
            type="range"
            min="0"
            max="60"
            step="5"
            value={blur}
            onChange={(e) => setBlur(Number(e.target.value))}
            className="accent-violet-500"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            Intensity: {intensity.toFixed(1)}
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            光效强度，越高颜色越亮越饱和
          </span>
          <input
            type="range"
            min="0.2"
            max="2"
            step="0.1"
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
            className="accent-violet-500"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            Speed: {speed.toFixed(1)}
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            动画速度，越大漂移越快
          </span>
          <input
            type="range"
            min="0.2"
            max="3"
            step="0.1"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="accent-violet-500"
          />
        </label>
      </div>
    </div>
  )
}
