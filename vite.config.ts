/// <reference types="vitest/config" />
import path from 'path'
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { playwright } from '@vitest/browser-playwright'
import fs from 'node:fs/promises'
import http from 'node:http'
import https from 'node:https'

// /cart 整段被代理到系统，直连这些 SPA 页面会拿到远程官方 PHP 页面从而完全绕过 React；
// 开发环境必须由 Vite index.html 承载（对应 deploy.mjs 的 CART_PAGES）。
// 注意 goods_iframe.htm 不在名单内：它是 React 壳 iframe 内嵌的官方页面，必须继续走代理。
const SPA_CART_PAGES = new Set([
  '/cart/goodsList.htm',
  '/cart/goods.htm',
  '/cart/shoppingCar.htm',
  '/cart/settlement.htm',
])

// dev 兼容：经由 proxy 拉到远程 php 壳（ViewCartController/ViewClientController 输出）引用的
// 是构建产物 /web/FurLLV10/assets/index.js|css（见 scripts/shells/）。dev 无该产物，且 /web
// 不在 proxy 也不在 publicDir → 直接访问 proxied 页面时 404/拿到 index.html 当模块加载失败。
// 这里把入口 js 换成 vite dev 入口 shim（/@vite/client + /src/main.tsx），css 置空，
// 让直接访问壳 URL（如 /cart/goods.htm）也能加载当前 dev React 应用。
function devShellAssets(): Plugin {
  return {
    name: 'furll-dev-shell-assets',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0]

        // /cart 被开发代理转发到系统时，直接访问购物车页会拿到远程官方 PHP，
        // 从而完全绕过 React。开发环境中这些 SPA 页始终由 Vite index.html 承载；
        // 官方 default 内容只能出现在页面内部的 legacy iframe。
        if (
          req.method === 'GET' &&
          (SPA_CART_PAGES.has(url) || url === '/productdetail.htm')
        ) {
          const indexPath = path.resolve(__dirname, 'index.html')
          const html = await fs.readFile(indexPath, 'utf-8')
          const transformedHtml = await server.transformIndexHtml(
            req.url ?? '/',
            html
          )
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(transformedHtml)
          return
        }

        if (url === '/web/FurLLV10/assets/index.js') {
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
          res.setHeader('Cache-Control', 'no-cache')
          // @vitejs/plugin-react 的 preamble（index.html 注入的同款）：JSX transform 校验
          // window.$RefreshReg$，静态 import 会被提升先执行，故 main.tsx 必须动态 import 在设全局之后
          res.end(
            "import { injectIntoGlobalHook } from '/@react-refresh';\n" +
              'injectIntoGlobalHook(window);\n' +
              'window.$RefreshReg$ = () => {};\n' +
              'window.$RefreshSig$ = () => (type) => type;\n' +
              "await import('/src/main.tsx');\n"
          )
          return
        }
        if (url === '/web/FurLLV10/assets/index.css') {
          // dev 样式由 main.tsx 的 CSS import（tailwind 插件以 JS 注入）提供，无需单独 css
          res.setHeader('Content-Type', 'text/css; charset=utf-8')
          res.setHeader('Cache-Control', 'no-cache')
          res.end('')
          return
        }
        next()
      })
    },
  }
}

// 代理连接池：复用指向 VITE_API_PROXY_TARGET 的 TCP/TLS 连接，
// 避免每个 API 请求重新握手（本地 dev 到远程测试站时收益明显）
function createProxyAgent(target: string) {
  const options = { keepAlive: true, maxSockets: 32 }
  return target.startsWith('https://')
    ? new https.Agent(options)
    : new http.Agent(options)
}

// ---------- 版权与备案信息（静态写入 index.html） ----------
// release.sh 在打包前交互收集 VITE_FILING_*，构建时展开成 HTML 直接写进 index.html，
// 不走 JS：备案审查程序 curl 页面源码即可读到，留空的字段整项不渲染。
// 备案图标取自 meidecloud.com，已下载并按用途重命名到 src/assets-public/images/filing/
// （deploy.mjs 会复制到站点 /images/filing/）
const FILING_ICONS = {
  telecom:
    '<img src="/images/filing/idc-isp.png" alt="" width="18" height="18" decoding="async">',
  police:
    '<img src="/images/filing/icp.png" alt="" width="18" height="18" decoding="async">',
}

const FILING_CSS = `#furll-filing{background:#0c1a36;color:#8a96ab;font-family:system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;font-size:13px;line-height:1.6;}
#furll-filing .copyright{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 20px;max-width:1200px;margin:0 auto;padding:16px 20px calc(16px + env(safe-area-inset-bottom));}
#furll-filing .filingInformation{display:flex;align-items:center;gap:6px;min-width:0;}
#furll-filing .filingInformationicon{display:inline-flex;flex:0 0 18px;width:18px;height:18px;color:#5b8cff;}
#furll-filing .filingInformationicon svg,#furll-filing .filingInformationicon img{display:block;width:100%;height:100%;object-fit:contain;}
#furll-filing a{color:inherit;text-decoration:none;transition:color .2s;}
#furll-filing a:hover{color:#fff;}
@media (max-width:640px){#furll-filing{font-size:12px;}#furll-filing .copyright{gap:4px 10px;padding:12px 14px calc(12px + env(safe-area-inset-bottom));}#furll-filing .filingInformation{max-width:100%;}#furll-filing .filingInformationtitle{overflow-wrap:break-word;text-wrap:balance;}}
/* 首页页脚态：让开底部固定的移动端导航条（h-16），避免备案行被遮住 */
@media (max-width:1023px){#root:has(main)~#furll-filing .copyright{padding-bottom:calc(80px + env(safe-area-inset-bottom));}}
@supports selector(:has(*)){
  /* 加载态：不铺自己的背景，直接落在加载页表面上，只有次级文字层级 */
  #furll-filing{position:fixed;left:0;right:0;bottom:0;z-index:10000;background:transparent;color:#717278;}
  #furll-filing .filingInformationicon{color:#8a92a1;}
  #furll-filing a:hover{color:#0e52ff;}
  /* 首页渲染完成后回到页脚，恢复深色底与页脚同一套配色 */
  #root:has(main)~#furll-filing{position:static;z-index:auto;background:#0c1a36;color:#8a96ab;}
  #root:has(main)~#furll-filing .filingInformationicon{color:#5b8cff;}
  #root:has(main)~#furll-filing a:hover{color:#fff;}
}`

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/** 生成 index.html 里的 static 版权/备案块；没有任何填写项时返回空字符串 */
function buildFilingMarkup(env: Record<string, string>): string {
  const read = (key: string) => (env[key] ?? '').trim()
  const copyright = read('VITE_FILING_COPYRIGHT')
  const entries = [
    {
      text: read('VITE_FILING_TELECOM'),
      href: read('VITE_FILING_TELECOM_LINK'),
      icon: FILING_ICONS.telecom,
    },
    {
      text: read('VITE_FILING_ICP'),
      href: read('VITE_FILING_ICP_LINK'),
      // 网站备案号不带图标
      icon: '',
    },
    {
      text: read('VITE_FILING_POLICE'),
      href: read('VITE_FILING_POLICE_LINK'),
      icon: FILING_ICONS.police,
    },
  ].filter((item) => item.text)

  if (!copyright && entries.length === 0) return ''

  const copyrightItem = copyright
    ? `<div class="filingInformation"><div class="filingInformationtitle"><span>${escapeHtml(copyright)}</span></div></div>`
    : ''
  const items = entries
    .map((entry) => {
      // 链接格式与备案平台给出的通用代码一致：href + target="_blank"，不加 rel
      const title = entry.href
        ? `<a href="${escapeHtml(entry.href)}" target="_blank">${escapeHtml(entry.text)}</a>`
        : `<span>${escapeHtml(entry.text)}</span>`
      const icon = entry.icon
        ? `<div class="filingInformationicon">${entry.icon}</div>`
        : ''
      return `<div class="filingInformation">${icon}<div class="filingInformationtitle">${title}</div></div>`
    })
    .join('')

  return `<style>${FILING_CSS}</style>\n    <div id="furll-filing" aria-label="版权与备案信息"><div class="copyright">${copyrightItem}${items}</div></div>\n    `
}

/** 把 <!--FURLL_FILING--> 占位替换为静态版权/备案块（dev 与 build 同时生效） */
function staticFiling(env: Record<string, string>): Plugin {
  return {
    name: 'furll-static-filing',
    transformIndexHtml(html) {
      return html.replace('<!--FURLL_FILING-->', buildFilingMarkup(env))
    },
  }
}

// 开发环境占位备案号：号码全为 0，仅用于本地预览版式；
// 生产构建不填就整块不显示，不会带出占位内容。
const DEV_FILING_DEFAULTS: Record<string, string> = {
  VITE_FILING_COPYRIGHT:
    'Copyright © 2021-2026 All Rights Reserved.0000000000 版权所有',
  VITE_FILING_TELECOM: 'IDC/ISP证号 B0-00000000',
  VITE_FILING_TELECOM_LINK: 'https://tsm.miit.gov.cn/',
  VITE_FILING_ICP: '网站备案号 京ICP备00000000号-0',
  VITE_FILING_ICP_LINK: 'https://beian.miit.gov.cn/',
  VITE_FILING_POLICE: '京公网安备00000000000000号',
  VITE_FILING_POLICE_LINK: 'https://beian.mps.gov.cn/',
}

/** dev 模式补齐未填写的备案项；build 模式保持原样（留空即不显示） */
function withDevFilingDefaults(
  env: Record<string, string>,
  isDev: boolean
): Record<string, string> {
  if (!isDev) return env
  const merged = { ...env }
  for (const [key, value] of Object.entries(DEV_FILING_DEFAULTS)) {
    if (!(merged[key] ?? '').trim()) merged[key] = value
  }
  return merged
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isDev = mode === 'development'
  // 开发代理目标从环境变量读取（.env.local 配置，不提交仓库）
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_API_PROXY_TARGET

  const proxyOptions: ProxyOptions | undefined = proxyTarget
    ? {
        target: proxyTarget,
        changeOrigin: true,
        configure: (_proxy, options) => {
          options.agent = createProxyAgent(proxyTarget)
        },
      }
    : undefined

  return {
    plugins: [
      react(),
      tailwindcss(),
      devShellAssets(),
      staticFiling(withDevFilingDefaults(env, isDev)),
    ],
    // 源码静态资源目录（dev 模式服务 /images /favicon.ico /mock-sw.js）：
    // favicon.ico 服务器已有、mock-sw.js 仅本地调试，均不打包进产物；
    // images/ 由 deploy.mjs 显式复制（官网运行时 /images/ 引用）
    publicDir: path.resolve(__dirname, 'src/assets-public'),
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      proxy: proxyTarget
        ? {
            '/console/v1': proxyOptions!,
            '/upload': proxyOptions!,
            // 图形验证码插件（TpCaptcha verify/refresh）走独立 /captcha 路由
            '/captcha': proxyOptions!,
            // goods 页宿主依赖官方主题静态资源（Vue2/ElementUI/组件/插件模板）
            '/clientarea': proxyOptions!,
            // 官方购物车主题资源（goods 页 goods.css/goods.js/api，legacy-goods.html 引用）
            '/cart': proxyOptions!,
            '/plugins': proxyOptions!,
          }
        : undefined,
    },
    build: {
      // 固定入口与 css 文件名（无 hash）：各壳模板引用 /web/FurLLV10/assets/index.js|css 才能稳定命中
      rollupOptions: {
        output: {
          entryFileNames: 'assets/index.js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: (info) => {
            if (info.name?.endsWith('.css')) return 'assets/index.css'
            return 'assets/[name]-[hash][extname]'
          },
        },
      },
      // 不自动把 public/ 拷进 dist：favicon.ico、mock-sw.js 与 deploy 产物不进构建，
      // images/ 由 deploy.mjs 显式复制（官网运行时 /images/ 引用）
      copyPublicDir: false,
    },
    test: {
      silent: 'passed-only',
      unstubEnvs: true,
      browser: {
        enabled: true,
        provider: playwright(),
        instances: [{ browser: 'chromium' }],
      },
      coverage: {
        // include: ['src/**/*.{js,jsx,ts,tsx}'], // Uncomment to expand the report to all src/**/* so untested modules appear as 0% coverage.
        exclude: [
          'src/components/ui/**',
          'src/assets/**',
          'src/tanstack-table.d.ts',
          'src/routeTree.gen.ts',
          'src/test-utils/**',
          'src/routes/**',
        ],
      },
    },
  }
})
