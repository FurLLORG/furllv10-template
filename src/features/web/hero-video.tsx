import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { FurLLLogo } from '@/assets/furll-logo'
import { DEFAULT_HERO_VIDEO, HERO_SLIDES, type HeroSlide } from './data'
import { useFurllHome } from './furll-home'
import { useSiteLogo } from './use-site'

const AUTOPLAY_MS = 7000

const prefersReducedMotion = () =>
  typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false

/**
 * 第二种首页首屏：视频背景 + 左侧场景轨道 + 轮播文案。
 *
 * 设计要点：
 * - 场景轨道是一整块玻璃面板里的列表，选中态用浅蓝底 + 品牌蓝文字，实心蓝只留给主按钮；
 * - 文案区在桌面端居中，场景轨道贴页面左边；
 * - 轮播在悬停/聚焦/暂停/减少动态时停止自动切换，视频可手动暂停；
 * - 页面圆点保留 40×40 命中区，底部 Logo 让位给内容。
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
  const [readyVideo, setReadyVideo] = useState('')
  const [paused, setPaused] = useState(prefersReducedMotion)
  const [interacting, setInteracting] = useState(false)
  const [reduced, setReduced] = useState(prefersReducedMotion)
  const videoRef = useRef<HTMLVideoElement>(null)

  // 系统开启“减少动态”时自动暂停，用户仍可手动恢复播放。
  // 渲染期跟随外部设置调整状态（React 官方模式），避免在 effect 里同步 setState 触发级联渲染
  const [reducedSynced, setReducedSynced] = useState(reduced)
  if (reducedSynced !== reduced) {
    setReducedSynced(reduced)
    if (reduced) setPaused(true)
  }

  // 轮播条目变化后防止越界
  const safeIndex = Math.min(index, slides.length - 1)
  const current = slides[safeIndex]
  const video = current?.video || DEFAULT_HERO_VIDEO
  const videoFailed = failedVideo === video
  const videoReady = readyVideo === video

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = () => setReduced(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    if (paused) el.pause()
    else void el.play().catch(() => {})
  }, [paused, video])

  useEffect(() => {
    if (reduced || paused || interacting || slides.length < 2) return
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      AUTOPLAY_MS
    )
    return () => clearInterval(timer)
  }, [reduced, paused, interacting, slides.length])

  return (
    <section className='relative isolate flex min-h-[100dvh] flex-col justify-center overflow-hidden bg-[#f6f8fb] pt-28 pb-12 sm:pt-32 lg:pt-36 lg:pb-16'>
      <style>{`
        @keyframes furll-hero-copy-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .furll-hero-copy-in {
          animation: furll-hero-copy-in 320ms ease-out both;
        }
        @media (prefers-reduced-motion: reduce) {
          .furll-hero-copy-in { animation: none !important; }
        }
      `}</style>

      {/* 背景视频与可读性遮罩：左侧留白保证文案对比度，右侧露出视频本身 */}
      <div className='absolute inset-0' aria-hidden='true'>
        {!videoFailed && (
          <video
            ref={videoRef}
            key={video}
            src={video}
            autoPlay={!paused}
            muted
            loop
            playsInline
            preload='auto'
            onCanPlay={() => setReadyVideo(video)}
            onError={() => setFailedVideo(video)}
            className={`h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
        {videoFailed && (
          <div className='absolute inset-0 bg-[radial-gradient(80%_120%_at_78%_18%,rgba(14,82,255,0.32),transparent_62%)]' />
        )}
        <div className='absolute inset-0 bg-[linear-gradient(90deg,rgba(246,248,251,0.98)_0%,rgba(246,248,251,0.93)_32%,rgba(240,245,253,0.6)_62%,rgba(228,239,255,0.18)_100%)]' />
        <div className='absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.42)_0%,rgba(255,255,255,0)_26%,rgba(246,248,251,0.5)_100%)]' />
      </div>

      <div
        className='relative w-full px-5 sm:px-8 lg:px-12 xl:px-16'
        onMouseEnter={() => setInteracting(true)}
        onMouseLeave={() => setInteracting(false)}
        onFocusCapture={() => setInteracting(true)}
        onBlurCapture={(event) => {
          const next = event.relatedTarget
          if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
            setInteracting(false)
          }
        }}
      >
        <div className='grid grid-cols-1 gap-8 lg:grid-cols-[212px_minmax(0,1fr)] lg:items-center lg:gap-12 xl:grid-cols-[212px_minmax(0,1fr)_212px] xl:gap-12'>
          {/* 场景轨道：一整块玻璃面板，选中态用浅蓝底，不与主按钮争蓝色 */}
          <nav aria-label='首屏场景' className='hidden w-full min-w-0 lg:block'>
            <div className='rounded-2xl border border-[#e5e5e5] bg-white/85 p-1.5 backdrop-blur-md'>
              <ul className='flex flex-col gap-0.5'>
                {slides.map((slide, i) => {
                  const active = i === safeIndex
                  return (
                    <li key={`${slide.label}-${i}`}>
                      <button
                        type='button'
                        onClick={() => setIndex(i)}
                        aria-current={active ? 'true' : undefined}
                        className={`group flex h-12 w-full items-center justify-between gap-2 rounded-xl px-3.5 text-left text-sm font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#0e52ff] focus-visible:outline-none focus-visible:ring-inset ${
                          active
                            ? 'bg-[#eef3ff] text-[#0e52ff]'
                            : 'text-[#475467] hover:bg-[#f6f8fb] hover:text-[#1a1a1a]'
                        }`}
                      >
                        <span className='truncate'>
                          {slide.label || slide.title}
                        </span>
                        <ArrowRight
                          className={`size-4 shrink-0 transition-opacity duration-200 ${
                            active
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-60'
                          }`}
                        />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </nav>

          <div
            key={safeIndex}
            className='furll-hero-copy-in mx-auto w-full max-w-[40rem] min-w-0'
          >
            <h1 className='text-[32px] leading-[1.18] font-bold tracking-tight text-[#1a1a1a] sm:text-[44px] lg:text-[52px] xl:text-[56px]'>
              {current?.title}
            </h1>
            <p className='mt-5 max-w-[34rem] text-base leading-[1.75] text-[#667085]'>
              {current?.subtitle}
            </p>

            <div className='mt-8 flex flex-wrap items-center gap-3'>
              <a
                href={current?.url || '/cart/goodsList.htm'}
                className='group inline-flex h-11 items-center gap-2 rounded-xl bg-[#0e52ff] px-5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#0b46d8] focus-visible:ring-2 focus-visible:ring-[#0e52ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f8fb] focus-visible:outline-none active:translate-y-px'
              >
                {current?.cta || '立即体验'}
                <ArrowRight className='size-4 transition-transform duration-150 group-hover:translate-x-0.5' />
              </a>
              <a
                href={current?.subUrl || '/#products'}
                className='inline-flex h-11 items-center rounded-xl border border-[#d0d5dd] bg-white px-5 text-sm font-medium text-[#1a1a1a] transition-colors duration-150 hover:border-[#0e52ff]/35 hover:text-[#0e52ff] focus-visible:ring-2 focus-visible:ring-[#0e52ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f8fb] focus-visible:outline-none active:translate-y-px'
              >
                {current?.subCta || '查看详情'}
              </a>
            </div>
          </div>

          {/* 右侧配平列：与左侧场景轨道等宽，保证中间内容在页面中居中 */}
          <div className='hidden xl:block' aria-hidden='true' />
        </div>

        {slides.length > 1 && (
          <div
            role='group'
            aria-label='首屏轮播'
            className='mt-8 flex items-center justify-center lg:mt-10'
          >
            {slides.map((slide, i) => (
              <button
                key={`dot-${slide.label}-${i}`}
                type='button'
                onClick={() => setIndex(i)}
                aria-label={`查看 ${slide.label || slide.title}`}
                aria-current={i === safeIndex ? 'true' : undefined}
                className='flex h-10 w-10 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-[#0e52ff] focus-visible:outline-none focus-visible:ring-inset'
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${
                    i === safeIndex
                      ? 'w-6 bg-[#0e52ff]'
                      : 'w-1.5 bg-[#7d8798] hover:bg-[#667085]'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 背景视频播放控制：自动播放必须提供暂停入口 */}
      {!videoFailed && (
        <button
          type='button'
          onClick={() => setPaused((value) => !value)}
          aria-label={paused ? '播放背景视频' : '暂停背景视频'}
          className='absolute right-4 bottom-24 flex h-11 w-11 items-center justify-center rounded-full border border-[#e5e5e5] bg-white/80 text-[#475467] backdrop-blur-sm transition-colors duration-150 hover:bg-white hover:text-[#1a1a1a] focus-visible:ring-2 focus-visible:ring-[#0e52ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f8fb] focus-visible:outline-none lg:right-8 lg:bottom-8'
        >
          {paused ? (
            <Play className='size-4' aria-hidden='true' />
          ) : (
            <Pause className='size-4' aria-hidden='true' />
          )}
        </button>
      )}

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
