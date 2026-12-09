import { useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import {
  fetchProductGroupFirst,
  fetchProductGroupSecond,
  fetchProductList,
  type ProductListItem,
} from '@/api'
import { sanitizeHtml } from '@/lib/sanitize-html'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFurllHome } from './furll-home'
import { AnimatedContent } from './reactbits/animated-content'
import { PixelCard } from './reactbits/pixel-card'

const DEFAULT_PRODUCTS_TITLE = '提供企业一站式产品与服务'
const DEFAULT_PRODUCTS_DESC =
  '携手三大公有云，提供快速、稳定、安全的全方位需求服务，帮助企业获得高效的动能'

export function SectionHead({
  title,
  desc,
  light = false,
}: {
  title: string
  desc?: string
  light?: boolean
}) {
  return (
    <div className='text-center'>
      <h2
        className={`text-[28px] font-semibold tracking-tight sm:text-[32px] ${
          light ? 'text-white' : 'text-[#1a1a1a]'
        }`}
      >
        {title}
      </h2>
      {desc && (
        <p
          className={`mx-auto mt-3 max-w-[760px] text-base leading-relaxed ${
            light ? 'text-white/60' : 'text-[#717278]'
          }`}
        >
          {desc}
        </p>
      )}
    </div>
  )
}

function ProductCard({
  title,
  desc,
  tag,
  href,
}: {
  title: string
  desc: string
  tag?: string
  href: string
}) {
  return (
    <PixelCard
      variant='default'
      theme='light'
      radius={16}
      opacity={0.35}
      fade={0.7}
      trigger='hover'
      clickPulse={false}
      intro={false}
      className='group h-full w-full'
    >
      <a
        href={href}
        className='flex h-full w-full flex-col justify-between p-7'
      >
        <div>
          <div className='flex items-start justify-between gap-3'>
            <h3 className='text-base font-medium text-[#1a1a1a] transition-colors group-hover:text-[#0e52ff]'>
              {title}
            </h3>
            {tag && (
              <Badge className='shrink-0 rounded-sm bg-[#fe5f47] px-2 py-0.5 text-xs font-normal text-white hover:bg-[#fe5f47]'>
                {tag}
              </Badge>
            )}
          </div>
          {desc ? (
            <div
              className='mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#717278] [&_a]:text-[#0e52ff] [&_p]:m-0'
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(desc) }}
            />
          ) : (
            <p className='mt-2.5 text-sm leading-relaxed text-[#717278]'>
              暂无描述
            </p>
          )}
        </div>
        <span className='mt-5 inline-flex items-center gap-1 text-sm font-medium text-[#0e52ff]'>
          了解详情
        </span>
      </a>
    </PixelCard>
  )
}

/** 产品区骨架屏：与真实布局对齐（分组 tab + 四列卡片），数据到达前占位 */
function ProductsSkeleton() {
  return (
    <div className='mt-10' aria-busy='true' aria-label='产品加载中'>
      <div className='flex items-center gap-2 px-1 py-1'>
        {[76, 64, 88, 60].map((width) => (
          <Skeleton
            key={width}
            className='h-9 rounded-[10px]'
            style={{ width }}
          />
        ))}
      </div>
      <div className='mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className='flex flex-col justify-between rounded-2xl border border-[#e5e5e5] bg-white p-7'
          >
            <div>
              <Skeleton className='h-5 w-3/4' />
              <Skeleton className='mt-3 h-4 w-full' />
              <Skeleton className='mt-2 h-4 w-2/3' />
            </div>
            <Skeleton className='mt-5 h-4 w-16' />
          </div>
        ))}
      </div>
    </div>
  )
}

function ApiProducts({ groups }: { groups: { id: number; name: string }[] }) {
  // 默认选中第一个分组：二级分组是分批返回的，若把首个返回值写进 state，
  // 会锁定到「先返回的那个分组」；这里用派生活跃值，分组补齐后自动回到第一位，
  // 用户手动切换后才固定选择，刷新页面重新回到第一个分组。
  const [selected, setSelected] = useState<string | null>(null)
  const active = selected ?? String(groups[0]?.id ?? '')

  // 每个二级分组的产品列表按需获取：仅当切换到对应 tab 时才请求
  // （react-query 缓存命中后，来回切换不会重复请求）
  const productQueries = useQueries({
    queries: groups.map((g) => ({
      queryKey: ['web-pg-products', g.id],
      queryFn: () => fetchProductList({ id: g.id }),
      enabled: String(g.id) === active,
      retry: false,
    })),
  })

  function renderProducts(products: ProductListItem[]) {
    if (!products.length) {
      return (
        <p className='col-span-full py-12 text-center text-sm text-[#717278]'>
          该分类暂无产品
        </p>
      )
    }
    return products.map((p) => (
      <ProductCard
        key={p.id}
        title={p.name}
        desc={p.description}
        tag={p.recommend_text || undefined}
        href={`/cart/goods.htm?id=${p.id}`}
      />
    ))
  }

  return (
    <Tabs value={active} onValueChange={setSelected} className='mt-10'>
      <TabsList>
        {groups.map((g) => (
          <TabsTrigger key={g.id} value={String(g.id)}>
            {g.name}
          </TabsTrigger>
        ))}
      </TabsList>

      {groups.map((g, i) => (
        <TabsContent
          key={g.id}
          value={String(g.id)}
          className='mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'
        >
          {productQueries[i]?.isPending ? (
            <>
              {Array.from({ length: 4 }).map((_, j) => (
                <div
                  key={j}
                  className='flex flex-col justify-between rounded-2xl border border-[#e5e5e5] bg-white p-7'
                >
                  <div>
                    <Skeleton className='h-5 w-3/4' />
                    <Skeleton className='mt-3 h-4 w-full' />
                    <Skeleton className='mt-2 h-4 w-2/3' />
                  </div>
                  <Skeleton className='mt-5 h-4 w-16' />
                </div>
              ))}
            </>
          ) : (
            renderProducts(productQueries[i]?.data?.data?.list ?? [])
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}

/**
 * 产品中心。
 * 一级分组 → 二级分组（tab）→ 组内产品，全部走 /console/v1/product 接口；
 * 接口未返回数据时不再回退内置静态数据，改为骨架屏（加载中）或空状态（加载完成）。
 */
export function Products() {
  const firstQuery = useQuery({
    queryKey: ['web-pg-first'],
    queryFn: fetchProductGroupFirst,
    retry: false,
  })
  const firstGroups = firstQuery.data?.data?.list ?? []
  const { config } = useFurllHome()

  const secondQueries = useQueries({
    queries: firstGroups.map((g) => ({
      queryKey: ['web-pg-second', g.id],
      queryFn: () => fetchProductGroupSecond(g.id),
      retry: false,
    })),
  })
  const secondGroups = secondQueries.flatMap((q) => q.data?.data?.list ?? [])
  // 分组还在路上（含一级分组未返回、二级分组未返回）时用骨架屏占位
  const isLoading =
    firstQuery.isPending ||
    (firstGroups.length > 0 && secondQueries.some((q) => q.isPending))

  return (
    <section id='products' className='bg-[#f6f8fb] py-20'>
      <div className='mx-auto max-w-[1200px] px-4 sm:px-6'>
        <AnimatedContent distance={40} duration={0.7}>
          <SectionHead
            title={config.productsTitle || DEFAULT_PRODUCTS_TITLE}
            desc={config.productsDesc || DEFAULT_PRODUCTS_DESC}
          />
        </AnimatedContent>

        {isLoading ? (
          <ProductsSkeleton />
        ) : secondGroups.length > 0 ? (
          <ApiProducts groups={secondGroups} />
        ) : (
          <p className='py-16 text-center text-sm text-[#717278]'>暂无产品</p>
        )}
      </div>
    </section>
  )
}
