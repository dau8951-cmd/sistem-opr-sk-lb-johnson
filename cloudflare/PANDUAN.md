# Panduan: Sistem OPR di Cloudflare (Pages + D1)

Projek Pages dicadangkan bernama **opr-sklbj-baru** supaya laman sedia ada `opr-sklbj.pages.dev` tidak tertimpa.
Pangkalan data D1 `opr-sklbj` sudah dicipta; ID-nya sudah ada dalam `wrangler.toml`. Jadual dicipta automatik.

## Cara log masuk (tanpa emel)

- **Guru:** taip **kod sekolah** sekali pada telefon. Telefon mengingatinya, jadi lain kali terus masuk.
- **Pentadbir:** selepas masuk, tekan butang **Pentadbir** di bawah kiri dan taip **PIN pentadbir**.
- Setiap telefon/pelayar dapat satu ID rawak. Guru hanya boleh edit/padam laporan yang dibuat dari peranti sendiri. Pentadbir boleh edit semua.
- 15 cubaan kod/PIN salah dari satu alamat IP menyekat IP itu selama 15 minit.

**Hadnya (jujur):** sesiapa yang tahu kod sekolah boleh masuk sebagai guru. Kalau kod bocor, tukar `KOD_SEKOLAH` di Cloudflare dan bagi kod baharu kepada guru; semua orang perlu menaip semula. Kalau guru tukar telefon atau kosongkan data pelayar, laporan lama miliknya tidak boleh diedit olehnya lagi (pentadbir masih boleh).

## Langkah 1: Sambung repo ke Cloudflare Pages (sudah siap)

Build output directory `public`, Root directory `cloudflare`, tiada build command.

## Langkah 2: Letak D1 dan dua Secret

1. Projek `opr-sklbj-baru` > **Settings** > **Bindings** > **Add** > **D1 database**: Variable name `DB`, pilih `opr-sklbj`.
2. **Settings** > **Variables and Secrets** > **Add**, jenis **Secret**:
   - `KOD_SEKOLAH` = kod untuk guru (contoh `Johnson2026`, jangan guna yang mudah diteka)
   - `ADMIN_PIN` = PIN pentadbir (lain daripada kod sekolah, elok 8 aksara ke atas)
3. Pastikan ditetapkan untuk **Production**. Kemudian **Deployments** > titik tiga pada deploy terkini > **Retry deployment** supaya binding berkuat kuasa.

## Langkah 3: Cuba

Buka `https://opr-sklbj-baru.pages.dev`, taip kod sekolah. Tekan Pentadbir dan taip PIN.

## Jika ada masalah

| Keadaan | Punca | Penyelesaian |
|---|---|---|
| "KOD_BELUM_DITETAPKAN" | Secret `KOD_SEKOLAH` tiada | Langkah 2.2 dan Retry deployment |
| Ralat 500 | Binding `DB` tiada | Langkah 2.1 dan Retry deployment |
| "Terlalu banyak cubaan" | 15 salah dari IP itu | Tunggu 15 minit |

## Apa yang sudah diuji

Pelayan dengan D1 tiruan di atas SQLite (22 semakan: kod, PIN, hak edit, foto, had cubaan) dan aliran penuh dalam pelayar (simpan OPR dengan 4 gambar dan tandatangan, PDF satu muka surat, tab Semakan, PIN pentadbir). **Belum diuji di Cloudflare sebenar.**
