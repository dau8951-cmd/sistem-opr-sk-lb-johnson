# Panduan: Sistem OPR di Cloudflare (Worker + D1)

Cloudflare kini hanya menawarkan Worker (Pages disembunyikan). Projek ini ialah satu Worker yang menghidangkan laman (`public/`) dan API (`src/worker.js`), dengan D1 `opr-sklbj`. Konfigurasi: `wrangler.jsonc`. Pangkalan data D1 dicipta automatik oleh Cloudflare semasa deploy pertama (pengikat `DB` tanpa ID), dan jadual dicipta oleh kod pada permintaan pertama.

## Cara log masuk
- Guru: kod sekolah, sekali sahaja pada telefon. Pentadbir: butang Pentadbir dan PIN.
- Kod dan PIN ialah **Secret** dalam Cloudflare, bukan dalam repo.

## Deploy
1. Workers & Pages > Create application > **Connect GitHub** > repo `sistem-opr-sk-lb-johnson`.
2. Name: `opr-sklbj-baru`. Production branch: `main`. **Root directory: `cloudflare`**. Deploy command biar `npx wrangler deploy`.
3. Deploy. Alamat: `opr-sklbj-baru.<subdomain>.workers.dev`.
4. Projek > Settings > Variables and Secrets > Add, jenis **Secret**: `KOD_SEKOLAH` dan `ADMIN_PIN`. Deploy semula (Retry) selepas itu.

## Masalah biasa
| Keadaan | Penyelesaian |
|---|---|
| KOD_BELUM_DITETAPKAN | Tambah Secret `KOD_SEKOLAH`, kemudian deploy semula |
| Ralat 500 | Binding D1 `DB` tiada; semak `wrangler.jsonc` dan log deploy |

Diuji dengan D1 tiruan (22 semakan pelayan, aliran penuh pelayar). Belum diuji di Cloudflare sebenar.
