import { useMemo } from 'react'
import AccordionGallery from './accordion-gallery'
import { SOLUTION_TABS } from './data'
import { useFurllHome } from './furll-home'
import { AnimatedContent } from './reactbits/animated-content'

/**
 * 解决方案 + 合作伙伴 Logo 墙。
 * 桌面端用 React Bits AccordionGallery 手风琴，移动端/平板降级为静态卡片；
 * 合作伙伴 Logo 由 FurllHome 插件配置，无配置时整块隐藏。
 */
export function Solutions() {
  const { config } = useFurllHome()

  // 按 wall 分组为两行，无配置则整块隐藏（不回退内置静态图）
  const logoWalls = useMemo(() => {
    const walls: { name: string; img: string; url: string }[][] = [[], []]
    config.partners.forEach((p) => {
      const idx = Number(p.wall) === 2 ? 1 : 0
      walls[idx].push({ name: p.name, img: p.image, url: p.url })
    })
    return walls.filter((w) => w.length > 0)
  }, [config.partners])

  return (
    <section id='solutions' className='bg-[#fafafa] py-12 sm:py-20'>
      <div className='mx-auto max-w-[1200px] px-4 sm:px-6'>
        <AnimatedContent distance={40} duration={0.7}>
          <div className='flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-4'>
            <div className='flex flex-col gap-2.5 sm:gap-3'>
              <span className='text-sm font-medium text-[#0e52ff]'>
                客户案例
              </span>
              <h2 className='text-[22px] leading-snug font-semibold tracking-tight text-[#1a1a1a] sm:text-[36px] sm:leading-tight'>
                行业领先的解决方案，助力您的企业安全高效上云
              </h2>
            </div>
          </div>
        </AnimatedContent>

        {/* 桌面端：React Bits AccordionGallery 手风琴（lg+） */}
        <div className='mt-6 hidden sm:mt-10 lg:block'>
          <AccordionGallery
            items={SOLUTION_TABS.map((t) => ({
              image: t.image,
              label: t.name,
              alt: t.title,
              description: t.features,
            }))}
            defaultIndex={0}
            height={460}
            accentColor='#0e52ff'
            overlayColor='#0a1328'
            textColor='#ffffff'
            trigger='hover'
          />
        </div>

        {/* 移动端/平板：静态卡片，无图片无动画 */}
        <div className='mt-6 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 lg:hidden'>
          {SOLUTION_TABS.map((t) => (
            <div
              key={t.id}
              className='group rounded-2xl border border-[#e5e5e5] bg-white p-6 transition-colors hover:border-[#0e52ff]/40'
            >
              <div className='flex items-center gap-2.5'>
                <t.icon className='size-5 shrink-0 text-[#0e52ff]' />
                <h3 className='text-lg font-semibold text-[#1a1a1a]'>
                  {t.name}
                </h3>
              </div>
              <ul className='mt-4 space-y-2.5'>
                {t.features.map((f) => (
                  <li
                    key={f}
                    className='flex items-start gap-2 text-sm leading-relaxed text-[#717278]'
                  >
                    <span className='mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#0e52ff]' />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Partner logo wall（无插件配置时整块隐藏） */}
        {logoWalls.length > 0 && (
          <div className='mt-4 flex flex-col items-center pt-10'>
            <div className='flex w-full items-center gap-6'>
              <span className='hidden h-px flex-1 bg-[#e5e5e5] sm:block' />
              <div className='text-center text-lg font-medium text-[#1a1a1a]'>
                与全球伙伴携手，深入产业
                <a href='/#' className='text-[#0e52ff]'>
                  共创价值
                </a>
              </div>
              <span className='hidden h-px flex-1 bg-[#e5e5e5] sm:block' />
            </div>

            <div className='mt-10 w-full space-y-8'>
              {logoWalls.map((row, i) => {
                // 数量少时不做跑马灯，居中静态展示，避免稀疏难看
                if (row.length < 4) {
                  return (
                    <div
                      key={i}
                      className='flex flex-wrap items-center justify-center gap-8'
                    >
                      {row.map((logo) => (
                        <a
                          key={logo.name}
                          href={logo.url || '/#'}
                          className='flex h-16 w-40 items-center justify-center rounded-lg border border-[#e5e5e5] bg-white grayscale transition-all hover:border-[#0e52ff] hover:grayscale-0'
                        >
                          <img
                            src={logo.img}
                            alt={logo.name}
                            loading='lazy'
                            className='max-h-9 max-w-[7rem] object-contain'
                          />
                        </a>
                      ))}
                    </div>
                  )
                }
                // 跑马灯：按卡片数补足重复次数，保证滚动时左右始终铺满无空白
                // 卡片 w-40=160px + gap-8=32px，目标铺满宽度取 1600px（> 容器 1200px）
                const rowW = row.length * 192
                const copies = Math.max(2, Math.ceil(1600 / rowW))
                const group = Array.from({ length: copies }).flatMap(() => row)
                return (
                  <div key={i} className='relative overflow-hidden'>
                    <div className='flex w-max items-center gap-8 lg:w-full'>
                      <div
                        className='flex w-max items-center gap-8 pr-8'
                        style={{
                          animation: `nq-logo-marquee ${(30 + i * 5) * copies}s linear infinite`,
                        }}
                      >
                        {[...group, ...group].map((logo, j) => (
                          <a
                            key={`${logo.name}-${j}`}
                            href={logo.url || '/#'}
                            className='flex h-16 w-40 items-center justify-center rounded-lg border border-[#e5e5e5] bg-white grayscale transition-all hover:border-[#0e52ff] hover:grayscale-0'
                          >
                            <img
                              src={logo.img}
                              alt={logo.name}
                              loading='lazy'
                              className='max-h-9 max-w-[7rem] object-contain'
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
