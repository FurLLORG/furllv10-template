import { FolderTree, UserRound } from 'lucide-react'
import {
  useCartSidebarStore,
  type CartSidebarMode,
} from '@/stores/cart-sidebar-store'
import { RubberSegment } from '@/components/ui/rubber-segment'
import { SidebarMenuButton, useSidebar } from '@/components/ui/sidebar'

// 全站左侧栏模式切换：用户中心菜单 / 产品分组分类树（产品分组在右）。
// 渲染在侧边栏头部（logo 下方），所有页面常驻，随时切换；
// 标签页切换风格：激活指示条线性滑动（linear）到新位置 + 侧边栏内容淡入；
// 图标折叠模式降级为两个图标按钮（tooltip 说明），切换入口常驻。
// mode 为当前生效模式（未手动选择时已按页面默认折算）
export function SidebarModeToggle({ mode }: { mode: CartSidebarMode }) {
  const setMode = useCartSidebarStore((state) => state.setMode)
  const { state, isMobile } = useSidebar()

  if (state === 'collapsed' && !isMobile) {
    return (
      <div className='flex flex-col items-center gap-1'>
        <SidebarMenuButton
          size='sm'
          isActive={mode === 'user'}
          tooltip='用户中心'
          aria-pressed={mode === 'user'}
          onClick={() => setMode('user')}
          className='cursor-pointer data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-foreground data-[active=true]:hover:bg-sidebar-accent'
        >
          <UserRound className='size-4 shrink-0' />
        </SidebarMenuButton>
        <SidebarMenuButton
          size='sm'
          isActive={mode === 'groups'}
          tooltip='产品分组'
          aria-pressed={mode === 'groups'}
          onClick={() => setMode('groups')}
          className='cursor-pointer data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-foreground data-[active=true]:hover:bg-sidebar-accent'
        >
          <FolderTree className='size-4 shrink-0' />
        </SidebarMenuButton>
      </div>
    )
  }

  return (
    <div className='[--rs-ring:var(--sidebar-ring)]'>
      <RubberSegment
        items={[
          { value: 'user', label: '用户中心' },
          { value: 'groups', label: '产品分组' },
        ]}
        value={mode}
        onChange={(next) => setMode(next as CartSidebarMode)}
        size='sm'
        radius={8}
        className='w-full'
        aria-label='侧边栏切换'
      />
    </div>
  )
}
