import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation, useNavigate } from '@tanstack/react-router'
import {
  fetchCommon,
  fetchProductGroupFirst,
  fetchProductGroupSecond,
  fetchProductList,
  type ProductListItem,
} from '@/api'
import { Package, Search, X } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useCartSidebarStore } from '@/stores/cart-sidebar-store'
import { DESC_HTML_CLASS } from '@/lib/goods-html'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { RubberSegment } from '@/components/ui/rubber-segment'
import { Skeleton } from '@/components/ui/skeleton'

function formatPrice(
  price: string | number,
  prefix: string,
  cycle: string,
  payType: string
) {
  if (payType === 'free' || Number(price) === 0) {
    return { price: '免费', cycle: '' }
  }
  return { price: `${prefix}${price}`, cycle: cycle ? `/ ${cycle}` : '' }
}

/** 分段条两端渐隐的宽度，同时作为“这一侧还有没有内容”的判定阈值 */
const FADE = 16

/**
 * 移动端分组分段条，一级与二级共用同一套 RubberSegment：
 * 一级 lg + 实心轨道，二级 md + 透明轨道 + 淡滑块，尺寸和底色一起区分层级。
 * 分组多到一屏放不下时横向滚动，两端渐隐提示后面还有；
 * 选中的分组（含从 URL 带进来的 fpg_id/spg_id）自动滚回视口，不会出现“切了但看不见”。
 */
function GroupSegment({
  items,
  value,
  onChange,
  size,
  trackColor,
  thumbColor,
  ariaLabel,
  className,
}: {
  items: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  size: 'md' | 'lg'
  trackColor?: string
  thumbColor?: string
  ariaLabel: string
  className?: string
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const reduce = useReducedMotion()

  // 溢出与否决定两端渐隐：分组只有两三个时不显示任何遮罩，多了才提示可滑
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const sync = () => {
      const max = el.scrollWidth - el.clientWidth
      // 阈值取渐隐宽度：滚到端头附近就让遮罩淡出，别挡住首尾分组的文字
      const next = {
        left: el.scrollLeft > FADE,
        right: max > FADE && el.scrollLeft < max - FADE,
      }
      setEdges((prev) =>
        prev.left === next.left && prev.right === next.right ? prev : next
      )
    }
    sync()
    el.addEventListener('scroll', sync, { passive: true })
    // 分组数量、字体加载都会改变内容宽度，连内部 tablist 一起观察
    const observer = new ResizeObserver(sync)
    observer.observe(el)
    Array.from(el.children).forEach((child) => observer.observe(child))
    return () => {
      el.removeEventListener('scroll', sync)
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    const active = el?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!el || !active) return
    const box = el.getBoundingClientRect()
    const item = active.getBoundingClientRect()
    // 留白取渐隐宽度，选中项停住时正好不会被两侧遮罩压住
    const pad = FADE
    const delta =
      item.left < box.left + pad
        ? item.left - box.left - pad
        : item.right > box.right - pad
          ? item.right - box.right + pad
          : 0
    if (delta !== 0) {
      el.scrollBy({ left: delta, behavior: reduce ? 'auto' : 'smooth' })
    }
  }, [value, reduce])

  return (
    <div className={cn('relative -mx-4', className)}>
      <div ref={scrollRef} className='no-scrollbar overflow-x-auto px-4'>
        <RubberSegment
          items={items}
          value={value}
          onChange={onChange}
          equalSlots={false}
          size={size}
          trackColor={trackColor}
          thumbColor={thumbColor}
          className='w-max'
          aria-label={ariaLabel}
        />
      </div>
      <span
        aria-hidden='true'
        className={cn(
          'pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-background to-transparent transition-opacity duration-200 motion-reduce:transition-none',
          edges.left ? 'opacity-100' : 'opacity-0'
        )}
      />
      <span
        aria-hidden='true'
        className={cn(
          'pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-background to-transparent transition-opacity duration-200 motion-reduce:transition-none',
          edges.right ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  )
}

/**
 * 商品卡：全站统一的超椭圆 Card，内容只有四层——分类（仅搜索态）、名称、描述、价格与购买。
 * 价格固定在卡底，同一行的卡片即使描述长短不一也能对齐操作区。
 */
function ProductCard({
  product,
  currencyPrefix,
  showGroup,
  onBuy,
}: {
  product: ProductListItem
  currencyPrefix: string
  showGroup: boolean
  onBuy: () => void
}) {
  const soldOut = product.stock_control === 1 && product.qty <= 0
  const { price, cycle } = formatPrice(
    product.price,
    currencyPrefix,
    product.cycle ?? '',
    product.pay_type
  )
  // 搜索结果跨全部分组，用二级分组名补回位置感；常规浏览时同级商品分组相同，无需重复
  const groupName = showGroup
    ? product.product_group_name_second || product.product_group_name_first
    : ''

  return (
    // 整卡可点：卡面看起来是一整块，用户会先点卡面再去找按钮。
    // 悬停只改颜色（标题转主色、按钮浮起），不加位移与阴影——卡片默认不带阴影，
    // 悬停时冒出阴影会让栅格里每张卡都在跳。
    <Card
      className={cn(
        'group h-full px-5 pt-5 pb-5 transition-colors',
        soldOut ? 'opacity-70' : 'cursor-pointer'
      )}
      onClick={soldOut ? undefined : onBuy}
    >
      <div className='flex min-w-0 flex-1 flex-col'>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0 flex-1'>
            {groupName ? (
              <p className='mb-1 text-xs text-muted-foreground'>{groupName}</p>
            ) : null}
            <h3
              className='line-clamp-2 text-[15px] leading-snug font-medium transition-colors group-hover:text-primary'
              title={product.name}
            >
              {product.name}
            </h3>
          </div>
          <div className='flex shrink-0 flex-wrap justify-end gap-1.5'>
            {product.recommend === 1 && product.recommend_text ? (
              <Badge variant='secondary' className='rounded-full'>
                {product.recommend_text}
              </Badge>
            ) : null}
            {soldOut ? (
              <Badge
                variant='outline'
                className='rounded-full border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-400'
              >
                已售罄
              </Badge>
            ) : null}
          </div>
        </div>

        {product.description ? (
          <div
            className={cn(
              'desc-html mt-3 mb-4 flex-1 text-muted-foreground',
              DESC_HTML_CLASS
            )}
            dangerouslySetInnerHTML={{ __html: product.description }}
          />
        ) : (
          // 没有描述时也留出可伸缩的空白，让价格行始终沉在卡底
          <div className='mt-3 mb-4 flex-1' aria-hidden='true' />
        )}

        {/* 价格行：靠 flex-1 把内容顶开，价格与按钮恒沉在卡底。
            分隔用间距而非 border-t —— 卡片的边线由 SVG 描边负责，
            卡内再画一道横线会出现两套边线体系。 */}
        <div className='mt-4 flex items-end justify-between gap-3 pt-4'>
          <div className='min-w-0'>
            <p className='flex items-baseline gap-1 whitespace-nowrap'>
              <span className='text-xl font-semibold tabular-nums'>
                {price}
              </span>
              {cycle ? (
                <span className='text-xs text-muted-foreground'>{cycle}</span>
              ) : null}
            </p>
            {product.stock_control === 1 ? (
              <p className='mt-1 text-xs text-muted-foreground tabular-nums'>
                库存 {product.qty}
              </p>
            ) : null}
          </div>
          <Button
            size='sm'
            disabled={soldOut}
            onClick={(e) => {
              e.stopPropagation()
              onBuy()
            }}
            className='shrink-0 transition-colors'
          >
            {soldOut ? '已售罄' : '立即购买'}
          </Button>
        </div>
      </div>
    </Card>
  )
}

export function GoodsListPage() {
  const navigate = useNavigate()
  // 官方 goodsList.js getQuery("fpg_id"/"spg_id"/"keyword")：URL 参数预选一级/二级分组，
  // 切换分组时写回 URL（官方 watch + history.replaceState 同款，不产生历史记录）
  const location = useLocation()
  const searchStr = location.searchStr
  const search = useMemo(() => new URLSearchParams(searchStr), [searchStr])
  const urlFpgId = Number(search.get('fpg_id')) || 0
  const urlSpgId = Number(search.get('spg_id')) || 0
  // 顶栏/页面搜索框的关键词经 URL 带入，进入本页即处于搜索态
  const urlKeyword = search.get('keyword') ?? ''
  const [keyword, setKeyword] = useState(urlKeyword)
  const [searchQuery, setSearchQuery] = useState(urlKeyword)
  // 分组模式下桌面端分类由左侧分类树接管，pills 仅移动端显示；
  // 用户中心模式下不显示旧的分组筛选。本页未手动选择时默认产品分组
  const isGroupsMode =
    useCartSidebarStore((state) => state.mode ?? 'groups') === 'groups'

  // 官方 goodsList.js created() 清掉商品编辑草稿，避免旧配置被后续页面回填
  useEffect(() => {
    sessionStorage.removeItem('product_information')
  }, [])

  // 页面标题（官方 goodsList.js getCommonData 同款：站点名-商城；本站点文案为「产品购买」）。
  // 覆盖 goods 页设置的产品名标题，返回列表时恢复默认标题
  const commonQuery = useQuery({
    queryKey: ['cart-goods-common'],
    queryFn: fetchCommon,
    retry: false,
  })
  useEffect(() => {
    const websiteName =
      (commonQuery.data?.data.website_name as string) || 'FurLL'
    document.title = `${websiteName} - 产品购买`
  }, [commonQuery.data])
  const currencyPrefix =
    (commonQuery.data?.data.currency_prefix as string) || '¥'

  // 一级分组
  const firstQuery = useQuery({
    queryKey: ['cart-goods-first'],
    queryFn: fetchProductGroupFirst,
    retry: false,
  })
  const firstGroups = firstQuery.data?.data.list ?? []
  const effectiveFirstId =
    urlFpgId > 0 ? urlFpgId : (firstGroups[0]?.id ?? null)

  // 二级分组
  const secondQuery = useQuery({
    queryKey: ['cart-goods-second', effectiveFirstId],
    queryFn: () => fetchProductGroupSecond(effectiveFirstId!),
    enabled: effectiveFirstId !== null,
    retry: false,
  })
  const secondGroups = useMemo(
    () => secondQuery.data?.data.list ?? [],
    [secondQuery.data]
  )
  const effectiveSecondId =
    urlSpgId > 0 ? urlSpgId : (secondGroups[0]?.id ?? null)

  const activeSecond = useMemo(
    () => secondGroups.find((g) => g.id === effectiveSecondId) ?? null,
    [secondGroups, effectiveSecondId]
  )

  // 官方 goodsList.js：切换一级分组后二级分组加载完，spg_id 自动回填为首个二级分组
  // （selectFirstType → select_second_obj.id = list[0].id → watch 写 URL）。
  // 这里在分组数据就绪时把 fpg_id/spg_id 同步进 URL（spg_id 缺失或失效时用当前一级分组首项），
  // 搜索态时额外保留 keyword（顶栏/页面搜索经 URL 带入）。
  // 注意：必须校验仍在 goodsList 页（location 先行更新、路由切换前可能带着旧组件跑到别的页面，
  // 不校验会把用户点 logo/菜单发起的跳转拽回本页）
  useEffect(() => {
    if (location.pathname !== '/cart/goodsList.htm') return
    if (secondGroups.length === 0 || effectiveFirstId == null) return
    const secondId =
      urlSpgId > 0 && secondGroups.some((g) => g.id === urlSpgId)
        ? urlSpgId
        : secondGroups[0].id
    const kw = searchQuery.trim()
    const kwOk = urlKeyword === kw
    if (urlFpgId === effectiveFirstId && urlSpgId === secondId && kwOk) return
    navigate({
      to: '/cart/goodsList.htm',
      search: {
        fpg_id: effectiveFirstId,
        spg_id: secondId,
        ...(kw ? { keyword: kw } : {}),
      },
      replace: true,
    })
  }, [
    location.pathname,
    effectiveFirstId,
    secondGroups,
    urlFpgId,
    urlSpgId,
    urlKeyword,
    searchQuery,
    navigate,
  ])

  // 商品列表：搜索态跨全部分组，否则按二级分组
  const productsQuery = useQuery({
    queryKey: ['cart-goods-products', effectiveSecondId, searchQuery],
    queryFn: () =>
      fetchProductList(
        searchQuery
          ? { keywords: searchQuery }
          : { id: effectiveSecondId ?? undefined }
      ),
    enabled: searchQuery !== '' || effectiveSecondId !== null,
    retry: false,
  })
  const products = productsQuery.data?.data.list ?? []
  const productsLoading = productsQuery.isLoading

  // 官方 watch select_first_obj.id：把 fpg_id 写回 URL（replace 不产生历史记录）。
  // 切换一级分组时清掉 spg_id，官方 selectFirstType 重置二级分组后由新一级分组首项回填
  function selectFirst(id: number) {
    setSearchQuery('')
    setKeyword('')
    navigate({
      to: '/cart/goodsList.htm',
      search: { fpg_id: id },
      replace: true,
    })
  }

  // 官方 watch select_second_obj.id：把 spg_id 写回 URL（保留 fpg_id）
  function selectSecond(id: number) {
    setSearchQuery('')
    setKeyword('')
    navigate({
      to: '/cart/goodsList.htm',
      search: { fpg_id: effectiveFirstId ?? undefined, spg_id: id },
      replace: true,
    })
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault()
    setSearchQuery(keyword.trim())
  }

  function clearSearch() {
    setKeyword('')
    setSearchQuery('')
  }

  function goOrder(product: ProductListItem) {
    // 官方 goOrder：开启 before_settle 时先走账户页
    const beforeSettle =
      (
        commonQuery.data?.data.custom_fields as
          | { before_settle?: number }
          | undefined
      )?.before_settle === 1
    if (beforeSettle) {
      window.open('/account.htm')
      return
    }
    // 商品配置页：本页直接展示（保持侧边栏与顶栏），参数与官方 goods.htm?id=xxx 一致
    navigate({ to: '/cart/goods.htm', search: { id: product.id } })
  }

  return (
    <div className='space-y-4'>
      {/* 页面标题区 + 搜索 */}
      <div className='flex flex-wrap items-end justify-between gap-3'>
        <div className='min-w-0'>
          <h1 className='text-2xl font-bold tracking-tight'>产品购买</h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            性能强大、安全、稳定的云产品与服务
          </p>
        </div>
        <form
          role='search'
          onSubmit={submitSearch}
          className='relative w-full sm:max-w-xs'
        >
          <Search
            aria-hidden='true'
            className='pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder='搜索产品名称 / 描述'
            aria-label='搜索产品'
            enterKeyHint='search'
            className='bg-background pr-10 pl-9'
          />
          {keyword && (
            <button
              type='button'
              onClick={clearSearch}
              // 16px 图标外再撑一圈 28px 命中区，避免只能点中图标本身
              className='absolute top-1/2 right-1 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none'
              aria-label='清除搜索'
            >
              <X aria-hidden='true' className='h-4 w-4' />
            </button>
          )}
        </form>
      </div>

      {/* 移动端分组导航：一级 lg 实心轨道、二级 md 透明轨道，靠尺寸和底色分出层次。
          md 起左侧分类树常驻，这里必须同步隐藏，避免 768–1023 出现两套分组入口 */}
      {firstQuery.isLoading ? (
        <div
          className={cn(
            '-mx-4 flex gap-2 overflow-hidden px-4 md:hidden',
            !isGroupsMode && 'hidden'
          )}
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className='h-11 w-24 rounded-[10px]' />
          ))}
        </div>
      ) : (
        firstGroups.length > 0 && (
          <GroupSegment
            items={firstGroups.map((group) => ({
              value: String(group.id),
              label: group.name,
            }))}
            value={String(effectiveFirstId ?? '')}
            onChange={(next) => selectFirst(Number(next))}
            size='lg'
            ariaLabel='产品一级分类'
            className={cn('md:hidden', !isGroupsMode && 'hidden')}
          />
        )
      )}

      {!searchQuery && secondQuery.isLoading && (
        <div
          className={cn(
            '-mx-4 flex gap-2 overflow-hidden px-4 md:hidden',
            !isGroupsMode && 'hidden'
          )}
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className='h-9 w-20 rounded-[10px]' />
          ))}
        </div>
      )}
      {!searchQuery && secondGroups.length > 0 && (
        <GroupSegment
          items={secondGroups.map((group) => ({
            value: String(group.id),
            label: group.name,
          }))}
          value={String(effectiveSecondId ?? '')}
          onChange={(next) => selectSecond(Number(next))}
          size='md'
          trackColor='transparent'
          thumbColor='color-mix(in oklab, var(--foreground) 8%, transparent)'
          ariaLabel='产品二级分类'
          className={cn('md:hidden', !isGroupsMode && 'hidden')}
        />
      )}

      {/* 当前分组描述 */}
      {!searchQuery && activeSecond?.description && (
        <div
          className={cn(
            'desc-html max-w-3xl text-sm text-muted-foreground',
            DESC_HTML_CLASS
          )}
          dangerouslySetInnerHTML={{ __html: activeSecond.description }}
        />
      )}

      {/* 搜索结果：只占一行文字，不再套一层边框容器 */}
      {searchQuery && (
        <div className='flex items-center justify-between gap-3'>
          <p className='text-sm text-muted-foreground' aria-live='polite'>
            {`搜索 “${searchQuery}” 找到 `}
            <span className='font-medium text-foreground tabular-nums'>
              {productsQuery.data?.data.count ?? 0}
            </span>
            {' 个产品'}
          </p>
          <Button
            variant='ghost'
            size='sm'
            className='-me-2 shrink-0 text-muted-foreground'
            onClick={clearSearch}
          >
            <X aria-hidden='true' />
            清除
          </Button>
        </div>
      )}

      {/* 加载骨架 */}
      {productsLoading && (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'>
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className='h-full px-5 pt-5 pb-5'>
              <div className='flex h-full flex-col'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='min-w-0 flex-1 space-y-2'>
                    <Skeleton className='h-5 w-3/5' />
                    <Skeleton className='h-4 w-full' />
                    <Skeleton className='h-4 w-2/3' />
                  </div>
                  <Skeleton className='h-5 w-12 shrink-0 rounded-full' />
                </div>
                <div className='mt-4 flex items-center justify-between border-t border-border pt-4'>
                  <Skeleton className='h-6 w-20' />
                  <Skeleton className='h-8 w-20' />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 错误态 */}
      {!productsLoading && productsQuery.error && (
        <Card className='px-6 py-16'>
          <div className='flex flex-col items-center gap-3 text-center'>
            <p className='text-sm text-muted-foreground'>产品数据加载失败</p>
            <Button
              variant='outline'
              size='sm'
              onClick={() => productsQuery.refetch()}
            >
              重试
            </Button>
          </div>
        </Card>
      )}

      {/* 空态 */}
      {!productsLoading && !productsQuery.error && products.length === 0 && (
        <Card className='px-6 py-16'>
          <div className='flex flex-col items-center gap-4 text-center'>
            {searchQuery ? (
              <Search
                aria-hidden='true'
                className='h-8 w-8 text-muted-foreground'
              />
            ) : (
              <Package
                aria-hidden='true'
                className='h-8 w-8 text-muted-foreground'
              />
            )}
            <div className='space-y-1'>
              <p className='text-sm font-medium'>
                {searchQuery ? '没有找到相关产品' : '该分类下暂无产品'}
              </p>
              <p className='text-sm text-muted-foreground'>
                {searchQuery
                  ? '换个关键词试试，或浏览其他分类'
                  : '切换分类看看其他产品'}
              </p>
            </div>
            {searchQuery ? (
              <Button variant='outline' size='sm' onClick={clearSearch}>
                清除搜索
              </Button>
            ) : null}
          </div>
        </Card>
      )}

      {/* 产品网格 */}
      {!productsLoading && !productsQuery.error && products.length > 0 && (
        <ul
          role='list'
          className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'
        >
          {products.map((product) => (
            <li key={product.id} className='min-w-0'>
              <ProductCard
                product={product}
                currencyPrefix={currencyPrefix}
                showGroup={searchQuery !== ''}
                onBuy={() => goOrder(product)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
