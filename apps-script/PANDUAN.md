# Panduan: Sistem OPR SK LB Johnson (Google Sheets + Drive)

Data rekod disimpan dalam satu Google Sheet. Gambar disimpan dalam folder Drive. Guru buka satu pautan web dan log masuk dengan emel DELIMa. Tiada Firebase, tiada kad kredit.

## Sebelum mula (penting)

1. **Akaun pemilik mesti akaun DELIMa (@moe-dl.edu.my).** Google hanya boleh "kenal" emel guru jika guru dan pemilik skrip dalam domain yang sama. Kalau awak pasang guna akaun Gmail biasa, emel guru akan jadi kosong dan sistem akan beritahu "emel tidak dapat dikesan".
2. Pemilik skrip menjadi **pentadbir pertama** secara automatik.
3. Kemungkinan pentadbir domain KPM menyekat Apps Script untuk akaun DELIMa. Kalau di langkah 3 atau 5 awak nampak mesej disekat, itu bukan salah langkah awak. Minta Admin Google sekolah/PPD benarkan, atau beritahu saya dan kita pilih jalan lain.

## Langkah 1: Buat Google Sheet

1. Log masuk Google dengan akaun DELIMa awak.
2. Buka sheets.new. Namakan fail: `OPR SK LB Johnson`.

## Langkah 2: Buka Apps Script

Dalam Sheet itu, klik **Extensions (Sambungan) > Apps Script**. Satu tab baharu terbuka dengan fail `Code.gs`.

## Langkah 3: Tampal fail

Folder `fail-untuk-ditampal` ada 6 fail. Buka setiap satu dengan Notepad (atau TextEdit), tekan Ctrl+A, Ctrl+C.

1. **Code.gs**: dalam editor, klik `Code.gs`, padam semua isi, tampal isi fail `Code.gs` kita. Tekan Ctrl+S.
2. Klik **+** di sebelah "Files" > **HTML**. Namakan `index` (jangan taip .html, Apps Script tambah sendiri). Padam isi asal, tampal isi `index.html`. Simpan.
3. Ulang untuk empat lagi, **nama mesti sama tepat**: `style`, `logo`, `app`, `shim`.

Akhirnya awak ada 6 fail: Code.gs, index, style, logo, app, shim. Fail `logo` dan `app` besar (50KB), tampal sabar sehingga siap, jangan klik apa-apa semasa menampal.

## Langkah 4: Beri kebenaran sekali

1. Atas editor, pilih fungsi **mula** di dropdown, klik **Run**.
2. Klik **Review permissions**, pilih akaun awak. Kalau ada amaran "Google hasn't verified this app", klik **Advanced > Go to ... (unsafe)**. Ini skrip awak sendiri, jadi selamat. Klik **Allow**.
3. Kembali ke Sheet: akan ada helaian baharu `data` dan `Pengguna`. Emel awak sudah ada dalam `Pengguna` sebagai `admin`.

## Langkah 5: Deploy sebagai web app

1. Klik **Deploy > New deployment**. Klik ikon gear, pilih **Web app**.
2. Description: `OPR v1`.
3. **Execute as: Me (akaun awak)**.
4. **Who has access: Anyone within (nama domain)** (pilihan domain DELIMa, bukan "Anyone").
5. Klik **Deploy**. Salin **Web app URL**. Itulah pautan sistem.

## Langkah 6: Daftarkan guru

1. Buka pautan tadi. Awak akan nampak sistem dan di bawah kiri ada butang **Urus guru**.
2. Klik, masukkan emel DELIMa setiap guru, klik **Tambah**.
3. Hantar pautan di WhatsApp. Guru yang emelnya tiada dalam senarai akan nampak mesej "belum didaftarkan".

Guru boleh daftar OPR sendiri, edit dan padam laporan sendiri. Guru lain boleh tandatangan semakan. Hanya pentadbir boleh edit/padam laporan orang lain dan guna Pengurusan Kategori/Bidang. Semua ini disemak di pelayan, bukan di pelayar.

Untuk tambah pentadbir kedua: dalam helaian `Pengguna`, tukar lajur `peranan` dari `guru` kepada `admin`.

## Bila awak ubah kod kemudian

Deploy > **Manage deployments** > ikon pensel > Version: **New version** > Deploy. Pautan kekal sama. Kalau tak buat langkah ini, pautan masih guna kod lama.

## Perkara yang perlu awak tahu

- **Kemas kini bukan serta-merta**: paparan guru lain disegarkan lebih kurang setiap 15 saat. Apabila guru sendiri simpan, paparannya terus dikemas.
- **Muat turun PDF**: dalam Apps Script halaman berjalan dalam iframe. Ujian saya menunjukkan ia berfungsi dalam simulasi, tetapi belum diuji pada Google sebenar. Kalau butang Muat turun PDF tak jalan di pelayar tertentu, guna butang **Cetak** dan pilih "Save as PDF".
- **Helaian `Senarai OPR`** dijana semula automatik sebagai ringkasan boleh dibaca. Jangan edit. Helaian `data` ialah storan sebenar, jangan edit atau padam baris.
- **Tiada backup automatik**. Sekali sebulan: Sheet > File > Make a copy. Folder gambar pun boleh disalin dalam Drive.
- **Had**: satu laporan maksimum kira-kira 180KB teks (gambar disimpan berasingan, jadi biasanya jauh di bawah). Gambar dikecilkan automatik sebelum dimuat naik.
- Data dalam versi Claude Artifact dan Firebase **tidak dipindahkan**. Sistem ini bermula kosong.
- Tandatangan ialah tandatangan elektronik lukisan tangan, bukan tandatangan digital berkriptografi.

## Jika ada masalah

| Mesej / keadaan | Punca biasa | Penyelesaian |
|---|---|---|
| "Emel anda tidak dapat dikesan" | Pemilik skrip bukan akaun DELIMa, atau guru log masuk akaun lain | Pasang semula guna akaun DELIMa; guru log masuk DELIMa sahaja |
| "belum didaftarkan" | Emel tiada dalam senarai | Pentadbir tambah di Urus guru |
| Halaman putih / "Script function not found" | Nama fail HTML salah | Pastikan 6 fail bernama tepat: Code.gs, index, style, logo, app, shim |
| Kod baharu tak muncul | Belum deploy versi baharu | Manage deployments > New version |
| Guru nampak skrin minta kebenaran / "You need access" | Akses bukan "Anyone within domain" atau guru bukan domain sama | Semak Langkah 5 |
| Gambar tak keluar | Folder gambar dipadam dari Drive | Buka sistem semula; folder baharu dicipta untuk gambar baharu (gambar lama hilang) |
| Skrip disekat | Admin domain menyekat | Rujuk "Sebelum mula" no. 3 |

## Apa yang sudah diuji

Pelayan (Code.gs) diuji dalam simulasi Sheets/Drive: peranan, peraturan akses, rekod besar (dipecah beberapa sel), gambar, pembuangan guru. Antara muka diuji dalam pelayar dengan simulasi `google.script.run`: log masuk, daftar guru, simpan OPR dengan 4 gambar dan tandatangan, PDF satu muka surat, pilihan baharu, paparan data dikongsi. **Belum diuji di Google sebenar** kerana persekitaran saya tak boleh capai script.google.com. Jadi langkah deploy ialah ujian sebenar yang pertama.
