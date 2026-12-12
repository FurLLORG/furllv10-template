/**
 * 独立资源模块（idcsmart_common）注册与探测。
 *
 * 与 mf_finance 系列（数字 option_type + links 联动）不同，idcsmart_common 的配置项是
 * 字符串 option_type（os/select/multi_select/yes_no/quantity/quantity_range/radio/
 * area/cascade）+ 树形级联 + 高级规则，由 common-config-engine / common-config-page
 * 原生渲染。
 *
 * 命名空间与官方一致：server 自营 → idcsmart_common，reserver 代理 → reidcsmart_common。
 */

import type { CommonModuleNamespace } from '@/api'
import { PRODUCT_MODULES, type ProductModule } from '@/lib/remf-module'

export type CommonModuleType = 'server' | 'reserver'

export interface CommonModule {
  module: 'idcsmart_common'
  type: CommonModuleType
  apiNamespace: CommonModuleNamespace
  /** 镜像图标目录（option_type=os，官方 osIcon 拼接规则） */
  osIconBase: string
}

function createModule(type: CommonModuleType): CommonModule {
  return {
    module: 'idcsmart_common',
    type,
    apiNamespace:
      type === 'server' ? 'idcsmart_common' : 'reidcsmart_common',
    osIconBase: `/plugins/${type}/idcsmart_common/template/clientarea/pc/default/img/idcsmart_common/`,
  }
}

const SERVER_MODULE = createModule('server')
const RESERVER_MODULE = createModule('reserver')

/**
 * 探测商品配置页是否由 idcsmart_common 渲染。
 *
 * 优先用官方 `GET /product/:id/config_option` 返回的 `module` 字段（后端按上游/自营
 * 决定的权威命名空间）；字段缺失时回退到配置页 HTML 里的模块模板路径。
 */
export function detectCommonModule(
  content: string | undefined,
  module?: string
): CommonModule | null {
  if (module === 'idcsmart_common') return SERVER_MODULE
  if (module === 'reidcsmart_common') return RESERVER_MODULE
  if (!content) return null
  if (content.includes('/plugins/reserver/idcsmart_common/')) {
    return RESERVER_MODULE
  }
  if (content.includes('/plugins/server/idcsmart_common/')) {
    return SERVER_MODULE
  }
  return null
}

/** useModuleLang 需要的模块形态（复用 PRODUCT_MODULES 里的 idcsmart_common 词条） */
export function commonLangModule(module: CommonModule): ProductModule {
  const found = PRODUCT_MODULES.find(
    (item) => item.module === module.module && item.type === module.type
  )
  if (!found) {
    throw new Error('idcsmart_common 语言模块未注册')
  }
  return found
}
