import { WHY_ITEMS } from './data'
import { SectionHead } from './products'
import { AnimatedContent } from './reactbits/animated-content'
import { SpotlightCard } from './reactbits/spotlight-card'

/** 为什么选择我们：2×2 卡片，鼠标悬停时聚光跟随 */
export function WhyChoose() {
  return (
    <section className='relative z-20 rounded-b-[28px] bg-white pt-20 pb-24 shadow-[0_18px_44px_-18px_rgba(2,6,20,0.62)] sm:rounded-b-[40px] sm:pb-32'>
      {/* 下接缝：白色区块圆角 + 下投影压在深色区块上，收口处只留一道窄光 */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -bottom-10 h-10 bg-[radial-gradient(55%_100%_at_50%_0%,rgba(30,90,255,0.28),rgba(30,90,255,0)_72%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -bottom-4 h-4 bg-[radial-gradient(50%_100%_at_50%_0%,rgba(130,178,255,0.18),rgba(130,178,255,0)_75%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-[#9db8ff]/70 to-transparent shadow-[0_0_8px_rgba(120,170,255,0.45)]'
      />
      <div className='mx-auto max-w-[1200px] px-4 sm:px-6'>
        <AnimatedContent distance={40} duration={0.7}>
          <SectionHead
            title='为什么选择我们'
            desc='提供极致体验的企业上云服务，拥有安全有效的解决方案，为您云上旅程保驾护航'
          />
        </AnimatedContent>

        <AnimatedContent
          distance={50}
          duration={0.7}
          stagger={0.1}
          className='mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2'
        >
          {WHY_ITEMS.map((item) => (
            <SpotlightCard
              key={item.title}
              spotlightColor='#0e52ff'
              intensity={0.2}
              spotlightSize={320}
              className='group flex items-start justify-between gap-6 rounded-2xl p-8'
            >
              <div className='min-w-0'>
                <h3 className='text-lg font-medium text-[#040613] transition-colors group-hover:text-[#0e52ff]'>
                  {item.title}
                </h3>
                <p className='mt-2 text-sm leading-relaxed text-[#717278]'>
                  {item.desc}
                </p>
                <div className='mt-4 flex flex-wrap gap-2'>
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className='rounded-md bg-[#f0f4ff] px-3 py-1 text-xs text-[#0e52ff]'
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className='flex size-14 shrink-0 items-center justify-center text-[#0e52ff]'>
                <item.icon className='size-7' />
              </div>
            </SpotlightCard>
          ))}
        </AnimatedContent>
      </div>
    </section>
  )
}
