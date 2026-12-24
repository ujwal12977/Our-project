import { useData } from '../contexts/DataContext'
import { cn } from '../lib/utils'

export function AuthorPill({
  authorId,
  prefix,
  className,
}: {
  authorId: string
  prefix?: string
  className?: string
}) {
  const { getAuthorName, getAuthorEmoji } = useData()
  const name = getAuthorName(authorId)
  const emoji = getAuthorEmoji(authorId)

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-[#e8dbca] bg-[#faf4ea] px-2 py-0.5 text-[10.5px] font-bold text-[#65544b]',
        className,
      )}
    >
      <span>{emoji}</span>
      <span>
        {prefix ? `${prefix} ` : ''}
        {name}
      </span>
    </span>
  )
}
