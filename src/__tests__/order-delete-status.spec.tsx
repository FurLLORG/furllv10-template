// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * 魔方 API 用 HTTP 200 + body.status=400 表达「拒绝执行」。
 * 订单删除的失败路径（订单下产品不是未支付状态，不可取消订单）曾经被当成成功
 * toast 显示，既误导人又让提示失去被注意的价值。这里锁住 body.status 判定。
 */

const toastSuccess = vi.hoisted(() => vi.fn())
const toastError = vi.hoisted(() => vi.fn())
const toastWarning = vi.hoisted(() => vi.fn())

vi.mock('sonner', () => ({
  toast: {
    success: toastSuccess,
    error: toastError,
    warning: toastWarning,
  },
}))

vi.mock('@/hooks/use-client-lang', () => ({
  useClientLang: () => ({
    t: (_key: string, fallback?: string) => fallback ?? _key,
    lang: {},
    isLoading: false,
    error: null,
  }),
}))

const deleteOrder = vi.hoisted(() => vi.fn())
const batchDeleteOrders = vi.hoisted(() => vi.fn())

vi.mock('@/api/finance', () => ({
  deleteOrder,
  batchDeleteOrders,
  combineOrders: vi.fn(),
  exportOrders: vi.fn(),
  fetchOrderDetail: vi.fn(),
  fetchOrders: vi.fn().mockResolvedValue({
    status: 200,
    msg: 'ok',
    data: {
      list: [
        {
          id: 5,
          type: 'new',
          // 操作列只在非 Paid/Refunded 行渲染「删除订单」，这里要能点到那条入口
          status: 'Unpaid',
          amount: '12.00',
          create_time: 1746000000,
          product_names: ['高质量云电脑'],
        },
      ],
      count: 1,
    },
  }),
}))

vi.mock('@/api', () => ({
  fetchCommon: vi.fn().mockResolvedValue({
    status: 200,
    msg: 'ok',
    data: { currency_prefix: '¥', currency_suffix: '' },
  }),
}))

const { OrderTab } = await import('@/features/client/finance/order-tab')

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
})

function ui() {
  return (
    <QueryClientProvider client={queryClient}>
      <OrderTab hasCombine={false} onPay={() => {}} onUploadProof={() => {}} />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  toastSuccess.mockClear()
  toastError.mockClear()
  toastWarning.mockClear()
  deleteOrder.mockReset()
  batchDeleteOrders.mockReset()
})

afterEach(() => {
  cleanup()
})

async function openDeleteDialog() {
  render(ui())
  const more = await screen.findByLabelText('更多操作')
  await userEvent.click(more)
  await userEvent.click(await screen.findByText('删除订单'))
  return screen.findByText('确认删除该订单？')
}

describe('订单删除失败不能显示成成功', () => {
  it('body.status=400 时提示错误，且提示文案来自接口拒绝原因', async () => {
    deleteOrder.mockResolvedValue({
      status: 400,
      msg: '订单下产品不是未支付状态，不可取消订单',
    })

    await openDeleteDialog()
    await userEvent.click(screen.getByRole('button', { name: '确认' }))

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        '订单下产品不是未支付状态，不可取消订单'
      )
    })
    expect(toastSuccess).not.toHaveBeenCalled()
  })

  it('body.status=200 时才提示成功', async () => {
    deleteOrder.mockResolvedValue({ status: 200, msg: '删除成功' })

    await openDeleteDialog()
    await userEvent.click(screen.getByRole('button', { name: '确认' }))

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith('删除成功')
    })
    expect(toastError).not.toHaveBeenCalled()
  })
})
