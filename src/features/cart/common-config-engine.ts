/**
 * idcsmart_common（独立资源）配置页引擎：复刻官方插件
 * js/common_product.js 的配置初始值、数量区间、级联树、提交参数，以及
 * clientarea/advanced_config_rules.js 的高级规则（条件/结果过滤 + 选择归一化）。
 *
 * 不依赖官方 Vue2 运行环境，全部为纯函数，由 common-config-page.tsx 消费。
 */

import type {
  CommonAdvancedRule,
  CommonAdvancedRuleTerm,
  CommonAdvancedRuleValue,
  CommonCascadeNode,
  CommonConfigOption,
  CommonConfigSub,
  CommonCycleItem,
  CommonOsVersion,
} from '@/api'

export type CommonFormValue = number | string | Array<number | string> | null
export type CommonForm = Record<string, CommonFormValue>

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function isQuantityType(item: CommonConfigOption): boolean {
  return (
    item.option_type === 'quantity' || item.option_type === 'quantity_range'
  )
}

function selectedValues(value: CommonFormValue | undefined): Array<number | string> {
  if (value === undefined || value === null) return []
  return Array.isArray(value) ? value : [value]
}

// ---------- 数量区间（官方 createArr） ----------

/** 从最小值开始按步长累加，最小值可取 */
export function createStepArray([m, n]: [number, number], step: number): number[] {
  const temp = [m]
  let cur = m
  while (cur < n && cur + step <= n) {
    cur += step
    temp.push(cur)
  }
  return temp
}

/** 数量拖动值修正到最近的合法值（官方 changeRange） */
export function snapRangeValue(rangeOption: number[], value: number): number {
  if (rangeOption.includes(value)) return value
  return rangeOption.reduce((prev, curr) =>
    Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev
  )
}

/** 是否开关的两个取值（官方 calcSwitch：子项 id 升序） */
export function switchValues(item: CommonConfigOption): [number, number] {
  const ids = item.subs.map((sub) => Number(sub.id)).sort((a, b) => a - b)
  return [ids[0] ?? 0, ids[1] ?? 0]
}

// ---------- 配置项预处理与初始值（官方 getConfig） ----------

/** 过滤无子项的配置项，并为数量拖动类生成 rangeOption */
export function prepareCommonOptions(
  raw: CommonConfigOption[]
): CommonConfigOption[] {
  return raw
    .filter((item) => (item.subs?.length ?? 0) > 0)
    .map((item) => {
      const next: CommonConfigOption = { ...item, subs: [...item.subs] }
      if (next.option_type === 'quantity_range') {
        const step = Number(next.qty_change) || 1
        next.subs = [...next.subs].sort(
          (a, b) => Number(a.qty_min) - Number(b.qty_min)
        )
        next.rangeOption = []
        next.subs.forEach((sub) => {
          next.rangeOption!.push(
            ...createStepArray(
              [Number(sub.qty_min), Number(sub.qty_max)],
              step
            )
          )
        })
      }
      return next
    })
}

/**
 * 配置项默认选中值（官方 getConfig 的 configForm reduce）。
 *
 * 数量类官方初始为 `[qty_min]`，提交时 formatCommonConfigoption 统一包成数组，
 * 这里直接存标量，UI 侧无需再处理数组形态。
 */
export function collectCommonForm(options: CommonConfigOption[]): CommonForm {
  const form: CommonForm = {}
  for (const cur of options) {
    const type = cur.option_type
    if (type === 'multi_select') {
      form[cur.id] = [cur.subs[0].id]
    } else if (type === 'quantity' || type === 'quantity_range') {
      form[cur.id] = Number(cur.subs[0].qty_min)
    } else if (type === 'os') {
      form[cur.id] = cur.subs[0].version?.[0]?.id ?? ''
    } else {
      form[cur.id] = cur.subs[0].id
    }
  }
  return form
}

/** 编辑模式回填（官方 changeConfig(true)：数量类取数组首项） */
export function applyBackfillForm(
  options: CommonConfigOption[],
  backfill: Record<string, unknown> | undefined
): CommonForm {
  const form: CommonForm = {}
  for (const [key, value] of Object.entries(backfill ?? {})) {
    const item = options.find((option) => Number(option.id) === Number(key))
    const type = item?.option_type
    if (
      (type === 'quantity' || type === 'quantity_range') &&
      Array.isArray(value)
    ) {
      form[key] = value[0] as CommonFormValue
    } else {
      form[key] = value as CommonFormValue
    }
  }
  return form
}

/** 区域配置项按国家分组（官方 toTree） */
export function groupSubsByCountry(
  subs: CommonConfigSub[]
): CommonConfigSub[][] {
  const grouped = subs.reduce<Record<string, CommonConfigSub[]>>(
    (res, item) => {
      const country = String(item.country ?? '')
      if (res[country]) {
        res[country].push(item)
      } else {
        res[country] = [item]
      }
      return res
    },
    {}
  )
  return Object.values(grouped)
}

/** 当前选中的镜像分组（官方 syncDisplay 的 os 分支） */
export function resolveOsGroup(
  item: CommonConfigOption,
  value: CommonFormValue | undefined
): { group: CommonConfigSub | undefined; versions: CommonOsVersion[] } {
  const group =
    item.subs.find((os) =>
      (os.version ?? []).some((version) => Number(version.id) === Number(value))
    ) ?? item.subs[0]
  return { group, versions: group?.version ?? [] }
}

/** 当前选中的国家分组下标（官方 syncDisplay 的 area 分支） */
export function resolveCountryIndex(
  countries: CommonConfigSub[][],
  value: CommonFormValue | undefined
): number {
  const index = countries.findIndex((country) =>
    country.some((sub) => Number(sub.id) === Number(value))
  )
  return index < 0 ? 0 : index
}

/** 提交参数（官方 formatData：数量类与多选统一为数组） */
export function formatCommonConfigoption(
  options: CommonConfigOption[],
  form: CommonForm
): Record<string, unknown> {
  const temp: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(form)) {
    const item = options.find((option) => Number(option.id) === Number(key))
    const isArrayType =
      item != null &&
      (isQuantityType(item) || item.option_type === 'multi_select')
    temp[key] = isArrayType && !Array.isArray(value) ? [value] : value
  }
  return temp
}

/** 默认周期（官方 getConfig 的 pay_type 分支） */
export function resolveDefaultCycle(
  payType: string | undefined,
  cycles: CommonCycleItem[]
): { cycle: string; curCycle: number } {
  if (payType === 'onetime') return { cycle: 'onetime', curCycle: 0 }
  if (payType === 'free') return { cycle: 'free', curCycle: 0 }
  const index = cycles.findIndex((item) => Number(item.is_default) === 1)
  const target = index !== -1 ? cycles[index] : cycles[0]
  return {
    cycle: target === undefined ? '' : String(target.id),
    curCycle: index !== -1 ? index : 0,
  }
}

// ---------- 级联（官方 common_product.js 级联区块） ----------

export interface CascadeState {
  selectedIds: number[]
  selectedItems: CommonCascadeNode[]
  quantity: number
}

export interface CascadeRange {
  min: number
  max: number
}

/** 叶子节点价格区间（官方 extractValidRanges） */
export function extractCascadeRanges(
  leaf: CommonCascadeNode | null | undefined
): CascadeRange[] {
  if (!leaf?.price?.length) return []
  return leaf.price
    .map((price) => ({ min: Number(price.qty_min), max: Number(price.qty_max) }))
    .filter((range) => range.min > 0 || range.max > 0)
    .sort((a, b) => a.min - b.min)
}

export function getCascadeLeaf(
  state: CascadeState | undefined
): CommonCascadeNode | null {
  const items = state?.selectedItems ?? []
  if (!items.length) return null
  const last = items[items.length - 1]
  return last && last.is_leaf === 1 ? last : null
}

/** 数量上下限（官方 getCascadeTotalMin/Max） */
export function getCascadeBounds(ranges: CascadeRange[]): {
  min: number
  max: number
} {
  if (!ranges.length) return { min: 1, max: 999 }
  return {
    min: ranges[0].min || 1,
    max: Math.max(...ranges.map((range) => range.max)),
  }
}

export function isInAnyRange(value: number, ranges: CascadeRange[]): boolean {
  return ranges.some((range) => value >= range.min && value <= range.max)
}

/** 修正到最近的合法值（官方 snapToNearestValid） */
export function snapToNearestValid(
  value: number,
  ranges: CascadeRange[]
): number {
  if (!ranges.length) return 1
  if (isInAnyRange(value, ranges)) return value
  let closest = ranges[0].min
  let minDist = Math.abs(value - closest)
  for (const range of ranges) {
    const distMin = Math.abs(value - range.min)
    const distMax = Math.abs(value - range.max)
    if (distMin < minDist) {
      minDist = distMin
      closest = range.min
    }
    if (distMax < minDist) {
      minDist = distMax
      closest = range.max
    }
  }
  return closest
}

/** 叶子节点默认数量（官方 updateCascadeQuantity） */
function defaultCascadeQuantity(leaf: CommonCascadeNode | null): number {
  if (!leaf || leaf.fee_type === 'fixed') return 1
  const ranges = extractCascadeRanges(leaf)
  return ranges.length ? ranges[0].min || 1 : 1
}

/** 默认每层选中第一项直到叶子（官方 initCascadeState） */
export function initCascadeState(tree: CommonCascadeNode[]): CascadeState {
  const ids: number[] = []
  const items: CommonCascadeNode[] = []
  let level: CommonCascadeNode[] | undefined = tree
  while (level && level.length > 0) {
    const first: CommonCascadeNode = level[0]
    ids.push(first.item_id)
    items.push(first)
    if (first.is_leaf === 1) break
    level = first.children ?? []
  }
  return {
    selectedIds: ids,
    selectedItems: items,
    quantity: defaultCascadeQuantity(items[items.length - 1] ?? null),
  }
}

/** 在树中查找目标叶子节点的完整路径（官方 findPathInTree） */
export function findCascadePath(
  tree: CommonCascadeNode[] | undefined,
  targetItemId: number
): CommonCascadeNode[] | null {
  if (!tree?.length) return null
  for (const node of tree) {
    if (node.item_id === targetItemId) return [node]
    if (node.children?.length) {
      const childPath = findCascadePath(node.children, targetItemId)
      if (childPath) return [node, ...childPath]
    }
  }
  return null
}

/** 回填级联选中状态（官方 restoreCascadeSelections） */
export function restoreCascadeState(
  tree: CommonCascadeNode[] | undefined,
  saved: { item_id?: number | string; quantity?: number } | undefined
): CascadeState | null {
  if (!tree?.length || !saved) return null
  const path = findCascadePath(tree, Number(saved.item_id))
  if (!path?.length) return null
  return {
    selectedIds: path.map((node) => node.item_id),
    selectedItems: path,
    quantity: Number(saved.quantity) || 1,
  }
}

/** 展示层级（官方 getCascadeDisplayLevels） */
export function getCascadeLevels(
  tree: CommonCascadeNode[] | undefined,
  selectedIds: number[]
): CommonCascadeNode[][] {
  if (!tree?.length) return []
  const levels: CommonCascadeNode[][] = [tree]
  let currentItems = tree
  for (const selectedId of selectedIds) {
    const selectedItem = currentItems.find((item) => item.item_id === selectedId)
    if (selectedItem?.children?.length) {
      levels.push(selectedItem.children)
      currentItems = selectedItem.children
    } else {
      break
    }
  }
  return levels
}

/** 选中某层节点，后续层级自动选第一项直到叶子（官方 handleCascadeSelect） */
export function selectCascadeNode(
  state: CascadeState,
  levelIndex: number,
  node: CommonCascadeNode
): CascadeState {
  const selectedIds = state.selectedIds.slice(0, levelIndex)
  const selectedItems = state.selectedItems.slice(0, levelIndex)
  selectedIds.push(node.item_id)
  selectedItems.push(node)
  let current = node
  while (current.is_leaf === 0 && current.children?.length) {
    const firstChild = current.children[0]
    selectedIds.push(firstChild.item_id)
    selectedItems.push(firstChild)
    current = firstChild
  }
  return {
    selectedIds,
    selectedItems,
    quantity: defaultCascadeQuantity(selectedItems[selectedItems.length - 1] ?? null),
  }
}

/** 单个级联配置项的提交结果（官方 getCascadeResult） */
export function cascadeResult(
  state: CascadeState | undefined
): { item_id: string; quantity: number } | null {
  const leaf = getCascadeLeaf(state)
  if (!leaf) return null
  return {
    item_id: String(leaf.item_id),
    quantity: leaf.fee_type === 'fixed' ? 1 : state?.quantity || 1,
  }
}

/** 全部级联配置项结果（官方 getAllCascadeResults） */
export function collectCascadeResults(
  options: CommonConfigOption[],
  states: Record<number, CascadeState>
): Record<string, { item_id: string; quantity: number }> {
  const results: Record<string, { item_id: string; quantity: number }> = {}
  for (const item of options) {
    if (item.option_type !== 'cascade') continue
    const result = cascadeResult(states[item.id])
    if (result) results[String(item.id)] = result
  }
  return results
}

// ---------- 高级规则（官方 advanced_config_rules.js） ----------

export interface AdvancedRuleBaseline {
  subs: CommonConfigSub[]
  qty_min?: number
  qty_max?: number
  rangeOption?: number[]
}

export interface AdvancedRuleState {
  options: Record<string, AdvancedRuleBaseline>
}

/** 记录各配置项原始子项，规则每次应用前先恢复（官方 prepare） */
export function prepareAdvancedRules(
  options: CommonConfigOption[]
): AdvancedRuleState {
  const state: AdvancedRuleState = { options: {} }
  for (const item of options) {
    state.options[String(item.id)] = {
      subs: clone(item.subs ?? []),
      qty_min: item.qty_min,
      qty_max: item.qty_max,
      rangeOption: clone(item.rangeOption ?? []),
    }
  }
  return state
}

function subIds(item: CommonConfigOption): number[] {
  if (item.option_type === 'os') {
    return item.subs.reduce<number[]>((all, group) => {
      return all.concat((group.version ?? []).map((version) => Number(version.id)))
    }, [])
  }
  return item.subs.map((sub) => Number(sub.id))
}

function termValueMatches(
  item: CommonConfigOption,
  selected: CommonFormValue | undefined,
  value: CommonAdvancedRuleValue
): boolean {
  if (isQuantityType(item)) {
    const quantity = Number(selectedValues(selected)[0])
    const hasMin = value.qty_min !== null && value.qty_min !== undefined && value.qty_min !== ''
    const hasMax = value.qty_max !== null && value.qty_max !== undefined && value.qty_max !== ''
    if (hasMin || hasMax) {
      const min = hasMin ? Number(value.qty_min) : -Infinity
      const max = hasMax ? Number(value.qty_max) : Infinity
      return quantity >= min && quantity <= max
    }
    return false
  }
  const valueId = Number(value.configoption_sub_id)
  return selectedValues(selected).some((selectedId) => Number(selectedId) === valueId)
}

function termMatches(
  item: CommonConfigOption,
  selected: CommonFormValue | undefined,
  term: CommonAdvancedRuleTerm
): boolean {
  const values = Array.isArray(term.values) ? term.values : []
  const matched = values.some((value) => termValueMatches(item, selected, value))
  return term.operator === 'not_in' ? !matched : matched
}

function ruleMatches(
  options: CommonConfigOption[],
  form: CommonForm,
  rule: CommonAdvancedRule
): boolean {
  const conditions = (rule.terms ?? []).filter((term) => term.role === 'condition')
  if (!conditions.length) return false
  const matches = conditions.map((term) => {
    const item = options.find(
      (option) => Number(option.id) === Number(term.configoption_id)
    )
    return item ? termMatches(item, form[item.id], term) : false
  })
  return rule.combine_mode === 'any' || rule.combine_mode === 'or'
    ? matches.some(Boolean)
    : matches.every(Boolean)
}

function filterSubs(item: CommonConfigOption, term: CommonAdvancedRuleTerm): void {
  if (isQuantityType(item)) {
    const termRanges = (term.values ?? []).map(
      (value) => [Number(value.qty_min), Number(value.qty_max)] as [number, number]
    )
    item.subs = item.subs.reduce<CommonConfigSub[]>((all, sub) => {
      let ranges: Array<[number, number]> = [
        [Number(sub.qty_min), Number(sub.qty_max)],
      ]
      if (term.operator === 'not_in') {
        termRanges.forEach((excluded) => {
          ranges = ranges.reduce<Array<[number, number]>>((remaining, range) => {
            if (excluded[1] < range[0] || excluded[0] > range[1]) {
              remaining.push(range)
              return remaining
            }
            if (excluded[0] > range[0]) remaining.push([range[0], excluded[0] - 1])
            if (excluded[1] < range[1]) remaining.push([excluded[1] + 1, range[1]])
            return remaining
          }, [])
        })
      } else {
        ranges = ranges.reduce<Array<[number, number]>>((matched, range) => {
          termRanges.forEach((allowed) => {
            const min = Math.max(range[0], allowed[0])
            const max = Math.min(range[1], allowed[1])
            if (min <= max) matched.push([min, max])
          })
          return matched
        }, [])
      }
      ranges.forEach((range) => {
        const filtered = clone(sub)
        filtered.qty_min = range[0]
        filtered.qty_max = range[1]
        all.push(filtered)
      })
      return all
    }, [])
    return
  }

  const valueIds = (term.values ?? []).map((value) => Number(value.configoption_sub_id))
  const keep = (id: number | string) => {
    const matched = valueIds.indexOf(Number(id)) !== -1
    return term.operator === 'not_in' ? !matched : matched
  }

  if (item.option_type === 'os') {
    item.subs = item.subs
      .map((group) => {
        const filtered = clone(group)
        filtered.version = (group.version ?? []).filter((version) => keep(version.id))
        return filtered
      })
      .filter((group) => (group.version ?? []).length > 0)
  } else {
    item.subs = item.subs.filter((sub) => keep(sub.id))
  }
}

function updateQuantityBounds(
  item: CommonConfigOption,
  baseline: AdvancedRuleBaseline | undefined
): void {
  if (!isQuantityType(item) || !item.subs.length) return
  const mins = item.subs.map((sub) => Number(sub.qty_min))
  const maxs = item.subs.map((sub) => Number(sub.qty_max))
  item.qty_min = Math.min(...mins)
  item.qty_max = Math.max(...maxs)
  if (item.option_type === 'quantity_range') {
    item.rangeOption = (baseline?.rangeOption ?? []).filter((quantity) =>
      item.subs.some(
        (sub) => quantity >= Number(sub.qty_min) && quantity <= Number(sub.qty_max)
      )
    )
  }
}

/** 选择归一化：选中值被规则过滤后回退到首个可用值（官方 normalizeSelection） */
function normalizeSelection(item: CommonConfigOption, form: CommonForm): boolean {
  const current = form[item.id]
  if (isQuantityType(item)) {
    const quantity = Number(selectedValues(current)[0])
    const valid = item.subs.some(
      (sub) => quantity >= Number(sub.qty_min) && quantity <= Number(sub.qty_max)
    )
    if (valid) return false
    const firstQuantity = item.subs.length ? Number(item.subs[0].qty_min) : null
    const nextQuantity: CommonFormValue = Array.isArray(current)
      ? firstQuantity === null
        ? []
        : [firstQuantity]
      : firstQuantity
    if (JSON.stringify(current) === JSON.stringify(nextQuantity)) return false
    form[item.id] = nextQuantity
    return true
  }

  const available = subIds(item)
  if (item.option_type === 'multi_select') {
    const filtered = selectedValues(current).filter((id) =>
      available.includes(Number(id))
    )
    if (!filtered.length && available.length) filtered.push(available[0])
    if (JSON.stringify(filtered) !== JSON.stringify(selectedValues(current))) {
      form[item.id] = filtered
      return true
    }
    return false
  }

  if (!available.includes(Number(current))) {
    const nextValue: CommonFormValue = available.length ? available[0] : null
    if (current === nextValue) return false
    form[item.id] = nextValue
    return true
  }
  return false
}

function restoreOptions(
  options: CommonConfigOption[],
  state: AdvancedRuleState
): void {
  for (const item of options) {
    const baseline = state.options[String(item.id)]
    if (!baseline) continue
    item.subs = clone(baseline.subs)
    item.qty_min = baseline.qty_min
    item.qty_max = baseline.qty_max
    item.rangeOption = clone(baseline.rangeOption ?? [])
  }
}

/**
 * 应用高级规则（官方 apply）：多轮迭代直到选择稳定。
 *
 * 返回新的 options/form（不修改入参），changed 表示选择是否被规则改写。
 */
export function applyAdvancedRules(
  options: CommonConfigOption[],
  form: CommonForm,
  rules: CommonAdvancedRule[],
  state: AdvancedRuleState | null
): { options: CommonConfigOption[]; form: CommonForm; changed: boolean } {
  if (!state || !Array.isArray(rules) || !rules.length) {
    return { options, form, changed: false }
  }

  const nextOptions = clone(options)
  const nextForm: CommonForm = {}
  for (const [key, value] of Object.entries(form)) {
    nextForm[key] = Array.isArray(value) ? [...value] : value
  }

  const maxPasses = Math.max(2, nextOptions.length + rules.length)
  const resultOptionIds = new Set<string>()
  for (const rule of rules) {
    for (const term of rule.terms ?? []) {
      if (term.role === 'result') resultOptionIds.add(String(term.configoption_id))
    }
  }

  let changed = false
  for (let pass = 0; pass < maxPasses; pass++) {
    restoreOptions(nextOptions, state)
    let passChanged = false
    for (const rule of rules) {
      if (rule.enabled === 0 || rule.enabled === '0' || rule.enabled === false) {
        continue
      }
      if (!ruleMatches(nextOptions, nextForm, rule)) continue
      for (const term of (rule.terms ?? []).filter((item) => item.role === 'result')) {
        const item = nextOptions.find(
          (option) => Number(option.id) === Number(term.configoption_id)
        )
        if (!item) continue
        filterSubs(item, term)
        updateQuantityBounds(item, state.options[String(item.id)])
        passChanged = normalizeSelection(item, nextForm) || passChanged
      }
    }
    for (const item of nextOptions) {
      if (resultOptionIds.has(String(item.id))) {
        passChanged = normalizeSelection(item, nextForm) || passChanged
      }
    }
    changed = changed || passChanged
    if (!passChanged) break
  }

  return { options: nextOptions, form: nextForm, changed }
}
