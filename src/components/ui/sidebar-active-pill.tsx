import { Squircle } from '@squircle-js/react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

const SIDEBAR_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1]
/** 与菜单按钮的 rounded-md 一致：calc(var(--radius) - 2px) = 8px */
const PILL_CORNER_RADIUS = 8
const PILL_CORNER_SMOOTHING = 0.8

/**
 * 侧边栏选中滑块：超椭圆形状 + 共享 layout 动画。
 * 同一个 layoutId 的元素在路由或分组切换时从旧位置滑到新位置；
 * 首次渲染不播放动画，降低动态效果时直接落位。
 *
 * 层级约定：调用方把按钮内容放在 z-20、hover 底色放在 z-0，
 * 滑块固定 z-10，保证任何方向滑动时都是 hover 底 < 滑块 < 文字。
 */
export function SidebarActivePill({
  layoutId = 'sidebar-active-pill',
  className = 'inset-0',
}: {
  layoutId?: string
  className?: string
}) {
  const reduce = useReducedMotion()

  return (
    <Squircle
      asChild
      cornerRadius={PILL_CORNER_RADIUS}
      cornerSmoothing={PILL_CORNER_SMOOTHING}
    >
      <motion.span
        layoutId={layoutId}
        aria-hidden='true'
        className={cn(
          'pointer-events-none absolute z-10 bg-sidebar-accent',
          className
        )}
        transition={
          reduce
            ? { duration: 0 }
            : { type: 'tween', duration: 0.28, ease: SIDEBAR_EASE }
        }
      />
    </Squircle>
  )
}
