import { WHY_ITEMS } from './data'
import { SectionHead } from './products'
import { AnimatedContent } from './reactbits/animated-content'
import { SpotlightCard } from './reactbits/spotlight-card'

/** 为什么选择我们：2×2 卡片，鼠标悬停时聚光跟随 */
export function WhyChoose() {
  return (
    <section className='bg-white py-20'>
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
              <div className='flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#f0f4ff] text-[#0e52ff] transition-colors group-hover:bg-[#0e52ff] group-hover:text-white'>
                <item.icon className='size-7' />
              </div>
            </SpotlightCard>
          ))}
        </AnimatedContent>
      </div>
    </section>
  )
}
