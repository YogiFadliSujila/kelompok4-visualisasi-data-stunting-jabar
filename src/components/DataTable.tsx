import { useMemo } from 'react'
import { Download, Flag } from 'lucide-react'
import type { Lens, StuntingRecord } from '../lib/types'
import { formatMetric, lensPrevalence } from '../lib/metrics'
import { fmtCompact, fmtPct, fmtRatio } from '../lib/format'
import { flagShortLabel } from '../lib/flags'
import { cn } from '../lib/cn'
import { ChartCard } from './ui'

const COLUMNS = [
  { key: 'sanitasi', label: 'Sanitasi' },
  { key: 'asi', label: 'ASI' },
  { key: 'bblr', label: 'BBLR' },
  { key: 'fe3Coverage', label: 'Fe3' },
  { key: 'k1', label: 'K1' },
  { key: 'k4', label: 'K4' },
  { key: 'k6', label: 'K6' },
  { key: 'posyanduActivePct', label: 'Posyandu' },
  { key: 'nakesPer10k', label: 'Nakes' },
] as const

function downloadCsv(records: StuntingRecord[], year: number, regionName: (code: string) => string) {
  const header = [
    'kode',
    'wilayah',
    'tahun',
    'prevalensi_survei',
    'prevalensi_program',
    'estimasi_beban',
    'balita_terdata',
    'rasio_terdata_estimasi',
    'balita_ditimbang_mentah',
    'bobot_analisis',
    'ibu_hamil',
    'fe3',
    'k1',
    'k4',
    'k6',
    'bblr',
    'asi',
    'sanitasi',
    'diare_per_1000',
    'posyandu_aktif',
    'bidan_per_1000',
    'nakes_per_10000',
    'flag',
  ]
  const rows = records.map((record) => [
    record.code,
    regionName(record.code),
    year,
    record.surveyPrevalence ?? '',
    record.programPrevalence ?? '',
    record.estimatedBurden ?? '',
    record.recordedCount ?? '',
    record.recordingRatio ?? '',
    record.balitaDitimbang ?? '',
    record.analysisWeight ?? '',
    record.bumil ?? '',
    record.fe3Coverage ?? '',
    record.k1 ?? '',
    record.k4 ?? '',
    record.k6 ?? '',
    record.bblr ?? '',
    record.asi ?? '',
    record.sanitasi ?? '',
    record.diarrheaPer1000 ?? '',
    record.posyanduActivePct ?? '',
    record.bidanPer1000 ?? '',
    record.nakesPer10k ?? '',
    record.flags.join('|'),
  ])
  const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `stunting-jabar-${year}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export function DataTable({
  records,
  year,
  lens,
  onSelectRegion,
  activeCode,
  showFlags,
  regionName,
}: {
  records: StuntingRecord[]
  year: number
  lens: Lens
  onSelectRegion: (code: string) => void
  activeCode: string | null
  showFlags: boolean
  regionName: (code: string) => string
}) {
  const rows = useMemo(
    () => [...records].sort((a, b) => (lensPrevalence(b, lens) ?? 0) - (lensPrevalence(a, lens) ?? 0)),
    [records, lens],
  )

  return (
    <ChartCard
      title="Tabel indikator wilayah"
      subtitle={`Nilai mentah dan turunan · ${year} · lensa ${lens === 'survey' ? 'survei' : 'program'}`}
      actions={
        <button
          type="button"
          onClick={() => downloadCsv(rows, year, regionName)}
          className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white/60 px-2.5 py-1.5 text-[10px] font-semibold text-ink-soft transition-colors hover:border-teal/40 hover:text-teal"
        >
          <Download className="h-3.5 w-3.5" />
          Unduh CSV
        </button>
      }
      caption="Tabel ini adalah alternatif aksesibel untuk peta. Nilai kosong berarti data tidak tersedia atau ditandai; lihat kolom catatan di Metodologi."
      bodyClassName="flex flex-col"
    >
      <p className="mb-1 text-[9px] text-muted lg:hidden">Geser tabel ke samping untuk melihat semua indikator.</p>
      <div className="min-w-0 overflow-x-auto">
        <table className="w-full min-w-[1080px] border-collapse text-left text-[10px]">
          <thead>
            <tr className="border-b border-line text-[8.5px] uppercase tracking-[0.08em] text-muted">
              <th className="sticky left-0 z-10 bg-paper/95 px-2 py-2 font-semibold">Wilayah</th>
              <th className="px-2 py-2 text-right font-semibold">Prevalensi</th>
              <th className="px-2 py-2 text-right font-semibold">Estimasi beban</th>
              <th className="px-2 py-2 text-right font-semibold">Terdata</th>
              <th className="px-2 py-2 text-right font-semibold">Rasio</th>
              {COLUMNS.map((column) => (
                <th key={column.key} className="px-2 py-2 text-right font-semibold">
                  {column.label}
                </th>
              ))}
              <th className="px-2 py-2 text-center font-semibold">Catatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {rows.map((record) => (
              <tr
                key={record.code}
                tabIndex={0}
                aria-label={`Buka profil ${regionName(record.code)}`}
                className={cn(
                  'cursor-pointer bg-white/15 transition-colors hover:bg-white/55',
                  activeCode === record.code && 'bg-amber-soft/30',
                )}
                onClick={() => onSelectRegion(record.code)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') onSelectRegion(record.code)
                }}
              >
                <td className="sticky left-0 z-10 bg-paper/95 px-2 py-1.5 font-semibold text-ink">
                  {regionName(record.code)}
                </td>
                <td className="tnum px-2 py-1.5 text-right font-semibold text-ink">{fmtPct(lensPrevalence(record, lens))}</td>
                <td className="tnum px-2 py-1.5 text-right text-ink-soft">{fmtCompact(record.estimatedBurden)}</td>
                <td className="tnum px-2 py-1.5 text-right text-ink-soft">{fmtCompact(record.recordedCount)}</td>
                <td className="tnum px-2 py-1.5 text-right text-ink-soft">{fmtRatio(record.recordingRatio)}</td>
                {COLUMNS.map((column) => (
                  <td key={column.key} className="tnum px-2 py-1.5 text-right text-ink-soft">
                    {formatMetric(record[column.key], column.key)}
                  </td>
                ))}
                <td className="px-2 py-1.5 text-center">
                  {showFlags && record.flags.length ? (
                    <span
                      className="inline-flex items-center gap-0.5 rounded-full bg-amber-soft/80 px-1.5 py-0.5 text-[8.5px] font-semibold text-amber"
                      title={record.flags.map(flagShortLabel).join(', ')}
                    >
                      <Flag className="h-2.5 w-2.5" />
                      {record.flags.length}
                    </span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted">
        <span>
          Baris: {rows.length} wilayah · sumber: SSGI/SKI + e-PPGBM + Dinas Kesehatan.
        </span>
        <span>Klik baris untuk membuka profil.</span>
      </div>
    </ChartCard>
  )
}
