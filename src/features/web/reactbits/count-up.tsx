import { useEffect, useRef, useState, type CSSProperties } from 'react'

/**
 * Count Up（React Bits 风格）—— 数字在进入视口时从 from 滚动到 to。
 *
 * 官方 registry 版本依赖 `motion/react`，本项目未安装该依赖，因此按相同的 props 语义
 * 用 requestAnimationFrame + IntersectionObserver 自行实现，不引入新依赖。
 * - easing：easeOut（默认）/ linear / expo
 * - trigger：view（进入视口触发一次）/ load（挂载即触发）
 * - prefers-reduced-motion 下直接显示终值
 */
type Easing = 'easeOut' | 'linear' | 'expo'

export interface CountUpProps {
  to: number
  from?: number
  delay?: number
  duration?: number
  className?: string
  style?: CSSProperties
  separator?: string
  prefix?: string
  suffix?: string
  easing?: Easing
  decimals?: number
  trigger?: 'view' | 'load'
}

const EASINGS: Record<Easing, (t: number) => number> = {
  linear: (t) => t,
  easeOut: (t) => 1 - Math.pow(1 - t, 3),
  expo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
}

export function CountUp({
  to,
  from = 0,
  delay = 0,
  duration = 1.6,
  className,
  style,
  separator = '',
  prefix = '',
  suffix = '',
  easing = 'easeOut',
  decimals = 0,
  trigger = 'view',
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(from)
  const playedRef = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined

    const reduce =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    let raf = 0
    let timer = 0
    let alive = true

    const run = () => {
      if (playedRef.current || !alive) return
      playedRef.current = true
      if (reduce) {
        setValue(to)
        return
      }
      const ease = EASINGS[easing] ?? EASINGS.easeOut
      const total = Math.max(0.1, duration) * 1000
      let start = 0
      const step = (now: number) => {
        if (!alive) return
        if (!start) start = now
        const t = Math.min(1, (now - start) / total)
        setValue(from + (to - from) * ease(t))
        if (t < 1) raf = requestAnimationFrame(step)
        else setValue(to)
      }
      raf = requestAnimationFrame(step)
    }

    if (trigger === 'load') {
      timer = window.setTimeout(run, Math.max(0, delay) * 1000)
      return () => {
        alive = false
        cancelAnimationFrame(raf)
        window.clearTimeout(timer)
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          timer = window.setTimeout(run, Math.max(0, delay) * 1000)
          observer.disconnect()
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(el)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [to, from, delay, duration, easing, trigger])

  const fixed = value.toFixed(decimals)
  const [int, frac] = fixed.split('.')
  const grouped = separator
    ? int.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
    : int
  const text = frac ? `${grouped}.${frac}` : grouped

  return (
    <span ref={ref} className={className} style={style}>
      {prefix}
      {text}
      {suffix}
    </span>
  )
}

export default CountUp
