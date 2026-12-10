import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  fetchClientHost,
  fetchCommon,
  fetchIndex,
  fetchIndexHost,
  fetchTickets,
} from '@/api'
import {
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Ticket,
  Eye,
  EyeOff,
  Package,
  PlusCircle,
  ReceiptText,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { BillMonthlyChart } from '@/features/client/bill-monthly-chart'
import { formatDateYmd, formatMoney } from '@/features/client/finance/shared'
import {
  HOST_STATUS,
  STATUS_COLORS,
  STATUS_ORDER,
} from '@/features/client/host-status'
import { PieStatusChart } from '@/features/client/pie-status-chart'

function daysUntil(ts: number): number {
  return Math.max(0, Math.ceil((ts * 1000 - Date.now()) / 86400000))
}

function MetricCard({
  title,
  icon: Icon,
  value,
  hint,
  loading,
  error,
}: {
  title: string
  icon: React.ElementType
  value: string
  hint?: string
  loading?: boolean
  error?: boolean
}) {
  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between gap-2 space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium'>{title}</CardTitle>
        <Icon className='h-4 w-4 shrink-0 text-muted-foreground' />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className='h-7 w-24' />
        ) : error ? (
          <div className='text-sm text-muted-foreground'>加载失败</div>
        ) : (
          <div className='text-2xl font-bold tabular-nums'>{value}</div>
        )}
        {!error && hint ? (
          <p className='text-xs text-muted-foreground'>{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  )
}

/** 区块级失败提示：接口出错时不能渲染成“暂无数据”，否则用户会把故障当成空账户 */
function SectionError({
  onRetry,
  className,
}: {
  onRetry: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex min-h-[168px] flex-col items-center justify-center gap-3',
        className
      )}
    >
      <p className='text-sm text-muted-foreground'>加载失败，请稍后重试</p>
      <Button variant='outline' size='sm' onClick={onRetry}>
        重试
      </Button>
    </div>
  )
}

const TOAST_TEST_ENABLED = ['1', 'true'].includes(
  String(import.meta.env.VITE_ENABLE_TOAST_TEST ?? '').toLowerCase()
)

export function HomePage() {
  const indexQuery = useQuery({
    queryKey: ['client-index'],
    queryFn: fetchIndex,
    retry: false,
  })
  const hostQuery = useQuery({
    queryKey: ['client-index-host'],
    queryFn: () => fetchIndexHost({ page: 1, limit: 5 }),
    retry: false,
  })
  const allHostsQuery = useQuery({
    queryKey: ['client-host-all'],
    queryFn: () => fetchClientHost({ page: 1, limit: 200 }),
    retry: false,
  })
  const expiringQuery = useQuery({
    queryKey: ['client-host-expiring'],
    queryFn: () =>
      fetchClientHost({
        tab: 'expiring',
        orderby: 'due_time',
        sort: 'asc',
        page: 1,
        limit: 5,
      }),
    retry: false,
  })
  const commonQuery = useQuery({
    queryKey: ['client-common'],
    queryFn: fetchCommon,
    retry: false,
  })
  const ticketsQuery = useQuery({
    queryKey: ['client-tickets'],
    queryFn: () => fetchTickets({ page: 1, limit: 5 }),
    retry: false,
  })

  // 产品状态分布：支持点击图例隐藏/恢复某个状态
  const [hiddenStatuses, setHiddenStatuses] = useState<Set<string>>(new Set())
  function toggleStatus(status: string) {
    setHiddenStatuses((prev) => {
      const next = new Set(prev)
      if (next.has(status)) {
        next.delete(status)
      } else {
        next.add(status)
      }
      return next
    })
  }

  const account = indexQuery.data?.data.account
  const hosts = hostQuery.data?.data.list ?? []
  const allHosts = allHostsQuery.data?.data.list ?? []
  const websiteName = commonQuery.data?.data.website_name ?? 'FurLL 客户中心'
  // 页面标题（官方 account.js 同款：站点名-首页），覆盖 goodsList/goods 页设置的标题
  useEffect(() => {
    document.title = `${commonQuery.data?.data.website_name ?? 'FurLL'} - 首页`
  }, [commonQuery.data])
  const unpaidOrder = account ? Number(account.unpaid_order ?? 0) : 0
  const monthPercent = account?.this_month_consume_percent ?? '0'
  const percentNum = Number(monthPercent)
  const monthHint =
    percentNum === 0
      ? '与上月持平'
      : `较上月 ${percentNum > 0 ? '+' : ''}${monthPercent}%`
  const loading = indexQuery.isLoading

  // 产品状态分布（饼图数据，全状态）
  const statusCounts = STATUS_ORDER.map((status) => ({
    name: HOST_STATUS[status]?.label ?? status,
    value: allHosts.filter((h) => h.status === status).length,
    status,
  })).filter((d) => d.value > 0)
  const allHostsCount = statusCounts.reduce((sum, d) => sum + d.value, 0)
  // 百分比一律以全量为分母：图例与 tooltip 必须对得上，隐藏扇区不该改变“产品总数”
  const pctOf = (value: number) =>
    allHostsCount > 0 ? Math.round((value / allHostsCount) * 100) : 0
  // 图例数据：始终展示全部有数量的状态（含已隐藏项，供恢复）
  const legendData = statusCounts.map((d) => ({ ...d, pct: pctOf(d.value) }))
  // 注意：自定义百分比字段名用 pct，避免与 recharts label props 的 percent 冲突
  const pieData = statusCounts
    .filter((d) => !hiddenStatuses.has(d.status))
    .map((d) => ({ ...d, pct: pctOf(d.value) }))
  // 状态分布是按最近 200 台产品本地统计的，达到上限时总数会偏小，需要明说
  const statusStatsTruncated = allHosts.length >= 200

  const recentHosts = hosts.slice(0, 3)
  const tickets = ticketsQuery.data?.data.list ?? []
  const ticketCount = ticketsQuery.data?.data.count ?? 0
  const expiringHosts = expiringQuery.data?.data.list ?? []
  const expiringCount =
    expiringQuery.data?.data.expiring_count ?? account?.expiring_count ?? 0
  const renewalDays = Number(
    commonQuery.data?.data.cron_due_renewal_first_day ?? 30
  )

  return (
    <div className='space-y-4'>
      {/* 页面标题区：入口收敛到一处，不再与下方卡片重复同一批快捷操作 */}
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>
            {loading ? (
              <Skeleton className='h-8 w-56' />
            ) : (
              <>
                你好，{account?.username ?? '用户'}
                <span aria-hidden='true'> 👋</span>
              </>
            )}
          </h1>
          <div className='text-sm text-muted-foreground'>
            {loading ? (
              <Skeleton className='mt-1.5 h-4 w-80' />
            ) : (
              <>
                {websiteName} · ID: {account?.id ?? '--'}
                {account?.email ? ` · ${account.email}` : ''}
              </>
            )}
          </div>
        </div>
        <div className='flex flex-wrap items-center gap-1'>
          <Button variant='ghost' asChild>
            <Link to='/productList.htm'>
              <Package />
              我的产品
            </Link>
          </Button>
          <Button variant='ghost' asChild>
            <Link to='/ticket.htm'>
              <Ticket />
              提交工单
              {ticketCount > 0 && (
                <span className='text-xs font-medium text-muted-foreground tabular-nums'>
                  {ticketCount} 个
                </span>
              )}
            </Link>
          </Button>
          <Button variant='outline' className='ms-1' asChild>
            <Link to='/finance.htm'>
              <Wallet />
              充值
            </Link>
          </Button>
          <Button asChild>
            <Link to='/cart/goodsList.htm'>
              <PlusCircle />
              购买产品
            </Link>
          </Button>
          {TOAST_TEST_ENABLED && (
            <Button variant='outline' onClick={() => toast.success('提交成功')}>
              测试提示
            </Button>
          )}
        </div>
      </div>

      {/* 4 个指标卡 */}
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <MetricCard
          title='账户余额'
          icon={Wallet}
          value={account ? `¥${formatMoney(account.credit)}` : '--'}
          loading={loading}
          error={indexQuery.isError}
        />
        <MetricCard
          title='未支付订单'
          icon={CreditCard}
          value={account ? `${unpaidOrder} 笔` : '--'}
          loading={loading}
          error={indexQuery.isError}
        />
        <MetricCard
          title='累计消费'
          icon={CircleDollarSign}
          value={account ? `¥${formatMoney(account.consume)}` : '--'}
          loading={loading}
          error={indexQuery.isError}
        />
        <MetricCard
          title='本月消费'
          icon={ReceiptText}
          value={account ? `¥${formatMoney(account.this_month_consume)}` : '--'}
          loading={loading}
          error={indexQuery.isError}
          hint={account ? monthHint : undefined}
        />
      </div>

      {/* 图表区 */}
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
        {/* 左列：产品状态分布 / 账单记录 */}
        <div className='col-span-1 flex flex-col gap-4 lg:col-span-4'>
          <Card>
            <CardHeader>
              <CardTitle>产品状态分布</CardTitle>
            </CardHeader>
            <CardContent>
              {allHostsQuery.isLoading ? (
                <Skeleton className='h-64 w-full' />
              ) : allHostsQuery.isError ? (
                <SectionError
                  className='h-64'
                  onRetry={() => allHostsQuery.refetch()}
                />
              ) : statusCounts.length === 0 ? (
                <p className='flex h-64 items-center justify-center text-sm text-muted-foreground'>
                  暂无产品数据
                </p>
              ) : pieData.length === 0 ? (
                <div className='flex h-64 flex-col items-center justify-center gap-3'>
                  <p className='text-sm text-muted-foreground'>
                    已隐藏全部状态
                  </p>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => setHiddenStatuses(new Set())}
                  >
                    全部恢复
                  </Button>
                </div>
              ) : (
                <div className='flex flex-col items-center gap-4 sm:flex-row'>
                  <PieStatusChart data={pieData} total={allHostsCount} />
                  <div className='w-full space-y-1 sm:w-44'>
                    {legendData.map((entry) => {
                      const hidden = hiddenStatuses.has(entry.status)
                      return (
                        <button
                          key={entry.status}
                          type='button'
                          onClick={() => toggleStatus(entry.status)}
                          aria-pressed={!hidden}
                          title={hidden ? '点击恢复显示' : '点击隐藏'}
                          className={cn(
                            'group flex min-h-7 w-full items-center gap-2 rounded px-1.5 py-1 text-sm transition-colors hover:bg-muted/60',
                            hidden && 'opacity-40'
                          )}
                        >
                          <span className='flex items-center gap-2'>
                            <span
                              className='h-2.5 w-2.5 rounded-full'
                              style={{
                                background: STATUS_COLORS[entry.status],
                              }}
                            />
                            {entry.name}
                          </span>
                          <span className='flex items-baseline gap-1.5'>
                            <span className='font-medium tabular-nums'>
                              {entry.value}
                            </span>
                            <span className='text-xs text-muted-foreground tabular-nums'>
                              {entry.pct}%
                            </span>
                          </span>
                          {hidden ? (
                            <EyeOff className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                          ) : (
                            <Eye className='h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-60' />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
              {statusStatsTruncated && !allHostsQuery.isLoading ? (
                <p className='mt-3 text-xs text-muted-foreground'>
                  统计基于最近 200 台产品，实际总数可能更多
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card className='flex flex-1 flex-col'>
            <CardHeader>
              <CardTitle>账单记录</CardTitle>
            </CardHeader>
            <CardContent className='flex-1'>
              <BillMonthlyChart />
            </CardContent>
          </Card>
        </div>

        {/* 最近工单 / 最近产品 / 即将到期 */}
        <div className='col-span-1 flex flex-col gap-4 lg:col-span-3'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0'>
              <CardTitle>最近工单</CardTitle>
              <Button variant='ghost' size='sm' asChild>
                <Link to='/ticket.htm'>
                  全部
                  <ChevronRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {ticketsQuery.isLoading ? (
                <div className='min-h-[168px] space-y-3'>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className='h-12 w-full' />
                  ))}
                </div>
              ) : ticketsQuery.isError ? (
                <SectionError onRetry={() => ticketsQuery.refetch()} />
              ) : tickets.length === 0 ? (
                <p className='flex min-h-[168px] items-center justify-center text-center text-sm text-muted-foreground'>
                  暂无工单
                </p>
              ) : (
                <div className='min-h-[168px] space-y-3'>
                  {tickets.map((ticket) => (
                    <Link
                      key={ticket.id}
                      to='/ticketDetails.htm'
                      search={{ id: ticket.id }}
                      className='-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/60'
                    >
                      {/* 状态色来自服务端，只用来点色标；文字用主题前景色，
                          避免白字压浅色底（白字压 #f59e0b 仅 2.15:1） */}
                      <span className='inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-foreground/80'>
                        <span
                          className='h-1.5 w-1.5 shrink-0 rounded-full'
                          style={{
                            background:
                              ticket.color || 'var(--muted-foreground)',
                          }}
                        />
                        {ticket.status}
                      </span>
                      <div className='min-w-0 flex-1'>
                        <p className='truncate text-sm font-medium'>
                          #{ticket.ticket_num} - {ticket.title}
                        </p>
                        <p className='truncate text-xs text-muted-foreground'>
                          {ticket.name}
                        </p>
                      </div>
                      <p className='shrink-0 text-xs text-muted-foreground tabular-nums'>
                        {formatDateYmd(ticket.post_time)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0'>
              <CardTitle>最近产品</CardTitle>
              <Button variant='ghost' size='sm' asChild>
                <Link to='/productList.htm'>
                  全部
                  <ChevronRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {hostQuery.isLoading ? (
                <div className='min-h-[168px] space-y-3'>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className='h-12 w-full' />
                  ))}
                </div>
              ) : hostQuery.isError ? (
                <SectionError onRetry={() => hostQuery.refetch()} />
              ) : recentHosts.length === 0 ? (
                <div className='flex min-h-[168px] flex-col items-center justify-center gap-3'>
                  <p className='text-sm text-muted-foreground'>暂无产品</p>
                  <Button variant='outline' size='sm' asChild>
                    <Link to='/cart/goodsList.htm'>去选购产品</Link>
                  </Button>
                </div>
              ) : (
                <div className='min-h-[168px] space-y-3'>
                  {recentHosts.map((host) => {
                    const status = HOST_STATUS[host.status]
                    return (
                      <Link
                        key={host.id}
                        to='/productdetail.htm'
                        search={{ id: host.id }}
                        className='-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/60'
                      >
                        <div className='min-w-0 flex-1'>
                          <p className='truncate text-sm font-medium'>
                            {host.product_name}
                          </p>
                          <p className='truncate text-xs text-muted-foreground'>
                            {host.name}
                            {host.ip ? ` · ${host.ip}` : ''}
                          </p>
                          {host.client_notes ? (
                            <p className='truncate text-xs text-muted-foreground'>
                              备注：{host.client_notes}
                            </p>
                          ) : null}
                        </div>
                        <div className='text-right'>
                          <Badge
                            variant='outline'
                            className={cn('border-transparent', status?.color)}
                          >
                            {status?.label ?? host.status}
                          </Badge>
                          <p className='mt-0.5 text-xs text-muted-foreground tabular-nums'>
                            {formatDateYmd(host.due_time)} 到期
                          </p>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className='flex flex-1 flex-col'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0'>
              <CardTitle>即将到期产品（{renewalDays} 天内）</CardTitle>
              <div className='flex items-center gap-1'>
                <Badge
                  variant='secondary'
                  className='rounded-full bg-transparent'
                >
                  {expiringQuery.isLoading ? '--' : `${expiringCount} 个`}
                </Badge>
                <Button variant='ghost' size='sm' asChild>
                  <Link to='/productList.htm'>
                    全部
                    <ChevronRight />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className='flex-1'>
              {expiringQuery.isLoading ? (
                <div className='min-h-[168px] space-y-3'>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className='h-12 w-full' />
                  ))}
                </div>
              ) : expiringQuery.isError ? (
                <SectionError onRetry={() => expiringQuery.refetch()} />
              ) : expiringHosts.length === 0 ? (
                <p className='flex min-h-[168px] items-center justify-center text-center text-sm text-muted-foreground'>
                  暂无即将到期产品
                </p>
              ) : (
                <div className='min-h-[168px] space-y-3'>
                  {expiringHosts.map((host) => {
                    const left = daysUntil(host.due_time)
                    return (
                      <Link
                        key={host.id}
                        to='/productdetail.htm'
                        search={{ id: host.id }}
                        className='-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/60'
                      >
                        <Package className='h-4 w-4 shrink-0 text-muted-foreground' />
                        <div className='min-w-0 flex-1'>
                          <p className='truncate text-sm font-medium'>
                            {host.product_name}
                          </p>
                          <p className='truncate text-xs text-muted-foreground'>
                            {host.name}
                            {host.ip ? ` · ${host.ip}` : ''}
                          </p>
                        </div>
                        <div className='text-right'>
                          <Badge
                            variant='outline'
                            className={cn(
                              'border-transparent',
                              left <= 3
                                ? 'text-red-700 dark:text-red-400'
                                : left <= 7
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-muted-foreground'
                            )}
                          >
                            {left === 0 ? '今天到期' : `${left} 天后到期`}
                          </Badge>
                          <p className='mt-0.5 text-xs text-muted-foreground tabular-nums'>
                            {formatDateYmd(host.due_time)}
                          </p>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
