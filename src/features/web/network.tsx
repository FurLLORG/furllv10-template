import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NETWORK_STATS } from './data'
import { AnimatedContent } from './reactbits/animated-content'
import { CountUp } from './reactbits/count-up'
import { WebThreads } from './reactbits/web-threads'

// 光丝上下柔和淡出：不让花纹在区块边界被硬切，过渡到背景色更自然
const THREADS_FADE =
  'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.55) 16%, #000 38%, #000 74%, transparent 100%)'

/**
 * 全球网络：深色区块 + React Bits Web Threads 光丝背景 + CountUp 数字滚动。
 * 光丝横向铺满整个视口并压在文字下层，深色作为浅色主站的视觉点缀，与首屏 Hero 呼应。
 */
export function Network() {
  return (
    <section
      id='network'
      className='relative isolate z-10 -mt-10 overflow-hidden bg-[#081226] pt-20 pb-28 sm:-mt-14 sm:pb-36'
    >
      <div
        className='pointer-events-none absolute inset-0'
        aria-hidden='true'
        style={{
          backgroundImage:
            'radial-gradient(50% 50% at 50% 0%, rgba(14,82,255,0.3) 0%, transparent 70%)',
        }}
      />

      <div className='relative mx-auto max-w-[1200px] px-4 sm:px-6'>
        <AnimatedContent distance={40} duration={0.7} className='relative z-10'>
          <div className='text-center'>
            <h2 className='text-[28px] font-semibold tracking-tight text-white sm:text-[32px]'>
              畅享云端，连接未来
            </h2>
            <p className='mx-auto mt-3 max-w-[760px] text-base leading-relaxed text-white/60'>
              FurLL 携手三大公有云，无论用户身在何处，均能获得灵活流畅的体验
            </p>
          </div>
        </AnimatedContent>

        {/* 占位块只负责撑出光丝的纵向空间；光丝本身横向铺满视口、纵向略微外扩后淡出 */}
        <div className='relative z-0 mt-10 aspect-[16/10] min-h-[240px] w-full sm:aspect-[5/2]'>
          <div
            className='pointer-events-none absolute -top-16 -bottom-16 left-1/2 w-screen -translate-x-1/2'
            aria-hidden='true'
            style={{
              maskImage: THREADS_FADE,
              WebkitMaskImage: THREADS_FADE,
            }}
          >
            <WebThreads
              colors={['#06B6D4', '#0e52ff', '#7C3AED', '#FF9FFC']}
              coreColor='#5B7BFF'
              threadCount={6}
              speed={0.3}
              frequency={4.5}
              spread={0.15}
              taper={1.6}
              position={0.55}
              glow={0.034}
              thickness={1.1}
              brightness={0.78}
              depth={0.35}
              pulses={0.4}
              fade={0.32}
            />
          </div>
        </div>

        <div className='relative z-10 mx-auto mt-12 grid max-w-[900px] grid-cols-2 gap-8 lg:grid-cols-4'>
          {NETWORK_STATS.map((s) => (
            <div key={s.title} className='text-center'>
              <p className='text-3xl font-bold text-white sm:text-4xl'>
                <CountUp
                  to={s.value}
                  decimals={s.decimals ?? 0}
                  duration={1.8}
                  className='tabular-nums'
                />
                <span className='text-xl text-[#7aa7ff] sm:text-2xl'>
                  {s.suffix}
                </span>
              </p>
              <p className='mt-1.5 text-sm text-white/55'>{s.title}</p>
            </div>
          ))}
        </div>

        <div className='relative z-10 mt-12 text-center'>
          <a href='/cart/goodsList.htm'>
            <Button
              variant='outline'
              className='h-10 rounded-lg border-white/25 bg-white/5 px-8 text-white hover:bg-white hover:text-[#081226]'
            >
              了解更多
              <ArrowRight className='size-4' />
            </Button>
          </a>
        </div>
      </div>
    </section>
  )
}
