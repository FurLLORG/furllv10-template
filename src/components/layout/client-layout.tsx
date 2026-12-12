import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Outlet, useLocation } from '@tanstack/react-router'
import { fetchCommon, fetchIndex, fetchMenu } from '@/api'
import { useAuthStore } from '@/stores/auth-store'
import { useCartSidebarStore } from '@/stores/cart-sidebar-store'
import { menuToNavGroups } from '@/lib/client-menu'
import { gravatarUrl } from '@/lib/gravatar'
import { loadIconfont } from '@/lib/iconfont'
import { getCachedLogo, cacheLogo } from '@/lib/logo-cache'
import { cn } from '@/lib/utils'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { ClientHeader } from '@/components/layout/client-header'
import { ClientSidebar } from '@/components/layout/client-sidebar'
import { clientSidebarData } from '@/components/layout/data/sidebar-data-client'
import { Main } from '@/components/layout/main'
import { SkipToMain } from '@/components/skip-to-main'
import { ProductGroupsPrefetch } from '@/features/cart/product-groups-prefetch'

type ClientLayoutProps = {
  children?: React.ReactNode
}

export function ClientLayout({ children }: ClientLayoutProps) {
  // 游客态（免登录页面，如购物车货架/公告/新闻）：不拉取需登录的 /index 账户接口，
  // 侧边栏/顶栏显示登录入口；已登录用户行为不变
  const isGuest = !useAuthStore.getState().auth.accessToken
  const commonQuery = useQuery({
    queryKey: ['client-common'],
    queryFn: fetchCommon,
    retry: false,
  })
  const indexQuery = useQuery({
    queryKey: ['client-index'],
    queryFn: fetchIndex,
    retry: false,
    enabled: !isGuest,
  })
  const menuQuery = useQuery({
    queryKey: ['client-menu'],
    queryFn: fetchMenu,
    retry: false,
  })
  const systemLogo = commonQuery.data?.data.system_logo
  const account = indexQuery.data?.data.account
  const loading = indexQuery.isLoading || commonQuery.isLoading

  // 左侧栏模式：未手动选择时按页面默认（goodsList 产品分组 / 其他页面用户中心）。
  // 进入新页面时重置手动选择，保证每次进 goodsList 都默认产品分组；
  // 手动切换仅对当前页面生效，切换按钮常驻侧边栏头部
  const pathname = useLocation({ select: (location) => location.pathname })
  const chosenMode = useCartSidebarStore((state) => state.mode)
  const isGoodsListPage = pathname === '/cart/goodsList.htm'
  const isGoodsPage = pathname === '/cart/goods.htm'
  const isProductDetailPage = pathname === '/productdetail.htm'
  const effectiveMode = chosenMode ?? (isGoodsListPage ? 'groups' : 'user')

  // 工单中心用 fixed 布局：主内容区高度 = 视口 − 顶栏，页面自身内部滚动，
  // 避免靠 100svh 硬编码高度导致整体滚动连带顶栏。addTicket 是普通表单页，不适用
  const isTicketPage =
    pathname.endsWith('/ticket.htm') ||
    pathname.endsWith('/ticket') ||
    pathname.endsWith('/ticketDetails.htm') ||
    /\/(plugin\/[^/]+\/)(ticket|ticketDetails)(\.htm)?$/.test(pathname)

  // 产品详情页同样用 fixed 布局：官方兼容 iframe（LegacyHost）撑满主内容区并只在
  // iframe 内部滚动，外层页面不再出现第二条滚动条；React 原生详情页在自身容器内滚动。
  const isFixedPage = isTicketPage || isProductDetailPage

  useEffect(() => {
    useCartSidebarStore.setState({ mode: null })
  }, [pathname])

  // logo 缓存：接口未返回时先用上次缓存的链接占位，返回后 url 变化则更新缓存并展示新 logo。
  // 渲染期调整状态（React 官方模式，替代 effect 内 setState）
  const [cachedLogo, setCachedLogo] = useState(() => getCachedLogo())
  if (systemLogo && systemLogo !== cachedLogo) {
    cacheLogo(systemLogo)
    setCachedLogo(systemLogo)
  }
  const sidebarLogo = systemLogo || cachedLogo || undefined

  // 侧边栏菜单优先用 V10 /menu 接口，失败/为空时回退静态配置（账户组贴底）
  const parsedMenu = menuToNavGroups(menuQuery.data?.data.menu ?? [])
  const fallbackTop = clientSidebarData.navGroups.filter(
    (group) => group.title !== '账户'
  )
  const fallbackBottom = clientSidebarData.navGroups.filter(
    (group) => group.title === '账户'
  )
  const topNavGroups = parsedMenu?.top ?? fallbackTop
  const bottomNavGroups = parsedMenu?.bottom ?? fallbackBottom
  const user = {
    name: account?.username || '用户',
    email:
      account?.email ||
      (account?.phone ? `+${account.phone_code ?? ''}${account.phone}` : ''),
    avatar: account?.email ? gravatarUrl(account.email) : '',
  }

  useEffect(() => {
    loadIconfont()
  }, [])

  // 备案条是 index.html 的静态块（#root 的兄弟节点）。用户中心要让它在内容列底部常驻，
  // 而侧边栏宽度与底栏高度都是运行时状态（折叠、变体切换、文案换行），这里量出来交给 CSS：
  // --furll-filing-inset 决定底栏左边界，--furll-filing-h 决定内容区底部留白
  //
  // 顺带量出 toast 的落点：--furll-toast-anchor-x 是内容列中点（不是视口中点，
  // 侧边栏折叠/展开时中轴会跟着走），--furll-toast-top 是顶栏下沿加 16px。
  // 见 src/styles/index.css 的「Toast 落点」段与 src/components/ui/sonner.tsx。
  // 两者互不依赖：备案条缺失（其它布局）不影响 toast 锚点。
  useEffect(() => {
    const inset = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-inset"]'
    )
    if (!inset) return undefined
    const filing = document.getElementById('furll-filing')
    const root = document.documentElement
    const sync = () => {
      const insetRect = inset.getBoundingClientRect()
      root.style.setProperty(
        '--furll-toast-anchor-x',
        `${Math.round(insetRect.left + insetRect.width / 2)}px`
      )
      // 顶栏是 inset 的首个子元素；取不到就按 h-16 兜底
      const header = inset.querySelector('header')
      const headerBottom = header
        ? header.getBoundingClientRect().bottom
        : insetRect.top + 64
      root.style.setProperty(
        '--furll-toast-top',
        `${Math.round(headerBottom + 16)}px`
      )
      if (!filing) return
      root.style.setProperty(
        '--furll-filing-inset',
        `${Math.round(insetRect.left)}px`
      )
      root.style.setProperty(
        '--furll-filing-h',
        `${Math.round(filing.getBoundingClientRect().height)}px`
      )
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(inset)
    if (filing) observer.observe(filing)
    window.addEventListener('resize', sync)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', sync)
      root.style.removeProperty('--furll-toast-anchor-x')
      root.style.removeProperty('--furll-toast-top')
      root.style.removeProperty('--furll-filing-inset')
      root.style.removeProperty('--furll-filing-h')
    }
  }, [])

  return (
    <SearchProvider>
      <LayoutProvider>
        <SidebarProvider>
          <ProductGroupsPrefetch />
          <SkipToMain />
          <ClientSidebar
            mode={effectiveMode}
            logoUrl={sidebarLogo}
            user={user}
            loading={loading}
            menuLoading={menuQuery.isLoading}
            navGroups={topNavGroups}
            bottomNavGroups={bottomNavGroups}
            isGuest={isGuest}
          />
          <SidebarInset
            className={cn(
              '@container/content',
              'has-data-[layout=fixed]:h-svh',
              'peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]'
            )}
          >
            <ClientHeader isGuest={isGuest} />
            <Main
              fluid
              fixed={isFixedPage}
              className={
                isGoodsPage || isProductDetailPage ? 'py-0 md:py-6' : undefined
              }
            >
              {children ?? <Outlet />}
            </Main>
          </SidebarInset>
        </SidebarProvider>
      </LayoutProvider>
    </SearchProvider>
  )
}
