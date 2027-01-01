# Sumbangan PIBG SK LB Johnson

Satu halaman dengan tiga tab: *Daftar Akaun*, *Bendahari* dan *Guru Kelas*. Ibu bapa daftar sekali, kemudian terus ke bayaran. Tiada Google Apps Script. Semua rekod disimpan sebagai fail dalam repo GitHub **private** `data-pibg-sklbj`.

> Repo kod ini public. Jangan letak rekod murid, slip, cop PIBG, token atau password di sini.

## Cara ia berfungsi

| Bahagian | Tempat |
|---|---|
| Halaman (`public/`) dan API (`src/index.js`) | Repo ini, dijalankan oleh Cloudflare Workers |
| Rekod `rekod/`, slip `slip/`, nombor resit `resit/`, akaun ibu bapa `akaun/`, akaun bendahari `bendahari/`, kod guru `guru.json`, `cop.png` | Repo private `sekolah-5446-cm1-netizen/data-pibg-sklbj` |
| Token GitHub dan App Password Gmail | Secret di Cloudflare sahaja |

## Pasang

1. **Token GitHub.** Buka https://github.com/settings/personal-access-tokens/new semasa log masuk sebagai `sekolah-5446-cm1-netizen`, pemilik repo data. Pilih *Only select repositories* dan pilih `data-pibg-sklbj` sahaja. Di bawah *Repository permissions*, tetapkan *Contents* kepada *Read and write*. Salin token.
2. **Cloudflare.** Worker `sumbangan-pibg-sklbj` dibina daripada fork `sekolah-5446-cm1-netizen/sistem-opr-sk-lb-johnson`, branch `sumbangan-pibg`, *root directory* `/sumbangan-pibg`. Untuk kemas kini, buka branch itu dalam fork dan tekan *Sync fork*. Cloudflare deploy sendiri selepas itu. Untuk pasang di akaun lain, pilih *Create application*, *GitHub*, kemudian guna nama, branch dan *root directory* yang sama.
3. **Secret.** Dalam *Settings*, *Variables and Secrets* Worker itu, tambah *Secret* `GITHUB_TOKEN` dengan token dari langkah 1. Kalau Gmail sudah sedia, tambah juga `GMAIL_USER` dan `GMAIL_APP_PASSWORD` (lihat bawah).
4. **Daftar bendahari pertama serta-merta.** Buka alamat `workers.dev` yang diberi, pergi ke tab *Bendahari* dan daftar. Orang pertama yang mendaftar jadi bendahari, jadi buat ini sebelum sebarkan alamat itu.
5. Daftar satu akaun ibu bapa contoh, hantar satu slip contoh, sahkan di tab Bendahari, kemudian batalkan.

Token ada tarikh luput. Bila tamat, borang akan beralih kepada mesej WhatsApp sehingga token baru dimasukkan.

## Resit automatik

Selepas bendahari tekan *Sahkan*, resit terus muncul pada pautan peribadi ibu bapa (`/?r=...`). Ini berfungsi tanpa tetapan tambahan.

### Email melalui Gmail PIBG (percuma)

Ibu bapa wajib isi email, dan resit dihantar terus ke situ. Untuk yang tiada email, bendahari boleh tambah bayaran mereka di tab *Bendahari* tanpa email. Email juga diguna untuk kod tukar PIN.

1. Log masuk akaun Gmail PIBG dan hidupkan 2-Step Verification di https://myaccount.google.com/security.
2. Buka https://myaccount.google.com/apppasswords, cipta satu App Password dan salin 16 huruf yang diberi.
3. Di Cloudflare tambah dua *Secret*: `GMAIL_USER` (alamat Gmail PIBG penuh) dan `GMAIL_APP_PASSWORD` (16 huruf tadi).

Jangan guna password Gmail biasa dan jangan simpan App Password dalam repo. Menukar password Gmail akan membatalkan App Password, jadi cipta yang baru selepas itu. Gmail mengehadkan sekitar 500 email sehari.

### WhatsApp (pilihan, berbayar)

Untuk hantar pautan itu ke WhatsApp secara automatik, tambah **satu** daripada dua saluran ini sebagai *Secret* di Cloudflare:

| Saluran | Secret | Nota |
|---|---|---|
| WhatsApp Cloud API (rasmi Meta) | `WA_TOKEN` dan `WA_PHONE_ID` | Perlu template yang diluluskan, lihat bawah |
| WasenderAPI (tidak rasmi) | `WASENDER_KEY` (Session API Key) | Imbas QR seperti WhatsApp Web. Nombor berisiko disekat WhatsApp |

Template Meta: nama `resit_pibg`, bahasa Malay (`ms`), kategori Utility.

> Terima kasih {{1}} atas sumbangan dan bayaran anda. Resit {{2}} berjumlah {{3}} sudah dikeluarkan oleh PIBG SK LB Johnson.

Butang jenis URL dinamik, teks "Lihat resit", alamat `https://ALAMAT-LAMAN-ANDA/?r={{1}}`.

Kalau penghantaran gagal, resit tetap sah dan butang *Hantar semula* muncul pada rekod itu. "Sudah dihantar" bermaksud WhatsApp atau Gmail menerima permintaan, bukan bukti ibu bapa sudah membacanya.

## Log masuk ibu bapa

Ibu bapa daftar sekali di tab *Daftar Akaun* dengan nama, semua anak, nombor telefon dan PIN 6 digit, kemudian log masuk dengan nombor telefon dan PIN itu. Selepas itu nama, anak dan nombor diambil daripada akaun, jadi borang bayaran hanya minta jumlah dan slip. Pada tahun baru, mereka diminta semak kelas anak sebelum boleh bayar. Hanya bayaran yang dihantar dengan PIN tersebut dipaparkan. Lima cubaan salah mengunci akaun 15 minit, dan tempoh itu berganda bagi setiap cubaan salah seterusnya. Kalau terlupa, ibu bapa tekan *Lupa PIN* dan terima kod melalui email akaun itu. Kod sah 15 minit, satu setiap 2 minit dan paling banyak lima sehari. Yang tiada email boleh minta bendahari tekan *Reset PIN* pada rekodnya, atau guna kad *Reset PIN ibu bapa*. Reset oleh bendahari membuang email lama daripada akaun, dan email diisi semula pada bayaran seterusnya. Nombor telefon tidak disahkan dengan OTP, jadi pastikan orang yang minta reset memang pemilik nombor.

## Akaun bendahari

Pendaftaran di tab *Bendahari* hanya terbuka selagi belum ada sesiapa. Selepas bendahari pertama mendaftar, ia ditutup, dan bendahari lain ditambah oleh bendahari sedia ada dalam kad *Akaun bendahari*. Setiap bendahari log masuk dengan email dan password sendiri, dan nama pengesah pada resit diambil daripada akaun itu. Semua bendahari boleh tambah atau buang bendahari lain, tetapi bukan diri sendiri. *Lupa password* perlukan Gmail yang sudah dipasang.

Kalau orang lain sempat mendaftar dahulu, atau semua bendahari hilang akses, padam fail dalam folder `bendahari/` di repo data. Pendaftaran akan terbuka semula.

## Keluarga lebih seorang anak

Ibu bapa pilih anak yang membayar. Jumlah direkod pada nama anak itu sahaja, dan anak lain hanya ada catatan, contohnya "Bayaran ini meliputi adik: Abu, 1 Cerdas." pada resit dan CSV. Guru setiap anak nampak catatan dari sudut anak itu, contohnya "Dibayar oleh abang atau kakak" atau "Dibayar oleh adik". Abang atau adik ditentukan daripada nombor tahun pada nama kelas. Kalau tahun sama atau nama kelas tiada nombor, catatan guna "adik-beradik".

## Guru kelas

Di tab *Bendahari*, isi nama semua kelas dalam *Senarai kelas*. Ibu bapa kemudian pilih kelas daripada senarai itu sahaja. Selagi senarai kosong, mereka taip sendiri. Selepas itu tekan *Buat kod guru* pada setiap kelas dan beri kod kepada guru kelas itu. Guru nampak nama murid kelasnya, status (sudah bayar, sedang disemak, belum bayar), jumlah, tujuan, tarikh dan adik-beradik yang membayar sahaja. Nombor telefon, slip dan resit tidak dipaparkan.

Senarai dibina daripada akaun yang didaftar atau dikemas kini pada tahun semasa dan bayaran tahun semasa, jadi murid yang ibu bapanya belum daftar atau bayar tidak muncul. Buat kod baru setiap awal tahun supaya kod lama terbatal.

## Ubah tetapan

Baris `TUJUAN` dan `WA` di atas `public/ibubapa.js` ialah senarai tujuan bayaran dan nombor WhatsApp bendahari.

## Perkara yang perlu tahu

- Rekod yang dipadam masih ada dalam sejarah commit repo data.
- Resit yang sudah keluar tak boleh diedit atau dipadam, hanya dibatalkan.
- Log masuk bendahari tamat selepas 12 jam, bila tab ditutup, atau bila password ditukar.

## Ujian

`npm install`, kemudian `npm run uji`. Ujian guna GitHub tiruan dan tidak menyentuh data sebenar.
