/**
 * 产品状态的展示映射（首页状态分布图与最近产品列表共用）
 *
 * 文字色必须浅色/深色双档：浅色用 700 阶（白底 4.94~10.31:1），
 * 深色用 400 阶（深色卡片 6.89~11.61:1）。只写单一色阶时，
 * 另一种外观下必然掉到 4.5:1 以下。
 */
export const HOST_STATUS: Record<string, { label: string; color: string }> = {
  Unpaid: { label: '未付款', color: 'text-amber-700 dark:text-amber-400' },
  Pending: { label: '开通中', color: 'text-blue-700 dark:text-blue-400' },
  Active: { label: '已开通', color: 'text-green-700 dark:text-green-400' },
  Suspended: { label: '已暂停', color: 'text-orange-700 dark:text-orange-400' },
  Deleted: { label: '已删除', color: 'text-gray-700 dark:text-gray-400' },
}

/** 图例圆点与饼图扇区共用的语义色。取 600 阶：500 阶在白底对非文本图形不足 3:1 */
export const STATUS_COLORS: Record<string, string> = {
  Active: '#00a63e',
  Suspended: '#f54900',
  Pending: '#3b82f6',
  Unpaid: '#e17100',
  Deleted: '#6a7282',
}

export const STATUS_ORDER = [
  'Active',
  'Pending',
  'Suspended',
  'Unpaid',
  'Deleted',
]
