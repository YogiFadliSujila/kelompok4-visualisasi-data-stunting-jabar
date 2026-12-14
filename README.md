# Peta Risiko Stunting Jawa Barat

Dashboard eksploratif untuk membaca **prevalensi survei**, **beban terdata**, dan **determinan hulu–hilir** stunting di 27 kabupaten/kota Jawa Barat.

> **Temuan utama:** dataset `Persentase Balita Stunting` dari Dinas Kesehatan adalah **e-PPGBM**, bukan prevalensi survei. Pada 2023, rata-rata e-PPGBM 4,9%, sedangkan SSGI/SKI (Kemenkes) 21,5%. Dashboard memakai SSGI/SKI sebagai lensa prevalensi utama dan e-PPGBM sebagai lensa program/pencatatan. Keduanya tidak boleh dipertukarkan.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`.

## Dua tampilan

- **Ringkas (default)**: satu halaman penuh chart, teks minimal, kartu dipadatkan, susunan fluid memakai flexbox. Cocok untuk pemantauan cepat.
- **Laporan**: tampilan panjang dengan narasi, drawer profil wilayah, metodologi, tabel indikator, dan unduh CSV.

Setiap chart di tampilan Ringkas memiliki judul dan satu baris insight maksimal 10 kata. Tinggi baris chart dibatasi agar kartu dalam satu baris selalu sejajar:

| Baris | Mobile | Tablet | Desktop |
|---|---:|---:|---:|
| Peta / Peringkat / Kuadran | 350 px | 355 px | 360 px |
| Tren / Determinan / Pencatatan | 320 px | 325 px | 330 px |
| Heatmap / Kunjungan | 390 px | 395 px | 400 px |

Chart dengan daftar panjang—**Peringkat**, **Kesenjangan pencatatan**, **Profil determinan**, dan **Kunjungan ibu hamil**—menampilkan seluruh data dengan scroll internal. Tinggi card tetap, jadi tidak ada gap antar-board. Heatmap dan Kunjungan memakai lebar penuh agar terbaca. Setiap chart panjang memiliki tombol **Perbesar** untuk membuka tampilan hampir satu layar penuh (94vh, hingga 1800 px) dengan scroll internal.

Gunakan tombol **Laporan** / **Ringkas** di kanan atas untuk berpindah tampilan. Filter dan state tetap sama saat berpindah.

### Desain

Tampilan Ringkas mengikuti layout acuan: shell responsif mengisi lebar layar hingga **2000 px** (margin luar ikut dipakai pada layar besar), sudut 24 px, filter berupa dropdown pill dalam **satu baris** di desktop, dan tipografi **Inter** untuk seluruh UI. Mulai breakpoint **2xl (1536 px)** ukuran KPI, filter, tipografi, dan tinggi chart dinaikkan agar konten ikut membesar. Di mobile filter disembunyikan di balik tombol **Filter**, dan kartu KPI memakai **2 kolom**. Palet tetap memakai warna proyek: paper, ink, teal, amber, sage, dan coral—tanpa mengganti ke ungu/biru dari acuan.

Build produksi:

```bash
npm run build
npm run preview
```

## Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan Vite dev server |
| `npm run build` | Typecheck + build ke `dist/` |
| `npm run preview` | Preview hasil build |
| `npm run data:build` | Regenerasi `src/data/dashboard.json` dan `quality-report.json` dari `data/raw` |
| `npm run data:geo` | Regenerasi GeoJSON tersederhanakan dari batas BIG (butuh Python + GeoPandas) |
| `npm run data:push:dry` | Validasi `dashboard.json` tanpa mengirim ke Supabase |
| `npm run data:push` | Publish `dashboard.json` ke Supabase lewat RPC atomik (butuh `.env.seed`) |
| `npm test` | Unit test data, metrik, dan validasi payload (Vitest) |
| `npm run typecheck` | TypeScript tanpa emit |

## Supabase live (opsional)

Dashboard tetap berjalan tanpa Supabase memakai `src/data/dashboard.json`. Untuk mengaktifkan data live:

1. Buat project Supabase.
2. Buka **SQL Editor**, jalankan `supabase/migrations/202612140001_init_dashboard.sql`.
3. Salin `.env.example` menjadi `.env.local`, lalu isi:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Salin `.env.seed.example` menjadi `.env.seed`, lalu isi:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
5. Jalankan:
   ```bash
   npm run data:push:dry
   npm run data:push
   npm run dev
   ```

Status sumber data tampil di footer tampilan Ringkas dan header tampilan Laporan:

- **Live Supabase**: data berhasil dimuat dan Realtime terhubung.
- **Data lokal**: fallback JSON dipakai karena env belum diisi atau Supabase tidak dapat dihubungi.
- **Supabase · realtime tertunda**: data berhasil dimuat, tetapi koneksi Realtime bermasalah; data tetap diperbarui saat tab kembali aktif.

Alur live:

```text
dashboard.json
  → npm run data:push
  → RPC publish_dashboard(payload)   # ganti data + tulis data_events, satu transaksi
  → Supabase Realtime
  → React memanggil get_dashboard()
  → state dashboard diganti tanpa reload
```

Troubleshooting: jika `publish_dashboard` mengembalikan `DELETE requires a WHERE clause`, jalankan ulang file migration. Supabase memasang `pg_safeupdate`, dan fungsi publish sudah memakai `DELETE ... WHERE true`.

Keamanan:

- Frontend hanya memakai **anon key**; semua tabel dilindungi RLS read-only.
- **Service role key** hanya untuk `.env.seed` atau CI dan tidak boleh memakai prefix `VITE_`.
- RPC `publish_dashboard` hanya dapat dieksekusi `service_role`.
- Realtime hanya mendengarkan `INSERT` pada `data_events`, bukan seluruh baris data.

## Sumber data

Data berasal dari **Open Data Provinsi Jawa Barat**, dengan tambahan dataset prevalensi Kemenkes:

- Prevalensi survei: `od_20735_prevalensi_balita_stunting_brdsrkn_kabupatenkota_v2` (Kemenkes, 2019, 2021–2024; 2020 tidak tersedia).
- Prevalensi program dan jumlah terdata: e-PPGBM Dinas Kesehatan (2014–2025).
- Determinan: tablet Fe3, kunjungan K1/K4/K6, BBLR, ASI eksklusif, sanitasi layak, diare balita, posyandu aktif/total, bidan, nakes gizi.
- Penyebut: ibu hamil, bayi lahir, balita ditimbang.

Semua data berada di `data/raw/`. Detail per dataset, jumlah baris, dan nilai kosong tersedia di panel **Metodologi** dan `src/data/quality-report.json`.

## Model data

`src/data/dashboard.json` berisi:

- `meta`: tahun, ambang, sumber, catatan.
- `regions`: 27 wilayah (18 kabupaten, 9 kota).
- `records`: 27 wilayah × 12 tahun, dengan outcome, determinan, denominator, nilai turunan, input mentah, dan `flags`.
- `province`: agregat Jabar per tahun, termasuk cakupan tiap indikator.
- `quality`: laporan dataset, flag, catatan tahun, dan keterbatasan.

Indikator turunan utama:

- Estimasi beban = prevalensi survei × balita ditimbang.
- Rasio pencatatan = kasus terdata e-PPGBM ÷ estimasi beban.
- Cakupan Fe3 = FE3 ÷ ibu hamil × 100.
- Diare per 1.000 = kasus diare ÷ balita ditimbang × 1.000.
- Posyandu aktif = aktif ÷ total posyandu × 100 (hanya jika 0 < aktif ≤ total).
- Bidan per 1.000 = bidan ÷ ibu hamil × 1.000.
- Nakes gizi per 10.000 = nakes gizi ÷ balita ditimbang × 10.000.

Agregat Jabar memakai rata-rata terbobot/rasio jumlah, bukan rata-rata sederhana 27 persentase. Dua denominator balita ditimbang ekstrem pada 2021 diimputasi dari tahun tetangga untuk agregat; nilai mentah tetap ditandai.

## Struktur aplikasi

```text
src/
  App.tsx                 # komposisi halaman, filter, state, switch Ringkas/Laporan
  components/
    CompactDashboard.tsx  # tampilan Ringkas satu halaman chart (flexbox)
    CompactKpis.tsx       # KPI strip ringkas
    ...                   # peta, peringkat, kuadran, scatter, heatmap, drawer, tabel
  lib/
    metrics.ts            # definisi metrik, agregasi, korelasi, z-score
    insights.ts           # kuadran, narasi wilayah, ringkasan
    useECharts.ts         # lifecycle chart + ResizeObserver
    useDashboardData.ts   # fetch Supabase + Realtime + fallback lokal
    dashboardSource.ts    # RPC get_dashboard, validasi, subscription
    supabase.ts           # client anon read-only
    format.ts             # format angka Indonesia
  data/dashboard.json     # dataset siap pakai / fallback
scripts/
  prepare-data.mjs        # pipeline CSV -> JSON
  seed-supabase.mjs       # publish JSON ke Supabase
  prepare-geo.py          # simplifikasi GeoJSON
supabase/
  migrations/             # schema, RLS, RPC, publication Realtime
public/geo/
  jabar-kabkota.geojson   # 27 fitur, properti code/name/type
```

Stack: **Vite + React + TypeScript + Tailwind CSS + ECharts**, dengan **Supabase opsional** sebagai Postgres + API read-only + Realtime. Tidak ada backend aplikasi yang dikelola sendiri.

## Jendela analisis

- Filter tahun: 2019–2024.
- Jendela gabungan lengkap untuk analisis determinan: **2019, 2021, 2022, 2023**.
- 2020 tidak memiliki prevalensi survei; lensa program e-PPGBM tetap tersedia.
- 2024 memiliki prevalensi survei, tetapi sebagian determinan/denominator belum lengkap.
- Lag 1/2 mengambil determinan dari tahun sebelumnya; scatter menyediakan mode gabungan untuk mengurangi ketidakstabilan 27 titik per tahun.

## Peta

Batas wilayah: **Badan Informasi Geospasial (BIG)**, edisi 2026 Semester 1, melalui repo [dmxsan/indonesia-admin-boundaries](https://github.com/dmxsan/indonesia-admin-boundaries), disederhanakan untuk web. Atribusi BIG wajib dipertahankan. Kode BPS pada GeoJSON divalidasi terhadap 27 kode pada dataset.

## Deploy

Static hosting (Vercel/Netlify):

- Build command: `npm run build`
- Output: `dist`
- Environment variable bila memakai Supabase:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- Tanpa env Supabase, deploy tetap berjalan dengan fallback `dashboard.json`.

Vercel memakai `vercel.json`; Netlify memakai `netlify.toml`. Migration Supabase dijalankan sekali lewat SQL Editor, bukan saat build frontend.

## Keterbatasan

- Hanya 27 titik per tahun; korelasi tidak stabil dan bukan sebab-akibat.
- Data tingkat wilayah tidak dapat disimpulkan ke tingkat individu.
- K1/K4/K6 adalah cakupan layanan, bukan kohort yang sama. Nilai >100% dan K4>K1 ditandai.
- Kasus diare adalah kasus yang dilayani, bukan insiden sebenarnya.
- Angka e-PPGBM dan SSGI/SKI tidak dapat dipertukarkan. Selisihnya adalah indikator pencatatan, bukan sekadar perbedaan prevalensi.
- Tahun 2023 ditandai sebagai perubahan sumber/metode; tahun 2024 sebagian determinan belum lengkap.

## Lisensi dan atribusi

- Data: Open Data Provinsi Jawa Barat; dataset prevalensi Kementerian Kesehatan.
- Batas wilayah: © Badan Informasi Geospasial (BIG), digunakan untuk visualisasi edukatif/non-komersial dengan atribusi.
- Kode aplikasi: silakan gunakan dan adaptasi untuk kebutuhan analisis publik dengan tetap mencantumkan sumber data.
