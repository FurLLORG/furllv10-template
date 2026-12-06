import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  buildLegacyShellConfig,
  legacyHostUrl,
  writeLegacyShellConfig,
} from '@/lib/legacy-shell'
import { cn } from '@/lib/utils'
import iframeStyles from './legacy-host-iframe.css?raw'

/**
 * 未适配模块的官方兼容渲染：iframe 真实跳转静态壳页 legacy-host.html?id=<hostId>。
 *
 * 壳页 URL 带真实 query，官方 productdetail.js 在 iframe 内自行拉取
 * /console/v1/host/:id/view 的 content 并 jQuery 注入渲染（官方 default 行为）；
 * 模块自带 cloudDetail.js/dcimDetail.js 也从 URL 读到产品 ID。iframe 独立
 * document 隔离官方全局脚本（Vue2/Element/rem/document.writeln），不污染 React 布局。
 *
 * 顶栏/侧边栏由 FurLLV10 React 布局提供，本组件只占主内容区（壳页已去掉官方
 * aside-menu/top-menu DOM，仅保留其脚本作为 Vue components 注册依赖）。
 *
 * 运行时配置（addons/system_version/theme_color/__LANG_CONFIG__）在跳转前写入
 * 同源 sessionStorage，由 legacy-host.html 读取。
 */
export function LegacyHost({ hostId }: { hostId: number }) {
  const url = useMemo(() => legacyHostUrl(hostId), [hostId])
  const iframeRef = useRef<HTMLIFrameElement>(null)
  // 官方 productdetail.php 的模板带 v-cloak，但官方样式里没有 [v-cloak]{display:none}，
  // Vue 在 window.onload 才 $mount：iframe 文档加载完成前会直接渲染出 {{lang.xxx}} /
  // {{hostData.product_name}} 原始插值与未解析的 el-* 标签。这里在 iframe load 之前
  // 保持不可见并显示占位加载态，load 事件触发时官方 Vue 已同步挂载完毕。
  const [loaded, setLoaded] = useState(false)

  useLayoutEffect(() => {
    setLoaded(false)
    writeLegacyShellConfig(buildLegacyShellConfig(hostId))
    iframeRef.current?.setAttribute('src', url)
  }, [hostId, url])

  function injectIframeStyles() {
    const doc = iframeRef.current?.contentDocument
    if (!doc?.head) return
    let style = doc.getElementById(
      'furll-legacy-host-style'
    ) as HTMLStyleElement | null
    if (!style) {
      style = doc.createElement('style')
      style.id = 'furll-legacy-host-style'
      doc.head.append(style)
    }
    style.textContent = iframeStyles
  }

  return (
    // 高度优先由 flex 容器分配（flex-1 + min-h-0）：ClientLayout 把产品详情页锁在视口高度内，
    // iframe 撑满主内容区剩余空间并只在 iframe 内部滚动，外层页面不再出现第二条滚动条。
    // style.height 仅作为非 flex 容器下的兜底（flex-basis 会覆盖它）。
    <div className='relative flex min-h-0 flex-1 flex-col'>
      {!loaded && (
        <div className='absolute inset-0 z-10 flex items-center justify-center'>
          <Loader2 className='h-6 w-6 animate-spin text-muted-foreground' />
        </div>
      )}
      <iframe
        ref={iframeRef}
        title='官方产品详情'
        className={cn(
          '-mx-4 block min-h-0 w-[calc(100%+2rem)] flex-1 border-0 bg-background md:mx-0 md:w-full',
          !loaded && 'invisible'
        )}
        style={{ height: 'calc(100svh - 4rem)' }}
        onLoad={() => {
          injectIframeStyles()
          setLoaded(true)
        }}
      />
    </div>
  )
}
