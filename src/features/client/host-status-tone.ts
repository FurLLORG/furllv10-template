/**
 * 主机/订单状态徽标的底色与文字色（官方 product_list.js / cloudList.js / crossModule.js 同一套）。
 *
 * 底色沿用官方取色，文字色在原色相上压暗到 ≥4.5:1 —— 徽标文字是 12px 非粗体，
 * 按 WCAG AA 需要 4.5:1；官方原始配对实测全部在 2:1 以下（「宽限」1.30:1、
 * 「正常」1.85:1、「保留」1.69:1），白底浅字几乎读不出来。
 *
 * 各页面只共享颜色，文案仍由各自的 i18n 决定（dcim 的 Active 是「正常」，
 * cloud/common 是「已开通」）。
 */
export type HostStatusTone = { color: string; bgColor: string }

export const HOST_STATUS_TONE: Record<string, HostStatusTone> = {
  Unpaid: { color: '#A80018', bgColor: '#FFE2E5' }, // 6.45:1
  Pending: { color: '#084FAD', bgColor: '#E1F0FF' }, // 6.63:1
  Active: { color: '#0A5A54', bgColor: '#C9F7F5' }, // 6.95:1
  Suspended: { color: '#7C4900', bgColor: '#FFF4DE' }, // 6.85:1
  Deleted: { color: '#4F4F5A', bgColor: '#F2F2F7' }, // 7.24:1
  Failed: { color: '#084FAD', bgColor: '#E1F0FF' }, // 6.63:1
  Grace: { color: '#5F4500', bgColor: '#FFF9D9' }, // 8.47:1
  Keep: { color: '#6F3E00', bgColor: '#FFF2D9' }, // 8.01:1
}

/** 取某状态的配色，未收录时返回 undefined（调用方回退到纯文本） */
export function hostStatusTone(status?: string): HostStatusTone | undefined {
  return status ? HOST_STATUS_TONE[status] : undefined
}
