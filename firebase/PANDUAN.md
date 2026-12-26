# Panduan: Sistem OPR SK LB Johnson dengan Firebase (langkah demi langkah)

## Kenapa Firebase gagal tadi

Halaman dalam Claude Artifact **menyekat sambungan ke pelayan luar** (termasuk Firebase). Jadi Firebase
tak boleh digunakan dari dalam artifact. Penyelesaiannya: siarkan aplikasi ini di **Firebase Hosting**
(di luar Claude) dan simpan data dalam **Cloud Firestore**. Pakej ini sudah siap untuk tujuan itu.

Pakej ini menggunakan pelan **Spark (percuma, tanpa kad kredit)**. Gambar disimpan dalam Firestore
(dikecilkan automatik), jadi **Firebase Storage tidak diperlukan**.

Masa yang diperlukan: kira-kira 30 hingga 45 minit untuk kali pertama.

## Isi pakej

| Fail | Fungsi |
|---|---|
| `index.html`, `app.js`, `style.css`, `logo.png` | Aplikasi OPR (sama seperti versi Claude) |
| `firebase-shim.js` | Sambungan ke Firebase: log masuk Google, rekod, gambar, urus guru |
| `firebase-config.js` | **Fail yang perlu anda isi** (Langkah 3) |
| `firestore.rules` | Peraturan keselamatan (siapa boleh baca/tulis apa) |
| `firebase.json`, `.firebaserc` | Tetapan deploy |

## Langkah 1: Cipta projek Firebase

1. Buka https://console.firebase.google.com dan log masuk dengan akaun Google pentadbir.
2. Tekan **Create a project** (atau Add project).
3. Nama projek, contoh: `opr-sklbjohnson`. Tekan Continue.
4. **Matikan** Google Analytics (tak perlu). Tekan **Create project**, tunggu siap, tekan Continue.
5. Catat **Project ID** (di bawah nama projek, atau di Project settings). Contoh: `opr-sklbjohnson-a1b2c`.

## Langkah 2: Daftar aplikasi web

1. Di halaman utama projek, tekan ikon web `</>`.
2. Nama: `OPR`. **Jangan** tanda "Firebase Hosting" di sini (kita buat kemudian). Tekan **Register app**.
3. Anda akan nampak kod `const firebaseConfig = { apiKey: "...", authDomain: "...", ... }`. **Biarkan tab ini terbuka** atau salin nilainya.

## Langkah 3: Isi firebase-config.js

Buka fail `firebase-config.js` (guna Notepad atau TextEdit) dan gantikan setiap `ISI_DI_SINI` dengan nilai
daripada Langkah 2. Hasil akhirnya kira-kira begini (nilai anda akan berbeza):

```js
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSy....",
  authDomain: "opr-sklbjohnson-a1b2c.firebaseapp.com",
  projectId: "opr-sklbjohnson-a1b2c",
  storageBucket: "opr-sklbjohnson-a1b2c.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
```

Nota: `apiKey` Firebase bukan kata laluan rahsia. Keselamatan data dijaga oleh `firestore.rules`.

Buka juga `.firebaserc` dan gantikan `ISI_ID_PROJEK_FIREBASE` dengan Project ID anda.

## Langkah 4: Hidupkan log masuk Google

1. Menu kiri: **Build > Authentication > Get started**.
2. Tab **Sign-in method** > pilih **Google** > **Enable**.
3. Pilih **Project support email** (emel anda) > **Save**.

## Langkah 5: Cipta pangkalan data Firestore

1. Menu kiri: **Build > Firestore Database > Create database**.
2. Edition: **Standard**. Lokasi: **asia-southeast1 (Singapore)** (paling dekat dengan Malaysia). Pilihan lokasi tak boleh diubah kemudian.
3. Pilih **Start in production mode** > **Create**.

## Langkah 6: Daftar pentadbir (sekali sahaja)

1. Dalam Firestore, tekan **Start collection**. Collection ID: `admins` > Next.
2. **Document ID**: emel Google pentadbir, **huruf kecil dan tepat**, contoh `pentadbir@gmail.com`.
3. Tambah satu field: nama `email`, jenis `string`, nilai emel yang sama. Tekan **Save**.
4. Ulang untuk setiap pentadbir (contoh Guru Besar atau Penolong Kanan).

Pentadbir sahaja boleh: padam atau arkib pilihan kategori dan bidang, menambah atau membuang guru, serta mengedit atau memadam rekod guru lain.

## Langkah 7: Pasang aplikasi (deploy)

### Cara A: Firebase Hosting (disyorkan)

Langkah ini sekali sahaja pada komputer (Windows atau Mac).

1. Pasang **Node.js (versi LTS)** dari https://nodejs.org.
2. Buka **Command Prompt** (Windows) atau **Terminal** (Mac). Pergi ke folder pakej ini, contoh:
   ```bash
   cd Desktop/opr-firebase
   ```
3. Pasang alat Firebase:
   ```bash
   npm install -g firebase-tools
   ```
4. Log masuk (tetingkap browser akan terbuka, pilih akaun Google yang sama):
   ```bash
   firebase login
   ```
5. Deploy aplikasi **dan** peraturan keselamatan sekali gus:
   ```bash
   firebase deploy --only hosting,firestore:rules
   ```
6. Di hujung output akan ada **Hosting URL**, contoh `https://opr-sklbjohnson-a1b2c.web.app`. Itulah pautan sistem anda.

Bila ada perubahan fail pada masa depan, ulang langkah 5 sahaja.

### Cara B: Tanpa terminal (Netlify Drop)

1. Pasang peraturan secara manual: Firestore > tab **Rules** > padam semua kandungan, tampal isi `firestore.rules` > **Publish**.
2. Buka https://app.netlify.com/drop dan seret folder pakej ke halaman itu. Anda akan dapat pautan `https://xxxx.netlify.app`.
3. **Penting:** Firebase > Authentication > **Settings > Authorized domains > Add domain**, masukkan `xxxx.netlify.app`. Tanpa ini log masuk Google akan gagal (`auth/unauthorized-domain`).

## Langkah 8: Log masuk pertama dan daftar guru

1. Buka pautan sistem. Tekan **Log masuk dengan Google** menggunakan emel pentadbir.
2. Di bahagian kiri bawah ada butang **Urus guru**. Tekan, masukkan emel Google setiap guru, tekan **Tambah**.
3. Hantar pautan sistem kepada guru. Guru log masuk dengan emel yang anda daftarkan. Emel yang tiada dalam senarai akan ditolak.
4. Cuba satu kali: daftar satu OPR dengan 4 gambar, simpan, muat turun PDF, kemudian muat semula halaman dan pastikan rekod masih ada.

## Jika ada masalah

| Mesej atau gejala | Punca dan penyelesaian |
|---|---|
| "Konfigurasi Firebase belum diisi" | `firebase-config.js` belum diisi. Ulang Langkah 3 kemudian deploy semula. |
| `auth/unauthorized-domain` | Domain tak ada dalam Authorized domains (Authentication > Settings). Tambah domain pautan anda. |
| "Akaun ... belum didaftarkan sebagai guru" | Emel belum ditambah. Pentadbir tekan **Urus guru** dan tambah emel itu. |
| "Tidak dapat menyemak kebenaran akaun" / `permission-denied` | Peraturan belum dipasang. Jalankan deploy dengan `firestore:rules` (Langkah 7) atau tampal manual di tab Rules. |
| Pentadbir tak nampak "Urus guru" | Document dalam `admins` salah: ID mesti emel huruf kecil tepat. Semak Langkah 6. |
| Log masuk Google tak jalan bila dibuka dari WhatsApp | Buka pautan dalam Chrome atau Safari, bukan browser dalam WhatsApp. |
| Gambar tak keluar | Muat semula halaman. Pastikan guru ada dalam senarai guru. |

## Perkara yang perlu anda tahu

- **Kuota percuma (Spark):** 1 GiB simpanan, kira-kira 50,000 bacaan dan 20,000 penulisan sehari. Setiap OPR dengan 4 gambar menggunakan lebih kurang 0.2 hingga 0.7 MB, jadi beberapa ribu laporan masih muat. Sekolah biasa jauh di bawah had.
- **Sandaran (backup):** pelan percuma tiada sandaran automatik. Muat turun PDF laporan penting secara berkala.
- **Data dari versi Claude Artifact tidak dipindahkan automatik.** Ia dua pangkalan data berasingan.
- **Tandatangan** ialah tandatangan elektronik (lukisan), bukan tandatangan digital bersijil.
- Jangan padam emel pentadbir daripada koleksi `admins` jika tiada pentadbir lain, kerana anda akan hilang akses pengurusan.
