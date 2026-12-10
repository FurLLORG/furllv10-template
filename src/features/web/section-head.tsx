/**
 * 官网区块标题：四个区块共用同一尺度与对齐，避免每段各写一套导致字号/对齐漂移。
 * eyebrow 为标题上方的小标签（如「客户案例」）；light 用于深色区块。
 */
export function SectionHead({
  title,
  desc,
  eyebrow,
  light = false,
}: {
  title: string
  desc?: string
  eyebrow?: string
  light?: boolean
}) {
  return (
    <div className='text-center'>
      {eyebrow && (
        <p
          className={`mb-3 text-sm font-medium ${
            light ? 'text-[#9db8ff]' : 'text-[#0e52ff]'
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={`text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px] ${
          light ? 'text-white' : 'text-[#1a1a1a]'
        }`}
      >
        {title}
      </h2>
      {desc && (
        <p
          className={`mx-auto mt-3 max-w-[760px] text-base leading-relaxed ${
            light ? 'text-white/65' : 'text-[#5f6673]'
          }`}
        >
          {desc}
        </p>
      )}
    </div>
  )
}
