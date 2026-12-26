# Panduan: Sistem OPR di Cloudflare (Pages + D1)

Nama projek Pages yang dicadangkan ialah **opr-sklbj-baru**, supaya laman sedia ada `opr-sklbj.pages.dev` **tidak tertimpa**. Alamat baharu: `https://opr-sklbj-baru.pages.dev`.

Pangkalan data D1 bernama `opr-sklbj` sudah dicipta dalam akaun Cloudflare awak (ID sudah dimasukkan dalam `wrangler.toml`). Jadual dicipta automatik pada permintaan pertama.

## Langkah 1: Sambung repo GitHub ke Cloudflare Pages

1. Cloudflare Dashboard > **Workers & Pages** > **Create** > tab **Pages** > **Connect to Git**.
2. Pilih repo `dau8951-cmd/sistem-opr-sk-lb-johnson`, klik **Begin setup**.
3. Project name: `opr-sklbj-baru`. Production branch: `main`.
4. Build settings:
   - Framework preset: **None**
   - Build command: *(kosongkan)*
   - Build output directory: `public`
   - Root directory (Advanced): `cloudflare`
5. **Save and Deploy**. Tunggu sehingga siap. Pada ketika ini halaman akan buka tetapi sistem belum boleh digunakan (belum ada log masuk), dan itu betul.

## Langkah 2: Lindungi laman dengan Cloudflare Access

1. Dashboard > **Zero Trust**. Kali pertama ia minta nama team (contoh `sklbj`). Pilih pelan **Free**.
   Nama team menjadi `sklbj.cloudflareaccess.com`. Catat nama penuh ini.
2. **Access** > **Applications** > **Add an application** > **Self-hosted**.
3. Application name: `OPR SK LB Johnson`.
   Public hostname: `opr-sklbj-baru.pages.dev`. Tambah satu lagi hos `*.opr-sklbj-baru.pages.dev` supaya pautan pratonton pun dilindungi.
4. Identity providers: pastikan **One-time PIN** dihidupkan. Guru log masuk dengan menaip emel DELIMa, dan sistem hantar kod 6 digit ke emel itu.
5. Policy: **Allow**, Include: **Emails ending in** `@moe-dl.edu.my`.
   Ini membenarkan semua emel DELIMa **cuba** log masuk. Hanya emel yang didaftarkan pentadbir dalam sistem yang boleh nampak data.
6. Simpan. Buka aplikasi itu semula dan salin **Application Audience (AUD) Tag**, rentetan panjang huruf dan nombor.

Had percuma Cloudflare Access ialah 50 pengguna. Lebih daripada itu ia berbayar. Kalau guru lebih 50, bagitahu aku dan aku tukar log masuk kepada cara lain.

## Langkah 3: Isi tiga nilai dalam `cloudflare/wrangler.toml`

Dalam GitHub, buka fail `cloudflare/wrangler.toml`, klik ikon pensel, dan ganti:

```toml
ADMIN_EMAIL = "emel-awak@moe-dl.edu.my"        # emel DELIMa awak, pentadbir pertama
ACCESS_TEAM_DOMAIN = "sklbj.cloudflareaccess.com"   # dari Langkah 2.1
ACCESS_AUD = "tampal-AUD-tag-di-sini"          # dari Langkah 2.6
```

**Commit changes**. Cloudflare deploy semula secara automatik (1 hingga 2 minit). Tiga nilai ini bukan rahsia.

## Langkah 4: Buka sistem dan daftar guru

1. Buka `https://opr-sklbj-baru.pages.dev`, taip emel DELIMa awak, masukkan kod 6 digit dari emel.
2. Sistem nampak awak sebagai pentadbir. Di bawah kiri, klik **Urus guru** dan masukkan emel guru satu persatu.
3. Hantar pautan di WhatsApp.

## Jika ada masalah

| Keadaan | Punca biasa | Penyelesaian |
|---|---|---|
| "Emel anda tidak dapat dikesan" | `ACCESS_TEAM_DOMAIN` atau `ACCESS_AUD` salah, atau laman tidak dilindungi Access | Semak Langkah 2 dan 3, tiada ruang kosong dalam nilai |
| "belum didaftarkan" | Emel tiada dalam senarai | Pentadbir tambah di Urus guru |
| Ralat 500 / D1 | Binding `DB` tak ditemui | Settings projek > Bindings > D1: `DB` = `opr-sklbj` |
| Skrin tersangkut "Menyemak akaun" | Sesi Access tamat | Muat semula halaman |

## Keselamatan

- Token Access disahkan di server (tandatangan, issuer, audience, tarikh tamat), bukan hanya dipercayai.
- Semua peraturan akses (siapa boleh edit, padam, tandatangan semakan, urus pilihan) dikuatkuasakan di server.
- Jangan tetapkan pemboleh ubah `ALLOW_DEV_HEADER`. Ia hanya untuk ujian tempatan (`.dev.vars`).
- Gambar disimpan dalam D1 (dikecilkan dahulu). Untuk jumlah besar, aktifkan R2 kemudian.

## Apa yang sudah diuji

Pelayan dan UI diuji dengan D1 tiruan di atas SQLite dan token Access yang ditandatangani sendiri: 39 semakan peraturan akses, 8 semakan token, dan aliran penuh dalam pelayar (daftar guru, simpan OPR dengan 4 gambar dan tandatangan, PDF satu muka surat, tab Semakan). **Belum diuji di Cloudflare sebenar**, jadi deploy pertama ialah ujian sebenar.
