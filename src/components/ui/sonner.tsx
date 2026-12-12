import { useSyncExternalStore } from 'react'
import { Toaster as Sonner, ToasterProps } from 'sonner'
import { useTheme } from '@/context/theme-provider'

/**
 * 只改落点，外观保持原样。
 *
 * 原 bottom-right 在大屏上离操作点太远：2560px 宽时表格行操作在 x≈1300，
 * toast 落在 x≈2300 且贴底，处在外围视野，人眼对那块的静态小字几乎没有反应。
 * 锚到内容列中轴后，视线做完操作本来就在这条纵轴上，向下堆叠也不会盖住
 * 刚点的那一行。
 *
 * 轴线由 ClientLayout 量出来（--furll-toast-anchor-x / -top）：侧边栏折叠
 * 或展开时中轴跟着走，没有侧边栏的页面（登录、官网）回落到视口居中。
 *
 * 窄屏反过来落到底部：手机顶部是导航与页面标题，压在那里会挡住「我在哪」，
 * 而底部本来就是拇指区。sonner 的堆叠方向与入场位移都由 data-y-position
 * 推导，所以这个切换只能在 JS 里选 position，不能用 CSS 翻。
 */
const TOAST_POSITIONS = new Set([
  'top-center',
  'bottom-center',
  'bottom-right',
  'top-right',
  'center',
])

type ToastPosition = NonNullable<ToasterProps['position']> | 'center'

export function getToastPosition(
  value = import.meta.env.VITE_TOAST_POSITION
): ToastPosition {
  return TOAST_POSITIONS.has(value) ? (value as ToastPosition) : 'top-center'
}

const NARROW_QUERY = '(max-width: 767px)'

function subscribeNarrow(onChange: () => void) {
  const mq = window.matchMedia(NARROW_QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

function useNarrowViewport() {
  return useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW_QUERY).matches,
    () => false
  )
}

export function Toaster({ style, ...props }: ToasterProps) {
  const { theme = 'system' } = useTheme()
  const configured = getToastPosition()
  const narrow = useNarrowViewport()
  // 窄屏一律压到底部中间，其余沿用配置
  const position: ToastPosition = narrow ? 'bottom-center' : configured

  return (
    <Sonner
      position={position === 'center' ? 'top-center' : position}
      theme={theme as ToasterProps['theme']}
      richColors
      closeButton
      className={`toaster group [&_div[data-content]]:w-full${
        position === 'center' ? 'toaster-center' : ''
      }`}
      toastOptions={{
        className: 'app-toast',
      }}
      style={
        {
          '--width': 'min(calc(100vw - 32px), 420px)',
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          ...style,
          zIndex: 99999,
        } as React.CSSProperties
      }
      {...props}
    />
  )
}
