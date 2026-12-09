import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { FurLLLogo } from '@/assets/furll-logo'
import { DEFAULT_HERO_VIDEO, HERO_SLIDES, type HeroSlide } from './data'
import { useFurllHome } from './furll-home'
import { useSiteLogo } from './use-site'

const AUTOPLAY_MS = 7000

/**
 * 第二种首页首屏：视频背景 + 左侧竖排菜单 + 轮播文案。
 * 数据源为 FurllHome 插件 hero_videos；接口不可用或后台未配置时回退内置首屏数据。
 * 左侧菜单项与轮播条目一一对应，切换条目时同步切换视频与文案。
 */
export function HeroVideo() {
  const { config, isAvailable } = useFurllHome()
  const siteLogo = useSiteLogo()
  const logoUrl = config.heroLogo || siteLogo

  const slides = useMemo<HeroSlide[]>(() => {
    if (!isAvailable || config.heroVideos.length === 0) return HERO_SLIDES
    return config.heroVideos.map((item) => ({
      label: item.label,
      title: item.title,
      subtitle: item.subtitle,
      video: item.video || DEFAULT_HERO_VIDEO,
      cta: item.button_text,
      url: item.url,
      subCta: item.sub_button_text,
      subUrl: item.sub_url,
    }))
  }, [config.heroVideos, isAvailable])

  const [index, setIndex] = useState(0)
  const [failedVideo, setFailedVideo] = useState('')
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = () => setReduced(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    if (reduced || slides.length < 2) return
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      AUTOPLAY_MS
    )
    return () => clearInterval(timer)
  }, [reduced, slides.length])

  // 轮播条目变化后防止越界
  const safeIndex = Math.min(index, slides.length - 1)
  const current = slides[safeIndex]
  const video = current?.video || DEFAULT_HERO_VIDEO
  const videoFailed = failedVideo === video

  return (
    <section className='relative isolate flex min-h-[100dvh] flex-col justify-center overflow-hidden bg-[#f6f8fb] pt-28 pb-12 sm:pt-32 lg:pt-36 lg:pb-16'>
      {/* 背景视频与可读性遮罩：左侧留白保证文案对比度，右侧露出视频本身 */}
      <div className='absolute inset-0' aria-hidden='true'>
        {!videoFailed && (
          <video
            key={video}
            src={video}
            autoPlay
            muted
            loop
            playsInline
            preload='metadata'
            onError={() => setFailedVideo(video)}
            className='h-full w-full object-cover'
          />
        )}
        {videoFailed && (
          <div className='absolute inset-0 bg-[radial-gradient(80%_120%_at_78%_18%,rgba(14,82,255,0.32),transparent_62%)]' />
        )}
        <div className='absolute inset-0 bg-[linear-gradient(90deg,rgba(246,248,251,0.98)_0%,rgba(246,248,251,0.93)_32%,rgba(240,245,253,0.6)_62%,rgba(228,239,255,0.18)_100%)]' />
        <div className='absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.42)_0%,rgba(255,255,255,0)_26%,rgba(246,248,251,0.5)_100%)]' />
      </div>

      <div className='relative w-full px-4 sm:px-6'>
        <div className='grid grid-cols-1 gap-8 lg:grid-cols-[212px_minmax(0,1fr)] lg:items-center lg:gap-16 xl:grid-cols-[212px_minmax(0,1fr)_212px] xl:gap-12'>
          <nav aria-label='首屏栏目' className='hidden w-full min-w-0 lg:block'>
            <ul className='flex flex-col gap-3'>
              {slides.map((slide, i) => {
                const active = i === safeIndex
                return (
                  <li key={`${slide.label}-${i}`}>
                    <button
                      type='button'
                      onClick={() => setIndex(i)}
                      aria-current={active ? 'true' : undefined}
                      className={`group flex h-[54px] w-full items-center justify-between gap-2 rounded-xl border px-4 text-left text-sm font-medium transition-all duration-300 ${
                        active
                          ? 'border-[#0e52ff] bg-[#0e52ff] text-white'
                          : 'border-[#e5e5e5] bg-white text-[#1a1a1a] hover:border-[#0e52ff]/35 hover:text-[#0e52ff]'
                      }`}
                    >
                      <span className='truncate'>
                        {slide.label || slide.title}
                      </span>
                      <ArrowRight
                        className={`size-4 shrink-0 transition-all duration-300 ${
                          active
                            ? 'translate-x-0 opacity-100'
                            : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60'
                        }`}
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className='mx-auto w-full max-w-[44rem] min-w-0'>
            <h1 className='text-[32px] leading-[1.16] font-bold tracking-tight text-[#1a1a1a] sm:text-[44px] lg:text-[54px]'>
              {current?.title}
            </h1>
            <p className='mt-5 max-w-[36rem] text-sm leading-[1.8] text-[#717278] sm:text-base'>
              {current?.subtitle}
            </p>

            <div className='mt-8 flex flex-wrap items-center gap-3'>
              <a
                href={current?.url || '/cart/goodsList.htm'}
                className='group inline-flex h-11 items-center gap-2 rounded-xl bg-[#0e52ff] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0b46d8]'
              >
                {current?.cta || '立即体验'}
                <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
              </a>
              <a
                href={current?.subUrl || '/#products'}
                className='inline-flex h-11 items-center rounded-xl border border-[#e5e5e5] bg-white px-5 text-sm font-medium text-[#1a1a1a] transition-colors hover:border-[#0e52ff]/35 hover:text-[#0e52ff]'
              >
                {current?.subCta || '查看详情'}
              </a>
            </div>
          </div>

          {/* 右侧配平列：与左侧菜单等宽，保证中间内容在页面中居中 */}
          <div className='hidden xl:block' aria-hidden='true' />
        </div>

        {slides.length > 1 && (
          <div className='mt-10 flex items-center justify-center gap-2 lg:mt-14'>
            {slides.map((slide, i) => (
              <button
                key={`dot-${slide.label}-${i}`}
                type='button'
                onClick={() => setIndex(i)}
                aria-label={`切换到 ${slide.label || slide.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === safeIndex
                    ? 'w-8 bg-[#0e52ff]'
                    : 'w-2.5 bg-[#1a1a1a]/15 hover:bg-[#1a1a1a]/30'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* 首屏底部品牌 Logo：后台「首屏 Logo」优先，未配置回退站点 Logo */}
      <div className='pointer-events-none absolute inset-x-0 bottom-24 flex justify-center lg:bottom-8'>
        {logoUrl ? (
          <img
            src={logoUrl}
            alt='FurLL'
            draggable={false}
            className='h-9 w-auto sm:h-10'
          />
        ) : (
          <FurLLLogo className='size-9 sm:size-10' />
        )}
      </div>
    </section>
  )
}
