import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BANNERS } from './data'
import { useFurllHome } from './furll-home'

const AUTOPLAY_MS = 5000

/**
 * 精选活动轮播。
 * 数据源为 FurllHome 插件 banners；接口失败时只显示第一张内置轮播图，
 * 成功但后台未配置时回退全部内置轮播图。
 */
export function BannerCarousel() {
  const [index, setIndex] = useState(0)
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  const { config, isAvailable } = useFurllHome()

  const banners = useMemo(() => {
    if (!isAvailable) return BANNERS.slice(0, 1)
    if (config.banners.length > 0) {
      return config.banners.map((b) => ({
        img: b.image,
        title: b.title,
        desc: b.description,
        cta: b.button_text,
        label: b.label,
        url: b.url,
      }))
    }
    return BANNERS
  }, [config.banners, isAvailable])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = () => setReduced(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    if (reduced || banners.length < 2) return
    const t = setInterval(
      () => setIndex((i) => (i + 1) % banners.length),
      AUTOPLAY_MS
    )
    return () => clearInterval(t)
  }, [reduced, banners.length])

  // 轮播数量变化后防止越界
  const current = banners[Math.min(index, banners.length - 1)]

  if (banners.length === 0) return null

  return (
    <section className='relative z-10 -mt-10 rounded-t-[28px] bg-white pt-12 pb-6 shadow-[0_-18px_44px_-18px_rgba(2,6,20,0.62)] sm:-mt-14 sm:rounded-t-[40px] sm:pt-16'>
      {/* 接缝光：收敛成一道低亮度窄光，首屏折叠线以下才露出 */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -top-10 h-10 bg-[radial-gradient(55%_100%_at_50%_100%,rgba(30,90,255,0.22),rgba(30,90,255,0)_72%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -top-4 h-4 bg-[radial-gradient(50%_100%_at_50%_100%,rgba(130,178,255,0.16),rgba(130,178,255,0)_75%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-[#9db8ff]/70 to-transparent shadow-[0_0_8px_rgba(120,170,255,0.45)]'
      />
      <div className='mx-auto max-w-[1200px] px-4 sm:px-6'>
        <div className='flex items-end justify-between gap-4'>
          <div>
            <span className='text-sm font-medium text-[#0e52ff]'>精选活动</span>
            <h2 className='mt-2 text-[22px] leading-snug font-semibold tracking-tight text-[#1a1a1a] sm:text-[28px]'>
              限时优惠与新品方案
            </h2>
          </div>
        </div>

        <div className='relative mt-6 overflow-hidden rounded-2xl bg-[#0c1a36] shadow-[0_2px_10px_rgba(64,66,67,0.16)]'>
          <div className='relative h-[300px] w-full sm:h-[380px] lg:h-[440px]'>
            {banners.map((b, i) => (
              <div
                key={`${b.label}-${i}`}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  i === index ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <img
                  src={b.img}
                  alt={b.title}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  className='h-full w-full object-cover object-right'
                />
                <div className='absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent' />
              </div>
            ))}

            {current && (
              <div className='absolute top-1/2 left-6 max-w-[560px] -translate-y-1/2 text-white sm:left-10 md:left-14'>
                <h3 className='text-2xl font-bold tracking-tight sm:text-3xl md:text-[36px] md:leading-tight'>
                  {current.title}
                </h3>
                <p className='mt-3 text-sm leading-relaxed text-white/80 sm:text-base'>
                  {current.desc}
                </p>
                {current.url ? (
                  <a href={current.url}>
                    <Button className='mt-5 h-10 rounded-lg bg-white px-5 text-sm font-medium text-[#1a1a1a] transition-transform hover:scale-[1.02] hover:bg-white/90'>
                      {current.cta}
                      <ArrowRight className='size-4' />
                    </Button>
                  </a>
                ) : (
                  <a href='/cart/goodsList.htm'>
                    <Button className='mt-5 h-10 rounded-lg bg-white px-5 text-sm font-medium text-[#1a1a1a] transition-transform hover:scale-[1.02] hover:bg-white/90'>
                      {current.cta}
                      <ArrowRight className='size-4' />
                    </Button>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* 底部进度指示：当前项铺满进度条，其余为静态细条 */}
          {banners.length > 1 && (
            <div className='absolute inset-x-6 bottom-4 flex gap-2 sm:inset-x-10'>
              {banners.map((b, i) => (
                <button
                  key={`${b.label}-${i}`}
                  type='button'
                  onClick={() => setIndex(i)}
                  aria-label={`切换到 ${b.label}`}
                  className='group flex-1 text-left'
                >
                  <span
                    className={`block truncate text-xs transition-colors ${
                      i === index
                        ? 'font-medium text-white'
                        : 'text-white/50 group-hover:text-white/80'
                    }`}
                  >
                    {b.label}
                  </span>
                  <span className='mt-1.5 block h-[3px] w-full overflow-hidden rounded-full bg-white/25'>
                    <span
                      className='block h-full rounded-full bg-white'
                      style={
                        i === index
                          ? {
                              animation: reduced
                                ? undefined
                                : `banner-progress ${AUTOPLAY_MS}ms linear forwards`,
                            }
                          : { width: 0 }
                      }
                    />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes banner-progress { from { width: 0; } to { width: 100%; } }
      `}</style>
    </section>
  )
}
