import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'csv-parse/sync'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const RAW = path.join(ROOT, 'data', 'raw')
const OUT_DIR = path.join(ROOT, 'src', 'data')

const DATASETS = [
  {
    id: 'survey_prevalence',
    label: 'Prevalensi balita stunting (SSGI/SKI)',
    institution: 'Kementerian Kesehatan',
    file: 'od_20735_prevalensi_balita_stunting_brdsrkn_kabupatenkota_v2.csv',
    value: 'prevalensi_balita_stunting',
    role: 'outcome',
  },
  {
    id: 'program_prevalence',
    label: 'Persentase balita stunting (e-PPGBM)',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17148_persentase_balita_stunting__kabupatenkota_v3.csv',
    value: 'persentase_balita_stunting',
    role: 'outcome',
  },
  {
    id: 'recorded_count',
    label: 'Jumlah balita stunting terdata (e-PPGBM)',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'jumlah_balita_stunting_berdasarkan_kabupaten_kota_di.csv',
    value: 'jumlah_balita_stunting',
    role: 'outcome',
  },
  {
    id: 'pregnant_women',
    label: 'Jumlah ibu hamil',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17485_jumlah_ibu_hamil_berdasarkan_kabupatenkota_v3.csv',
    value: 'jumlah_ibu_hamil',
    role: 'denominator',
  },
  {
    id: 'births',
    label: 'Jumlah bayi baru lahir',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17556_jumlah_bayi_baru_lahir_berdasarkan_kabupatenkota_v1.csv',
    value: 'jumlah_bayi',
    role: 'denominator',
  },
  {
    id: 'weighed_under_fives',
    label: 'Jumlah balita ditimbang',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17108_jumlah_balita_ditimbang_berdasarkan_kabupatenkota_v4.csv',
    value: 'jumlah_balita',
    role: 'denominator',
  },
  {
    id: 'iron_tablets',
    label: 'Ibu hamil mendapat tablet zat besi',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_15938_jml_ibu_hamil_mendapatkan_tablet_zat_besi__jenis_t_v1.csv',
    value: 'jumlah_bumil',
    dimension: 'jenis_tablet',
    role: 'determinant',
  },
  {
    id: 'anc_visits',
    label: 'Pelayanan kesehatan ibu hamil',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: '17486_persentase_pelayanan_kesehatan_pada_ibu_hamil_b.csv',
    value: 'persentase_kunjungan',
    dimension: 'jenis_kunjungan',
    role: 'determinant',
  },
  {
    id: 'low_birth_weight',
    label: 'Persentase bayi berat badan lahir rendah',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17554_persentase_bayi_berat_badan_lahir_rendah_bblr_brds_v2.csv',
    value: 'persentase_bblr',
    role: 'determinant',
  },
  {
    id: 'exclusive_breastfeeding',
    label: 'Persentase ASI eksklusif',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17369_persentase_pemberian_air_susu_ibu_asi_eksklusif_pa_v3.csv',
    value: 'persentase_pemberian_asi',
    role: 'determinant',
  },
  {
    id: 'sanitation',
    label: 'Persentase keluarga dengan sanitasi layak',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17398_persentase_keluarga_dengan_akses_sanitasi_layak_ja_v1.csv',
    value: 'persentase_sanitasi_layak',
    role: 'determinant',
  },
  {
    id: 'diarrhea',
    label: 'Kasus diare pada balita yang dilayani',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17577_jml_kasus_diare_pada_balita_dilayani_brdsrkn_kabup_v1.csv',
    value: 'jumlah_kasus',
    role: 'determinant',
  },
  {
    id: 'active_posyandu',
    label: 'Jumlah posyandu aktif',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17390_jumlah_posyandu_aktif_berdasarkan_kabupatenkota_v3.csv',
    value: 'jumlah_posyandu_aktif',
    role: 'determinant',
  },
  {
    id: 'total_posyandu',
    label: 'Jumlah posyandu',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_18539_jml_pos_pelayanan_terpadu_posyandu_brdsrkn_kabupat_v1.csv',
    value: 'jumlah_posyandu',
    role: 'determinant',
  },
  {
    id: 'midwives',
    label: 'Jumlah tenaga kebidanan',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: 'od_17164_jumlah_tenaga_kebidanan_berdasarkan_kabupatenkota_v3.csv',
    value: 'jumlah_bidan',
    role: 'determinant',
  },
  {
    id: 'nutrition_staff',
    label: 'Jumlah tenaga kesehatan gizi',
    institution: 'Dinas Kesehatan Jawa Barat',
    file: '17167_jumlah_tenaga_kesehatan_gizi_berdasarkan_kabupa.csv',
    value: 'jumlah_nakes_gizi',
    role: 'determinant',
  },
]

const SURVEY_YEARS = [2019, 2021, 2022, 2023, 2024]
const ANALYSIS_YEARS = [2019, 2021, 2022, 2023]
const ALL_YEARS = Array.from({ length: 12 }, (_, i) => 2014 + i)

const FLAG_LABELS = {
  k1_over_100: 'Cakupan K1 di atas 100%',
  k4_over_100: 'Cakupan K4 di atas 100%',
  k6_over_100: 'Cakupan K6 di atas 100%',
  anc_drop_invalid: 'K4 lebih tinggi dari K1 (urutan kunjungan tidak konsisten)',
  bblr_zero: 'BBLR tercatat 0% (kemungkinan data kosong)',
  asi_over_100: 'ASI eksklusif di atas 100% (tidak valid)',
  sanitasi_zero: 'Sanitasi layak tercatat 0% (kemungkinan data kosong)',
  sanitasi_over_100: 'Sanitasi layak di atas 100% (tidak valid)',
  sanitasi_placeholder_2025: 'Sanitasi 2025 seragam 100% (placeholder)',
  fe_low: 'Cakupan tablet Fe sangat rendah (<20%)',
  fe_over_100: 'Cakupan tablet Fe di atas 100%',
  posyandu_invalid: 'Posyandu aktif 0 atau lebih besar dari total',
  timbang_outlier: 'Balita ditimbang <1.000 (denominator tidak wajar)',
  nakes_zero: 'Tenaga gizi tercatat 0 (kemungkinan data kosong)',
}

function normalizeCode(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits.padStart(4, '0')
}

function parseNumber(value) {
  if (value === null || value === undefined) return null
  let s = String(value).trim().replace(/\u00a0/g, '').replace(/\s/g, '')
  if (!s || s === '-' || s.toLowerCase() === 'null') return null
  if (s.includes(',') && s.includes('.')) s = s.replace(/,/g, '')
  else if (s.includes(',')) s = s.replace(',', '.')
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

function round(value, digits = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function titleCase(value) {
  return String(value)
    .toLowerCase()
    .replace(/\b\w/g, (m) => m.toUpperCase())
    .replace(/\bKabupaten\b/g, 'Kabupaten')
    .replace(/\bKota\b/g, 'Kota')
}

function shortName(name) {
  return titleCase(name).replace(/^Kabupaten /, 'Kab. ')
}

function loadDataset(config) {
  const filePath = path.join(RAW, config.file)
  if (!fs.existsSync(filePath)) throw new Error(`File tidak ditemukan: ${config.file}`)
  const rows = parse(fs.readFileSync(filePath, 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    trim: true,
  })
  const index = new Map()
  const years = new Set()
  const regionsByYear = new Map()
  const regionNames = new Map()
  let missingValues = 0
  let duplicates = 0

  for (const row of rows) {
    const code = normalizeCode(row.kode_kabupaten_kota)
    const year = Number(row.tahun)
    if (!Number.isFinite(year)) throw new Error(`Tahun tidak valid di ${config.file}`)
    const dimension = config.dimension ? String(row[config.dimension] ?? '').trim() : ''
    const key = `${code}|${year}${dimension ? `|${dimension}` : ''}`
    if (index.has(key)) duplicates += 1
    const value = parseNumber(row[config.value])
    if (value === null) missingValues += 1
    index.set(key, value)
    years.add(year)
    regionNames.set(code, row.nama_kabupaten_kota)
    if (!regionsByYear.has(year)) regionsByYear.set(year, new Set())
    regionsByYear.get(year).add(code)
  }

  return {
    ...config,
    rows: rows.length,
    index,
    years: [...years].sort((a, b) => a - b),
    regionsByYear: Object.fromEntries(
      [...regionsByYear.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([year, codes]) => [year, codes.size]),
    ),
    regionNames,
    missingValues,
    duplicates,
  }
}

function get(ds, code, year, dimension = '') {
  return ds.index.get(`${code}|${year}${dimension ? `|${dimension}` : ''}`) ?? null
}

function sumNonNull(values) {
  const valid = values.filter((value) => value !== null && Number.isFinite(value))
  return valid.length ? valid.reduce((a, b) => a + b, 0) : null
}

function weightedMean(pairs) {
  let numerator = 0
  let denominator = 0
  let n = 0
  for (const [value, weight] of pairs) {
    if (value === null || weight === null || !Number.isFinite(value) || !Number.isFinite(weight)) continue
    if (weight <= 0) continue
    numerator += value * weight
    denominator += weight
    n += 1
  }
  return {
    value: denominator > 0 ? numerator / denominator : null,
    n,
    denominator,
  }
}

const loaded = Object.fromEntries(DATASETS.map((ds) => [ds.id, loadDataset(ds)]))

const baseRegionDataset = loaded.program_prevalence
const regionCodes = [...baseRegionDataset.regionNames.keys()].sort()
const regions = regionCodes.map((code) => {
  const rawName = baseRegionDataset.regionNames.get(code)
  return {
    code,
    name: titleCase(rawName),
    shortName: shortName(rawName),
    type: rawName.toUpperCase().startsWith('KOTA') ? 'kota' : 'kabupaten',
  }
})

const regionByCode = new Map(regions.map((region) => [region.code, region]))

function buildRecord(code, year) {
  const surveyPrevalence = get(loaded.survey_prevalence, code, year)
  const programPrevalence = get(loaded.program_prevalence, code, year)
  const recordedCount = get(loaded.recorded_count, code, year)
  const balitaDitimbang = get(loaded.weighed_under_fives, code, year)
  const bumil = get(loaded.pregnant_women, code, year)
  const births = get(loaded.births, code, year)
  const fe1 = get(loaded.iron_tablets, code, year, 'FE1')
  const fe3 = get(loaded.iron_tablets, code, year, 'FE3')
  const k1 = get(loaded.anc_visits, code, year, 'K1')
  const k4 = get(loaded.anc_visits, code, year, 'K4')
  const k6 = get(loaded.anc_visits, code, year, 'K6')
  const bblrRaw = get(loaded.low_birth_weight, code, year)
  const asiRaw = get(loaded.exclusive_breastfeeding, code, year)
  const sanitasiRaw = get(loaded.sanitation, code, year)
  const diarrheaCases = get(loaded.diarrhea, code, year)
  const posyanduActive = get(loaded.active_posyandu, code, year)
  const posyanduTotal = get(loaded.total_posyandu, code, year)
  const midwives = get(loaded.midwives, code, year)
  const nutritionStaff = get(loaded.nutrition_staff, code, year)

  const flags = []

  const fe1Coverage = fe1 !== null && bumil !== null && bumil > 0 ? (fe1 / bumil) * 100 : null
  const fe3Coverage = fe3 !== null && bumil !== null && bumil > 0 ? (fe3 / bumil) * 100 : null

  if (fe3Coverage !== null && fe3Coverage < 20) flags.push('fe_low')
  if (fe3Coverage !== null && fe3Coverage > 100) flags.push('fe_over_100')

  if (k1 !== null && k1 > 100) flags.push('k1_over_100')
  if (k4 !== null && k4 > 100) flags.push('k4_over_100')
  if (k6 !== null && k6 > 100) flags.push('k6_over_100')

  let ancDrop14 = null
  if (k1 !== null && k4 !== null) {
    if (k4 > k1) flags.push('anc_drop_invalid')
    else ancDrop14 = k1 - k4
  }

  let bblr = bblrRaw
  if (bblr !== null && bblr <= 0) {
    flags.push('bblr_zero')
    bblr = null
  }

  let asi = asiRaw
  if (asi !== null && asi > 100) {
    flags.push('asi_over_100')
    asi = null
  }

  let sanitasi = sanitasiRaw
  if (year === 2025 && sanitasi !== null) {
    flags.push('sanitasi_placeholder_2025')
    sanitasi = null
  } else if (sanitasi !== null && sanitasi <= 0) {
    flags.push('sanitasi_zero')
    sanitasi = null
  } else if (sanitasi !== null && sanitasi > 100) {
    flags.push('sanitasi_over_100')
    sanitasi = null
  }

  let diarrheaPer1000 = null
  if (diarrheaCases !== null && balitaDitimbang !== null && balitaDitimbang >= 1000) {
    diarrheaPer1000 = (diarrheaCases / balitaDitimbang) * 1000
  }

  let posyanduActivePct = null
  if (posyanduActive !== null && posyanduTotal !== null && posyanduTotal > 0) {
    if (posyanduActive <= 0 || posyanduActive > posyanduTotal) flags.push('posyandu_invalid')
    else posyanduActivePct = (posyanduActive / posyanduTotal) * 100
  }

  if (balitaDitimbang !== null && balitaDitimbang > 0 && balitaDitimbang < 1000) flags.push('timbang_outlier')

  let nakesPer10k = null
  if (nutritionStaff !== null && balitaDitimbang !== null && balitaDitimbang >= 1000) {
    if (nutritionStaff <= 0) flags.push('nakes_zero')
    else nakesPer10k = (nutritionStaff / balitaDitimbang) * 10000
  }

  const bidanPer1000 = midwives !== null && bumil !== null && bumil > 0 ? (midwives / bumil) * 1000 : null

  const usableWeight = balitaDitimbang !== null && balitaDitimbang >= 1000 ? balitaDitimbang : null
  const estimatedBurden = surveyPrevalence !== null && usableWeight !== null ? (surveyPrevalence / 100) * usableWeight : null
  const programEstimatedBurden =
    programPrevalence !== null && usableWeight !== null ? (programPrevalence / 100) * usableWeight : null
  const recordingRatio =
    recordedCount !== null && estimatedBurden !== null && estimatedBurden > 0 ? recordedCount / estimatedBurden : null
  const surveyProgramGap =
    surveyPrevalence !== null && programPrevalence !== null ? surveyPrevalence - programPrevalence : null

  return {
    code,
    year,
    surveyPrevalence: round(surveyPrevalence),
    programPrevalence: round(programPrevalence),
    recordedCount: round(recordedCount, 0),
    estimatedBurden: round(estimatedBurden, 0),
    programEstimatedBurden: round(programEstimatedBurden, 0),
    recordingRatio: round(recordingRatio, 4),
    surveyProgramGap: round(surveyProgramGap),
    balitaDitimbang: round(balitaDitimbang, 0),
    bumil: round(bumil, 0),
    births: round(births, 0),
    fe3Coverage: round(fe3Coverage),
    fe1Coverage: round(fe1Coverage),
    ancDrop14: round(ancDrop14),
    k1: round(k1),
    k4: round(k4),
    k6: round(k6),
    bblr: round(bblr),
    asi: round(asi),
    sanitasi: round(sanitasi),
    diarrheaPer1000: round(diarrheaPer1000),
    posyanduActivePct: round(posyanduActivePct),
    bidanPer1000: round(bidanPer1000),
    nakesPer10k: round(nakesPer10k),
    inputs: {
      fe1: round(fe1, 0),
      fe3: round(fe3, 0),
      posyanduActive: round(posyanduActive, 0),
      posyanduTotal: round(posyanduTotal, 0),
      diarrheaCases: round(diarrheaCases, 0),
      midwives: round(midwives, 0),
      nutritionStaff: round(nutritionStaff, 0),
    },
    flags,
  }
}

const records = []
for (const region of regions) {
  for (const year of ALL_YEARS) {
    records.push(buildRecord(region.code, year))
  }
}

const byCodeYear = new Map(records.map((record) => [`${record.code}|${record.year}`, record]))

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  if (!sorted.length) return null
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const validWeightsByYear = new Map()
for (const record of records) {
  if (record.balitaDitimbang !== null && record.balitaDitimbang >= 1000) {
    if (!validWeightsByYear.has(record.year)) validWeightsByYear.set(record.year, [])
    validWeightsByYear.get(record.year).push(record.balitaDitimbang)
  }
}
const medianWeightByYear = new Map(
  [...validWeightsByYear.entries()].map(([year, values]) => [year, median(values)]),
)

for (const record of records) {
  const previous = byCodeYear.get(`${record.code}|${record.year - 1}`)
  const next = byCodeYear.get(`${record.code}|${record.year + 1}`)
  let analysisWeight = record.balitaDitimbang
  let weightImputed = false

  if (analysisWeight !== null && analysisWeight < 1000) {
    weightImputed = true
    const neighbours = [previous?.balitaDitimbang, next?.balitaDitimbang].filter(
      (value) => value !== null && value !== undefined && value >= 1000,
    )
    analysisWeight = neighbours.length
      ? median(neighbours)
      : (medianWeightByYear.get(record.year) ?? null)
  }

  record.analysisWeight = round(analysisWeight, 0)
  record.weightImputed = weightImputed

  const usableWeight = record.analysisWeight !== null && record.analysisWeight >= 1000 ? record.analysisWeight : null
  record.estimatedBurden = round(
    record.surveyPrevalence !== null && usableWeight !== null ? (record.surveyPrevalence / 100) * usableWeight : null,
    0,
  )
  record.programEstimatedBurden = round(
    record.programPrevalence !== null && usableWeight !== null
      ? (record.programPrevalence / 100) * usableWeight
      : null,
    0,
  )
  record.recordingRatio = round(
    record.recordedCount !== null && record.estimatedBurden !== null && record.estimatedBurden > 0
      ? record.recordedCount / record.estimatedBurden
      : null,
    4,
  )
  record.diarrheaPer1000 = round(
    record.inputs.diarrheaCases !== null && usableWeight !== null
      ? (record.inputs.diarrheaCases / usableWeight) * 1000
      : null,
  )
  record.nakesPer10k = round(
    record.inputs.nutritionStaff !== null && record.inputs.nutritionStaff > 0 && usableWeight !== null
      ? (record.inputs.nutritionStaff / usableWeight) * 10000
      : null,
  )
}

function provinceYear(year) {
  const rows = regions.map((region) => byCodeYear.get(`${region.code}|${year}`)).filter(Boolean)

  const survey = weightedMean(
    rows.map((record) => [
      record.surveyPrevalence,
      record.analysisWeight !== null && record.analysisWeight >= 1000 ? record.analysisWeight : null,
    ]),
  )
  const program = weightedMean(
    rows.map((record) => [
      record.programPrevalence,
      record.analysisWeight !== null && record.analysisWeight >= 1000 ? record.analysisWeight : null,
    ]),
  )
  const k1 = weightedMean(rows.map((record) => [record.k1, record.bumil]))
  const k4 = weightedMean(rows.map((record) => [record.k4, record.bumil]))
  const k6 = weightedMean(rows.map((record) => [record.k6, record.bumil]))

  const bblr = weightedMean(
    rows.map((record) => [
      record.bblr,
      record.births !== null && record.births > 0 ? record.births : record.analysisWeight,
    ]),
  )
  const asi = weightedMean(
    rows.map((record) => [
      record.asi,
      record.births !== null && record.births > 0 ? record.births : record.analysisWeight,
    ]),
  )
  const sanitasi = weightedMean(rows.map((record) => [record.sanitasi, record.analysisWeight]))

  const recordedCount = sumNonNull(rows.map((record) => record.recordedCount))
  const estimatedBurden = sumNonNull(rows.map((record) => record.estimatedBurden))
  const programEstimatedBurden = sumNonNull(rows.map((record) => record.programEstimatedBurden))

  const fe3Numerator = sumNonNull(rows.map((record) => record.inputs.fe3))
  const fe3Denominator = sumNonNull(rows.map((record) => record.bumil))
  const fe3Coverage =
    fe3Numerator !== null && fe3Denominator !== null && fe3Denominator > 0
      ? (fe3Numerator / fe3Denominator) * 100
      : null

  const diarrheaNumerator = sumNonNull(
    rows
      .filter((record) => record.analysisWeight !== null && record.analysisWeight >= 1000)
      .map((record) => record.inputs.diarrheaCases),
  )
  const diarrheaDenominator = sumNonNull(
    rows
      .filter((record) => record.analysisWeight !== null && record.analysisWeight >= 1000)
      .map((record) => record.analysisWeight),
  )
  const diarrheaPer1000 =
    diarrheaNumerator !== null && diarrheaDenominator !== null && diarrheaDenominator > 0
      ? (diarrheaNumerator / diarrheaDenominator) * 1000
      : null

  const posyanduNumerator = sumNonNull(
    rows
      .filter((record) => record.posyanduActivePct !== null)
      .map((record) => record.inputs.posyanduActive),
  )
  const posyanduDenominator = sumNonNull(
    rows
      .filter((record) => record.posyanduActivePct !== null)
      .map((record) => record.inputs.posyanduTotal),
  )
  const posyanduActivePct =
    posyanduNumerator !== null && posyanduDenominator !== null && posyanduDenominator > 0
      ? (posyanduNumerator / posyanduDenominator) * 100
      : null

  const midwives = sumNonNull(rows.map((record) => record.inputs.midwives))
  const bumilTotal = sumNonNull(rows.map((record) => record.bumil))
  const bidanPer1000 =
    midwives !== null && bumilTotal !== null && bumilTotal > 0 ? (midwives / bumilTotal) * 1000 : null

  const nakesRows = rows.filter(
    (record) =>
      record.analysisWeight !== null &&
      record.analysisWeight >= 1000 &&
      record.inputs.nutritionStaff !== null &&
      record.inputs.nutritionStaff > 0,
  )
  const nakes = sumNonNull(nakesRows.map((record) => record.inputs.nutritionStaff))
  const nakesDenominator = sumNonNull(nakesRows.map((record) => record.analysisWeight))
  const nakesPer10k =
    nakes !== null && nakesDenominator !== null && nakesDenominator > 0
      ? (nakes / nakesDenominator) * 10000
      : null

  const coverage = {
    surveyPrevalence: rows.filter((record) => record.surveyPrevalence !== null).length,
    programPrevalence: rows.filter((record) => record.programPrevalence !== null).length,
    recordedCount: rows.filter((record) => record.recordedCount !== null).length,
    estimatedBurden: rows.filter((record) => record.estimatedBurden !== null).length,
    fe3Coverage: rows.filter((record) => record.fe3Coverage !== null).length,
    k1: rows.filter((record) => record.k1 !== null).length,
    k4: rows.filter((record) => record.k4 !== null).length,
    k6: rows.filter((record) => record.k6 !== null).length,
    bblr: rows.filter((record) => record.bblr !== null).length,
    asi: rows.filter((record) => record.asi !== null).length,
    sanitasi: rows.filter((record) => record.sanitasi !== null).length,
    diarrheaPer1000: rows.filter((record) => record.diarrheaPer1000 !== null).length,
    posyanduActivePct: rows.filter((record) => record.posyanduActivePct !== null).length,
    bidanPer1000: rows.filter((record) => record.bidanPer1000 !== null).length,
    nakesPer10k: rows.filter((record) => record.nakesPer10k !== null).length,
  }

  return {
    year,
    surveyPrevalence: round(survey.value),
    programPrevalence: round(program.value),
    recordedCount: round(recordedCount, 0),
    estimatedBurden: round(estimatedBurden, 0),
    programEstimatedBurden: round(programEstimatedBurden, 0),
    recordingRatio:
      recordedCount !== null && estimatedBurden !== null && estimatedBurden > 0
        ? round(recordedCount / estimatedBurden, 4)
        : null,
    surveyProgramGap:
      survey.value !== null && program.value !== null ? round(survey.value - program.value) : null,
    fe3Coverage: round(fe3Coverage),
    k1: round(k1.value),
    k4: round(k4.value),
    k6: round(k6.value),
    ancDrop14:
      k1.value !== null && k4.value !== null && k1.value >= k4.value ? round(k1.value - k4.value) : null,
    bblr: round(bblr.value),
    asi: round(asi.value),
    sanitasi: round(sanitasi.value),
    diarrheaPer1000: round(diarrheaPer1000),
    posyanduActivePct: round(posyanduActivePct),
    bidanPer1000: round(bidanPer1000),
    nakesPer10k: round(nakesPer10k),
    regionCount: rows.length,
    coverage,
  }
}

const province = ALL_YEARS.map(provinceYear)

const flagCounts = new Map()
for (const record of records) {
  for (const flag of record.flags) {
    if (!flagCounts.has(flag)) flagCounts.set(flag, { code: flag, count: 0, years: {}, examples: [] })
    const entry = flagCounts.get(flag)
    entry.count += 1
    entry.years[record.year] = (entry.years[record.year] ?? 0) + 1
    if (entry.examples.length < 5) {
      const region = regionByCode.get(record.code)
      entry.examples.push(`${region?.shortName ?? record.code} ${record.year}`)
    }
  }
}

const flagReport = [...flagCounts.values()]
  .sort((a, b) => b.count - a.count)
  .map((entry) => ({ ...entry, label: FLAG_LABELS[entry.code] ?? entry.code }))

const datasetReport = DATASETS.map((config) => {
  const ds = loaded[config.id]
  return {
    id: ds.id,
    label: ds.label,
    institution: ds.institution,
    role: ds.role,
    file: ds.file,
    years: [ds.years[0], ds.years[ds.years.length - 1]],
    rows: ds.rows,
    regionsPerYear: ds.regionsByYear,
    missingValues: ds.missingValues,
    duplicates: ds.duplicates,
  }
})

const metricList = [
  ['surveyPrevalence', 'Prevalensi survei (SSGI/SKI)'],
  ['programPrevalence', 'Prevalensi program (e-PPGBM)'],
  ['recordedCount', 'Balita stunting terdata'],
  ['estimatedBurden', 'Estimasi beban'],
  ['fe3Coverage', 'Cakupan tablet Fe3'],
  ['k1', 'Cakupan K1'],
  ['k4', 'Cakupan K4'],
  ['k6', 'Cakupan K6'],
  ['bblr', 'BBLR'],
  ['asi', 'ASI eksklusif'],
  ['sanitasi', 'Sanitasi layak'],
  ['diarrheaPer1000', 'Diare per 1.000 balita'],
  ['posyanduActivePct', 'Posyandu aktif'],
  ['bidanPer1000', 'Bidan per 1.000 ibu hamil'],
  ['nakesPer10k', 'Nakes gizi per 10.000 balita'],
]

const yearCoverage = metricList.map(([key, label]) => ({
  key,
  label,
  years: province.filter((row) => row[key] !== null && row.coverage[key] > 0).map((row) => row.year),
  regionCoverage: Object.fromEntries(province.map((row) => [row.year, row.coverage[key]])),
}))

const dashboard = {
  meta: {
    generatedAt: new Date().toISOString(),
    province: 'Jawa Barat',
    regionCount: regions.length,
    years: ALL_YEARS,
    selectableYears: [2019, 2020, 2021, 2022, 2023, 2024],
    surveyYears: SURVEY_YEARS,
    analysisYears: ANALYSIS_YEARS,
    defaultYear: 2023,
    defaultLens: 'survey',
    defaultDeterminant: 'sanitasi',
    thresholds: {
      whoLow: 10,
      whoHigh: 20,
      whoVeryHigh: 30,
      nationalTarget: 14,
    },
    sourceNotes: [
      'Prevalensi survei berasal dari dataset Kemenkes (SSGI/SKI) 2019, 2021-2024; 2020 tidak tersedia.',
      'Persentase dan jumlah terdata berasal dari e-PPGBM Dinas Kesehatan. Keduanya bukan angka survei populasi.',
      'Pada 2023, e-PPGBM turun tajam (4,9%) sementara SSGI/SKI 21,5%; jangan membaca selisih ini sebagai perubahan nyata tanpa verifikasi metadata.',
      'Estimasi beban = prevalensi survei x balita ditimbang. Kasus terdata = jumlah e-PPGBM. Rasio keduanya bersifat indikatif.',
      'Dua denominator balita ditimbang yang tidak wajar pada 2021 (Kuningan 62 dan Cirebon 142) diimputasi dari tahun tetangga untuk agregat; nilai mentah tetap ditandai.',
    ],
  },
  regions,
  records,
  province,
  quality: {
    datasets: datasetReport,
    flags: flagReport,
    flagLabels: FLAG_LABELS,
    yearCoverage,
    yearNotes: [
      {
        year: 2020,
        title: 'Prevalensi survei tidak tersedia',
        body: 'SSGI/SKI tidak memiliki nilai 2020 pada dataset ini. Lensa program e-PPGBM tetap tersedia, tetapi tidak sebanding langsung dengan lensa survei. Prevalensi program juga naik tajam pada 2020 (10,1%) dibanding 2019 dan 2021 (sekitar 6,9%); kemungkinan perubahan pencatatan atau dampak COVID-19.',
      },
      {
        year: 2023,
        title: 'Perubahan sumber dan metode',
        body: 'Prevalensi e-PPGBM turun tajam, sedangkan SSGI/SKI berada di 21,5%. Gunakan tahun ini untuk perbandingan antarwilayah, bukan untuk klaim penurunan prevalensi.',
      },
      {
        year: 2024,
        title: 'Data determinan belum lengkap',
        body: 'Prevalensi survei tersedia, tetapi beberapa determinan/denominator (bayi lahir, tablet Fe3) belum lengkap. Analisis determinan dengan lag perlu dibaca sebagai indikatif.',
      },
      {
        year: 2025,
        title: 'Data program belum lengkap',
        body: 'Sebagian data posyandu dan prevalensi survei belum tersedia. Tahun ini hanya cocok untuk tinjauan beban terdata, bukan analisis lengkap.',
      },
    ],
    caveats: [
      'Hanya 27 titik per tahun. Korelasi tingkat wilayah tidak stabil dan bukan hubungan sebab-akibat.',
      'Data tingkat wilayah tidak dapat langsung disimpulkan ke tingkat individu (ecological fallacy).',
      'Kasus diare adalah kasus yang dilayani, bukan insiden sebenarnya. Wilayah dengan layanan lebih baik dapat tampak memiliki kasus lebih banyak.',
      'K1/K4/K6 adalah cakupan layanan, bukan kohort ibu hamil yang sama. Nilai di atas 100% dan K4>K1 menunjukkan masalah denominator/definisi.',
      'Angka e-PPGBM dan SSGI/SKI tidak dapat dipertukarkan. Selisih keduanya adalah indikator pencatatan, bukan sekadar perbedaan prevalensi.',
    ],
  },
}

fs.mkdirSync(OUT_DIR, { recursive: true })
fs.writeFileSync(path.join(OUT_DIR, 'dashboard.json'), `${JSON.stringify(dashboard, null, 2)}\n`)
fs.writeFileSync(
  path.join(OUT_DIR, 'quality-report.json'),
  `${JSON.stringify(
    {
      generatedAt: dashboard.meta.generatedAt,
      datasets: datasetReport,
      flags: flagReport,
      yearCoverage,
      yearNotes: dashboard.quality.yearNotes,
      caveats: dashboard.quality.caveats,
    },
    null,
    2,
  )}\n`,
)

console.log(`OK: ${regions.length} wilayah x ${ALL_YEARS.length} tahun = ${records.length} baris`)
console.log(`Output: ${path.relative(ROOT, path.join(OUT_DIR, 'dashboard.json'))}`)
console.log(`Flag: ${flagReport.map((flag) => `${flag.code}=${flag.count}`).join(', ')}`)
