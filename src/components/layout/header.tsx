import { useEffect, useState } from 'react'
import { useLocation } from '@tanstack/react-router'
import { cn } from '@/lib/utils'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

// 浮起阈值：滚过这个距离才认为内容钻到了顶栏下方
const ELEVATE_AT = 10

// 阴影与毛玻璃用同一节奏（200ms）淡入淡出。系统工具栏的滚动边缘效果讲究短促，
// 快到不会被当成一次“动画”，只留下浮起的感觉；开启了降低动态效果时直接切换
const SHADOW_MOTION =
  'transition-shadow duration-200 ease-out motion-reduce:transition-none'
const MATERIAL_MOTION =
  'after:transition-opacity after:duration-200 after:ease-out motion-reduce:after:transition-none'

function isScrolled() {
  return (window.scrollY || document.documentElement.scrollTop) > ELEVATE_AT
}

export function Header({ className, fixed, children, ...props }: HeaderProps) {
  // 首帧直接读真实滚动位置：刷新页面时浏览器会恢复滚动位置，
  // 若从 0 起步，顶栏会先没阴影、等滚动事件到达再突然弹出
  const [scrolled, setScrolled] = useState(isScrolled)
  const pathname = useLocation({ select: (location) => location.pathname })

  // 路由切换后页面回到顶部，旧页面的“已浮起”状态不能带到新页面，
  // 否则新页面一打开就先带着阴影再消失
  const [prevPathname, setPrevPathname] = useState(pathname)
  if (prevPathname !== pathname) {
    setPrevPathname(pathname)
    setScrolled(false)
  }

  useEffect(() => {
    // 只存布尔值：滚动时像素级变化不再触发重渲染，仅在跨过阈值时更新一次
    const sync = () => setScrolled(isScrolled())

    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])

  const elevated = Boolean(fixed && scrolled)

  return (
    <header
      className={cn(
        'z-50 h-16',
        fixed && 'header-fixed peer/header sticky top-0 w-[inherit]',
        SHADOW_MOTION,
        elevated ? 'shadow' : 'shadow-none',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'relative flex h-full items-center gap-3 p-4 sm:gap-4',
          // 毛玻璃层常驻挂载、只切透明度：增删 after 层无法过渡，只能硬切
          'after:absolute after:inset-0 after:-z-10 after:bg-background/20 after:backdrop-blur-lg',
          MATERIAL_MOTION,
          elevated ? 'after:opacity-100' : 'after:opacity-0'
        )}
      >
        <SidebarTrigger variant='outline' className='max-md:scale-125' />
        <Separator orientation='vertical' className='h-6' />
        {children}
      </div>
    </header>
  )
}
