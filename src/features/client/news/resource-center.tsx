import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { fetchNews, fetchNewsType, type NewsItem } from '@/api'
import { Clock } from 'lucide-react'
import { getErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAddons } from '@/hooks/use-addons'
import { useNewsLang } from '@/hooks/use-news-lang'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { RetryButton, type ResourceBodyProps } from './resource-layout'

/** 无封面时的官方占位图（news_01~04.png，按列表顺序循环取，与官方 news.js 一致） */
const DEFAULT_IMG_BASE =
  '/plugins/addon/idcsmart_news/template/clientarea/pc/default/img/news_'
const DEFAULT_IMG_COUNT = 4

/** 无封面时按列表顺序取占位图：01→02→03→04 循环（相对路径，dev 走 /plugins 代理、生产同域） */
function defaultImg(index: number): string {
  return `${DEFAULT_IMG_BASE}${((index % DEFAULT_IMG_COUNT) + 1).toString().padStart(2, '0')}.png`
}

/**
 * 占位图占位判定：封面是插件自带的占位图（news_01~04.png，含数据库里存的
 * 三位 news_001~004.png）时返回 true，应换成默认占位图。真实上传封面不命中。
 */
function isPlaceholderImg(img: string): boolean {
  return /news_0\d{2}\.png/i.test(img)
}

/**
 * 缩略图 src 最终取值：
 * - 无封面，或封面是三位占位图（news_001~004.png，指向不存在的文件）→ 用插件自带两位占位图
 * - 其余（真实上传封面）→ 原样使用
 */
function newsCoverSrc(img: string | undefined, index: number): string {
  if (img && !isPlaceholderImg(img)) return img
  return defaultImg(index)
}

function formatDate(ts?: number): string {
  if (!ts) return '--'
  const d = new Date(ts * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * 资源中心新闻 tab 内容体（由 ResourceCenterShell 挂载，header/search/tab 在壳上保持不动）。
 *
 * 官方 IdcsmartNews 插件 source.html 新闻 tab：左分类侧栏（全部+各分类计数）右新闻列表+分页。
 * 搜索关键词由壳层（appliedKeywords）传入，命中即驱动列表查询 key。
 */
export function ResourceCenterBody({ appliedKeywords }: ResourceBodyProps) {
  const params = useParams({ strict: false }) as Record<string, string>
  // 当前访问的插件 ID（plugin/<id>/source.htm；裸 /source.htm 无该参数，回退 addons 反查）
  const currentPluginId = params.pluginId
  const { t } = useNewsLang()
  const { addons } = useAddons()

  // 新闻插件 ID（详情跳转目标：优先当前插件，其次 addons 反查；均无则 null 走裸 /news_detail.htm）
  const newsDetailPluginId = useMemo(() => {
    const id =
      currentPluginId ||
      String(
        addons.find((a) => a.name.toLowerCase() === 'idcsmartnews')?.id ?? ''
      )
    return id || null
  }, [currentPluginId, addons])

  // ---------- 列表状态 ----------
  const [curTypeId, setCurTypeId] = useState<number>(0)
  const [curTit, setCurTit] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  useEffect(() => {
    document.title = `${t('news_text11', '资源中心')}`
  }, [t])

  // 分类（官方 getNews → /news/type）
  const typeQuery = useQuery({
    queryKey: ['news-type'],
    queryFn: fetchNewsType,
    retry: false,
  })
  const folders = useMemo(
    () => typeQuery.data?.data.list ?? [],
    [typeQuery.data]
  )
  const folderNum = useMemo(
    () => folders.reduce((sum, item) => sum + (item.news_num || 0), 0),
    [folders]
  )

  // 新闻列表（官方 getNewsList：addon_idcsmart_news_type_id + keywords + page/limit）
  const listQuery = useQuery({
    queryKey: ['news-list', page, limit, appliedKeywords, curTypeId],
    queryFn: () =>
      fetchNews({
        page,
        limit,
        keywords: appliedKeywords || undefined,
        addon_idcsmart_news_type_id: curTypeId || undefined,
        orderby: 'id',
        sort: 'desc',
      }),
    retry: false,
  })
  const newsList = listQuery.data?.data.list ?? []
  const totalCount = listQuery.data?.data.count ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / limit))

  function selectFolder(id: number, name: string) {
    setCurTypeId(id)
    setCurTit(name)
    setPage(1)
  }

  return (
    <div className='flex flex-col gap-4 p-4 sm:p-6 md:flex-row md:items-start'>
      {/* 分类侧栏：改用 Card 承载超椭圆，不再手写 border-b + box-shadow */}
      <Card className='w-full shrink-0 gap-3 p-4 md:order-2 md:w-64'>
        <p className='text-sm font-medium text-muted-foreground'>
          {t('news_text2', '分类')}
        </p>
        <nav
          aria-label={t('news_text2', '分类')}
          className='flex flex-col gap-0.5'
        >
          <button
            type='button'
            onClick={() => selectFolder(0, '')}
            aria-current={curTypeId === 0 ? 'true' : undefined}
            className={cn(
              'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted',
              curTypeId === 0
                ? 'bg-muted font-medium text-primary'
                : 'text-foreground'
            )}
          >
            <span className='truncate'>{t('news_text5', '全部')}</span>
            <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
              {folderNum}
            </span>
          </button>

          {typeQuery.isLoading ? (
            <div className='flex flex-col gap-2 py-1'>
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className='h-7 w-full' />
              ))}
            </div>
          ) : (
            folders.map((item) => {
              const active = curTypeId === item.id
              return (
                <button
                  key={item.id}
                  type='button'
                  onClick={() => selectFolder(item.id, item.name)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted',
                    active
                      ? 'bg-muted font-medium text-primary'
                      : 'text-foreground'
                  )}
                >
                  <span className='truncate'>{item.name}</span>
                  <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
                    {item.news_num > 0 ? item.news_num : 0}
                  </span>
                </button>
              )
            })
          )}
        </nav>
      </Card>

      {/* 列表主区 */}
      <section className='min-w-0 flex-1 md:order-1'>
        <h2 className='mb-4 truncate text-lg font-semibold tracking-tight'>
          {curTit || t('news_text5', '全部')}
        </h2>

        {listQuery.isLoading ? (
          <div className='flex flex-col gap-3'>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className='h-16 w-full' />
            ))}
          </div>
        ) : listQuery.error ? (
          <div className='flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground'>
            <p>新闻加载失败：{getErrorMessage(listQuery.error)}</p>
            <RetryButton onClick={() => listQuery.refetch()} />
          </div>
        ) : newsList.length === 0 ? (
          <div className='flex items-center justify-center py-12 text-center text-sm text-muted-foreground'>
            {t('news_text7', '暂无数据')}
          </div>
        ) : (
          <ul className='divide-y divide-border'>
            {newsList.map((item, index) => (
              <NewsRow
                key={item.id}
                item={item}
                index={index}
                newsPluginId={newsDetailPluginId}
              />
            ))}
          </ul>
        )}

        {/* 分页 */}
        {!listQuery.isLoading && !listQuery.error && totalCount > 0 && (
          <div className='mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground'>
            <SelectLimit
              value={limit}
              onChange={(v) => {
                setLimit(v)
                setPage(1)
              }}
            />
            <div className='flex items-center gap-1'>
              <Button
                variant='outline'
                size='sm'
                disabled={page <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                上一页
              </Button>
              <span className='px-1 tabular-nums'>
                第 {page} 页，共 {totalPages} 页
              </span>
              <Button
                variant='outline'
                size='sm'
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
              >
                下一页
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

function NewsRow({
  item,
  index,
  newsPluginId,
}: {
  item: NewsItem
  index: number
  newsPluginId: string | null
}) {
  const to =
    newsPluginId != null
      ? `/plugin/${newsPluginId}/news_detail.htm?id=${item.id}`
      : `/news_detail.htm?id=${item.id}`

  return (
    <li>
      <Link
        to={to}
        className='group flex flex-row items-center gap-4 py-3.5 transition-colors'
      >
        {/* 左：缩略图 */}
        <div className='flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted'>
          <img
            src={newsCoverSrc(item.img, index)}
            alt={item.title}
            className='max-h-full max-w-full object-contain'
          />
        </div>
        {/* 右：标题 + 时间 */}
        <div className='min-w-0 flex-1'>
          <p className='truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary'>
            {item.title}
          </p>
          <p className='mt-1 flex items-center gap-1 text-xs text-muted-foreground'>
            <Clock className='h-3.5 w-3.5' />
            {formatDate((item.update_time as number) || item.create_time)}
          </p>
        </div>
      </Link>
    </li>
  )
}

function SelectLimit({
  value,
  onChange,
}: {
  value: number
  onChange: (value: number) => void
}) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger className='w-20'>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {[10, 20, 50].map((item) => (
          <SelectItem key={item} value={String(item)}>
            {item}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
