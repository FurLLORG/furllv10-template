import { useNavigate, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export function NotFoundError() {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center'>
        <h1 className='text-8xl leading-tight font-bold tabular-nums'>404</h1>
        <span className='font-medium'>页面不存在</span>
        <p className='text-muted-foreground'>
          这个地址可能已经失效，或者地址输错了。
        </p>
        <div className='mt-3 flex gap-3'>
          <Button variant='outline' onClick={() => history.go(-1)}>
            返回上一页
          </Button>
          <Button onClick={() => navigate({ to: '/' })}>回到首页</Button>
        </div>
      </div>
    </div>
  )
}
