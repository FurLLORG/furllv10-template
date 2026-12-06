import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NETWORK_STATS } from './data'
import { AnimatedContent } from './reactbits/animated-content'
import { CountUp } from './reactbits/count-up'
import Strands from './strands'

/**
 * 全球网络：深色区块 + React Bits Strands 流线背景 + CountUp 数字滚动。
 * 深色作为浅色主站的视觉点缀，与首屏 Hero 呼应。
 */
export function Network() {
  return (
    <section
      id='network'
      className='relative overflow-hidden bg-[#081226] py-20'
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
        <AnimatedContent distance={40} duration={0.7}>
          <div className='text-center'>
            <h2 className='text-[28px] font-semibold tracking-tight text-white sm:text-[32px]'>
              畅享云端，连接未来
            </h2>
            <p className='mx-auto mt-3 max-w-[760px] text-base leading-relaxed text-white/60'>
              FurLL 携手三大公有云，无论用户身在何处，均能获得灵活流畅的体验
            </p>
          </div>
        </AnimatedContent>

        <div className='relative mt-10 aspect-[16/10] min-h-[240px] w-full sm:aspect-[5/2]'>
          <Strands
            colors={['#0e52ff', '#7C3AED', '#06B6D4', '#e05252']}
            count={5}
            speed={0.45}
            amplitude={1.1}
            waviness={1.1}
            thickness={0.7}
            glow={2.6}
            taper={2.5}
            spread={1}
            intensity={0.85}
            saturation={1.5}
            opacity={1}
            scale={1.4}
          />
          <div className='pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#081226] to-transparent' />
          <div className='pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#081226] to-transparent' />
        </div>

        <div className='mx-auto mt-12 grid max-w-[900px] grid-cols-2 gap-8 lg:grid-cols-4'>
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

        <div className='mt-12 text-center'>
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
