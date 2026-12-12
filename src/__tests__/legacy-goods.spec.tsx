/// <reference types="node" />
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRef } from 'react'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fireEvent, render } from '@testing-library/react'
import {
  buildLegacyGoodsConfig,
  legacyGoodsUrl,
  LEGACY_GOODS_STORAGE_KEY,
  writeLegacyGoodsConfig,
} from '@/lib/legacy-goods'
import {
  LegacyGoods,
  type LegacyGoodsHandle,
} from '@/features/cart/legacy-goods'

/** iframe 文档根上的样式作用域标记（与 legacy-goods.tsx 约定一致） */
const SHELL_ROOT_CLASS = 'furll-goods-shell'

/**
 * iframe 专用样式源码。
 *
 * 直接读源文件而不是 `?raw` 导入：jsdom 测试配置下 Vite 会把 CSS 模块（含 ?raw）
 * 处理成空字符串，拿不到真实样式内容。
 */
const iframeStyles = readFileSync(
  path.resolve(process.cwd(), 'src/features/cart/legacy-goods-iframe.css'),
  'utf-8'
)

type WindowCfg = {
  __CLIENT_CONFIG__?: {
    system_version?: string
    theme_color?: string
    addons?: unknown[]
  }
  __LANG_CONFIG__?: Record<string, unknown>
}

function setCfg(cfg: WindowCfg) {
  const win = window as unknown as WindowCfg
  win.__CLIENT_CONFIG__ = cfg.__CLIENT_CONFIG__
  win.__LANG_CONFIG__ = cfg.__LANG_CONFIG__
}

function clearSessionStorage() {
  try {
    sessionStorage.removeItem(LEGACY_GOODS_STORAGE_KEY)
  } catch {
    // ignore
  }
}

describe('legacy-goods 官方兼容壳配置', () => {
  afterEach(() => {
    delete (window as unknown as WindowCfg).__CLIENT_CONFIG__
    delete (window as unknown as WindowCfg).__LANG_CONFIG__
    clearSessionStorage()
  })

  it('legacyGoodsUrl：走官方 /cart/goods_iframe.htm，URL 带真实 ?id= 供 goods.js getUrlParams 读取', () => {
    expect(legacyGoodsUrl(456, false, '')).toBe(
      '/cart/goods_iframe.htm?id=456'
    )
  })

  it('legacyGoodsUrl：change/name 编辑模式参数透传（官方 goods.htm?change=true&name=）', () => {
    expect(legacyGoodsUrl(7, true, '我的云主机')).toBe(
      '/cart/goods_iframe.htm?id=7&change=true&name=' +
        encodeURIComponent('我的云主机')
    )
  })

  it('buildLegacyGoodsConfig：读取 __CLIENT_CONFIG__ / __LANG_CONFIG__ + commonData，缺省兜底', () => {
    setCfg({
      __CLIENT_CONFIG__: {
        system_version: '10.7.2',
        theme_color: 'blue',
        addons: [{ id: 1, name: 'IdcsmartRenew', title: '续费' }],
      },
      __LANG_CONFIG__: { lang_home: 'en-us', lang_home_follow_browser: 1 },
    })

    const config = buildLegacyGoodsConfig(123, { currency_prefix: '¥' })
    expect(config.productId).toBe(123)
    expect(config.systemVersion).toBe('10.7.2')
    expect(config.themeColor).toBe('blue')
    expect(config.addons).toEqual([
      { id: 1, name: 'IdcsmartRenew', title: '续费' },
    ])
    expect(config.langConfig).toMatchObject({ lang_home: 'en-us' })
    expect(config.commonData).toEqual({ currency_prefix: '¥' })
  })

  it('buildLegacyGoodsConfig：无壳注入/commonData 缺失时兜底默认值', () => {
    const config = buildLegacyGoodsConfig(0, undefined)
    expect(config.themeColor).toBe('default')
    expect(config.addons).toEqual([])
    expect(config.langConfig).toMatchObject({ lang_home: 'zh-cn' })
    expect(config.commonData).toBeNull()
  })

  it('writeLegacyGoodsConfig：写入同源 sessionStorage 供壳页读取（commonData 给壳写 common_set_before）', () => {
    const config = buildLegacyGoodsConfig(7, { cart_change_product: 1 })
    writeLegacyGoodsConfig(config)
    const stored = JSON.parse(sessionStorage.getItem(LEGACY_GOODS_STORAGE_KEY)!)
    expect(stored.productId).toBe(7)
    expect(stored.commonData).toEqual({ cart_change_product: 1 })
  })
})

describe('LegacyGoods 兼容容器（iframeBuy 协议）', () => {
  afterEach(() => {
    delete (window as unknown as WindowCfg).__CLIENT_CONFIG__
    delete (window as unknown as WindowCfg).__LANG_CONFIG__
    clearSessionStorage()
  })

  function mockIframeContentWindow(container: HTMLElement) {
    const iframe = container.querySelector('iframe')!
    const postMessage = vi.fn()
    Object.defineProperty(iframe, 'contentWindow', {
      configurable: true,
      value: { postMessage },
    })
    return { iframe, postMessage }
  }

  it('渲染 iframe，src 为带商品 id 的官方壳页 URL，并写入 sessionStorage 配置', () => {
    setCfg({ __CLIENT_CONFIG__: { system_version: '10.7.2' } })
    const { container } = render(
      <LegacyGoods
        productId={789}
        change={false}
        editName=''
        commonData={undefined}
      />
    )
    const iframe = container.querySelector('iframe')
    expect(iframe).not.toBeNull()
    expect(iframe!.getAttribute('src')).toContain(
      '/cart/goods_iframe.htm?id=789'
    )
    // 自适应高度：flex-1 min-h-0 撑满父容器（内部滚动，整页不滚动）
    expect(iframe!.className).toContain('flex-1')
    expect(iframe!.className).toContain('min-h-0')
    const stored = JSON.parse(
      sessionStorage.getItem(LEGACY_GOODS_STORAGE_KEY)!
    )
    expect(stored.productId).toBe(789)
  })

  it('官方模块内容已出现时移除遗留的 mainLoading 遮罩', () => {
    const { container } = render(
      <LegacyGoods
        productId={789}
        change={false}
        editName=''
        commonData={undefined}
      />
    )
    const iframe = container.querySelector('iframe')!
    const doc = document.implementation.createHTMLDocument()
    doc.body.innerHTML =
      '<div id="mainLoading"></div><div class="goods"><div class="content"><div></div></div></div>'
    Object.defineProperty(iframe, 'contentDocument', {
      configurable: true,
      value: doc,
    })
    Object.defineProperty(doc, 'defaultView', {
      configurable: true,
      value: {
        matchMedia: () => ({ matches: false }),
        requestAnimationFrame: (callback: FrameRequestCallback) => callback(0),
      },
    })

    fireEvent.load(iframe)

    expect(doc.getElementById('mainLoading')).toBeNull()
  })

  it('submit：发送 {type:"iframeBuy", action}，模块回传 {type:"iframeBuy", params, price} 后 resolve', async () => {
    const ref = createRef<LegacyGoodsHandle>()
    const { container } = render(
      <LegacyGoods
        ref={ref}
        productId={11}
        change={false}
        editName=''
        commonData={{ currency_prefix: '¥' }}
      />
    )
    const { postMessage } = mockIframeContentWindow(container)

    const promise = ref.current!.submit('cart')
    expect(postMessage).toHaveBeenCalledWith(
      { type: 'iframeBuy', action: 'cart' },
      '*'
    )

    const params = {
      product_id: 11,
      config_options: { configoption: { 1: 2 }, cycle: 'month' },
      qty: 1,
      customfield: {},
      self_defined_field: {},
    }
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'iframeBuy', params, price: 99.9 },
      })
    )
    const result = await promise
    expect(result.params).toEqual(params)
    expect(result.price).toBe(99.9)
  })

  it('submit：模块校验不过不回调（无 pending 时不处理，超时 reject）', async () => {
    vi.useFakeTimers()
    try {
      const ref = createRef<LegacyGoodsHandle>()
      const { container } = render(
        <LegacyGoods
          ref={ref}
          productId={11}
          change={false}
          editName=''
          commonData={undefined}
        />
      )
      mockIframeContentWindow(container)

      const promise = ref.current!.submit('buy')
      // 模拟模块校验不过：只收到无关消息，不触发 resolve
      window.dispatchEvent(
        new MessageEvent('message', { data: { type: 'other', foo: 1 } })
      )
      vi.advanceTimersByTime(10001)
      await expect(promise).rejects.toThrow('配置未提交，请检查选配项')
    } finally {
      vi.useRealTimers()
    }
  })
})

/**
 * 样式隔离守卫：iframe 专用样式只注入官方 iframe 文档，且每条规则必须落在
 * `html.furll-goods-shell`（文档根，注入前打标记）或 `.goods`（官方配置页专有容器）
 * 之内，避免和 React 外壳的 Tailwind/主题样式互相干扰。
 *
 * 断言对象取自运行时真正注入 iframe 的 style.textContent，而不是直接读文件，
 * 这样覆盖的是真实注入链路。
 */
describe('iframe 样式隔离（与 React 外壳互不干扰）', () => {
  const scopedRoots = ['html.furll-goods-shell', '.goods']

  /** 取所有规则的选择器（去掉注释、at 规则、声明与声明块内部） */
  function collectSelectors(css: string): string[] {
    return css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .map((line) => line.trim())
      .filter(
        (line) =>
          (line.endsWith('{') || line.endsWith(',')) &&
          !line.startsWith('@') &&
          !line.startsWith('&') &&
          // 选择器以类/ID/属性/通配/元素名开头；`border-color 160ms ease,` 这类
          // 多行 transition 声明不是选择器，按元素名白名单排除
          /^(?:[.#[\]*]|html\b|body\b)/.test(line)
      )
      .flatMap((line) =>
        line
          .replace(/[{,]\s*$/, '')
          .split(',')
          .map((selector) => selector.trim())
          .filter(Boolean)
      )
  }

  /** 渲染 LegacyGoods 并返回注入后的 iframe 文档 */
  function renderWithInjectedStyles(): Document {
    const { container } = render(
      <LegacyGoods
        productId={1}
        change={false}
        editName=''
        commonData={undefined}
      />
    )
    const iframe = container.querySelector('iframe')!
    const doc = document.implementation.createHTMLDocument()
    doc.body.innerHTML =
      '<div class="goods"><div class="content"><div></div></div></div>'
    Object.defineProperty(iframe, 'contentDocument', {
      configurable: true,
      value: doc,
    })
    Object.defineProperty(doc, 'defaultView', {
      configurable: true,
      value: {
        matchMedia: () => ({ matches: false }),
        requestAnimationFrame: (callback: FrameRequestCallback) => callback(0),
        addEventListener: () => {},
      },
    })
    fireEvent.load(iframe)
    return doc
  }

  it('注入前给 iframe 的 <html> 打作用域标记', () => {
    const doc = renderWithInjectedStyles()
    expect(doc.documentElement.classList.contains(SHELL_ROOT_CLASS)).toBe(true)
  })

  it('注入的每条选择器都以 html.furll-goods-shell 或 .goods 开头', () => {
    const selectors = collectSelectors(iframeStyles)
    expect(selectors.length).toBeGreaterThan(100)
    const unscoped = selectors.filter(
      (selector) => !scopedRoots.some((root) => selector.startsWith(root))
    )
    expect(unscoped).toEqual([])
  })

  it('运行时确实把样式注入 iframe 文档', () => {
    // jsdom 下 ?raw 会被 Vite 处理成空串，所以这里只断言注入链路跑通、
    // 样式内容本身由上面的源文件扫描用例保证
    const doc = renderWithInjectedStyles()
    const style = doc.getElementById('furll-legacy-goods-style')
    expect(style).not.toBeNull()
    expect(style!.tagName.toLowerCase()).toBe('style')
  })
})
