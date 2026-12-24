export function DaisyDoodle({ className = 'w-6 h-6 text-[#d99b9b]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <ellipse cx="20" cy="10" rx="4.2" ry="7" fill="currentColor" opacity="0.6" />
      <ellipse cx="20" cy="30" rx="4.2" ry="7" fill="currentColor" opacity="0.6" />
      <ellipse cx="10" cy="20" rx="7" ry="4.2" fill="currentColor" opacity="0.6" />
      <ellipse cx="30" cy="20" rx="7" ry="4.2" fill="currentColor" opacity="0.6" />
      <ellipse cx="12.8" cy="12.8" rx="4.2" ry="6.5" transform="rotate(-45 12.8 12.8)" fill="currentColor" opacity="0.45" />
      <ellipse cx="27.2" cy="27.2" rx="4.2" ry="6.5" transform="rotate(-45 27.2 27.2)" fill="currentColor" opacity="0.45" />
      <ellipse cx="27.2" cy="12.8" rx="4.2" ry="6.5" transform="rotate(45 27.2 12.8)" fill="currentColor" opacity="0.45" />
      <ellipse cx="12.8" cy="27.2" rx="4.2" ry="6.5" transform="rotate(45 12.8 27.2)" fill="currentColor" opacity="0.45" />
      <circle cx="20" cy="20" r="5" fill="#e6c27a" />
    </svg>
  )
}

export function SparkleDoodle({ className = 'w-5 h-5 text-[#e3bc6e]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10z" />
    </svg>
  )
}

export function LeafSprig({ className = 'w-12 h-8 text-[#9eb095]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 30C20 24 38 14 58 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M22 22c-1-6 3-11 8-12 0 6-3 11-8 12z" fill="currentColor" opacity="0.45" />
      <path d="M27 20c5 1 9 5 9 10-5-1-9-4-9-10z" fill="currentColor" opacity="0.4" />
      <path d="M38 14c0-6 4-10 9-10-1 6-4 10-9 10z" fill="currentColor" opacity="0.5" />
      <path d="M43 13c5 1 9 5 9 9-5 0-9-3-9-9z" fill="currentColor" opacity="0.38" />
    </svg>
  )
}

export function HeartDoodle({ className = 'w-4 h-4 text-[#c98289]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 20.6s-7.5-4.7-7.5-10.2C4.5 7.4 6.8 5.2 9.4 5.2c1.4 0 2.2.7 2.6 1.5.4-.8 1.2-1.5 2.6-1.5 2.6 0 4.9 2.2 4.9 5.2 0 5.5-7.5 10.2-7.5 10.2z" />
    </svg>
  )
}

export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const cls =
    size === 'lg' ? 'h-14 w-14 text-2xl' : size === 'sm' ? 'h-9 w-9 text-base' : 'h-11 w-11 text-lg'
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-2xl border border-[#e6c2c0] bg-[#f9e9e8] shadow-sm ${cls}`}
    >
      <HeartDoodle className={size === 'lg' ? 'h-7 w-7 text-[#c98289]' : 'h-5 w-5 text-[#c98289]'} />
      <SparkleDoodle className="absolute -right-1 -top-1 h-3.5 w-3.5 text-[#e3bc6e]" />
    </div>
  )
}
