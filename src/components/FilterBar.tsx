import { CalendarDays, RotateCcw, SlidersHorizontal } from 'lucide-react'
import type { AreaType, DeterminantKey, Lens, Region, ThresholdMode } from '../lib/types'
import { DETERMINANT_GROUPS, METRICS, thresholdLabel } from '../lib/metrics'
import { cn } from '../lib/cn'
import { RegionMultiSelect } from './RegionMultiSelect'
import { SegmentedControl } from './ui'

export function FilterBar({
  lens,
  onLensChange,
  year,
  onYearChange,
  yearOptions,
  availableYears,
  areaType,
  onAreaTypeChange,
  regions,
  selectedCodes,
  onSelectedCodesChange,
  thresholdMode,
  onThresholdModeChange,
  determinant,
  onDeterminantChange,
  lag,
  onLagChange,
  showFlags,
  onShowFlagsChange,
  onReset,
}: {
  lens: Lens
  onLensChange: (lens: Lens) => void
  year: number
  onYearChange: (year: number) => void
  yearOptions: number[]
  availableYears: number[]
  areaType: 'all' | AreaType
  onAreaTypeChange: (areaType: 'all' | AreaType) => void
  regions: Region[]
  selectedCodes: Set<string>
  onSelectedCodesChange: (codes: Set<string>) => void
  thresholdMode: ThresholdMode
  onThresholdModeChange: (mode: ThresholdMode) => void
  determinant: DeterminantKey
  onDeterminantChange: (key: DeterminantKey) => void
  lag: number
  onLagChange: (lag: number) => void
  showFlags: boolean
  onShowFlagsChange: (show: boolean) => void
  onReset: () => void
}) {
  return (
    <div className="z-30 border-y border-line bg-paper/92 backdrop-blur-md lg:sticky lg:top-0">
      <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
            <span className="eyebrow">Lensa</span>
            <SegmentedControl
              value={lens}
              label="Lensa data"
              options={[
                { value: 'survey', label: 'Survei' },
                { value: 'program', label: 'Program' },
              ]}
              onChange={(value) => onLensChange(value as Lens)}
              size="sm"
            />
          </div>

          <div className="flex min-w-0 items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
            <span className="eyebrow hidden sm:inline">Tahun</span>
            <div className="hide-scrollbar flex items-center gap-1 overflow-x-auto">
              {yearOptions.map((option) => {
                const enabled = availableYears.includes(option)
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={!enabled}
                    aria-pressed={year === option}
                    onClick={() => onYearChange(option)}
                    title={enabled ? `Tahun ${option}` : `Data ${lens === 'survey' ? 'survei' : 'program'} tidak tersedia untuk ${option}`}
                    className={cn(
                      'tnum rounded-md px-2 py-1 text-[11px] font-semibold transition-colors',
                      year === option ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-paper-deep',
                      !enabled && 'cursor-not-allowed opacity-30 line-through',
                    )}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="eyebrow hidden md:inline">Wilayah</span>
            <SegmentedControl
              value={areaType}
              label="Tipe wilayah"
              options={[
                { value: 'all', label: 'Semua' },
                { value: 'kabupaten', label: 'Kabupaten' },
                { value: 'kota', label: 'Kota' },
              ]}
              onChange={(value) => onAreaTypeChange(value as 'all' | AreaType)}
              size="sm"
            />
            <RegionMultiSelect regions={regions} selected={selectedCodes} onChange={onSelectedCodesChange} />
          </div>

          <button
            type="button"
            onClick={onReset}
            className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-muted transition-colors hover:bg-paper-deep hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line-soft pt-2">
          <label className="flex items-center gap-2 text-[11px] text-muted">
            <span className="font-semibold uppercase tracking-[0.12em]">Determinan</span>
            <select
              value={determinant}
              onChange={(event) => onDeterminantChange(event.target.value as DeterminantKey)}
              className="h-8 max-w-[15rem] rounded-md border border-line bg-white/70 px-2 text-[11px] font-semibold text-ink outline-none focus:border-teal"
            >
              {DETERMINANT_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.keys.map((key) => (
                    <option key={key} value={key}>
                      {METRICS[key].shortLabel}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-2">
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted"
              title="Jeda faktor risiko untuk scatter. Heatmap memakai faktor risiko tahun terpilih."
            >
              Jeda scatter
            </span>
            <SegmentedControl
              value={String(lag)}
              label="Jeda waktu faktor risiko"
              options={[
                { value: '0', label: '0 th' },
                { value: '1', label: '1 th' },
                { value: '2', label: '2 th' },
              ]}
              onChange={(value) => onLagChange(Number(value))}
              size="sm"
            />
          </div>

          <label className="flex items-center gap-2 text-[11px] text-muted">
            <span className="font-semibold uppercase tracking-[0.12em]">Ambang</span>
            <select
              value={thresholdMode}
              onChange={(event) => onThresholdModeChange(event.target.value as ThresholdMode)}
              className="h-8 rounded-md border border-line bg-white/70 px-2 text-[11px] font-semibold text-ink outline-none focus:border-teal"
            >
              {(['who20', 'who10', 'national14', 'province'] as ThresholdMode[]).map((mode) => (
                <option key={mode} value={mode}>
                  {thresholdLabel(mode)}
                </option>
              ))}
            </select>
          </label>

          <label className="ml-auto flex cursor-pointer items-center gap-2 text-[11px] text-muted">
            <input
              type="checkbox"
              checked={showFlags}
              onChange={(event) => onShowFlagsChange(event.target.checked)}
              className="h-3.5 w-3.5 accent-teal"
            />
            Tampilkan penanda data
          </label>
        </div>
      </div>
    </div>
  )
}
