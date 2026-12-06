import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { cn } from '@/lib/utils'
import './rubber-segment.css'

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]
const SPRING_UI = { type: 'spring', duration: 0.3, bounce: 0 } as const
const SPRING_MOMENTUM = { type: 'spring', duration: 0.4, bounce: 0.2 } as const
const SPRING_RELAX = { type: 'spring', duration: 0.16, bounce: 0 } as const
const DILATE = 0.19
const HANDOFF = 0.15
const FLICK = 110
const MAX_VELOCITY = 2000
const DEADZONE = 4
const SLOP = 10
const RUBBER = 0.55

const SIZES = {
  sm: { height: 28, font: 12, pad: 10, min: 36 },
  md: { height: 36, font: 13, pad: 14, min: 44 },
  lg: { height: 44, font: 14, pad: 18, min: 48 },
} as const

export type RubberSegmentSize = keyof typeof SIZES

export type RubberSegmentItem =
  | string
  | { value: string; label: ReactNode; icon?: ReactNode }

export interface RubberSegmentProps {
  /** 槽位，按顺序排列。字符串同时作为 value 与 label */
  items: RubberSegmentItem[]
  /** 受控值；从外部变化时滑块直接归位，不播放动画 */
  value?: string
  /** 非受控时的初始值，缺省取第一项 */
  defaultValue?: string
  onChange?: (value: string, index: number) => void
  trackColor?: string
  thumbColor?: string
  textColor?: string
  activeTextColor?: string
  size?: RubberSegmentSize
  radius?: number
  inset?: number
  equalSlots?: boolean
  /** 点击时滑块先横向扩张再回弹的距离百分比，0 为普通滑动 */
  stretch?: number
  /** 尾缘越过槽位边界的像素数，再回弹 */
  squash?: number
  /** 整体速度倍率，0.25 为慢动作 */
  speed?: number
  /** 甩动惯性：松手后滑块继续滑行的距离，0 总是落在最近槽位 */
  glide?: number
  draggable?: boolean
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

interface Slot {
  l: number
  r: number
}

interface DragState {
  id: number
  x0: number
  slot: number
  onThumb: boolean
  live: boolean
  offset: number
  w: number
  hist: Array<[number, number]>
}

type SegmentStyle = CSSProperties & Record<`--rs-${string}`, string>

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))
const rubber = (over: number, dim: number) =>
  (over * dim * RUBBER) / (dim + RUBBER * Math.abs(over))
const project = (v: number, glide: number) => {
  const d = 1 - 0.1 * Math.pow(0.05, glide / 100)
  return ((v / 1000) * d) / (1 - d)
}
const velocityOf = (hist: Array<[number, number]>, now: number) => {
  const recent = hist.filter(([t]) => now - t <= 100)
  if (recent.length < 2) return 0
  const [t0, x0] = recent[0]
  const [t1, x1] = recent[recent.length - 1]
  return t1 - t0 >= 8 ? ((x1 - x0) / (t1 - t0)) * 1000 : 0
}
const nearestSlot = (slots: Slot[], x: number) => {
  let best = 0
  for (let i = 1; i < slots.length; i++) {
    if (
      Math.abs((slots[i].l + slots[i].r) / 2 - x) <
      Math.abs((slots[best].l + slots[best].r) / 2 - x)
    ) {
      best = i
    }
  }
  return best
}

/**
 * React Bits RubberSegment：带橡皮筋拉伸与甩动惯性的分段切换器。
 * 轨道与滑块配色默认跟随主题变量，可通过 trackColor/thumbColor 覆盖。
 */
export function RubberSegment({
  items,
  value,
  defaultValue,
  onChange,
  trackColor,
  thumbColor,
  textColor,
  activeTextColor,
  size = 'md',
  radius = 10,
  inset = 3,
  equalSlots = true,
  stretch = 100,
  squash = 3,
  speed = 1,
  glide = 75,
  draggable = true,
  disabled = false,
  className = '',
  'aria-label': ariaLabel = '分段切换',
}: RubberSegmentProps) {
  const list = items.map((item) =>
    typeof item === 'string' ? { value: item, label: item } : item
  )
  const [inner, setInner] = useState(defaultValue ?? list[0]?.value)
  const current = value !== undefined ? value : inner
  const index = Math.max(
    0,
    list.findIndex((item) => item.value === current)
  )
  const reduce = useReducedMotion()

  const trackRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const slots = useRef<Slot[]>([])
  const box = useRef<DOMRect | null>(null)
  const committed = useRef(index)
  const handoff = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const drag = useRef<DragState | null>(null)
  const gen = useRef(0)

  const edgeL = useMotionValue(0)
  const edgeR = useMotionValue(0)
  const innerW = useMotionValue(0)
  const thumbRadius = Math.max(0, radius - inset)
  const clipPath = useTransform(
    () =>
      `inset(0 ${Math.max(0, innerW.get() - edgeR.get())}px 0 ${Math.max(0, edgeL.get())}px round ${thumbRadius}px)`
  )

  const t = (seconds: number) => seconds / speed

  const jumpTo = (i: number) => {
    const s = slots.current[i]
    if (!s) return
    clearTimeout(handoff.current)
    gen.current += 1
    edgeL.jump(s.l)
    edgeR.jump(s.r)
  }

  const measure = () => {
    const track = trackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    box.current = rect
    slots.current = list.map((_, i) => {
      const el = itemRefs.current[i]
      if (!el) return { l: 0, r: 0 }
      const r = el.getBoundingClientRect()
      return { l: r.left - rect.left - inset, r: r.right - rect.left - inset }
    })
    innerW.set(rect.width - inset * 2)
    jumpTo(committed.current)
  }

  const listKey = list.map((item) => item.value).join('|')
  useLayoutEffect(() => {
    measure()
    const observer = new ResizeObserver(measure)
    if (trackRef.current) observer.observe(trackRef.current)
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(measure)
    }
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, size, inset, equalSlots])

  useEffect(() => {
    if (!drag.current && committed.current !== index) {
      committed.current = index
      jumpTo(index)
    }
  })

  useEffect(
    () => () => {
      clearTimeout(handoff.current)
      edgeL.stop()
      edgeR.stop()
    },
    [edgeL, edgeR]
  )

  const commit = (i: number) => {
    committed.current = i
    if (i === index) return
    if (value === undefined) setInner(list[i].value)
    onChange?.(list[i].value, i)
  }

  const land = (
    to: number,
    v: number | null,
    flick: boolean,
    squashIt: boolean
  ) => {
    const b = slots.current[to]
    if (!b) return
    const g = ++gen.current
    const dir =
      Math.sign((b.l + b.r) / 2 - (edgeL.get() + edgeR.get()) / 2) || 1
    const [lead, leadTo, trail, trailTo] =
      dir > 0 ? [edgeR, b.r, edgeL, b.l] : [edgeL, b.l, edgeR, b.r]
    const velocityFor = (mv: MotionValue<number>) =>
      clamp(v === null ? mv.getVelocity() : v, -MAX_VELOCITY, MAX_VELOCITY)
    animate(lead, leadTo, {
      ...(flick ? SPRING_MOMENTUM : SPRING_UI),
      duration: t(flick ? 0.4 : 0.3),
      velocity: velocityFor(lead),
    })
    const trailVelocity = velocityFor(trail)
    if (!squashIt || squash <= 0) {
      animate(trail, trailTo, {
        ...SPRING_UI,
        duration: t(0.3),
        velocity: trailVelocity,
      })
      return
    }
    animate(trail, trailTo + dir * squash, {
      ...SPRING_UI,
      duration: t(0.3),
      velocity: trailVelocity,
      onComplete: () => {
        if (gen.current === g) {
          animate(trail, trailTo, { ...SPRING_RELAX, duration: t(0.16) })
        }
      },
    })
  }

  const travel = (from: number, to: number) => {
    const a = slots.current[from]
    const b = slots.current[to]
    if (!a || !b) return
    clearTimeout(handoff.current)
    gen.current += 1
    if (reduce) {
      edgeL.jump(b.l)
      edgeR.jump(b.r)
      return
    }
    const u = stretch / 100
    const tween = { duration: t(DILATE), ease: EASE_OUT }
    animate(edgeL, b.l + (Math.min(a.l, b.l) - b.l) * u, tween)
    animate(edgeR, b.r + (Math.max(a.r, b.r) - b.r) * u, tween)
    handoff.current = setTimeout(
      () => land(to, null, false, true),
      t(HANDOFF) * 1000
    )
  }

  const localX = (e: ReactPointerEvent<HTMLElement>) =>
    e.clientX - (box.current ? box.current.left : 0) - inset

  const handlePointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    i: number
  ) => {
    if (disabled || drag.current || e.button !== 0) return
    box.current = trackRef.current?.getBoundingClientRect() ?? null
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // 某些环境（如 jsdom）不支持捕获，忽略即可
    }
    const x = localX(e)
    const onThumb = draggable && x >= edgeL.get() && x <= edgeR.get()
    drag.current = {
      id: e.pointerId,
      x0: x,
      slot: i,
      onThumb,
      live: false,
      offset: 0,
      w: 0,
      hist: [[e.timeStamp, x]],
    }
    if (onThumb) {
      clearTimeout(handoff.current)
      gen.current += 1
      edgeL.stop()
      edgeR.stop()
    } else if (!reduce) {
      e.currentTarget.dataset.pressed = ''
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id || !d.onThumb) return
    const x = localX(e)
    d.hist.push([e.timeStamp, x])
    if (d.hist.length > 8) d.hist.shift()
    if (!d.live) {
      if (Math.abs(x - d.x0) < DEADZONE) return
      d.live = true
      d.offset = x - edgeL.get()
      d.w = edgeR.get() - edgeL.get()
      if (trackRef.current) trackRef.current.dataset.held = ''
    }
    const width = innerW.get()
    const l = x - d.offset
    const maxL = width - d.w
    if (reduce) {
      const c = clamp(l, 0, maxL)
      edgeL.set(c)
      edgeR.set(c + d.w)
    } else if (l < 0) {
      edgeL.set(0)
      edgeR.set(d.w - rubber(-l, d.w))
    } else if (l > maxL) {
      edgeR.set(width)
      edgeL.set(maxL + rubber(l - maxL, d.w))
    } else {
      edgeL.set(l)
      edgeR.set(l + d.w)
    }
  }

  const release = () => {
    const d = drag.current
    drag.current = null
    if (trackRef.current) delete trackRef.current.dataset.held
    const el = d ? itemRefs.current[d.slot] : null
    if (el) delete el.dataset.pressed
    return d
  }

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    release()
    const x = localX(e)
    if (!d.live) {
      if (Math.abs(x - d.x0) <= SLOP && d.slot !== committed.current) {
        const from = committed.current
        commit(d.slot)
        travel(from, d.slot)
      }
      return
    }
    const v = velocityOf(d.hist, e.timeStamp)
    const flick = Math.abs(v) > FLICK
    let to = nearestSlot(
      slots.current,
      (edgeL.get() + edgeR.get()) / 2 + project(v, glide)
    )
    if (flick && to === committed.current) {
      to = clamp(to + Math.sign(v), 0, list.length - 1)
    }
    commit(to)
    if (reduce) jumpTo(to)
    else land(to, v, flick, flick)
  }

  const handlePointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    release()
    if (!d.live) return
    if (reduce) jumpTo(committed.current)
    else land(committed.current, null, false, false)
  }

  // 键盘 Enter/Space 触发的 click、以及程序化 click：走同一套选中与动画。
  // 指针点击时 pointerup 已提交，这里因 committed 相同而直接返回，不会重复触发。
  const handleItemClick = (i: number) => {
    if (disabled || drag.current || committed.current === i) return
    const from = committed.current
    commit(i)
    if (reduce) jumpTo(i)
    else travel(from, i)
  }

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    const last = list.length - 1
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      next = Math.min(last, index + 1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      next = Math.max(0, index - 1)
    } else if (e.key === 'Home') {
      next = 0
    } else if (e.key === 'End') {
      next = last
    }
    if (next === null) return
    e.preventDefault()
    if (next === index) return
    commit(next)
    jumpTo(next)
    itemRefs.current[next]?.focus()
  }

  const preset = SIZES[size]

  const style: SegmentStyle = {
    ...(trackColor ? { '--rs-track': trackColor } : {}),
    ...(thumbColor ? { '--rs-thumb': thumbColor } : {}),
    ...(textColor ? { '--rs-ink': textColor } : {}),
    ...(activeTextColor ? { '--rs-ink-active': activeTextColor } : {}),
    '--rs-radius': `${radius}px`,
    '--rs-inset': `${inset}px`,
    '--rs-thumb-radius': `${thumbRadius}px`,
    '--rs-h': `${preset.height}px`,
    '--rs-font': `${preset.font}px`,
    '--rs-pad': `${preset.pad}px`,
    '--rs-min': `${preset.min}px`,
  }

  return (
    <div
      ref={trackRef}
      role='tablist'
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      data-equal={equalSlots ? '' : undefined}
      data-draggable={draggable && !disabled ? '' : undefined}
      className={cn('rubber-segment', className)}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onLostPointerCapture={handlePointerCancel}
    >
      {list.map((item, i) => (
        <button
          key={item.value}
          ref={(el) => {
            itemRefs.current[i] = el
          }}
          type='button'
          role='tab'
          aria-selected={i === index}
          tabIndex={i === index ? 0 : -1}
          disabled={disabled}
          className='rubber-segment__item'
          onPointerDown={(e) => handlePointerDown(e, i)}
          onClick={() => handleItemClick(i)}
          onKeyDown={handleKeyDown}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
      <motion.div
        className='rubber-segment__thumb'
        aria-hidden='true'
        style={{ clipPath }}
      >
        {list.map((item) => (
          <span
            key={item.value}
            className='rubber-segment__item rubber-segment__copy'
          >
            {item.icon}
            {item.label}
          </span>
        ))}
      </motion.div>
    </div>
  )
}
