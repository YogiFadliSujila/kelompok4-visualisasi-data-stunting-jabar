import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../lib/cn'

export interface FilterOption {
  value: string
  label: string
  disabled?: boolean
  group?: string
}

export function FilterSelect({
  label,
  value,
  display,
  options,
  onChange,
  className,
}: {
  label: string
  value: string
  display?: string
  options: FilterOption[]
  onChange: (value: string) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const selected = options.find((option) => option.value === value)
  const shown = display ?? selected?.label ?? value

  useEffect(() => {
    if (!open) return
    const handlePointer = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${shown}`}
        title={`${label}: ${shown}`}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          'flex h-12 w-full items-center justify-between gap-2 rounded-full border border-line-soft bg-white px-3.5 text-left transition-colors hover:border-teal/40 2xl:h-14 2xl:px-4',
          open && 'border-teal/50 ring-2 ring-teal/10',
        )}
      >
        <span className="min-w-0 truncate text-[13px] font-medium text-ink 2xl:text-sm">{shown}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform', open && 'rotate-180')} />
      </button>

      {open ? (
        <div className="absolute left-0 z-50 mt-1.5 min-w-full max-w-[17rem] overflow-hidden rounded-xl border border-line-soft bg-white p-1.5 shadow-xl shadow-ink/10">
          <div className="max-h-72 overflow-y-auto">
            {options.map((option, index) => (
              <div key={`${option.value}-${index}`}>
                {option.group && option.group !== options[index - 1]?.group ? (
                  <p className="px-2.5 pb-1 pt-2 text-[9px] font-bold uppercase tracking-[0.1em] text-muted">
                    {option.group}
                  </p>
                ) : null}
                <button
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  disabled={option.disabled}
                  onClick={() => {
                    if (option.disabled) return
                    onChange(option.value)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                    option.value === value ? 'bg-teal-soft/60 font-semibold text-teal' : 'text-ink-soft hover:bg-paper-deep',
                    option.disabled && 'cursor-not-allowed text-muted line-through opacity-60',
                  )}
                >
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                    {option.value === value ? <Check className="h-3.5 w-3.5" /> : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
