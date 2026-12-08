import { useState, type CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { fetchProductGroupFirst } from '@/api'
import { Boxes, Headset, Home, Search, User } from 'lucide-react'
import { FurLLLogo } from '@/assets/furll-logo'
import { useAuthStore } from '@/stores/auth-store'
import { useFurllHome } from './furll-home'
import { CardNav, type CardNavItem } from './reactbits/card-nav'
import { useAccountName, useSiteLogo } from './use-site'

/**
 * 顶部导航：React Bits 的 CardNav。
 * 收起时是一条居中悬浮的白色毛玻璃胶囊（菜单 / logo / CTA），展开后铺出三张卡片：
 * 产品中心（接口分组动态生成）、站内章节、服务与支持，卡片下方附站内搜索。
 * 移动端由组件自身压成单列，底部另保留固定导航。
 */
export function Nav() {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchValue, setSearchValue] = useState('')

  // 顶栏 Logo 独立配置：插件后台 nav_logo 优先，未配置回退站点 Logo
  const siteLogo = useSiteLogo()
  const { config } = useFurllHome()
  const logoUrl = config.navLogo || siteLogo
  const accessToken = useAuthStore((s) => s.auth.accessToken)
  const accountName = useAccountName()

  const firstQuery = useQuery({
    queryKey: ['web-pg-first'],
    queryFn: fetchProductGroupFirst,
    retry: false,
  })
  const firstGroups = (firstQuery.data?.data?.list ?? []).slice(0, 4)

  function submitSearch(keyword: string) {
    const kw = keyword.trim()
    setMenuOpen(false)
    navigate({
      to: '/cart/goodsList.htm',
      search: kw ? { keyword: kw } : {},
    })
  }

  const items: CardNavItem[] = [
    {
      label: '产品中心',
      description: '弹性计算、物理服务器与边缘加速，一站配齐。',
      bgColor: 'linear-gradient(155deg, #eff4ff 0%, #dbe7ff 100%)',
      textColor: '#0b1022',
      links: [
        { label: '全部产品', href: '/cart/goodsList.htm' },
        ...firstGroups.map((g) => ({
          label: g.name,
          href: `/cart/goodsList.htm?fpg_id=${g.id}`,
        })),
      ],
    },
    {
      label: '了解 FurLL',
      description: '行业方案、全球节点与最新动态。',
      links: [
        { label: '解决方案', href: '/#solutions' },
        { label: '全球网络', href: '/#network' },
        { label: '资讯公告', href: '/#news' },
      ],
    },
    {
      label: '服务与支持',
      description: accessToken
        ? `${accountName || '已登录'}，欢迎回来。`
        : '自助文档、工单与专属工程师支持。',
      links: [
        { label: '帮助中心', href: '/plugin/26/source.htm' },
        ...(accessToken
          ? [{ label: '控制台', href: '/home.htm' }]
          : [{ label: '登录', href: '/login.htm' }]),
      ],
    },
  ]

  const cta = accessToken
    ? { label: '进入控制台', href: '/home.htm' }
    : { label: '免费注册', href: '/regist.htm' }

  return (
    <header className='pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4 sm:pt-4'>
      <CardNav
        className='pointer-events-auto'
        items={items}
        logo={
          logoUrl ? (
            <img src={logoUrl} alt='' draggable={false} />
          ) : (
            <span className='flex items-center gap-2 text-[15px] font-semibold tracking-tight'>
              <FurLLLogo className='size-6' />
              FurLL
            </span>
          )
        }
        logoAlt='FurLL 首页'
        logoHref='/'
        cta={cta}
        theme='light'
        surface='glass'
        accentColor='#0e52ff'
        style={{ '--cn-cta-shadow': 'none' } as CSSProperties}
        ariaLabel='主导航'
        menuOpenLabel='菜单'
        menuCloseLabel='关闭'
        maxWidth={860}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        openOn='click'
        cardEffect='rise'
        extra={
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submitSearch(searchValue)
            }}
            className='flex h-11 w-full items-center gap-2 rounded-xl border border-[#0b1022]/10 bg-[#0b1022]/[0.03] pr-1.5 pl-3 transition-colors focus-within:border-[#0e52ff]/40 focus-within:bg-white'
          >
            <Search className='size-4 shrink-0 text-[#0b1022]/40' />
            <input
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder='搜索云产品、解决方案…'
              className='h-full min-w-0 flex-1 bg-transparent text-sm text-[#0b1022] placeholder:text-[#0b1022]/40 focus:outline-none'
            />
            <button
              type='submit'
              className='h-8 shrink-0 rounded-lg bg-[#0e52ff] px-3 text-xs font-semibold text-white transition-colors hover:brightness-110'
            >
              搜索
            </button>
          </form>
        }
      />
    </header>
  )
}

/** 移动端底部固定导航（lg 以下显示） */
export function MobileBottomNav() {
  const items = [
    { icon: Home, label: '首页', href: '/' },
    { icon: Boxes, label: '产品中心', href: '/cart/goodsList.htm' },
    { icon: Headset, label: '了解我们', href: '/#network' },
    { icon: User, label: '个人中心', href: '/home.htm' },
  ]
  return (
    <nav className='fixed right-0 bottom-0 left-0 z-40 flex justify-around border-t bg-white py-3 shadow-[0_-2px_10px_rgba(0,0,0,0.1)] lg:hidden'>
      {items.map((item) => (
        <a
          key={item.label}
          href={item.href}
          className='flex flex-col items-center gap-1 text-xs text-[#666] transition-colors hover:text-[#0e52ff] active:text-[#0e52ff]'
        >
          <item.icon className='size-5' />
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  )
}
