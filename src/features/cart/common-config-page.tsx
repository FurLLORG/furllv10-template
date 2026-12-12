import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  addCartItem,
  fetchCommonConfigCalculate,
  fetchCommonConfigOption,
  fetchCountryList,
  fetchProductDetail,
  fetchProductPrice,
  fetchRemfCustomFields,
  updateCartItem,
  type CommonCascadeNode,
  type CommonConfig,
  type CommonConfigOption,
  type CommonConfigOptionData,
  type CommonCycleItem,
  type CommonConfigSub,
  type ProductPriceData,
  type RemfCustomFieldItem,
} from '@/api'
import { Check, Loader2, Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { getErrorMessage } from '@/lib/api'
import { commonLangModule, type CommonModule } from '@/lib/common-module'
import { stripPreviewPrefix } from '@/lib/preview'
import { cn } from '@/lib/utils'
import { useModuleLang, type ModuleTranslator } from '@/hooks/use-module-lang'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  applyAdvancedRules,
  applyBackfillForm,
  collectCascadeResults,
  collectCommonForm,
  extractCascadeRanges,
  formatCommonConfigoption,
  getCascadeBounds,
  getCascadeLeaf,
  getCascadeLevels,
  groupSubsByCountry,
  initCascadeState,
  prepareAdvancedRules,
  prepareCommonOptions,
  resolveCountryIndex,
  resolveDefaultCycle,
  resolveOsGroup,
  restoreCascadeState,
  selectCascadeNode,
  snapRangeValue,
  snapToNearestValid,
  switchValues,
  type AdvancedRuleState,
  type CascadeState,
  type CommonForm,
  type CommonFormValue,
} from '@/features/cart/common-config-engine'
import { verifyCustomFields } from '@/features/cart/config-engine'

interface StoredProductInformation {
  config_options?: {
    configoption?: Record<string, unknown>
    cascade_configoption?: Record<
      string,
      { item_id?: number | string; quantity?: number }
    >
    cycle?: string
  }
  position?: number
  qty?: number
  customfield?: Record<string, unknown>
  self_defined_field?: Record<string, string>
}

interface CommonConfigPageProps {
  id: number
  commonData?: CommonConfig
  /** 购物车编辑模式（官方 goods.htm?change=true） */
  change?: boolean
  module: CommonModule
}

function formatMoney(value: number | string | undefined): string {
  const num = Number(value)
  if (Number.isNaN(num) || num < 0) return '0.00'
  return num.toFixed(2)
}

/** 官方 calcDes：还原后台录入描述里的 HTML 实体 */
function decodeHtml(value: string | undefined): string {
  if (!value) return ''
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
}

function firstNumber(value: CommonFormValue | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value
  const num = Number(raw)
  return Number.isNaN(num) ? 0 : num
}

// ---------- 布局单元（与 mf_finance 原生配置页同款） ----------

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='grid items-start gap-2.5 px-5 py-5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-4 sm:px-6'>
      <div className='pt-2 text-sm font-semibold text-foreground'>{label}</div>
      <div className='min-w-0'>{children}</div>
    </div>
  )
}

function ConfigRow({
  label,
  children,
}: {
  label: ReactNode
  children: ReactNode
}) {
  return (
    <div className='grid items-start gap-2.5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-4'>
      <div className='pt-2 text-sm font-medium text-foreground'>{label}</div>
      <div className='min-w-0'>{children}</div>
    </div>
  )
}

// ---------- 配置项控件 ----------

interface OptionControlProps {
  item: CommonConfigOption
  value: CommonFormValue | undefined
  osIconBase: string
  countryNames: Record<string, string>
  onChange: (value: CommonFormValue) => void
  t: ModuleTranslator
}

/** 按 option_type 分派（cascade 由 CascadeControl 单独渲染） */
function OptionControl({
  item,
  value,
  osIconBase,
  countryNames,
  onChange,
  t,
}: OptionControlProps) {
  const placeholder = t('please_select', '请选择')
  const type = item.option_type

  if (type === 'os') {
    const { group, versions } = resolveOsGroup(item, value)
    return (
      <div className='flex flex-wrap items-center gap-2'>
        <Select
          value={group?.os ?? ''}
          onValueChange={(os) => {
            const next = item.subs.find((sub) => sub.os === os)
            const firstVersion = next?.version?.[0]?.id
            if (firstVersion !== undefined) onChange(firstVersion)
          }}
        >
          <SelectTrigger className='w-full sm:w-40'>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {item.subs.map((sub) => (
              <SelectItem key={sub.os} value={sub.os ?? ''}>
                <span className='flex items-center gap-2'>
                  <img
                    src={`${osIconBase}${String(sub.os ?? '').toLowerCase()}.svg`}
                    alt=''
                    className='h-4 w-4'
                  />
                  {sub.os}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={String(value ?? '')}
          onValueChange={(v) => onChange(Number(v))}
        >
          <SelectTrigger className='w-full sm:w-52'>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {versions.map((version) => (
              <SelectItem key={version.id} value={String(version.id)}>
                {version.option_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }

  if (type === 'select') {
    return (
      <Select
        value={String(value ?? '')}
        onValueChange={(v) => onChange(Number(v))}
      >
        <SelectTrigger className='w-full sm:w-56'>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {item.subs.map((sub) => (
            <SelectItem key={sub.id} value={String(sub.id)}>
              {sub.option_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  if (type === 'multi_select') {
    const selected = Array.isArray(value) ? value.map(Number) : [Number(value)]
    return (
      <div className='flex flex-wrap gap-2'>
        {item.subs.map((sub) => {
          const active = selected.includes(Number(sub.id))
          return (
            <button
              key={sub.id}
              type='button'
              onClick={() => {
                const next = active
                  ? selected.filter((id) => id !== Number(sub.id))
                  : [...selected, Number(sub.id)]
                if (next.length) onChange(next)
              }}
              className={cn(
                'rounded-md border px-3 py-1.5 text-sm transition-colors',
                active
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-foreground hover:border-primary/50'
              )}
            >
              {sub.option_name}
            </button>
          )
        })}
      </div>
    )
  }

  if (type === 'yes_no') {
    const [activeValue, inactiveValue] = switchValues(item)
    return (
      <Switch
        checked={Number(value) === activeValue}
        onCheckedChange={(checked) =>
          onChange(checked ? activeValue : inactiveValue)
        }
      />
    )
  }

  if (type === 'quantity') {
    const min = Number(item.qty_min ?? 0)
    const max = Number(item.qty_max ?? 0)
    const step = Number(item.qty_change) || 1
    return (
      <div className='flex items-center gap-2'>
        <Input
          type='number'
          className='[field-sizing:content] h-8 w-24 min-w-16'
          min={min}
          max={max}
          step={step}
          value={firstNumber(value)}
          onChange={(e) => {
            const num = Number(e.target.value)
            if (Number.isNaN(num)) return
            const clamped =
              max > 0 ? Math.min(max, Math.max(min, num)) : Math.max(min, num)
            onChange(clamped)
          }}
        />
        {item.unit && (
          <span className='text-xs text-muted-foreground'>{item.unit}</span>
        )}
      </div>
    )
  }

  if (type === 'quantity_range') {
    const rangeOption = item.rangeOption ?? []
    const min = Number(item.qty_min ?? 0)
    const max = Number(item.qty_max ?? 0)
    const step = Number(item.qty_change) || 1
    return (
      <div className='flex flex-wrap items-center gap-2'>
        <span className='text-xs text-muted-foreground'>{min}</span>
        <input
          type='range'
          className='h-2 w-36 cursor-pointer appearance-none rounded-full bg-muted accent-primary'
          min={min}
          max={max}
          step={step}
          value={firstNumber(value)}
          onChange={(e) =>
            onChange(snapRangeValue(rangeOption, Number(e.target.value)))
          }
        />
        <span className='text-xs text-muted-foreground'>{max}</span>
        <Input
          type='number'
          className='[field-sizing:content] h-8 w-20 min-w-12'
          min={min}
          max={max}
          step={step}
          value={firstNumber(value)}
          onChange={(e) => {
            const num = Number(e.target.value)
            if (Number.isNaN(num)) return
            onChange(snapRangeValue(rangeOption, num))
          }}
        />
        {item.unit && (
          <span className='text-xs text-muted-foreground'>{item.unit}</span>
        )}
      </div>
    )
  }

  if (type === 'radio') {
    return (
      <div className='flex flex-wrap gap-2'>
        {item.subs.map((sub) => {
          const active = Number(sub.id) === Number(value)
          return (
            <button
              key={sub.id}
              type='button'
              onClick={() => onChange(sub.id)}
              className={cn(
                'rounded-md border px-3 py-1.5 text-sm transition-colors',
                active
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-foreground hover:border-primary/50'
              )}
            >
              {sub.option_name}
            </button>
          )
        })}
        {item.unit && (
          <span className='self-center text-xs text-muted-foreground'>
            {item.unit}
          </span>
        )}
      </div>
    )
  }

  if (type === 'area') {
    const countries = groupSubsByCountry(item.subs)
    const countryIndex = resolveCountryIndex(countries, value)
    const cities: CommonConfigSub[] = countries[countryIndex] ?? []
    return (
      <div className='space-y-3'>
        <div className='flex flex-wrap gap-2'>
          {countries.map((country, index) => {
            const active = index === countryIndex
            const iso = String(country[0]?.country ?? '')
            return (
              <button
                key={iso || index}
                type='button'
                onClick={() => {
                  const first = country[0]
                  if (first) onChange(first.id)
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors',
                  active
                    ? 'border-primary bg-primary/5 font-medium text-primary'
                    : 'border-border text-muted-foreground hover:border-primary/40'
                )}
              >
                <img
                  src={`/upload/common/country/${iso}.png`}
                  alt=''
                  className='h-3.5 w-5 object-cover'
                />
                {countryNames[iso] ?? iso}
                {active && <Check className='h-3.5 w-3.5 shrink-0' />}
              </button>
            )
          })}
        </div>
        <div className='flex flex-wrap gap-2'>
          {cities.map((city) => {
            const active = Number(city.id) === Number(value)
            return (
              <button
                key={city.id}
                type='button'
                onClick={() => onChange(city.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors',
                  active
                    ? 'border-primary bg-primary/5 font-medium text-primary'
                    : 'border-border text-muted-foreground hover:border-primary/40'
                )}
              >
                <img
                  src={`/upload/common/country/${String(city.country ?? '')}.png`}
                  alt=''
                  className='h-3.5 w-5 object-cover'
                />
                {city.option_name}
                {active && <Check className='h-3.5 w-3.5 shrink-0' />}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return null
}

interface CascadeControlProps {
  item: CommonConfigOption
  state: CascadeState | undefined
  onSelect: (levelIndex: number, node: CommonCascadeNode) => void
  onQuantityChange: (value: number) => void
  t: ModuleTranslator
}

/** 级联配置项（option_type=cascade，官方 cascade-selector） */
function CascadeControl({
  item,
  state,
  onSelect,
  onQuantityChange,
  t,
}: CascadeControlProps) {
  const selectedIds = state?.selectedIds ?? []
  const levels = getCascadeLevels(item.tree, selectedIds)
  const leaf = getCascadeLeaf(state)
  const ranges = extractCascadeRanges(leaf)
  const bounds = getCascadeBounds(ranges)
  const showQuantity = leaf != null && leaf.fee_type !== 'fixed'
  const step = Number(item.qty_change) || 1

  return (
    <div className='space-y-3'>
      {levels.map((levelItems, levelIndex) => (
        <div key={levelIndex}>
          {item.cascade_group?.[levelIndex]?.group_name && (
            <p className='mb-2 text-sm font-medium'>
              {item.cascade_group[levelIndex].group_name}
            </p>
          )}
          <div className='flex flex-wrap gap-2'>
            {levelItems.map((node) => {
              const active = selectedIds[levelIndex] === node.item_id
              return (
                <button
                  key={node.item_id}
                  type='button'
                  onClick={() => onSelect(levelIndex, node)}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-sm transition-colors',
                    active
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-foreground hover:border-primary/50'
                  )}
                >
                  {node.item_name}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      {showQuantity && (
        <div className='flex flex-wrap items-center gap-2'>
          <span className='text-sm font-medium'>
            {t('cascade_num_choose', '数量')}
          </span>
          <span className='text-xs text-muted-foreground'>{bounds.min}</span>
          <input
            type='range'
            className='h-2 w-36 cursor-pointer appearance-none rounded-full bg-muted accent-primary'
            min={bounds.min}
            max={bounds.max}
            step={step}
            value={state?.quantity ?? bounds.min}
            onChange={(e) =>
              onQuantityChange(
                snapToNearestValid(Number(e.target.value), ranges)
              )
            }
          />
          <span className='text-xs text-muted-foreground'>{bounds.max}</span>
          <Input
            type='number'
            className='[field-sizing:content] h-8 w-20 min-w-12'
            min={bounds.min}
            max={bounds.max}
            value={state?.quantity ?? bounds.min}
            onChange={(e) => {
              const num = Number(e.target.value)
              if (Number.isNaN(num)) return
              onQuantityChange(snapToNearestValid(num, ranges))
            }}
          />
        </div>
      )}
    </div>
  )
}

interface CustomFieldProps {
  field: RemfCustomFieldItem
  value: string
  onChange: (value: string) => void
}

/** 自定义字段控件（官方 custom-goods 组件的原生等价物） */
function CustomFieldControl({ field, value, onChange }: CustomFieldProps) {
  if (field.field_type === 'textarea') {
    return (
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.description}
      />
    )
  }
  if (field.field_type === 'tickbox') {
    return (
      <div className='flex items-center gap-2'>
        <Checkbox
          checked={value === '1'}
          disabled={field.is_required === 1}
          onCheckedChange={(checked) => onChange(checked ? '1' : '0')}
        />
        {field.description && (
          <span className='text-sm text-muted-foreground'>
            {field.description}
          </span>
        )}
      </div>
    )
  }
  if (field.field_type === 'dropdown') {
    const options = (field.field_option ?? '').split(',').filter(Boolean)
    return (
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className='w-full sm:w-56'>
          <SelectValue placeholder={field.description} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt} value={opt}>
              {opt}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }
  return (
    <Input
      type={field.field_type === 'password' ? 'password' : 'text'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.description}
    />
  )
}

/**
 * idcsmart_common（独立资源）配置页原生实现。
 *
 * 数据链路与官方一致：GET /{ns}/product/:id/configoption 初始化 →
 * POST /product/:id/config_option 算价 → POST /{ns}/product/:id/configoption/calculate
 * 重算周期；提交参数结构与官方 formatData/buyNow 相同（含 cascade_configoption）。
 */
export function CommonConfigPage({
  id,
  commonData,
  change,
  module,
}: CommonConfigPageProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { t } = useModuleLang(commonLangModule(module))
  const isGuest = !useAuthStore((state) => state.auth.accessToken)
  const [options, setOptions] = useState<CommonConfigOption[]>([])
  const [form, setForm] = useState<CommonForm>({})
  const [cascadeStates, setCascadeStates] = useState<
    Record<number, CascadeState>
  >({})
  const [cycles, setCycles] = useState<CommonCycleItem[]>([])
  const [onetime, setOnetime] = useState('')
  const [payType, setPayType] = useState('')
  const [cycle, setCycle] = useState('')
  const [qty, setQty] = useState(1)
  const [position, setPosition] = useState<number | undefined>()
  const [customFields, setCustomFields] = useState<RemfCustomFieldItem[]>([])
  const [customObj, setCustomObj] = useState<Record<string, string>>({})
  const [customfield, setCustomfield] = useState<Record<string, unknown>>({})
  const [priceData, setPriceData] = useState<ProductPriceData | undefined>()
  const [priceLoading, setPriceLoading] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const [cartDialog, setCartDialog] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const ruleStateRef = useRef<AdvancedRuleState | null>(null)
  const rulesRef = useRef<CommonConfigOptionData['advanced_rules']>([])
  const initRef = useRef(false)
  const priceSeqRef = useRef(0)
  const currencyPrefix =
    (commonData?.currency_prefix as string | undefined) ?? '¥'

  const configQuery = useQuery({
    queryKey: ['common-config-option', module.apiNamespace, id],
    queryFn: () => fetchCommonConfigOption(id, module.apiNamespace),
    enabled: id > 0,
    retry: false,
  })
  const fieldsQuery = useQuery({
    queryKey: ['remf-custom-fields', id],
    queryFn: () => fetchRemfCustomFields(id),
    enabled: id > 0,
    retry: false,
  })
  const detailQuery = useQuery({
    queryKey: ['cart-goods-detail', id],
    queryFn: () => fetchProductDetail(id),
    enabled: id > 0,
    retry: false,
  })
  const countryQuery = useQuery({
    queryKey: ['country-list'],
    queryFn: () => fetchCountryList(),
    retry: false,
  })
  const countryNames = (countryQuery.data?.data.list ?? []).reduce<
    Record<string, string>
  >((acc, item) => {
    if (item.iso) acc[item.iso] = item.name_zh ?? item.name ?? item.iso
    return acc
  }, {})

  // 初始化：配置项 → 默认值 → 编辑回填 → 高级规则 → 级联状态
  useEffect(() => {
    const data = configQuery.data?.data
    if (!data || initRef.current) return
    if (fieldsQuery.isPending) return
    initRef.current = true

    const prepared = prepareCommonOptions(data.configoptions ?? [])
    ruleStateRef.current = prepareAdvancedRules(prepared)
    const advancedRules = Array.isArray(data.advanced_rules)
      ? data.advanced_rules
      : []
    rulesRef.current = advancedRules

    const fields = fieldsQuery.data?.data.data ?? []
    // 一次性初始化（查询数据就绪后同步灌入，非渲染派生的级联更新）
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCustomFields(fields)
    const initCustom: Record<string, string> = {}
    for (const item of fields) {
      initCustom[item.id] =
        item.field_type === 'tickbox'
          ? item.is_required === 1
            ? '1'
            : '0'
          : ''
    }

    const storedRaw = sessionStorage.getItem('product_information')
    const stored: StoredProductInformation | null = storedRaw
      ? JSON.parse(storedRaw)
      : null
    const isUpdate = Boolean(change) && Boolean(stored?.config_options)

    let initForm = collectCommonForm(prepared)
    let initCycle = resolveDefaultCycle(
      data.common_product?.pay_type,
      data.custom_cycles ?? []
    ).cycle
    const initCascade: Record<number, CascadeState> = {}
    for (const item of prepared) {
      if (item.option_type !== 'cascade' || !item.tree?.length) continue
      initCascade[item.id] = initCascadeState(item.tree)
    }

    if (isUpdate && stored?.config_options) {
      initForm = {
        ...initForm,
        ...applyBackfillForm(prepared, stored.config_options.configoption),
      }
      if (stored.config_options.cycle) initCycle = stored.config_options.cycle
      setQty(stored.qty ?? 1)
      setPosition(stored.position)
      setCustomfield(stored.customfield ?? {})
      const sdf = stored.self_defined_field ?? {}
      for (const key of Object.keys(initCustom)) {
        if (sdf[key] !== undefined) initCustom[key] = sdf[key]
      }
      const savedCascade = stored.config_options.cascade_configoption ?? {}
      for (const item of prepared) {
        if (item.option_type !== 'cascade' || !item.tree?.length) continue
        const restored = restoreCascadeState(
          item.tree,
          savedCascade[String(item.id)]
        )
        if (restored) initCascade[item.id] = restored
      }
    }
    setCustomObj(initCustom)

    const applied = applyAdvancedRules(
      prepared,
      initForm,
      advancedRules,
      ruleStateRef.current
    )
    setOptions(applied.options)
    setForm(applied.form)
    setCascadeStates(initCascade)
    setCycles(data.custom_cycles ?? [])
    setOnetime(
      data.cycles?.onetime === '-1.00' ? '0.00' : (data.cycles?.onetime ?? '')
    )
    setPayType(String(data.common_product?.pay_type ?? ''))
    setCycle(initCycle)
    setInitialized(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configQuery.data, fieldsQuery.isPending, change, id])

  async function runCalcPrice() {
    const seq = ++priceSeqRef.current
    const params = {
      id,
      config_options: {
        configoption: formatCommonConfigoption(options, form),
        cascade_configoption: collectCascadeResults(options, cascadeStates),
        cycle,
        promo_code: customfield.promo_code,
        event_promotion: customfield.event_promotion,
      },
      qty,
    }
    setPriceLoading(true)
    try {
      const res = await fetchProductPrice(id, params)
      if (seq !== priceSeqRef.current) return
      setPriceData(res.data)
      const calc = await fetchCommonConfigCalculate(
        id,
        module.apiNamespace,
        params
      )
      if (seq !== priceSeqRef.current) return
      setCycles(calc.data?.custom_cycles ?? [])
      setOnetime(
        calc.data?.cycles?.onetime === '-1.00'
          ? '0.00'
          : (calc.data?.cycles?.onetime ?? '')
      )
    } catch {
      if (seq === priceSeqRef.current) setPriceData(undefined)
    } finally {
      if (seq === priceSeqRef.current) setPriceLoading(false)
    }
  }

  // 算价（变更防抖 400ms，与 mf_finance 原生配置页一致）
  useEffect(() => {
    if (!initialized || !cycle) return
    const timer = setTimeout(() => {
      runCalcPrice()
    }, 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, cycle, qty, cascadeStates, initialized])

  /** 配置项变更（变更后重新应用高级规则） */
  function onOptionChange(item: CommonConfigOption, value: CommonFormValue) {
    const nextForm: CommonForm = { ...form, [item.id]: value }
    const result = applyAdvancedRules(
      options,
      nextForm,
      rulesRef.current,
      ruleStateRef.current
    )
    setOptions(result.options)
    setForm(result.form)
  }

  function onCascadeSelect(
    item: CommonConfigOption,
    levelIndex: number,
    node: CommonCascadeNode
  ) {
    setCascadeStates((prev) => {
      const current = prev[item.id]
      if (!current) return prev
      return {
        ...prev,
        [item.id]: selectCascadeNode(current, levelIndex, node),
      }
    })
  }

  function onCascadeQuantity(item: CommonConfigOption, value: number) {
    setCascadeStates((prev) => {
      const current = prev[item.id]
      if (!current) return prev
      return { ...prev, [item.id]: { ...current, quantity: value } }
    })
  }

  function validate(): string | null {
    return verifyCustomFields(customFields, customObj)
  }

  function buildParams() {
    return {
      product_id: id,
      config_options: {
        configoption: formatCommonConfigoption(options, form),
        cascade_configoption: collectCascadeResults(options, cascadeStates),
        cycle,
      },
      qty,
      customfield,
      self_defined_field: customObj,
    }
  }

  function requireLogin() {
    navigate({
      to: '/login.htm',
      search: {
        redirect: `${window.location.pathname}${window.location.search}`,
      },
    })
  }

  async function addCart() {
    if (isGuest) {
      requireLogin()
      return
    }
    const error = validate()
    if (error) {
      toast.error(error)
      return
    }
    setSubmitting(true)
    try {
      const res = await addCartItem(buildParams())
      if (res.status === 200) {
        queryClient.invalidateQueries({ queryKey: ['cart'] })
        setCartDialog(true)
      } else {
        toast.error(res.msg || '加入购物车失败')
      }
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function changeCart() {
    const error = validate()
    if (error) {
      toast.error(error)
      return
    }
    if (position === undefined) {
      toast.error('配置信息缺失，请从购物车重新进入')
      return
    }
    const params = buildParams()
    setSubmitting(true)
    try {
      const res = await updateCartItem({
        position,
        product_id: id,
        config_options: params.config_options,
        qty: params.qty,
        customfield: params.customfield,
        self_defined_field: params.self_defined_field,
      })
      toast.success(res.msg || '已修改')
      navigate({ to: '/cart/shoppingCar.htm' })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  function buyNow() {
    if (isGuest) {
      requireLogin()
      return
    }
    const beforeSettle =
      (commonData?.custom_fields as { before_settle?: number } | undefined)
        ?.before_settle === 1
    if (beforeSettle) {
      navigate({ to: '/account.htm' })
      return
    }
    const error = validate()
    if (error) {
      toast.error(error)
      return
    }
    const params = buildParams()
    const storedParams = {
      ...params,
      config_options: {
        ...params.config_options,
        password: undefined,
      },
    }
    sessionStorage.setItem('product_information', JSON.stringify(storedParams))
    window.location.href = `/cart/settlement.htm?id=${id}`
  }

  const loading = configQuery.isLoading
  const isUpdate = change === true
  const basic = configQuery.data?.data.common_product
  const showInfo = priceData?.preview ?? []
  const productName = detailQuery.data?.data.product.name ?? ''
  const originalPrice = Number(priceData?.price ?? 0)
  const totalPrice = Number(priceData?.price_total ?? 0)
  const levelDiscount = Number(priceData?.price_client_level_discount ?? 0)
  const promoDiscount = Number(priceData?.price_promo_code_discount ?? 0)
  const eventDiscount = Number(priceData?.price_event_promotion_discount ?? 0)
  const dueTime = Number(priceData?.due_time ?? 0)
  const plainOptions = options.filter((item) => item.option_type !== 'cascade')
  const cascadeOptions = options.filter(
    (item) => item.option_type === 'cascade'
  )

  return (
    <div className='space-y-4'>
      {loading && (
        <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_330px]'>
          <Card className='gap-0 overflow-hidden py-0'>
            <div className='border-b bg-muted/40 px-5 py-4 sm:px-6'>
              <Skeleton className='h-5 w-2/5' />
            </div>
            <div className='space-y-6 p-5 sm:p-6'>
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className='grid items-start gap-2.5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-4'
                >
                  <Skeleton className='h-4 w-20' />
                  <Skeleton className='h-9 w-full max-w-64' />
                </div>
              ))}
            </div>
          </Card>
          <Skeleton className='hidden h-80 lg:block' />
        </div>
      )}

      {configQuery.error && (
        <Card className='flex flex-col items-center gap-3 py-16 text-center'>
          <p className='text-muted-foreground'>
            配置页加载失败：{getErrorMessage(configQuery.error)}
          </p>
          <Button variant='outline' onClick={() => configQuery.refetch()}>
            重试
          </Button>
        </Card>
      )}

      {!loading && !configQuery.error && initialized && (
        <div className='grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px]'>
          {/* 左侧：配置区 */}
          <Card className='min-w-0 gap-0 overflow-hidden py-0'>
            <div className='divide-y divide-border/70'>
              {basic?.order_page_description && (
                <Section
                  label={productName || t('product_preview', '产品配置')}
                >
                  <div
                    className='text-sm text-muted-foreground'
                    dangerouslySetInnerHTML={{
                      __html: decodeHtml(basic.order_page_description),
                    }}
                  />
                </Section>
              )}

              <Section label={t('config', '配置选项')}>
                <div className='space-y-4'>
                  {plainOptions.map((item) => (
                    <ConfigRow
                      key={item.id}
                      label={item.is_show === 1 ? item.option_name : ''}
                    >
                      <OptionControl
                        item={item}
                        value={form[item.id]}
                        osIconBase={module.osIconBase}
                        countryNames={countryNames}
                        onChange={(value) => onOptionChange(item, value)}
                        t={t}
                      />
                      {item.description && (
                        <p
                          className='mt-1.5 text-xs text-muted-foreground'
                          dangerouslySetInnerHTML={{
                            __html: decodeHtml(item.description),
                          }}
                        />
                      )}
                    </ConfigRow>
                  ))}

                  {cascadeOptions.map((item) => (
                    <ConfigRow
                      key={item.id}
                      label={item.is_show === 1 ? item.option_name : ''}
                    >
                      <CascadeControl
                        item={item}
                        state={cascadeStates[item.id]}
                        onSelect={(levelIndex, node) =>
                          onCascadeSelect(item, levelIndex, node)
                        }
                        onQuantityChange={(value) =>
                          onCascadeQuantity(item, value)
                        }
                        t={t}
                      />
                    </ConfigRow>
                  ))}
                </div>
              </Section>

              {/* 周期 */}
              <Section label={t('cycle', '周期')}>
                {payType === 'onetime' || payType === 'free' ? (
                  <div className='inline-flex flex-col rounded-md border border-primary bg-primary/5 px-4 py-2'>
                    <span className='text-sm font-medium'>
                      {payType === 'free'
                        ? t('product_free', '免费')
                        : t('common_cloud_text6', '一次性')}
                    </span>
                    <span className='text-sm text-primary'>
                      {currencyPrefix}
                      {payType === 'free' ? '0.00' : formatMoney(onetime)}
                    </span>
                  </div>
                ) : (
                  <div className='flex flex-wrap gap-2'>
                    {cycles.map((item) => {
                      const active = String(item.id) === String(cycle)
                      const amount =
                        item.cycle_amount !== '' &&
                        item.cycle_amount !== undefined
                          ? item.cycle_amount
                          : item.amount
                      return (
                        <button
                          key={String(item.id)}
                          type='button'
                          onClick={() => setCycle(String(item.id))}
                          className={cn(
                            'flex flex-col rounded-md border px-4 py-2 text-left transition-colors',
                            active
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/40'
                          )}
                        >
                          <span
                            className={cn(
                              'text-sm',
                              active
                                ? 'font-medium text-primary'
                                : 'text-foreground'
                            )}
                          >
                            {item.name}
                          </span>
                          <span className='text-sm text-muted-foreground'>
                            {currencyPrefix}
                            {formatMoney(amount)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </Section>

              {/* 自定义字段 */}
              {customFields.length > 0 && (
                <Section label={t('other_config', '其他配置')}>
                  <div className='space-y-4'>
                    {customFields.map((field) => (
                      <ConfigRow
                        key={field.id}
                        label={
                          <>
                            {field.is_required === 1 && (
                              <span className='mr-1 text-destructive'>*</span>
                            )}
                            {field.field_name}
                          </>
                        }
                      >
                        <CustomFieldControl
                          field={field}
                          value={customObj[field.id] ?? ''}
                          onChange={(value) =>
                            setCustomObj((prev) => ({
                              ...prev,
                              [field.id]: value,
                            }))
                          }
                        />
                      </ConfigRow>
                    ))}
                  </div>
                </Section>
              )}
            </div>
          </Card>

          {/* 右侧：配置预览（结构对齐官方 .order-right：名称 + 配置明细 → 小计 →
              数量/合计/费用明细 → 购买按钮；无周期商品官方同样拿不到价格，固定显示 0.00） */}
          <Card className='flex w-full shrink-0 flex-col gap-0 overflow-hidden py-0 lg:w-80'>
            <div className='border-b bg-muted/40 px-4 py-3'>
              <h3 className='text-sm font-bold text-foreground'>
                {t('product_preview', '配置预览')}
              </h3>
            </div>
            <div className='p-4'>
              <div className='summary-scroll max-h-72 space-y-2 overflow-y-auto pr-1 text-sm'>
                {/* 官方第一条固定是商品名称，不依赖算价结果 */}
                <div className='flex items-start justify-between gap-3'>
                  <span className='min-w-0 break-words text-foreground'>
                    {productName || String(basic?.name ?? '')}
                  </span>
                </div>
                {showInfo.map((row, index) => (
                  <div
                    key={index}
                    className='flex items-start justify-between gap-3'
                  >
                    <span
                      className='min-w-0 break-words text-muted-foreground'
                      title={`${row.name ? `${row.name}：` : ''}${row.value ?? ''}`}
                    >
                      {row.name ? `${row.name}：` : ''}
                      {stripPreviewPrefix(row.value)}
                    </span>
                    {row.price !== undefined && row.price !== '' && (
                      <span className='shrink-0 text-foreground'>
                        {currencyPrefix}
                        {formatMoney(row.price)}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <hr className='my-3 border-border/70' />

              {/* 小计（官方 .subtotal，固定显示） */}
              <div className='flex items-center justify-between gap-3 text-sm'>
                <span className='text-muted-foreground'>
                  {t('shoppingCar_goodsTotalPrice', '小计')}：
                </span>
                <span className='text-foreground'>
                  {currencyPrefix}
                  {priceLoading ? (
                    <Loader2 className='inline h-4 w-4 animate-spin' />
                  ) : (
                    formatMoney(originalPrice)
                  )}
                </span>
              </div>

              {dueTime > 0 && (
                <p className='mt-3 text-xs text-muted-foreground'>
                  {t('order_due_time', '订购后到期时间')}：
                  {new Date(dueTime * 1000).toLocaleString()}
                </p>
              )}
            </div>

            <div className='mt-auto border-t border-border/70 bg-muted/40 p-4'>
              {Number(basic?.allow_qty ?? 0) > 0 && (
                <div className='mb-3 flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>
                    {t('shoppingCar_goodsNums', '数量')}
                  </span>
                  <div className='flex items-center overflow-hidden rounded-md border border-border'>
                    <button
                      type='button'
                      className='px-2 py-1 text-muted-foreground hover:bg-muted disabled:opacity-40'
                      disabled={qty <= 1}
                      onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                      aria-label='减少数量'
                    >
                      <Minus className='h-3.5 w-3.5' />
                    </button>
                    <span className='min-w-10 px-2 text-center text-sm text-foreground'>
                      {qty}
                    </span>
                    <button
                      type='button'
                      className='px-2 py-1 text-muted-foreground hover:bg-muted disabled:opacity-40'
                      onClick={() => setQty((prev) => prev + 1)}
                      aria-label='增加数量'
                    >
                      <Plus className='h-3.5 w-3.5' />
                    </button>
                  </div>
                </div>
              )}

              <div className='flex items-baseline justify-between gap-2'>
                <span className='text-sm text-muted-foreground'>
                  {t('shoppingCar_tip_text3', '合计')}
                </span>
                <span className='text-2xl font-bold text-primary'>
                  {currencyPrefix}
                  {priceLoading ? (
                    <Loader2 className='inline h-5 w-5 animate-spin' />
                  ) : (
                    formatMoney(totalPrice)
                  )}
                </span>
              </div>

              {originalPrice !== totalPrice && (
                <div className='mt-1 text-right'>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type='button'
                        className='text-xs text-primary hover:underline'
                      >
                        {t('config_free_details', '费用明细')} ∧
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align='end' className='w-72'>
                      <div className='space-y-1.5 text-[13px]'>
                        {levelDiscount !== 0 && (
                          <p>
                            {t('shoppingCar_tip_text2', '等级优惠')}：
                            {currencyPrefix}
                            {formatMoney(levelDiscount)}
                          </p>
                        )}
                        {promoDiscount !== 0 && (
                          <p>
                            {t('shoppingCar_tip_text4', '优惠码')}：
                            {currencyPrefix}
                            {formatMoney(promoDiscount)}
                          </p>
                        )}
                        {eventDiscount !== 0 && (
                          <p>
                            {t('goods_text4', '活动优惠')}：{currencyPrefix}
                            {formatMoney(eventDiscount)}
                          </p>
                        )}
                        <p className='text-muted-foreground'>
                          {t('shoppingCar_original_price', '原价')}：
                          {currencyPrefix}
                          {formatMoney(originalPrice)}
                        </p>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              <div className='mt-4'>
                {isUpdate ? (
                  <Button
                    className='w-full bg-primary py-3 font-bold text-primary-foreground hover:bg-primary/90'
                    disabled={submitting}
                    onClick={changeCart}
                  >
                    {t('product_sure_check', '确认修改')}
                  </Button>
                ) : (
                  <div className='flex gap-2'>
                    <Button
                      className='flex-1 py-3'
                      variant='outline'
                      disabled={submitting}
                      onClick={addCart}
                    >
                      {t('product_add_cart', '加入购物车')}
                    </Button>
                    <Button
                      className='flex-1 bg-primary py-3 font-bold text-primary-foreground hover:bg-primary/90'
                      disabled={submitting}
                      onClick={buyNow}
                    >
                      {t('product_buy_now', '立即购买')}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* 加入购物车成功弹窗 */}
      <Dialog open={cartDialog} onOpenChange={setCartDialog}>
        <DialogContent className='sm:max-w-sm'>
          <DialogTitle className='sr-only'>
            {t('product_tip', '加入购物车成功')}
          </DialogTitle>
          <div className='py-4 text-center'>
            <p className='text-lg font-medium'>
              {t('product_tip', '您已成功加入购物车！')}
            </p>
          </div>
          <DialogFooter className='flex gap-2 sm:justify-center'>
            <Button variant='outline' onClick={() => setCartDialog(false)}>
              {t('product_continue', '继续购物')}
            </Button>
            <Button onClick={() => navigate({ to: '/cart/shoppingCar.htm' })}>
              {t('product_settlement', '去购物车结算')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
