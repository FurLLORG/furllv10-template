import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAnnouncement, fetchNews, type NewsItem } from '@/api'
import { ArrowRight } from 'lucide-react'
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
          className='group px-6 py-4 transition-colors hover:bg-[#fafbff]'
        >
          <a
            href={`/news_detail.htm?id=${item.id}`}
            className='flex items-center gap-3'
          >
            <span className='w-5 shrink-0 text-sm text-[#aab4c6]'>{i + 1}</span>
            <h3 className='flex-1 truncate text-base text-[#2c3e50] transition-colors group-hover:text-[#0e52ff]'>
              {item.title}
            </h3>
            <span className='shrink-0 text-sm text-[#7a8ba6]'>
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
    <section id='news' className='bg-[#f6f8fb] py-14 sm:py-20'>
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
                <div className='flex items-center gap-1 rounded-md bg-[#f0f3f8] p-1'>
                  {tabs.map((t) => (
                    <button
                      key={t.key}
                      type='button'
                      onClick={() => setTabKey(t.key)}
                      className={`rounded-md px-4 py-1.5 text-sm transition-colors ${
                        tabKey === t.key
                          ? 'bg-white font-medium text-[#0e52ff] shadow-sm'
                          : 'text-[#6b7688] hover:text-[#0e52ff]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <a
                  href='/source.htm'
                  className='inline-flex items-center gap-1 text-sm text-[#0e52ff] transition-colors hover:text-[#0080ff]'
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
