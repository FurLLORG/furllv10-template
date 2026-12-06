import { type FormEvent, type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { BookOpen, FileText, Newspaper, Search, X } from 'lucide-react'
import { useAddons } from '@/hooks/use-addons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { RubberSegment } from '@/components/ui/rubber-segment'

export type ResourceTabKey = 'help' | 'news' | 'download'

/**
 * 三个资源页共用的装饰背景图（同一文件名 source_back.png，不同插件目录）。
 * 切换帮助中心/新闻中心/文件下载 tab 时整页重挂载，图片会重新加载（闪烁）。
 * 这里在首个资源页挂载时一次性预加载进浏览器缓存，之后切换 tab 不再重新拉取。
 */
const RESOURCE_BACK_IMGS = [
  '/plugins/addon/idcsmart_help/template/clientarea/pc/default/img/source/source_back.png',
  '/plugins/addon/idcsmart_news/template/clientarea/pc/default/img/source/source_back.png',
  '/plugins/addon/idcsmart_file_download/template/clientarea/pc/default/img/source/source_back.png',
]
let resourceBackImgPreloaded = false
function preloadResourceBackImgs() {
  if (resourceBackImgPreloaded) return
  resourceBackImgPreloaded = true
  for (const url of RESOURCE_BACK_IMGS) {
    const img = new Image()
    img.src = url
    // 提前解码进解码器缓存，配合 <img decoding="sync"> 让重挂载时首帧即画出，不闪
    //（jsdom 无 decode，需判空）
    if (typeof img.decode === 'function') img.decode().catch(() => {})
  }
}

/** 三个资源中心 tab 的文案（各插件语言 key 不同，由页面自行取好传入） */
export interface ResourceTabLabels {
  help: string
  news: string
  download: string
}

/** 资源中心各 tab 内容体公共 props（搜索已提升到持久 header，各 body 只消费 appliedKeywords） */
export interface ResourceBodyProps {
  appliedKeywords: string
}

/** 资源中心三插件（idcsmart_help / idcsmart_news / idcsmart_file_download） */
const RESOURCE_PLUGIN_NAMES = {
  help: 'idcsmarthelp',
  news: 'idcsmartnews',
  download: 'idcsmartfiledownload',
} as const

/**
 * 资源中心顶部切换栏：三个资源子站（帮助中心/新闻中心/文件下载）。
 * 点击后在三个插件各自的 source.htm 间跳转（官方 handleClick 同款），
 * 传了 onTabChange 则在同页内切换，不整页跳转。
 */
export function ResourceTabs({
  active,
  labels,
  onTabChange,
}: {
  active: ResourceTabKey
  labels: ResourceTabLabels
  /** 传了则在同页内切换（不整页跳转，header 保持挂载）；不传则跳对应插件 source.htm */
  onTabChange?: (key: ResourceTabKey) => void
}) {
  const navigate = useNavigate()
  const { addons } = useAddons()

  const pluginId = (name: string) =>
    addons.find((a) => a.name.toLowerCase() === name)?.id

  const tabs: Array<{
    key: ResourceTabKey
    label: string
    icon: ReactNode
    id?: number
  }> = []
  if (pluginId(RESOURCE_PLUGIN_NAMES.help) != null) {
    tabs.push({
      key: 'help',
      label: labels.help,
      icon: <BookOpen className='h-4 w-4' />,
      id: pluginId(RESOURCE_PLUGIN_NAMES.help),
    })
  }
  if (pluginId(RESOURCE_PLUGIN_NAMES.news) != null) {
    tabs.push({
      key: 'news',
      label: labels.news,
      icon: <Newspaper className='h-4 w-4' />,
      id: pluginId(RESOURCE_PLUGIN_NAMES.news),
    })
  }
  if (pluginId(RESOURCE_PLUGIN_NAMES.download) != null) {
    tabs.push({
      key: 'download',
      label: labels.download,
      icon: <FileText className='h-4 w-4' />,
      id: pluginId(RESOURCE_PLUGIN_NAMES.download),
    })
  }

  const switchTab = (key: string) => {
    const next = key as ResourceTabKey
    if (next === active) return
    if (onTabChange) {
      onTabChange(next)
      return
    }
    const target = tabs.find((tab) => tab.key === next)
    if (target?.id != null) {
      navigate({ href: `/plugin/${target.id}/source.htm` })
    }
  }

  return (
    <div className='border-b border-[#dcdfe6] px-4 py-2.5'>
      <RubberSegment
        items={tabs.map((tab) => ({
          value: tab.key,
          label: tab.label,
          icon: tab.icon,
        }))}
        value={active}
        onChange={switchTab}
        size='sm'
        aria-label='资源分类'
      />
    </div>
  )
}

/**
 * 资源中心页面公共壳（官方 source.html 的 main-card）：
 * 标题 + 搜索框 + 装饰背景图（back-img）+ 下划线 tab 栏 + 内容区。
 * 三个插件页（帮助中心/新闻中心/文件下载）共用，各自传入自己的标题/搜索/语言。
 */
export function ResourceLayout({
  title,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  onSearchClear,
  backImg,
  active,
  labels,
  onTabChange,
  children,
}: {
  title: string
  searchPlaceholder: string
  searchValue: string
  onSearchChange: (value: string) => void
  onSearchSubmit: (e: FormEvent) => void
  onSearchClear?: () => void
  backImg: string
  active: ResourceTabKey
  labels: ResourceTabLabels
  /** 传了则在同页内切换内容（header 保持挂载）；不传则整页跳转 */
  onTabChange?: (key: ResourceTabKey) => void
  children: ReactNode
}) {
  preloadResourceBackImgs()

  return (
    <Card className='overflow-hidden'>
      {/* 官方 main-card：标题 + 搜索 + 装饰背景图（官方无分割线） */}
      <div className='relative isolate overflow-hidden p-4 sm:p-6'>
        <h1 className='mb-6 text-[28px] font-semibold text-[#171725]'>
          {title}
        </h1>
        <form onSubmit={onSearchSubmit} className='relative w-full sm:w-[320px]'>
          <Search className='pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className='h-[46px] bg-background pr-10'
          />
          {searchValue && (
            <button
              type='button'
              aria-label='清除搜索'
              onClick={onSearchClear}
              className='absolute top-1/2 right-8 -translate-y-1/2 text-muted-foreground hover:text-foreground'
            >
              <X className='h-4 w-4' />
            </button>
          )}
        </form>
        {/* 官方 .back-img 装饰图（绝对定位，位于标题/搜索后方） */}
        <img
          src={backImg}
          alt=''
          aria-hidden
          decoding='sync'
          loading='eager'
          className='pointer-events-none absolute top-1/2 right-8 -z-10 hidden w-[370px] -translate-y-1/2 select-none sm:block'
        />
      </div>

      <ResourceTabs active={active} labels={labels} onTabChange={onTabChange} />

      {children}
    </Card>
  )
}

/** 重试按钮（各资源页加载失败统一用） */
export function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant='outline' size='sm' onClick={onClick}>
      重试
    </Button>
  )
}
