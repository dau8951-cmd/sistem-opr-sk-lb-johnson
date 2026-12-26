# Sistem OPR SK LB Johnson

Sistem One Page Report (Laporan Satu Muka Surat) untuk guru SK LB Johnson. Satu kod aplikasi (`app.js`, React + htm) dengan tiga cara sambungan storan:

| Folder | Cara guna | Status |
|---|---|---|
| `claude-artifact/` | Claude Artifact (storan dikongsi dalam Claude) | Diuji dengan runtime simulasi |
| `firebase/` | Firebase Hosting + Firestore + log masuk Google | Diuji dengan Firebase emulator, belum dengan projek Firebase sebenar |
| `cloudflare/` | Cloudflare Pages + Functions + D1, log masuk Cloudflare Access | Diuji dengan D1 tiruan dan token Access sendiri, belum di Cloudflare sebenar. Panduan: `cloudflare/PANDUAN.md` |
| `apps-script/` | Google Sheets + Drive + Apps Script (akaun DELIMa) | Diuji dengan simulasi. Dalam pemasangan sebenar, bahagian simpan gambar ke Drive masih bermasalah dan sedang disiasat |

Ciri: Dashboard, borang Daftar OPR (termasuk Masa, Kategori/Bidang dengan "+ Tambah baharu"), galeri 4 gambar 4:3, tandatangan elektronik lukisan tangan, JANA OPR (A4 satu muka surat), PDF dan cetak, Rekod (cari, tapis, edit, padam), dan Pengurusan Senarai Pilihan oleh pentadbir.

## Apps Script (laluan semasa)

Panduan penuh: [`apps-script/PANDUAN.md`](apps-script/PANDUAN.md). Fail yang ditampal ke editor Apps Script ada dalam `apps-script/fail-untuk-ditampal/` (`Code.gs`, `index`, `style`, `logo`, `app`, `shim`).
Jana semula fail HTML selepas mengubah `claude-artifact/app.js`, `style.css` atau `apps-script/gas-shim.js`:

```bash
python3 apps-script/build.py
```

`apps-script/semak-sistem.gs` ialah fungsi diagnostik (`semakSistem`) yang boleh ditampal di hujung `Code.gs` untuk menyemak Sheet dan Drive.

## Ujian

Dalam `tests/` (Node + Playwright). `test.js`, `test2.js` untuk versi artifact, `test3.js` untuk Firebase emulator, `t_server.js` dan `t_ui.js` untuk Apps Script (dengan `gasmock.js`). Skrip ujian mengandungi laluan `/home/user/...` dari persekitaran asal dan perlu dilaraskan sebelum dijalankan di tempat lain.

## Nota keselamatan

Hanya guru yang didaftarkan pentadbir boleh mengakses data. Peraturan akses dikuatkuasakan di pelayan (`Code.gs`, `firestore.rules`). `firebase/firebase-config.js` mengandungi ruang kosong (`ISI_DI_SINI`), jangan commit nilai sebenar kecuali anda faham bahawa apiKey Firebase bukan rahsia tetapi tetap bergantung pada `firestore.rules`.
