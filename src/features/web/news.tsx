import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAnnouncement, fetchNews, type NewsItem } from '@/api'
import { ArrowRight } from 'lucide-react'
import { RubberSegment } from '@/components/ui/rubber-segment'
import { Skeleton } from '@/components/ui/skeleton'
import { SAMPLE_NEWS } from './data'
import { AnimatedContent } from './reactbits/animated-content'

function formatDate(ts: number) {
  const d = new Date(ts * 1000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function NewsListBody({
  list,
  loading,
}: {
  list: NewsItem[]
  loading: boolean
}) {
  if (loading) {
    return (
      <ul className='divide-y divide-[#f0f0f0]'>
        {Array.from({ length: 5 }).map((_, i) => (
          <li
            key={i}
            className='flex items-center justify-between gap-4 px-6 py-4'
          >
            <div className='flex flex-1 items-center gap-3'>
              <Skeleton className='h-4 w-4 shrink-0 rounded-sm' />
              <Skeleton className='h-4 flex-1' />
            </div>
            <Skeleton className='h-4 w-20' />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <ul className='divide-y divide-[#f0f0f0]'>
      {list.map((item, i) => (
        <li
          key={item.id}
          className='group transition-colors hover:bg-[#fafbff]'
        >
          <a
            href={`/news_detail.htm?id=${item.id}`}
            className='flex items-start gap-3 px-5 py-4 sm:items-center sm:px-6'
          >
            {/* 序号纯装饰：移动端让位给标题宽度 */}
            <span
              aria-hidden='true'
              className='hidden w-5 shrink-0 text-sm text-[#98a2b3] tabular-nums sm:block'
            >
              {i + 1}
            </span>
            <div className='min-w-0 flex-1'>
              <h3 className='line-clamp-1 text-[15px] leading-snug text-[#2c3e50] transition-colors group-hover:text-[#0e52ff] sm:text-base'>
                {item.title}
              </h3>
              {/* 移动端把日期换到标题下方：标题独占整行，日期不必挤在同一行 */}
              <span className='mt-1 block text-xs text-[#667085] tabular-nums sm:hidden'>
                {formatDate(item.create_time)}
              </span>
            </div>
            <span className='hidden shrink-0 text-sm text-[#667085] tabular-nums sm:block'>
              {formatDate(item.create_time)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/**
 * 资讯公告。
 * 公告走独立接口 /announcement，新闻走 /news，内容天然不同；接口无数据时回退内置示例。
 */
export function NewsSection() {
  const announceQuery = useQuery({
    queryKey: ['web-home-announce'],
    queryFn: () => fetchAnnouncement({ page: 1, limit: 5 }),
    retry: false,
    staleTime: Infinity,
  })
  const newsQuery = useQuery({
    queryKey: ['web-home-news'],
    queryFn: () => fetchNews({ page: 1, limit: 5 }),
    retry: false,
    staleTime: Infinity,
  })

  const tabs = [
    {
      key: 'announce' as const,
      label: '公告',
      list: announceQuery.data?.data?.list?.length
        ? announceQuery.data.data.list
        : SAMPLE_NEWS,
    },
    {
      key: 'news' as const,
      label: '新闻资讯',
      list: newsQuery.data?.data?.list?.length
        ? newsQuery.data.data.list
        : SAMPLE_NEWS,
    },
  ]

  const [tabKey, setTabKey] = useState<'announce' | 'news'>('announce')
  const active = tabs.find((t) => t.key === tabKey) ?? tabs[0]
  const loading = announceQuery.isLoading || newsQuery.isLoading

  return (
    <section
      id='news'
      className='relative z-10 -mt-10 scroll-mt-10 rounded-t-[28px] bg-[#f6f8fb] pt-14 pb-14 shadow-[0_-18px_44px_-18px_rgba(2,6,20,0.62)] sm:-mt-14 sm:scroll-mt-5 sm:rounded-t-[40px] sm:pt-20 sm:pb-20'
    >
      {/* 上接缝：与 WhyChoose 下接缝同一套写法，白色区块圆角压在深色区块上再收一道窄光 */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -top-10 h-10 bg-[radial-gradient(55%_100%_at_50%_100%,rgba(30,90,255,0.28),rgba(30,90,255,0)_72%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -top-4 h-4 bg-[radial-gradient(50%_100%_at_50%_100%,rgba(130,178,255,0.18),rgba(130,178,255,0)_75%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-[#9db8ff]/70 to-transparent shadow-[0_0_8px_rgba(120,170,255,0.45)]'
      />
      <div className='mx-auto max-w-[1200px] px-4 sm:px-6'>
        <AnimatedContent distance={40} duration={0.7}>
          <div className='grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr] lg:gap-8'>
            <div className='relative h-[280px] overflow-hidden rounded-2xl sm:h-[340px] lg:h-[402px]'>
              <img
                src='/images/home/banners/banner-1.png'
                alt='资讯公告'
                className='absolute inset-0 h-full w-full object-cover object-right'
                loading='lazy'
              />
              <div className='absolute inset-0 bg-gradient-to-t from-black/45 to-black/10' />
              <div className='absolute top-8 left-[5.5%] w-[89%] rounded-xl bg-white/92 p-4 backdrop-blur sm:top-10 sm:w-[88.5%] sm:p-5'>
                <p className='text-base leading-relaxed font-medium text-[#2c3e50] sm:text-lg'>
                  【FurLL】资讯公告、产品发布，汇聚前沿的云计算技术
                </p>
              </div>
            </div>

            <div className='overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_rgba(64,66,67,0.16)]'>
              <div className='flex items-center justify-between border-b border-[#f0f0f0] px-6 py-4'>
                <RubberSegment
                  items={tabs.map((t) => ({ value: t.key, label: t.label }))}
                  value={tabKey}
                  onChange={(next) => setTabKey(next as 'announce' | 'news')}
                  size='md'
                  aria-label='资讯类型'
                />
                <a
                  href='/source.htm'
                  className='-my-2 inline-flex h-9 items-center gap-1 text-sm text-[#0e52ff] transition-colors hover:text-[#0080ff]'
                >
                  更多
                  <ArrowRight className='size-3.5' />
                </a>
              </div>
              <NewsListBody list={active.list} loading={loading} />
            </div>
          </div>
        </AnimatedContent>
      </div>
    </section>
  )
}
