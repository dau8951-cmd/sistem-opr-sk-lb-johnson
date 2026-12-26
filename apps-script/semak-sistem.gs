
/* ------------------------------------------------------------------ SEMAK SISTEM (jalankan dari editor, tiada kesan pada data guru) */
function semakSistem() {
  var L = [];
  function ujian(nama, fn) {
    try { var h = fn(); L.push('LULUS  ' + nama + (h ? ' -> ' + h : '')); }
    catch (e) { L.push('GAGAL  ' + nama + ' -> ' + (e && e.message ? e.message : e)); }
  }
  ujian('1. Emel pengguna dikesan', function () { return emel_(); });
  ujian('2. Helaian data dan Pengguna wujud', function () { sediakan_(); return senaraiPengguna_().length + ' pengguna berdaftar'; });
  ujian('3. Anda berdaftar sebagai', function () { return pengguna_().peranan; });
  ujian('4. Folder gambar di Drive', function () { var f = folder_(); return f.getName ? f.getName() : f.getId(); });
  var idUji = null;
  ujian('5. Simpan gambar kecil ke Drive', function () {
    var kecil = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
    idUji = simpanFoto(kecil).id; return 'ID ' + idUji;
  });
  ujian('6. Baca semula gambar dari Drive', function () { if (!idUji) throw new Error('langkah 5 gagal'); var d = ambilFoto(idUji); return d.substr(0, 30) + '...'; });
  ujian('7. Padam gambar ujian', function () { if (idUji) DriveApp.getFileById(idUji).setTrashed(true); return 'siap'; });
  ujian('8. Tulis rekod ujian ke helaian', function () {
    var u = pengguna_(); tulis('set', 'pilihan/semak-sistem', { jenis: 'ujian', nilai: 'semak', ownerId: u.emel, createdAt: new Date().getTime() });
    return 'siap';
  });
  ujian('9. Padam rekod ujian', function () { tulis('delete', 'pilihan/semak-sistem', null); return 'siap'; });
  Logger.log('\n===== HASIL SEMAK SISTEM =====\n' + L.join('\n') + '\n==============================');
  return L.join('\n');
}
