# Sumbangan PIBG SK LB Johnson

Satu halaman untuk dua kegunaan: ibu bapa bayar dan hantar slip, bendahari semak bayaran dan keluarkan resit. Tiada Google Apps Script. Semua rekod disimpan sebagai fail dalam repo GitHub **private** `data-pibg-sklbj`.

> Repo kod ini public. Jangan letak rekod murid, slip, cop PIBG, token atau kod bendahari di sini.

## Cara ia berfungsi

| Bahagian | Tempat |
|---|---|
| Halaman (`public/`) dan API (`src/index.js`) | Repo ini, dijalankan oleh Cloudflare Workers |
| Rekod `rekod/`, slip `slip/`, nombor resit `resit/`, `cop.png` | Repo private `dau8951-cmd/data-pibg-sklbj` |
| Token GitHub dan kod bendahari | Secret di Cloudflare sahaja |

## Pasang

1. **Token GitHub.** Buka https://github.com/settings/personal-access-tokens/new. Pilih *Only select repositories* dan pilih `data-pibg-sklbj` sahaja. Di bawah *Repository permissions*, tetapkan *Contents* kepada *Read and write*. Salin token.
2. **Cloudflare.** Di Workers & Pages pilih *Create application*, *GitHub*, kemudian repo ini. Nama Worker mesti `sumbangan-pibg-sklbj` dan *root directory* `sumbangan-pibg`. Pilih branch yang ada folder ini, kemudian *Save and Deploy*.
3. **Secret.** Dalam *Settings*, *Variables and Secrets* Worker itu, tambah dua *Secret*:
   - `GITHUB_TOKEN`: token dari langkah 1
   - `KOD_BENDAHARI`: kod log masuk pilihan sendiri, sekurang-kurangnya 12 aksara
4. Buka alamat `workers.dev` yang diberi, hantar satu slip contoh, sahkan di tab Bendahari, kemudian batalkan.

Token ada tarikh luput. Bila tamat, borang akan beralih kepada mesej WhatsApp sehingga token baru dimasukkan.

## Ubah tetapan

Baris `TUJUAN` dan `WA` di atas `public/ibubapa.js` ialah senarai tujuan bayaran dan nombor WhatsApp bendahari.

## Perkara yang perlu tahu

- Rekod yang dipadam masih ada dalam sejarah commit repo data.
- Resit yang sudah keluar tak boleh diedit atau dipadam, hanya dibatalkan.
- Semua bendahari berkongsi satu kod. Nama pengesah pada resit ditaip sendiri.

## Ujian

`npm install`, kemudian `npm run uji`. Ujian guna GitHub tiruan dan tidak menyentuh data sebenar.
