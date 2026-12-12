import { useNavigate } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export function MaintenanceError() {
  const navigate = useNavigate()
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center'>
        <h1 className='text-8xl leading-tight font-bold tabular-nums'>503</h1>
        <span className='font-medium'>站点正在维护</span>
        <p className='text-muted-foreground'>
          当前暂时无法访问，我们正在处理，
          <br />
          很快就会恢复。
        </p>
        <div className='mt-3 flex gap-3'>
          <Button variant='outline' onClick={() => navigate({ to: '/' })}>
            回到首页
          </Button>
        </div>
      </div>
    </div>
  )
}
