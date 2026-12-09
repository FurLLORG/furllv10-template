import type { ComponentType } from 'react'
import type { NewsItem } from '@/api'
import {
  Activity,
  Award,
  Clock,
  Factory,
  Gamepad2,
  Gauge,
  Headphones,
  Landmark,
  MonitorSmartphone,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react'

/**
 * 官网首页内置静态数据。
 * 仅在对应接口不可用（FurllHome 插件未安装 / 商品分组接口异常）时作为兜底展示，
 * 接口有数据时一律以接口为准。
 */

export type BannerItem = {
  img: string
  title: string
  desc: string
  cta: string
  label: string
  url: string
}

export const BANNERS: BannerItem[] = [
  {
    img: '/images/home/banners/banner-1.png',
    title: '高性能云服务器',
    desc: '优质稳定网络，满血性能释放，高防不惧攻击',
    cta: '立即购买',
    label: '高性能云',
    url: '',
  },
  {
    img: '/images/home/banners/banner-2.png',
    title: '锐驰带宽 轻装上阵',
    desc: '提供高性价比的大带宽云服务器解决方案',
    cta: '立即购买',
    label: '锐驰带宽',
    url: '',
  },
  {
    img: '/images/home/banners/banner-3.png',
    title: 'FurLL 易上云',
    desc: '简单易上手 高性价比的香港云服务器方案',
    cta: '快速上云',
    label: '易上云',
    url: '',
  },
  {
    img: '/images/home/banners/banner-4.png',
    title: 'AI 智防引擎',
    desc: '提供完善高性价比的安全边缘分发服务',
    cta: '立即体验',
    label: '智防引擎',
    url: '',
  },
]

export type HeroSlide = {
  label: string
  title: string
  subtitle: string
  video: string
  cta: string
  url: string
  subCta: string
  subUrl: string
}

/** 首屏默认视频：放在插件静态目录，与后台默认数据保持一致 */
export const DEFAULT_HERO_VIDEO =
  '/plugins/addon/furll_home/template/admin/video/hero-1.webm'

/**
 * 视频 Hero 内置兜底数据。
 * 仅在 FurllHome 插件不可用或后台未配置首屏视频时展示，接口有数据时以接口为准。
 */
export const HERO_SLIDES: HeroSlide[] = [
  {
    label: '官网焕新',
    title: '官网焕新 · 云上新体验',
    subtitle:
      '产品目录、下单支付、自动开通、账单结算与服务支持统一打通；首页即是控制台的入口，让资源采购和后续管理始终在同一条链路上完成。',
    video: DEFAULT_HERO_VIDEO,
    cta: '立即体验',
    url: '/cart/goodsList.htm',
    subCta: '查看详情',
    subUrl: '/#products',
  },
  {
    label: '全球互联',
    title: '全球互联 · 加速无边界',
    subtitle:
      '全球节点就近接入，智能调度与边缘加速协同，让每一次访问都更快、更稳。',
    video: DEFAULT_HERO_VIDEO,
    cta: '立即体验',
    url: '/cart/goodsList.htm',
    subCta: '查看详情',
    subUrl: '/#products',
  },
  {
    label: '安全防护',
    title: '安全防护 · 稳如磐石',
    subtitle:
      '高防清洗、WAF 与全链路监控联动，为业务构建从网络到应用的多层安全防线。',
    video: DEFAULT_HERO_VIDEO,
    cta: '立即体验',
    url: '/cart/goodsList.htm',
    subCta: '查看详情',
    subUrl: '/#products',
  },
  {
    label: '实惠专区',
    title: '实惠专区 · 高性价比',
    subtitle:
      '精选轻量与特惠套餐，按需付费、弹性扩容，把每一分预算都花在刀刃上。',
    video: DEFAULT_HERO_VIDEO,
    cta: '立即体验',
    url: '/cart/goodsList.htm',
    subCta: '查看详情',
    subUrl: '/#products',
  },
  {
    label: '企业客服',
    title: '企业客服 · 专人响应',
    subtitle: '资深工程师与客户成功团队 7×24 小时在线，为关键业务保驾护航。',
    video: DEFAULT_HERO_VIDEO,
    cta: '立即体验',
    url: '/cart/goodsList.htm',
    subCta: '查看详情',
    subUrl: '/#products',
  },
]

export const PRODUCT_TABS = [
  {
    key: 'hot',
    label: '热门',
    products: [
      {
        title: '云服务器 ECS',
        desc: '高性能、高可用的云服务器，支持弹性扩展，适合各种业务场景，提供稳定可靠的计算能力',
        tag: 'HOT',
      },
      {
        title: '对象存储 OSS',
        desc: '海量、安全、低成本的云存储服务，支持多种存储类型，提供99.9%的数据可靠性',
      },
      {
        title: '物理服务器 PM',
        desc: '高性能、独享的物理服务器，高效应对海量业务请求，全链路可观测与告警联动',
      },
      {
        title: '边缘加速 EA',
        desc: '全球分布式CDN节点，加速内容分发，降低访问延迟，提升用户体验',
      },
    ],
  },
  {
    key: 'cn',
    label: '中国',
    products: [
      {
        title: '大带宽限流型云服务器',
        desc: '节点遍布全国 高性价比带宽 流量按量计费 业务弹性缩放自如',
      },
      {
        title: 'GC高频游戏云',
        desc: 'Platinum 8259L/8252C/Ryzen 9950X 多种CPU可选 只为性能而生',
      },
      {
        title: 'PM物理服务器',
        desc: '精选优质网络资源，高性能、独享的物理服务器，保障关键交易与访问不掉线',
      },
      {
        title: 'IDC物理机托管',
        desc: '精选T3以上机房，骨干网络接入，保障您的托管业务永续运行',
      },
    ],
  },
  {
    key: 'global',
    label: '境外',
    products: [
      {
        title: '香港',
        desc: '部署于多个数据中心，满足您的各种上云需求',
      },
      {
        title: '美国',
        desc: '高防与优化线路任您选择，业务上云无忧',
      },
      {
        title: '日本',
        desc: '精品网大带宽服务器 助你在亚太高效部署业务',
      },
      {
        title: '韩国',
        desc: '补充亚太地区节点需求 满足您亚太地区全面覆盖',
      },
    ],
  },
]

export type SolutionTab = {
  id: number
  icon: ComponentType<{ className?: string }>
  name: string
  title: string
  image: string
  features: string[]
}

/**
 * 解决方案区块：固定内容与配图，不读取轮播图接口。
 * 配图直接引用插件后端的 banner 静态文件，避免前端 images 未部署时 404。
 */
export const SOLUTION_TABS: SolutionTab[] = [
  {
    id: 1,
    icon: MonitorSmartphone,
    name: '音视频通信',
    title: '音视频通信',
    image: '/plugins/addon/furll_home/template/admin/img/banners/banner-2.png',
    features: [
      'FurLL 多年音视频领域技术沉淀开放',
      '依托全球加速网络，实现低时延互通',
      '全终端 SDK，云端一体方案，最快 1 天接入',
    ],
  },
  {
    id: 2,
    icon: Gamepad2,
    name: '游戏云',
    title: '游戏云',
    image: '/plugins/addon/furll_home/template/admin/img/banners/banner-1.png',
    features: [
      '高频 CPU 与高速内存，只为性能而生',
      'DDoS 高防盾，轻松应对恶意攻击',
      '全球节点就近接入，玩家体验丝滑',
    ],
  },
  {
    id: 3,
    icon: Landmark,
    name: '金融',
    title: '金融',
    image: '/plugins/addon/furll_home/template/admin/img/banners/banner-4.png',
    features: [
      '等保合规，多重安全防护体系',
      '两地三中心高可用架构',
      '全链路审计，保障数据安全合规',
    ],
  },
  {
    id: 4,
    icon: Factory,
    name: '制造业',
    title: '制造业',
    image: '/plugins/addon/furll_home/template/admin/img/banners/banner-3.png',
    features: [
      '工业互联网平台支撑，设备上云',
      '边缘计算就近处理，降低时延',
      '弹性扩容，从容应对生产高峰',
    ],
  },
]

export const WHY_ITEMS = [
  {
    icon: Gauge,
    title: '弹性计算',
    desc: '您可以在几分钟之内快速根据业务需求，可弹性创建与释放云服务器，轻松应对业务的快速变化。',
    tags: ['快速部署', '成本优化', '业务弹性'],
  },
  {
    icon: SlidersHorizontal,
    title: '多样化配置',
    desc: '提供多种类型的实例、操作系统和软件包。各实例中的 CPU、内存、硬盘和带宽可以灵活调整。',
    tags: ['灵活选择', '定制化服务', '多系统支持'],
  },
  {
    icon: ShieldCheck,
    title: '安全的网络',
    desc: '通过云控制台，切实保证您云上资源的安全性。您还可以完全掌控您的私有网络环境配置等。',
    tags: ['数据保护', '网络隔离', '访问管理', '安全加固'],
  },
  {
    icon: MonitorSmartphone,
    title: '管理简单',
    desc: '可以使用云控制台、进行重启等重要操作，这样管理实例就像管理操作您的计算机一样简单方便。',
    tags: ['一键操作', '直观界面', '管理便捷', '高效运维', '实时监控'],
  },
]

export type StatItem = {
  value: number
  decimals?: number
  suffix: string
  title: string
}

export const NETWORK_STATS: StatItem[] = [
  { value: 2800, suffix: '+', title: '全球覆盖节点' },
  { value: 0.01, decimals: 2, suffix: 's', title: '平均响应时间' },
  { value: 70, suffix: '+', title: '覆盖国家' },
  { value: 130, suffix: 'T', title: '输出带宽' },
]

export const SAMPLE_NEWS: NewsItem[] = [
  {
    id: 1,
    title: 'FurLL 全新一代高性能云服务器正式上线',
    type: '官方公告',
    create_time: 1751952000,
  },
  {
    id: 2,
    title: '关于香港节点网络线路优化的通知',
    type: '网维通知',
    create_time: 1751443200,
  },
  {
    id: 3,
    title: '数据中心机房扩容升级公告',
    type: '官方公告',
    create_time: 1751011200,
  },
  {
    id: 4,
    title: '轻量云服务器新春特惠活动开启',
    type: '业界新闻',
    create_time: 1750492800,
  },
  {
    id: 5,
    title: '安全防护体系全面升级，DDoS 防护能力再提升',
    type: '官方公告',
    create_time: 1749897600,
  },
]

export const FOOTER_STATS = [
  { data: '500+', suffix: '', label: '项 AI 产品及方案' },
  { data: '1000', suffix: '万+', label: '的生态合作伙伴' },
]

export const FOOTER_TRUST = [
  { icon: Award, label: '可靠的 SLA 保障承诺' },
  { icon: Headphones, label: '资深工程师专业支持' },
  { icon: Clock, label: '乐享会员优先响应' },
  { icon: Users, label: '大客户 1V1 专享服务' },
  { icon: Activity, label: '服务可用性' },
]
