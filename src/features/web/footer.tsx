import { useQuery } from '@tanstack/react-query'
import { fetchCommon } from '@/api'
import { ArrowRight } from 'lucide-react'
import { FOOTER_STATS, FOOTER_TRUST } from './data'

/** 页脚：顶部数据条 + CTA、信任徽章、版权与备案信息（均取 /common 接口配置） */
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
  const icpItems = [
    common?.icp_info && { text: common.icp_info, href: common?.icp_info_link },
    common?.public_security_network_preparation && {
      text: common.public_security_network_preparation,
      href: common?.public_security_network_preparation_link,
    },
    common?.telecom_appreciation && {
      text: common.telecom_appreciation,
      href: '#',
    },
  ].filter(Boolean) as { text: string; href?: string }[]

  return (
    <footer className='overflow-hidden bg-[#0c1a36] text-[#8a96ab]'>
      {/* 顶部数据条 + CTA */}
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
        <a
          href='/cart/goodsList.htm'
          className='group inline-flex items-center gap-2 rounded-lg bg-[#0e52ff] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0a3fcc]'
        >
          全栈赋能，立即咨询
          <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
        </a>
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

      {/* 底部版权 + 备案 */}
      <div className='border-t border-white/10'>
        <div className='mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-6 text-sm sm:px-6 lg:flex-row lg:items-center'>
          <p className='flex flex-wrap items-center gap-3'>
            <span>
              {common?.copyright_info ||
                `版权所有 © ${new Date().getFullYear()} FurLL`}
            </span>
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
          </p>
          <p className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5f6d85]'>
            {icpItems.map((item) =>
              item.href ? (
                <a
                  key={item.text}
                  href={item.href}
                  target='_blank'
                  rel='noreferrer'
                  className='transition-colors hover:text-white'
                >
                  {item.text}
                </a>
              ) : (
                <span key={item.text}>{item.text}</span>
              )
            )}
          </p>
        </div>
      </div>
    </footer>
  )
}
