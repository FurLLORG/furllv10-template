import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  fetchAnnouncement,
  fetchBillMonthly,
  fetchClientHost,
  fetchCommon,
  fetchIndex,
  fetchIndexHost,
  fetchTicketStatistic,
  fetchTickets,
} from '@/api'
import {
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Ticket,
  Megaphone,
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
import { HOST_STATUS } from '@/features/client/host-status'
import { NewsDetailDialog } from '@/features/client/news-detail-dialog'

/** 指标卡里的迷你趋势线：纯 SVG，不引图表库，高度固定不撑高卡片 */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const width = 48
  const height = 16
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width
      const y = height - 2 - ((value - min) / span) * (height - 4)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden='true'
      className='shrink-0 text-primary'
    >
      <polyline
        points={points}
        fill='none'
        stroke='currentColor'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  )
}

function MetricCard({
  title,
  icon: Icon,
  value,
  hint,
  loading,
  error,
  spark,
}: {
  title: string
  icon: React.ElementType
  value: string
  hint?: string
  loading?: boolean
  error?: boolean
  spark?: number[]
}) {
  return (
    <Card className='gap-1.5 py-4'>
      <CardHeader className='flex flex-row items-center justify-between gap-2 space-y-0 px-4'>
        <CardTitle className='text-sm font-medium'>{title}</CardTitle>
        <Icon className='h-4 w-4 shrink-0 text-muted-foreground' />
      </CardHeader>
      <CardContent className='px-4'>
        {loading ? (
          <Skeleton className='h-8 w-24' />
        ) : error ? (
          <div className='text-sm text-muted-foreground'>加载失败</div>
        ) : (
          // 数值、百分比、趋势线全部压在同一行：四张卡结构一致，
          // 不会因为某张多一行而被拉高后底部多出空白（上下边距不等）
          <div className='flex items-end justify-between gap-2'>
            <span className='min-w-0 truncate text-2xl font-bold tabular-nums'>
              {value}
            </span>
            <span className='flex shrink-0 items-center gap-2'>
              {hint ? (
                <span className='text-xs whitespace-nowrap text-muted-foreground'>
                  {hint}
                </span>
              ) : null}
              {spark ? <Sparkline values={spark} /> : null}
            </span>
          </div>
        )}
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
  // 只取最近到期的 5 台：既拿接口自带的全套状态计数，又给“最近到期”兜底，
  // 不再为画饼图拉 200 条产品列表
  const hostStatsQuery = useQuery({
    queryKey: ['client-host-stats'],
    queryFn: () =>
      fetchClientHost({
        page: 1,
        limit: 5,
        orderby: 'due_time',
        sort: 'asc',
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
    queryFn: () => fetchTickets({ page: 1, limit: 3 }),
    retry: false,
  })
  // 工单状态计数（待接单1/待回复2/已回复3/处理中5），首页只用来显示待办压力
  const ticketStatQuery = useQuery({
    queryKey: ['client-ticket-statistic'],
    queryFn: fetchTicketStatistic,
    retry: false,
  })
  // 账单月度数据：与 BillMonthlyChart 同一个 queryKey，共享缓存不重复请求
  const billQuery = useQuery({
    queryKey: ['client-bill-monthly'],
    queryFn: fetchBillMonthly,
    retry: false,
  })
  const announceQuery = useQuery({
    queryKey: ['client-announce-home'],
    queryFn: () => fetchAnnouncement({ page: 1, limit: 5 }),
    retry: false,
  })

  const account = indexQuery.data?.data.account
  const hosts = hostQuery.data?.data.list ?? []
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

  // 产品状态改为大数字分栏：用接口自带的权威计数，不再拉全量列表本地统计
  const hostCounts = hostStatsQuery.data?.data
  const productStat: {
    label: string
    value: number
    tone: string
    tab?: 'using' | 'expiring' | 'overdue'
  }[] = [
    { label: '产品总数', value: hostCounts?.count ?? 0, tone: '' },
    {
      label: '使用中',
      value: hostCounts?.using_count ?? 0,
      tone: '',
      tab: 'using',
    },
    {
      label: '即将到期',
      value: hostCounts?.expiring_count ?? 0,
      tone: '',
      tab: 'expiring',
    },
    {
      label: '已逾期',
      value: hostCounts?.overdue_count ?? 0,
      tone: 'text-red-700 dark:text-red-400',
      tab: 'overdue',
    },
  ]

  // 工单待办：1待接单 / 2待回复 / 5处理中，已回复(3)不算待办
  const ticketStat = ticketStatQuery.data?.data
  const ticketPendingAccept = Number(ticketStat?.['1'] ?? 0)
  const ticketPendingReply = Number(ticketStat?.['2'] ?? 0)
  const ticketProcessing = Number(ticketStat?.['5'] ?? 0)
  const ticketPendingTotal =
    ticketPendingAccept + ticketPendingReply + ticketProcessing

  const tickets = ticketsQuery.data?.data.list ?? []
  const ticketCount = ticketsQuery.data?.data.count ?? 0

  // 本月消费迷你趋势：最近 6 个自然月的已支付金额
  const monthlyPaid = (billQuery.data?.data.months ?? [])
    .slice(-6)
    .map((month) => Number(month.paid))
  const announces = announceQuery.data?.data.list ?? []
  const [announceOpen, setAnnounceOpen] = useState(false)
  const [announceId, setAnnounceId] = useState<number | null>(null)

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
              <span className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                <span>{websiteName}</span>
                <span>ID {account?.id ?? '--'}</span>
                {account?.email ? <span>{account.email}</span> : null}
              </span>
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
          spark={monthlyPaid.length > 1 ? monthlyPaid : undefined}
        />
      </div>

      {/* 图表区 */}
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
        {/* 六张卡共用同一个七栅格，用行列坐标定位：每行左右两卡自动等高，
            短的一侧由图表或内容吸收高度，不会再出现整列底部悬空 */}
        <div className='contents'>
          <Card className='flex flex-col lg:col-span-7 lg:col-start-1 lg:row-start-1'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0'>
              <CardTitle>产品状态</CardTitle>
              <Button variant='ghost' size='sm' asChild>
                <Link to='/productList.htm'>
                  全部产品
                  <ChevronRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className='flex flex-1 flex-col justify-center'>
              {hostStatsQuery.isLoading ? (
                <div className='grid grid-cols-2 gap-y-5 sm:grid-cols-4'>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className='h-12 w-20' />
                  ))}
                </div>
              ) : hostStatsQuery.isError ? (
                <SectionError onRetry={() => hostStatsQuery.refetch()} />
              ) : (
                <>
                  {/* 大数字分栏：标签在上、数字在下、单位弱化，只用间距分组；
                      每个数字都可点，直达对应筛选的产品列表 */}
                  {/* gap-x 要大于每个胶囊向左右各溢出的 8px（-mx-2），
                      否则相邻悬浮底色的圆角会叠到隔壁的标签上 */}
                  <div className='grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4'>
                    {productStat.map((item) => (
                      <Link
                        key={item.label}
                        to='/productList.htm'
                        search={item.tab ? { tab: item.tab } : {}}
                        title={`查看${item.label}的产品`}
                        className='-mx-2 rounded-md px-2 py-1 transition-colors hover:bg-muted/50'
                      >
                        <p className='text-xs text-muted-foreground'>
                          {item.label}
                        </p>
                        <p
                          className={cn(
                            'mt-1 text-3xl font-semibold tabular-nums',
                            item.value > 0 ? item.tone : ''
                          )}
                        >
                          {item.value}
                          <span className='ms-1 text-sm font-normal text-muted-foreground'>
                            个
                          </span>
                        </p>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className='flex flex-col lg:col-span-4 lg:col-start-1 lg:row-start-2'>
            <CardHeader>
              <CardTitle>账单记录</CardTitle>
            </CardHeader>
            <CardContent className='flex flex-1 flex-col'>
              <BillMonthlyChart />
            </CardContent>
          </Card>

          <Card className='flex flex-col lg:col-span-3 lg:col-start-5 lg:row-start-2'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0'>
              <CardTitle>最近公告</CardTitle>
              <Megaphone className='h-4 w-4 shrink-0 text-muted-foreground' />
            </CardHeader>
            <CardContent className='flex flex-1 flex-col justify-center'>
              {announceQuery.isLoading ? (
                <div className='space-y-3'>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className='h-8 w-full' />
                  ))}
                </div>
              ) : announceQuery.isError ? (
                <SectionError onRetry={() => announceQuery.refetch()} />
              ) : announces.length === 0 ? (
                <p className='py-6 text-center text-sm text-muted-foreground'>
                  暂无公告
                </p>
              ) : (
                <div className='space-y-1'>
                  {announces.map((announce) => (
                    <button
                      key={announce.id}
                      type='button'
                      onClick={() => {
                        setAnnounceId(announce.id)
                        setAnnounceOpen(true)
                      }}
                      className='-mx-2 flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted/60'
                    >
                      <span className='min-w-0 flex-1 truncate text-sm'>
                        {announce.title}
                      </span>
                      <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
                        {formatDateYmd(announce.create_time)}
                      </span>
                      <ChevronRight className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className='contents'>
          <Card className='lg:col-span-3 lg:col-start-5 lg:row-start-3'>
            <CardHeader>
              <div className='flex flex-row items-center justify-between'>
                <CardTitle>最近工单</CardTitle>
                <Button variant='ghost' size='sm' asChild>
                  <Link to='/ticket.htm'>
                    全部
                    <ChevronRight />
                  </Link>
                </Button>
              </div>
              {ticketStat ? (
                ticketPendingTotal > 0 ? (
                  <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground'>
                    <span>
                      待接单{' '}
                      <strong className='font-semibold text-foreground tabular-nums'>
                        {ticketPendingAccept}
                      </strong>
                    </span>
                    <span>
                      待回复{' '}
                      <strong className='font-semibold text-foreground tabular-nums'>
                        {ticketPendingReply}
                      </strong>
                    </span>
                    <span>
                      处理中{' '}
                      <strong className='font-semibold text-foreground tabular-nums'>
                        {ticketProcessing}
                      </strong>
                    </span>
                  </div>
                ) : (
                  <p className='text-xs text-muted-foreground'>
                    暂无待处理工单
                  </p>
                )
              ) : null}
            </CardHeader>
            <CardContent>
              {ticketsQuery.isLoading ? (
                <div className='space-y-3'>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className='h-12 w-full' />
                  ))}
                </div>
              ) : ticketsQuery.isError ? (
                <SectionError onRetry={() => ticketsQuery.refetch()} />
              ) : tickets.length === 0 ? (
                <p className='flex items-center justify-center py-10 text-center text-sm text-muted-foreground'>
                  暂无工单
                </p>
              ) : (
                <div className='space-y-3'>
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

          <Card className='flex flex-col lg:col-span-4 lg:col-start-1 lg:row-start-3'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0'>
              <CardTitle>最近产品</CardTitle>
              <Button variant='ghost' size='sm' asChild>
                <Link to='/productList.htm'>
                  全部
                  <ChevronRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className='flex flex-1 flex-col justify-center'>
              {hostQuery.isLoading ? (
                <div className='space-y-3'>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className='h-12 w-full' />
                  ))}
                </div>
              ) : hostQuery.isError ? (
                <SectionError onRetry={() => hostQuery.refetch()} />
              ) : hosts.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-3 py-10'>
                  <p className='text-sm text-muted-foreground'>暂无产品</p>
                  <Button variant='outline' size='sm' asChild>
                    <Link to='/cart/goodsList.htm'>去选购产品</Link>
                  </Button>
                </div>
              ) : (
                <div className='space-y-3'>
                  {hosts.map((host) => {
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
                          <p className='flex items-center gap-2 truncate text-xs text-muted-foreground'>
                            <span className='truncate'>{host.name}</span>
                            {host.ip ? (
                              <span className='shrink-0 tabular-nums'>
                                {host.ip}
                              </span>
                            ) : null}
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
        </div>
      </div>

      <NewsDetailDialog
        open={announceOpen}
        onOpenChange={setAnnounceOpen}
        newsId={announceId}
        kind='announce'
      />
    </div>
  )
}
