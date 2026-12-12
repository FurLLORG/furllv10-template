import * as React from 'react'
import { Squircle } from '@squircle-js/react'
import { getSvgPath } from 'figma-squircle'
import { cn } from '@/lib/utils'

/** 卡片圆角半径，与 theme 的 --radius-xl（0.625rem + 4px = 14px）保持一致 */
const CARD_CORNER_RADIUS = 14
const CARD_CORNER_SMOOTHING = 0.8

/**
 * 布局属性（flex / gap / py / 文字色）放在 index.css 的 @layer components 里，
 * 不写进 className。
 *
 * 原因：Tailwind v4 的工具类按声明顺序层叠，而非 className 书写顺序。
 * `p-5`(70846) 在 `py-6`(72145) 之前、`gap-3`(46181) 在 `gap-6`(46385) 之前，
 * 所以基类一旦把 `gap-6 py-6` 写在元素自己的 class 里，调用方的
 * `p-5 sm:p-6` / `gap-3` / `py-4` 全部失效，表现为卡片上下恒为 24px、
 * 空态图标与文案被撑开。
 *
 * 移到 components 层后，同等特异性下 utilities 声明在后，任何间距覆盖都能生效，
 * 调用方也不必再靠 `!` 强制。
 */
const CARD_BASE = 'relative isolate flex flex-col rounded-xl'

/**
 * 卡片边框用 SVG 描边画，而不是 CSS `border`。
 *
 * CSS `border` 的圆角是 `border-radius` 的圆弧，而背景被超椭圆 `clip-path` 裁剪；
 * 两条曲线只在直边段贴合，弯处超椭圆更外凸，边框外沿被多裁掉一块，于是弯处变细。
 * 这里用 figma-squircle 生成与 `clip-path` 完全相同的路径再描边，
 * 配合 `vector-effect: non-scaling-stroke`，整圈线宽恒定。
 */
function SquircleBorder() {
  const svgRef = React.useRef<SVGSVGElement>(null)
  const [size, setSize] = React.useState({ width: 0, height: 0 })

  React.useLayoutEffect(() => {
    const el = svgRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      // 与 @squircle-js/react 内部保持一致：它用 offsetWidth / offsetHeight（整数）算路径，
      // 这里同样取整，保证描边路径与 clip-path 完全重合
      const width = Math.round(rect.width)
      const height = Math.round(rect.height)
      setSize((prev) =>
        prev.width === width && prev.height === height
          ? prev
          : { width, height }
      )
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const path = React.useMemo(() => {
    if (size.width <= 0 || size.height <= 0) return ''
    return getSvgPath({
      width: size.width,
      height: size.height,
      cornerRadius: CARD_CORNER_RADIUS,
      cornerSmoothing: CARD_CORNER_SMOOTHING,
    })
  }, [size.width, size.height])

  return (
    <svg
      ref={svgRef}
      aria-hidden='true'
      viewBox={path ? `0 0 ${size.width} ${size.height}` : undefined}
      // 卡片高度常带小数（表格行高 40.5 之类），取整后的 viewBox 与 SVG 实际尺寸差半像素。
      // 默认 xMidYMid meet 会等比缩小并居中，描边整体内缩约 1px，
      // 于是表格的整宽分割线会从描边外侧探出来。none 让路径直接铺满元素，四边严丝合缝。
      preserveAspectRatio='none'
      className='pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-visible'
    >
      {path ? (
        <path
          d={path}
          fill='none'
          strokeWidth={1}
          vectorEffect='non-scaling-stroke'
          className='stroke-border'
        />
      ) : null}
    </svg>
  )
}

/**
 * 卡片统一使用 @squircle-js/react 的超椭圆（figma-squircle 算 SVG 路径 + clip-path），
 * 不按浏览器分流，所有环境下形状一致。
 *
 * 卡片本身只保留 1px 的 SVG 描边，不挂 `shadow-sm`：阴影在侧边会呈现出一道
 * 与描边平行的浅线，看起来像两条边。需要浮层语义时（固定底栏等）由调用方
 * 显式加 `shadow-lg`，那是明确的抬升意图，不是卡片默认外观。
 *
 * clip-path 会裁掉元素自身的外阴影，所以背景单独拆成一层：
 * - 外层：不裁剪，只挂 `rounded-xl`，同时承接全部布局类
 * - 内层：绝对定位、`-z-10`、`bg-card`，被裁成超椭圆，负责背景
 * 边框由同路径的 SVG 描边负责，角部不会出现粗细不均。
 *
 * 因此卡片根元素必须是定位元素，不要把 `className` 里的 position 改成 `static`：
 * 背景层和描边层是 `absolute inset-0`，根元素一旦是 static，它们就会以更外层的定位祖先
 * 为容器，铺满整块内容区（连同 `overflow-hidden` 也一起失效，因为包含块在裁剪盒之外），
 * 于是相邻卡片被一层 `bg-card` 盖死。需要"桌面端回常规流"时用 `sm:relative`，不要用 `sm:static`。
 */
function Card({
  className,
  children,
  ref,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot='card'
      className={cn(CARD_BASE, 'relative isolate rounded-xl', className)}
      {...props}
    >
      <Squircle
        aria-hidden='true'
        cornerRadius={CARD_CORNER_RADIUS}
        cornerSmoothing={CARD_CORNER_SMOOTHING}
        className='absolute inset-0 -z-10 bg-card'
      />
      <SquircleBorder />
      {children}
    </div>
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='card-header'
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6',
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='card-title'
      className={cn('leading-none font-semibold', className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='card-description'
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='card-action'
      className={cn(
        'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
        className
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='card-content'
      className={cn('px-6', className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='card-footer'
      className={cn('flex items-center px-6 [.border-t]:pt-6', className)}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
