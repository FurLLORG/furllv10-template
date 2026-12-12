import { MainLoading } from '@/features/auth/components/main-loading'
import { BannerCarousel } from './banner-carousel'
import { Footer } from './footer'
import { useFurllHome } from './furll-home'
import { Hero } from './hero'
import { HeroVideo } from './hero-video'
import { MobileBottomNav, Nav } from './nav'
import { Network } from './network'
import { NewsSection } from './news'
import { Products } from './products'
import { Solutions } from './solutions'
import { WhyChoose } from './why-choose'

// 合作伙伴 Logo 跑马灯关键帧（solutions.tsx 内引用）
const MARQUEE_KEYFRAMES = `
@keyframes nq-logo-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) {
  .nq-logo-marquee { animation: none !important; }
}
`

export function WebIndexPage() {
  const { config, isReady } = useFurllHome()

  // 首页配置（FurllHome 插件）未获取完成前，显示与登录页一致的加载动画
  if (!isReady) {
    return <MainLoading text='正在加载首页配置…' />
  }

  // 首页样式由插件后台 home_style 决定：1 经典首屏（Lead + 轮播图），其余按视频 Hero
  const useVideoHero = config.homeStyle !== '1'

  return (
    <div className='flex min-h-svh flex-col bg-background font-sans text-foreground antialiased'>
      <style>{MARQUEE_KEYFRAMES}</style>
      <Nav />
      <main className='flex-1'>
        {useVideoHero ? (
          <HeroVideo />
        ) : (
          <>
            <Hero />
            <BannerCarousel />
          </>
        )}
        <Products />
        <Solutions />
        <WhyChoose />
        <Network />
        <NewsSection />
      </main>
      <Footer />
      <MobileBottomNav />
      {/* 移动端底部固定导航的避让由 index.html 备案条的底部内边距承担，
          避免这里再留一段白色空白夹在页脚与备案条之间 */}
    </div>
  )
}
