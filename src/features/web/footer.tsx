import { useQuery } from '@tanstack/react-query'
import { fetchCommon } from '@/api'
import { FOOTER_STATS, FOOTER_TRUST } from './data'

/** 页脚：顶部数据条 + 信任徽章 + 政策链接（版权与备案信息见 index.html 静态块） */
export function Footer() {
  const commonQuery = useQuery({
    queryKey: ['client-common'],
    queryFn: fetchCommon,
    retry: false,
  })
  const common = commonQuery.data?.data
  const beianItems = [
    { label: '隐私政策', href: common?.terms_privacy_url },
    { label: '用户服务协议', href: common?.terms_service_url },
  ]

  return (
    <footer className='overflow-hidden bg-[#0c1a36] text-[#8a96ab]'>
      {/* 顶部数据条 */}
      <div className='mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 border-b border-white/10 px-4 py-10 sm:px-6 lg:flex-row lg:items-center'>
        <div className='flex flex-wrap items-center gap-x-8 gap-y-4'>
          {FOOTER_STATS.map((s) => (
            <p key={s.label} className='flex items-baseline gap-2'>
              <span className='font-mono text-4xl leading-none font-bold text-[#5b8cff]'>
                {s.data}
                <span className='text-2xl'>{s.suffix}</span>
              </span>
              <span className='text-base text-white'>{s.label}</span>
            </p>
          ))}
        </div>
      </div>

      {/* 信任徽章 */}
      <div className='mx-auto max-w-[1200px] border-t border-white/10 px-4 py-8 sm:px-6'>
        <div className='grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5'>
          {FOOTER_TRUST.map((t) => (
            <div key={t.label} className='flex items-center gap-2.5'>
              <t.icon className='size-5 shrink-0 text-[#5b8cff]' />
              <span className='text-xs leading-snug'>{t.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 政策链接：版权与备案信息由 index.html 的静态块渲染，
          保证备案审查程序 curl 页面源码即可取到，不依赖 JS */}
      <div className='border-t border-white/10'>
        <div className='mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm sm:px-6'>
          {beianItems.map(
            (b) =>
              b.href && (
                <a
                  key={b.label}
                  href={b.href}
                  target='_blank'
                  rel='noreferrer'
                  className='transition-colors hover:text-white'
                >
                  {b.label}
                </a>
              )
          )}
        </div>
      </div>
    </footer>
  )
}
