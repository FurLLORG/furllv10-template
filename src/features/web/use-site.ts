import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAccount, fetchCommon } from '@/api'
import { useAuthStore } from '@/stores/auth-store'
import { getCachedLogo, cacheLogo } from '@/lib/logo-cache'

/** 站点 logo：接口未返回时先用上次缓存占位，返回后同步缓存（与会员中心侧边栏共用） */
export function useSiteLogo() {
  const commonQuery = useQuery({
    queryKey: ['client-common'],
    queryFn: fetchCommon,
    retry: false,
  })
  const systemLogo = commonQuery.data?.data.system_logo
  const [cachedLogo, setCachedLogo] = useState(() => getCachedLogo())
  if (systemLogo && systemLogo !== cachedLogo) {
    cacheLogo(systemLogo)
    setCachedLogo(systemLogo)
  }
  return systemLogo || cachedLogo || undefined
}

/** 登录用户展示名（用户名 / 公司 / 手机号，取第一个有值的） */
export function useAccountName() {
  const accessToken = useAuthStore((s) => s.auth.accessToken)
  const accountQuery = useQuery({
    queryKey: ['web-nav-account'],
    queryFn: fetchAccount,
    enabled: !!accessToken,
    retry: false,
  })
  return (
    accountQuery.data?.data.account?.username ||
    accountQuery.data?.data.account?.company ||
    accountQuery.data?.data.account?.phone
  )
}
