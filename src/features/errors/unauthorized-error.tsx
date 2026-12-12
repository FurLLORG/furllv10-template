import { useNavigate, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export function UnauthorisedError() {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center'>
        <h1 className='text-8xl leading-tight font-bold tabular-nums'>401</h1>
        <span className='font-medium'>需要登录</span>
        <p className='text-muted-foreground'>请先登录账号，再访问这个页面。</p>
        <div className='mt-3 flex gap-3'>
          <Button variant='outline' onClick={() => history.go(-1)}>
            返回上一页
          </Button>
          <Button onClick={() => navigate({ to: '/login.htm' })}>去登录</Button>
        </div>
      </div>
    </div>
  )
}
