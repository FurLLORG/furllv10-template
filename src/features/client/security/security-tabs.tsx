import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useClientLang } from '@/hooks/use-client-lang'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSecurityAccess, type SecurityTabKey } from './security-access'

/**
 * 安全中心 tab 栏（由 SecurityLayout 常驻渲染）。
 *
 * 视觉状态与路由解耦：点击先把本地 active 改成目标 tab，分段控件立刻播放
 * 拉伸滑动动画（与 crossModule 的 tab 一致），路由跳转随后完成。若直接绑定
 * pathname，navigate 是异步的，点击后组件会先拿到旧 value 把滑块弹回原处，
 * 动画整段丢失。
 */
export function SecurityTabs({ active }: { active: SecurityTabKey }) {
  const { t } = useClientLang()
  const { tabs, loading } = useSecurityAccess()
  const navigate = useNavigate()

  // 视觉状态记着自己对应的路由：路由变化（浏览器前进后退、无权限跳转）时
  // 用渲染期调整同步回去，点击产生的本地切换则保留到路由追上为止。
  // 这样既不需要 effect 里 setState，也不会在点击瞬间把滑块弹回旧位置。
  const [state, setState] = useState({ route: active, visual: active })
  if (state.route !== active) {
    setState({ route: active, visual: active })
  }
  const visual = state.visual

  // 当前页面对应的 tab 不可见（无权限/插件）时回退到首个可见 tab
  useEffect(() => {
    if (loading) return
    const exists = tabs.some((tab) => tab.key === active)
    if (!exists && tabs.length > 0) {
      navigate({ to: tabs[0].href })
    }
  }, [loading, tabs, active, navigate])

  if (loading) {
    return <Skeleton className='h-10 w-full' />
  }
  if (tabs.length === 0) return null

  const effectiveActive = tabs.some((tab) => tab.key === visual)
    ? visual
    : tabs[0].key

  return (
    <Tabs
      value={effectiveActive}
      onValueChange={(value) => {
        const tab = tabs.find((item) => item.key === value)
        if (!tab) return
        setState({ route: active, visual: tab.key })
        navigate({ to: tab.href })
      }}
    >
      <div className='no-scrollbar overflow-x-auto'>
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.key} value={tab.key}>
              {tab.labelKey ? t(tab.labelKey, tab.labelFallback) : tab.labelFallback}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </Tabs>
  )
}