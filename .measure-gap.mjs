import { chromium } from 'playwright'

const browser = await chromium.launch()
for (const [w, h] of [
  [1440, 900],
  [1024, 768],
]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(2000)
  const data = await page.evaluate(() => {
    const nav = document.querySelector("nav[aria-label='首屏栏目']")
    const grid = nav?.parentElement
    const content = nav?.nextElementSibling
    const cs = grid ? getComputedStyle(grid) : null
    const rect = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    }
    return {
      viewport: { w: window.innerWidth, h: window.innerHeight },
      grid: rect(grid),
      columnGap: cs?.columnGap,
      gap: cs?.gap,
      gridTemplateColumns: cs?.gridTemplateColumns,
      nav: rect(nav),
      content: rect(content),
      actualGap: nav && content ? Math.round(content.getBoundingClientRect().left - nav.getBoundingClientRect().right) : null,
      sectionHeight: Math.round(document.querySelector('main section')?.getBoundingClientRect().height || 0),
    }
  })
  console.log(w, JSON.stringify(data))
  await page.screenshot({ path: `/tmp/gap-${w}.png` })
  await page.close()
}
await browser.close()
