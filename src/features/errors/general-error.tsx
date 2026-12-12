import { useNavigate, useRouter } from '@tanstack/react-router'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

type GeneralErrorProps = React.HTMLAttributes<HTMLDivElement> & {
  minimal?: boolean
}

export function GeneralError({
  className,
  minimal = false,
}: GeneralErrorProps) {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <div className={cn('h-svh w-full', className)}>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center'>
        {!minimal && (
          <h1 className='text-8xl leading-tight font-bold tabular-nums'>500</h1>
        )}
        <span className='font-medium'>页面出错了</span>
        <p className='text-muted-foreground'>
          刚才的操作没能完成。请稍后重试，
          <br />
          如果一直失败，请联系客服。
        </p>
        {!minimal && (
          <div className='mt-3 flex gap-3'>
            <Button variant='outline' onClick={() => history.go(-1)}>
              返回上一页
            </Button>
            <Button onClick={() => navigate({ to: '/' })}>回到首页</Button>
          </div>
        )}
      </div>
    </div>
  )
}
