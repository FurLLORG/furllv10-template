import { ArrowRight } from 'lucide-react'
import { FurLLLogo } from '@/assets/furll-logo'
import { useFurllHome } from './furll-home'
import { GradientASCII } from './reactbits/gradient-ascii'
import { useSiteLogo } from './use-site'

const DEFAULT_TITLE = '上云，不必东拼西凑。'
const DEFAULT_SUBTITLE =
  '携手三大公有云，弹性计算、物理服务器、边缘加速一站配齐。按需付费，分钟级交付。'

/**
 * 首屏 Hero（参考 reactbits.dev：ASCII 渐变背景 + 左下角标题与双按钮）。
 * 顶栏由 Nav 单独叠在上层，这里只负责背景与文案区。
 * Logo 与文案由 FurllHome 插件后台配置，未配置时回退站点 Logo 与内置默认文案。
 */
export function Hero() {
  const siteLogo = useSiteLogo()
  const { config } = useFurllHome()
  const logoUrl = config.heroLogo || siteLogo
  const title = config.heroTitle || DEFAULT_TITLE
  const subtitle = config.heroSubtitle || DEFAULT_SUBTITLE
  return (
    <section className='relative flex min-h-[calc(100dvh+6rem)] items-end overflow-hidden bg-[#050814] pt-24 pb-[14rem] text-white lg:pb-[15rem]'>
      {/* 背景：字符化渐变光形，鼠标划过会打散字符 */}
      <div className='absolute inset-0' aria-hidden='true'>
        <GradientASCII
          colors={['#0e52ff', '#f2f6ff', '#8fb6ff', '#38bdf8']}
          shape='horizon'
          characters=' =+xX0S8#@'
          cellSize={18}
          density={0.8}
          flow={0.5}
          speed={0.7}
        />
      </div>

      {/* 顶部轻压暗保证导航可读，底部压暗承托文案 */}
      <div
        className='pointer-events-none absolute inset-0'
        aria-hidden='true'
        style={{
          background:
            'linear-gradient(180deg, rgba(5,8,20,0.28) 0%, rgba(5,8,20,0.05) 14%, rgba(5,8,20,0) 30%, rgba(5,8,20,0.45) 68%, rgba(5,8,20,0.94) 100%)',
        }}
      />

      <div className='relative mx-auto w-full max-w-[1200px] px-4 sm:px-6'>
        <div className='max-w-[34rem] lg:max-w-[42rem]'>
          {/* 首屏 Logo：插件后台配置优先，未配置回退站点 Logo / 内置图标 */}
          <div className='mb-6 flex items-center gap-3'>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt='FurLL'
                draggable={false}
                className='h-14 w-auto sm:h-16'
              />
            ) : (
              <>
                <FurLLLogo className='size-14 sm:size-16' />
                <span className='text-2xl font-semibold tracking-tight'>
                  FurLL
                </span>
              </>
            )}
          </div>

          <h1 className='text-[32px] leading-[1.16] font-bold tracking-tight sm:text-[42px] lg:text-[52px]'>
            {title}
          </h1>

          <p className='mt-5 max-w-xl text-sm leading-[1.7] text-white/65 sm:text-base'>
            {subtitle}
          </p>

          <div className='mt-8 flex flex-wrap items-center gap-3'>
            <a
              href='/cart/goodsList.htm'
              className='group inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-medium text-[#0b1022] shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-colors hover:bg-white/90'
            >
              立即选购
              <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
            </a>
            <a
              href='/#solutions'
              className='inline-flex h-11 items-center rounded-xl bg-white/10 px-5 text-sm font-medium text-white ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/[0.16]'
            >
              了解解决方案
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
