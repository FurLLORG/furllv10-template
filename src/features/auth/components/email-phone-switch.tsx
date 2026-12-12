import { RubberSegment } from '@/components/ui/rubber-segment'

/**
 * 邮箱 / 手机号二选一的分段切换。
 * 只有一种方式可用时退化为说明文字，不渲染空的分段控件。
 */
export function EmailPhoneSwitch({
  isEmail,
  emailLabel,
  phoneLabel,
  showEmail = true,
  showPhone = true,
  onChange,
  label = '账号类型',
}: {
  isEmail: boolean
  emailLabel: string
  phoneLabel: string
  showEmail?: boolean
  showPhone?: boolean
  onChange: (isEmail: boolean) => void
  label?: string
}) {
  const items = [
    ...(showEmail ? [{ value: 'email', label: emailLabel }] : []),
    ...(showPhone ? [{ value: 'phone', label: phoneLabel }] : []),
  ]

  if (items.length === 0) return null
  if (items.length === 1) {
    return <p className='text-sm text-muted-foreground'>{items[0].label}</p>
  }

  return (
    <RubberSegment
      items={items}
      value={isEmail ? 'email' : 'phone'}
      onChange={(next) => onChange(next === 'email')}
      size='sm'
      className='w-full'
      aria-label={label}
    />
  )
}
