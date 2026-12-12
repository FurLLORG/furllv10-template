import * as React from 'react'
import { cn } from '@/lib/utils'
import {
  RubberSegment,
  type RubberSegmentSize,
} from '@/components/ui/rubber-segment'

interface TabsContextValue {
  value: string | undefined
  setValue: (value: string) => void
}

const TabsContext = React.createContext<TabsContextValue | null>(null)

function useTabsContext() {
  const context = React.useContext(TabsContext)
  if (!context) throw new Error('Tabs 子组件必须在 <Tabs> 内使用')
  return context
}

interface TabsProps extends Omit<
  React.ComponentProps<'div'>,
  'defaultValue' | 'onChange'
> {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
}

function Tabs({
  value,
  defaultValue,
  onValueChange,
  className,
  children,
  ...props
}: TabsProps) {
  const [inner, setInner] = React.useState<string | undefined>(defaultValue)
  const current = value !== undefined ? value : inner

  const setValue = React.useCallback(
    (next: string) => {
      if (value === undefined) setInner(next)
      onValueChange?.(next)
    },
    [value, onValueChange]
  )

  return (
    <TabsContext.Provider value={{ value: current, setValue }}>
      <div
        data-slot='tabs'
        className={cn('flex flex-col gap-2', className)}
        {...props}
      >
        {children}
      </div>
    </TabsContext.Provider>
  )
}

interface TabsTriggerProps {
  value: string
  children?: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  className?: string
}

type TabsTriggerElement = React.ReactElement<TabsTriggerProps>

/**
 * TabsTrigger 只作为 TabsList 的配置项存在：值与标签会被抽出来交给 RubberSegment
 * 渲染，自身不产出 DOM（旧 Radix 的 role/键盘/滑块逻辑由 RubberSegment 接管）。
 */
function TabsTrigger(_props: TabsTriggerProps) {
  return null
}

const isTriggerElement = (node: React.ReactNode): node is TabsTriggerElement =>
  React.isValidElement(node) && node.type === TabsTrigger

interface TabsListProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  children?: React.ReactNode
  /** 撑满容器并平均分配每个槽位（旧 TabsList 的 w-full + flex-1 效果） */
  stretch?: boolean
  /** 分段控件尺寸，透传给 RubberSegment（首页产品筛选用 lg 保证触控命中区） */
  size?: RubberSegmentSize
}

function TabsList({
  className,
  children,
  stretch = false,
  size,
  ...props
}: TabsListProps) {
  const { value, setValue } = useTabsContext()
  const triggers = React.Children.toArray(children).filter(isTriggerElement)
  const items = triggers.map((trigger) => ({
    value: trigger.props.value,
    label: trigger.props.children,
  }))
  const active =
    value !== undefined && items.some((item) => item.value === value)
      ? value
      : undefined

  const handleChange = (next: string, index: number) => {
    setValue(next)
    // 兼容旧用法：TabsTrigger 上的 onClick（例如打开某个区域链接）继续生效
    triggers[index]?.props.onClick?.()
  }

  if (items.length === 0) return null

  return (
    <div
      data-slot='tabs-list'
      className={cn(
        '-my-1 no-scrollbar flex max-w-full overflow-x-auto px-1 py-1',
        className
      )}
      {...props}
    >
      <RubberSegment
        items={items}
        value={active}
        defaultValue={items[0]?.value}
        onChange={handleChange}
        equalSlots={stretch}
        size={size}
        className={stretch ? 'w-full' : 'w-max'}
        aria-label='选项卡'
      />
    </div>
  )
}

interface TabsContentProps extends React.ComponentProps<'div'> {
  value: string
}

function TabsContent({
  value,
  className,
  children,
  ...props
}: TabsContentProps) {
  const context = useTabsContext()
  if (context.value !== value) return null

  return (
    <div
      data-slot='tabs-content'
      role='tabpanel'
      // 切换 tab 时内容整体淡入，避免新面板硬切进来；尊重减少动效偏好
      className={cn(
        'flex-1 animate-in duration-150 fade-in-0 outline-none motion-reduce:animate-none',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
