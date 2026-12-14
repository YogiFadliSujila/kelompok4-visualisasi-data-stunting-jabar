#!/usr/bin/env node
/**
 * Publish dashboard.json ke Supabase melalui RPC atomik publish_dashboard.
 *
 * Pemakaian:
 *   npm run data:push
 *   npm run data:push -- --dry-run
 *
 * Kredensial dibaca dari .env.seed:
 *   SUPABASE_URL=...
 *   SUPABASE_SERVICE_ROLE_KEY=...
 *
 * Service role key tidak boleh memakai prefix VITE_ dan tidak boleh masuk frontend.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DATA_FILE = path.join(ROOT, 'src', 'data', 'dashboard.json')
const dryRun = process.argv.includes('--dry-run')

function fail(message) {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

function requireEnv(name) {
  const value = process.env[name]?.trim()
  if (!value) fail(`${name} belum diisi. Salin .env.seed.example menjadi .env.seed.`)
  return value
}

const dashboard = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))

for (const key of ['meta', 'regions', 'records', 'province', 'quality']) {
  if (!dashboard[key] || typeof dashboard[key] !== 'object') {
    fail(`dashboard.json tidak memiliki objek "${key}"`)
  }
}

if (!Array.isArray(dashboard.regions) || dashboard.regions.length === 0) {
  fail('dashboard.json tidak memiliki regions')
}
if (!Array.isArray(dashboard.records) || dashboard.records.length === 0) {
  fail('dashboard.json tidak memiliki records')
}
if (dashboard.records.length !== dashboard.regions.length * dashboard.meta.years.length) {
  console.warn(
    `⚠ Jumlah records ${dashboard.records.length} tidak sama dengan regions × years ` +
      `(${dashboard.regions.length} × ${dashboard.meta.years.length}).`,
  )
}

const keys = new Set(dashboard.records.map((record) => `${record.code}|${record.year}`))
if (keys.size !== dashboard.records.length) {
  fail('dashboard.json memiliki duplikat (code, year)')
}

console.log(`Dashboard: ${dashboard.meta.province}`)
console.log(`  Wilayah : ${dashboard.regions.length}`)
console.log(`  Records : ${dashboard.records.length}`)
console.log(`  Tahun   : ${dashboard.meta.years[0]}–${dashboard.meta.years.at(-1)}`)
console.log(`  Generated: ${dashboard.meta.generatedAt}`)

if (dryRun) {
  console.log('\n✓ Dry run selesai. Tidak ada data yang dikirim ke Supabase.\n')
  process.exit(0)
}

const url = requireEnv('SUPABASE_URL')
const serviceRoleKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY')

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

console.log('\nMengirim payload ke RPC publish_dashboard…')
const started = Date.now()
const { data, error } = await supabase.rpc('publish_dashboard', { payload: dashboard })

if (error) {
  fail(`Gagal publish: ${error.message}${error.details ? ` — ${error.details}` : ''}`)
}

const elapsed = ((Date.now() - started) / 1000).toFixed(1)
console.log(`✓ Publish berhasil dalam ${elapsed}s`)
console.log(`  Event ID: ${data?.eventId ?? '—'}`)
console.log(`  Region  : ${data?.regions ?? dashboard.regions.length}`)
console.log(`  Records : ${data?.records ?? dashboard.records.length}`)

console.log('\nMemverifikasi snapshot lewat RPC get_dashboard…')
const { data: snapshot, error: readError } = await supabase.rpc('get_dashboard')
if (readError) fail(`Publish sukses tetapi gagal membaca snapshot: ${readError.message}`)
if (!snapshot || snapshot.regions?.length !== dashboard.regions.length || snapshot.records?.length !== dashboard.records.length) {
  fail('Snapshot Supabase tidak sesuai dengan dashboard.json')
}
console.log(
  `✓ Snapshot OK: ${snapshot.regions.length} wilayah, ${snapshot.records.length} records, ` +
    `${snapshot.province?.length ?? 0} tahun provinsi`,
)
console.log('\nRealtime event sudah dikirim ke dashboard yang sedang terbuka.\n')
