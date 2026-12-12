import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/context/theme-provider'
import { Toaster, getToastPosition } from '@/components/ui/sonner'

vi.mock('sonner', () => ({
  Toaster: (props: { style?: React.CSSProperties; position?: string }) => (
    <div
      data-testid='sonner-toaster'
      data-position={props.position}
      style={props.style}
    />
  ),
}))

const narrow = { value: false }

function stubMatchMedia() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: query.includes('max-width') ? narrow.value : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  })
}

beforeEach(() => {
  narrow.value = false
  stubMatchMedia()
})

afterEach(() => {
  cleanup()
})

describe('Toaster stacking', () => {
  it('sets the layer on the toaster container', () => {
    const { getByTestId } = render(
      <ThemeProvider>
        <Toaster style={{ zIndex: 1 }} />
      </ThemeProvider>
    )

    expect(getByTestId('sonner-toaster').style.zIndex).toBe('99999')
  })

  it('anchors to the content column axis on wide screens', () => {
    const { getByTestId } = render(
      <ThemeProvider>
        <Toaster />
      </ThemeProvider>
    )

    expect(getByTestId('sonner-toaster').dataset.position).toBe('top-center')
  })

  it('falls back to the bottom on narrow screens so it clears the page chrome', () => {
    narrow.value = true

    const { getByTestId } = render(
      <ThemeProvider>
        <Toaster />
      </ThemeProvider>
    )

    expect(getByTestId('sonner-toaster').dataset.position).toBe('bottom-center')
  })

  it('keeps unknown configured positions out and defaults to top-center', () => {
    expect(getToastPosition('nope')).toBe('top-center')
    expect(getToastPosition('bottom-right')).toBe('bottom-right')
    expect(getToastPosition('bottom-center')).toBe('bottom-center')
  })
})
