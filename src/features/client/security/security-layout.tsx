import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Outlet, useLocation } from '@tanstack/react-router'
import { fetchCommon } from '@/api'
import { useClientLang } from '@/hooks/use-client-lang'
import { securityTabFromPath, type SecurityTabKey } from './security-access'
import { SecurityTabs } from './security-tabs'

/** 每个 tab 的说明文案；tip 为空则表示该页没有额外说明，标题下方不再重复 tab 名 */
const TAB_COPY: Record<
  SecurityTabKey,
  { titleKey: string; titleFallback: string; tipKey?: string; tipFallback?: string }
> = {
  '1': {
    titleKey: 'security_title',
    titleFallback: '安全',
    tipKey: 'security_tips0',
    tipFallback: '管理 API 密钥与访问权限',
  },
  '2': {
    titleKey: 'security_tab1',
    titleFallback: 'SSH密钥',
    tipKey: 'security_tips6',
    tipFallback: '密钥将用于创建实例时使用，您可以使用您的私钥登陆云服务器',
  },
  '3': {
    titleKey: 'security_tab2',
    titleFallback: 'API日志',
  },
  '4': {
    titleKey: 'security_group',
    titleFallback: '安全组',
  },
}

/**
 * 安全中心外壳（对齐官方 security.htm 的 tab 结构）。
 *
 * 官方四个 tab 是同一页面内的状态切换；SPA 里拆成了四条独立路由
 * （security.htm / security_ssh.htm / security_log.htm / security_group.htm）。
 * 把标题区与 tab 栏收进这个无路径布局路由后，切 tab 只替换下方内容体：
 * 分段控件的滑块不需要重新测量归位，会像 crossModule 一样连续滑过去。
 */
export function SecurityLayout() {
  const { t } = useClientLang()
  const pathname = useLocation({ select: (location) => location.pathname })
  const active = securityTabFromPath(pathname)
  const copy = TAB_COPY[active]
  const tip = copy.tipKey ? t(copy.tipKey, copy.tipFallback) : ''

  const commonQuery = useQuery({
    queryKey: ['client-common'],
    queryFn: fetchCommon,
    retry: false,
  })
  const base = commonQuery.data?.data.website_name || 'FurLL'

  useEffect(() => {
    document.title = `${base} - ${t(copy.titleKey, copy.titleFallback)}`
  }, [base, copy, t])

  return (
    <div className='space-y-4'>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>
          {t('security_title', '安全')}
        </h1>
        {tip ? (
          <p className='mt-1 text-sm text-muted-foreground'>{tip}</p>
        ) : null}
      </div>

      <SecurityTabs active={active} />

      {/* 内容体按 pathname 重挂载并淡入：与 TabsContent 的切 tab 表现一致，
          尊重减少动效偏好。滑块本身在 tab 栏里连续滑动，不受这层影响 */}
      <div
        key={pathname}
        className='animate-in duration-150 fade-in-0 motion-reduce:animate-none'
      >
        <Outlet />
      </div>
    </div>
  )
}