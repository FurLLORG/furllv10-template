import { type ReactNode } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { navLinkActive } from '@/lib/client-menu'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { SidebarActivePill } from '@/components/ui/sidebar-active-pill'
import { Badge } from '../ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import {
  type NavCollapsible,
  type NavItem,
  type NavLink,
  type NavGroup as NavGroupProps,
} from './types'

export function NavGroup({ title, items }: NavGroupProps) {
  const { state, isMobile } = useSidebar()
  const href = useLocation({ select: (location) => location.href })
  return (
    <SidebarGroup>
      {title ? <SidebarGroupLabel>{title}</SidebarGroupLabel> : null}
      <SidebarMenu>
        {items.map((item) => {
          const key = `${item.title}-${item.url ?? item.items?.map((i) => i.url).join(',')}`

          if (!item.items)
            return <SidebarMenuLink key={key} item={item} href={href} />

          if (state === 'collapsed' && !isMobile)
            return (
              <SidebarMenuCollapsedDropdown key={key} item={item} href={href} />
            )

          return <SidebarMenuCollapsible key={key} item={item} href={href} />
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function NavBadge({ children }: { children: ReactNode }) {
  return <Badge className='rounded-full px-1 py-0 text-xs'>{children}</Badge>
}

function NavIcon({ item }: { item: NavItem }) {
  if (item.iconClass) {
    return (
      <i className={`iconfont ${item.iconClass} text-[15px] leading-none`} />
    )
  }
  return item.icon ? <item.icon /> : null
}

function SidebarMenuLink({ item, href }: { item: NavLink; href: string }) {
  const { setOpenMobile } = useSidebar()
  const active = checkIsActive(href, item)
  return (
    <SidebarMenuItem>
      {active ? <SidebarActivePill /> : null}
      <SidebarMenuButton
        asChild
        isActive={active}
        aria-current={active ? 'page' : undefined}
        tooltip={item.title}
        className='z-20 hover:bg-transparent active:bg-transparent'
      >
        {item.external ? (
          <a href={item.url} onClick={() => setOpenMobile(false)}>
            <NavIcon item={item} />
            <span>{item.title}</span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
          </a>
        ) : (
          <Link
            to={item.url}
            search={item.search as never}
            onClick={() => setOpenMobile(false)}
          >
            <NavIcon item={item} />
            <span>{item.title}</span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
          </Link>
        )}
      </SidebarMenuButton>
      {/* 悬浮底色单独成层：z-0 在选中滑块 z-10 之下，按钮内容 z-20 在滑块之上。
          这样滑块向上或向下滑时层级一致，不会被 hover 白底盖住 */}
      <span
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 z-0 rounded-md bg-background/80 opacity-0 transition-opacity duration-150 ease-out peer-hover/menu-button:opacity-100 motion-reduce:transition-none'
      />
    </SidebarMenuItem>
  )
}

function SidebarMenuCollapsible({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) {
  const { setOpenMobile } = useSidebar()
  return (
    <Collapsible
      asChild
      defaultOpen={checkIsActive(href, item, true)}
      className='group/collapsible'
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title}>
            <NavIcon item={item} />
            <span>{item.title}</span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
            <ChevronRight className='ms-auto transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] group-data-[state=open]/collapsible:rotate-90 motion-reduce:transition-none rtl:rotate-180' />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent className='CollapsibleContent'>
          <SidebarMenuSub>
            {item.items.map((subItem) => {
              const active = checkIsActive(href, subItem)
              return (
                <SidebarMenuSubItem key={subItem.title}>
                  <SidebarMenuSubButton
                    asChild
                    isActive={active}
                    aria-current={active ? 'page' : undefined}
                  >
                    {subItem.external ? (
                      <a
                        href={subItem.url}
                        onClick={() => setOpenMobile(false)}
                      >
                        <NavIcon item={subItem} />
                        <span>{subItem.title}</span>
                        {subItem.badge && <NavBadge>{subItem.badge}</NavBadge>}
                      </a>
                    ) : (
                      <Link
                        to={subItem.url}
                        search={subItem.search as never}
                        onClick={() => setOpenMobile(false)}
                      >
                        <NavIcon item={subItem} />
                        <span>{subItem.title}</span>
                        {subItem.badge && <NavBadge>{subItem.badge}</NavBadge>}
                      </Link>
                    )}
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              )
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function SidebarMenuCollapsedDropdown({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) {
  const active = checkIsActive(href, item)
  return (
    <SidebarMenuItem>
      {active ? <SidebarActivePill /> : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            tooltip={item.title}
            isActive={active}
            aria-current={active ? 'page' : undefined}
            className='z-20 hover:bg-transparent active:bg-transparent'
          >
            <NavIcon item={item} />
            <span>{item.title}</span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
            <ChevronRight className='ms-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' sideOffset={4}>
          <DropdownMenuLabel>
            {item.title} {item.badge ? `(${item.badge})` : ''}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {item.items.map((sub) => (
            <DropdownMenuItem key={`${sub.title}-${sub.url}`} asChild>
              {sub.external ? (
                <a
                  href={sub.url}
                  className={`${checkIsActive(href, sub) ? 'bg-secondary' : ''}`}
                >
                  <NavIcon item={sub} />
                  <span className='max-w-52 text-wrap'>{sub.title}</span>
                  {sub.badge && (
                    <span className='ms-auto text-xs'>{sub.badge}</span>
                  )}
                </a>
              ) : (
                <Link
                  to={sub.url}
                  search={sub.search as never}
                  className={`${checkIsActive(href, sub) ? 'bg-secondary' : ''}`}
                >
                  <NavIcon item={sub} />
                  <span className='max-w-52 text-wrap'>{sub.title}</span>
                  {sub.badge && (
                    <span className='ms-auto text-xs'>{sub.badge}</span>
                  )}
                </Link>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <span
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 z-0 rounded-md bg-background/80 opacity-0 transition-opacity duration-150 ease-out group-hover/menu-item:opacity-100 motion-reduce:transition-none'
      />
    </SidebarMenuItem>
  )
}

/**
 * 链接与当前地址是否匹配：
 * 菜单项带 search（如 product.htm?m=2403）时，要求当前地址 query 包含相同键值，
 * 避免多个同为 /product.htm 的模块菜单（不同 ?m=）同时高亮
 */
function checkIsActive(href: string, item: NavItem, mainNav = false) {
  return (
    href === item.url || // /endpint?search=param
    navLinkActive(href, item) || // endpoint（含 search 键值匹配，如 product.htm?m=2403）
    !!item?.items?.filter((i) => navLinkActive(href, i)).length || // if child nav is active
    (mainNav &&
      href.split('/')[1] !== '' &&
      href.split('/')[1] === item?.url?.split('/')[1])
  )
}
