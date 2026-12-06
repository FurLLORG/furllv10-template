import { useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import {
  fetchProductGroupFirst,
  fetchProductGroupSecond,
  fetchProductList,
  type ProductListItem,
} from '@/api'
import { ArrowRight } from 'lucide-react'
import { sanitizeHtml } from '@/lib/sanitize-html'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PRODUCT_TABS } from './data'
import { AnimatedContent } from './reactbits/animated-content'
import { SpotlightCard } from './reactbits/spotlight-card'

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
    <SpotlightCard
      spotlightColor='#0e52ff'
      intensity={0.22}
      spotlightSize={260}
      className='group flex h-full flex-col justify-between rounded-2xl p-7 transition-transform duration-200 hover:-translate-y-1'
    >
      <a href={href} className='flex h-full flex-col justify-between'>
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
        <span className='mt-5 inline-flex items-center gap-1 text-sm font-medium text-[#0e52ff] transition-transform group-hover:translate-x-1'>
          了解详情
          <ArrowRight className='size-3.5' />
        </span>
      </a>
    </SpotlightCard>
  )
}

function ApiProducts({ groups }: { groups: { id: number; name: string }[] }) {
  const [active, setActive] = useState(() => String(groups[0]?.id ?? ''))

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
    <Tabs value={active} onValueChange={setActive} className='mt-10'>
      <TabsList className='h-auto flex-wrap bg-transparent px-1 max-md:bg-muted max-md:p-1'>
        {groups.map((g) => (
          <TabsTrigger
            key={g.id}
            value={String(g.id)}
            className='px-6 max-md:px-3.5'
          >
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
          {productQueries[i]?.isPending || productQueries[i]?.isLoading ? (
            <>
              {Array.from({ length: 4 }).map((_, j) => (
                <div
                  key={j}
                  className='rounded-2xl border border-[#e5e5e5] bg-white p-7'
                >
                  <Skeleton className='h-5 w-3/4' />
                  <Skeleton className='mt-3 h-4 w-full' />
                  <Skeleton className='mt-2 h-4 w-2/3' />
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
 * 接口未返回任何二级分组（未授权/失败）时回退内置静态数据。
 */
export function Products() {
  const firstQuery = useQuery({
    queryKey: ['web-pg-first'],
    queryFn: fetchProductGroupFirst,
    retry: false,
  })
  const firstGroups = firstQuery.data?.data?.list ?? []

  const secondQueries = useQueries({
    queries: firstGroups.map((g) => ({
      queryKey: ['web-pg-second', g.id],
      queryFn: () => fetchProductGroupSecond(g.id),
      retry: false,
    })),
  })
  const secondGroups = secondQueries.flatMap((q) => q.data?.data?.list ?? [])
  const hasApi = secondGroups.length > 0

  return (
    <section id='products' className='bg-[#f6f8fb] py-20'>
      <div className='mx-auto max-w-[1200px] px-4 sm:px-6'>
        <AnimatedContent distance={40} duration={0.7}>
          <SectionHead
            title='提供企业一站式产品与服务'
            desc='携手三大公有云，提供快速、稳定、安全的全方位需求服务，帮助企业获得高效的动能'
          />
        </AnimatedContent>

        {hasApi ? (
          <ApiProducts groups={secondGroups} />
        ) : (
          <Tabs defaultValue='hot' className='mt-10'>
            <TabsList className='h-auto flex-wrap bg-transparent px-1 max-md:bg-muted max-md:p-1'>
              {PRODUCT_TABS.map((t) => (
                <TabsTrigger
                  key={t.key}
                  value={t.key}
                  className='px-6 max-md:px-3.5'
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {PRODUCT_TABS.map((t) => (
              <TabsContent
                key={t.key}
                value={t.key}
                className='mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'
              >
                {t.products.map((p) => (
                  <ProductCard
                    key={p.title}
                    title={p.title}
                    desc={p.desc}
                    tag={p.tag}
                    href='/cart/goodsList.htm'
                  />
                ))}
              </TabsContent>
            ))}
          </Tabs>
        )}
      </div>
    </section>
  )
}
