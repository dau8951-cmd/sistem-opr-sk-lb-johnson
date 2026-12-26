/**
 * SISTEM OPR SK LB JOHNSON - versi Google Sheets + Drive (Google Apps Script)
 *
 * - Data disimpan dalam Google Sheet ini (helaian "data"). Helaian "Pengguna" = senarai guru/pentadbir.
 *   Helaian "Senarai OPR" = ringkasan boleh dibaca (dijana semula automatik, JANGAN edit).
 * - Gambar disimpan dalam folder Drive "OPR SK LB Johnson - Gambar".
 * - Semua semakan kebenaran dibuat DI SINI (pelayan), bukan dalam pelayar.
 */

var KOLEKSI = ['opr', 'pilihan', 'tetapan'];
var NAMA_FOLDER = 'OPR SK LB Johnson - Gambar';
var CHUNK = 45000;           // had sel Google Sheets ialah 50,000 aksara
var NCHUNK = 4;
var HEAD_DATA = ['koleksi', 'id', 'json1', 'json2', 'json3', 'json4', 'dikemas'];
var HEAD_USER = ['emel', 'peranan', 'ditambah'];
var HEAD_SENARAI = ['Tarikh disimpan', 'Nama program', 'Kategori', 'Bidang', 'Tarikh mula', 'Tarikh tamat', 'Tempat',
                    'Sasaran kehadiran', 'Kehadiran sebenar', 'Peratus (%)', 'Disediakan oleh', 'Disemak oleh', 'Emel pemilik', 'ID'];

/* ------------------------------------------------------------------ halaman web */
function doGet() {
  var t = HtmlService.createTemplateFromFile('index');
  return t.evaluate()
    .setTitle('Sistem OPR SK LB Johnson')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function include(nama) { return HtmlService.createHtmlOutputFromFile(nama).getContent(); }

/* ------------------------------------------------------------------ pembantu helaian */
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(nama, head) {
  var s = ss_().getSheetByName(nama);
  if (!s) { s = ss_().insertSheet(nama); if (head) s.appendRow(head); }
  return s;
}
function emel_() {
  var e = '';
  try { e = Session.getActiveUser().getEmail(); } catch (x) { e = ''; }
  e = String(e || '').trim().toLowerCase();
  if (!e) throw new Error('TIADA_EMEL: Emel anda tidak dapat dikesan. Log masuk dengan akaun DELIMa dalam domain yang sama dengan pentadbir.');
  return e;
}
function sediakan_() {
  sheet_('data', HEAD_DATA);
  var u = sheet_('Pengguna', HEAD_USER);
  if (u.getLastRow() < 2) {   // pengguna pertama = pemilik skrip = pentadbir
    var pemilik = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
    if (pemilik) u.appendRow([pemilik, 'admin', new Date().toISOString()]);
  }
}
function senaraiPengguna_() {
  var v = sheet_('Pengguna', HEAD_USER).getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) if (v[i][0]) out.push({ emel: String(v[i][0]).toLowerCase(), peranan: String(v[i][1] || 'guru'), row: i + 1 });
  return out;
}
function peranan_(emel) {
  var l = senaraiPengguna_();
  for (var i = 0; i < l.length; i++) if (l[i].emel === emel) return l[i].peranan === 'admin' ? 'admin' : 'guru';
  return null;
}
function pengguna_() {   // pulangkan {emel, peranan}; lempar ralat jika tidak berdaftar
  sediakan_();
  var e = emel_(), p = peranan_(e);
  if (!p) throw new Error('TIDAK_DIDAFTAR: Emel ' + e + ' belum didaftarkan. Minta pentadbir menambahnya.');
  return { emel: e, peranan: p };
}
function admin_() { var u = pengguna_(); if (u.peranan !== 'admin') throw new Error('TIDAK_DIBENARKAN: Hanya pentadbir.'); return u; }

/* ------------------------------------------------------------------ simpanan dokumen (koleksi/id -> JSON) */
function baris_() {
  var v = sheet_('data', HEAD_DATA).getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) {
    if (!v[i][0]) continue;
    var j = '';
    for (var c = 0; c < NCHUNK; c++) j += (v[i][2 + c] || '');
    var d = null;
    try { d = JSON.parse(j); } catch (x) { d = null; }
    if (d) out.push({ k: String(v[i][0]), id: String(v[i][1]), data: d, row: i + 1 });
  }
  return out;
}
function cari_(k, id) {
  var b = baris_();
  for (var i = 0; i < b.length; i++) if (b[i].k === k && b[i].id === id) return b[i];
  return null;
}
function versi_() { return Number(PropertiesService.getScriptProperties().getProperty('ver') || '0'); }
function naikVersi_() { var p = PropertiesService.getScriptProperties(), v = versi_() + 1; p.setProperty('ver', String(v)); return v; }

function tolak_(msg) { throw new Error('TIDAK_DIBENARKAN: ' + msg); }

/* ------------------------------------------------------------------ API untuk pelayar */
function mula() {
  sediakan_();
  var e = emel_();
  return { emel: e, peranan: peranan_(e) };
}

function muatSemua(verKlien) {
  pengguna_();
  var v = versi_();
  if (verKlien !== null && verKlien !== undefined && Number(verKlien) === v) return { ver: v, sama: true };
  var out = { ver: v, sama: false, opr: [], pilihan: [], tetapan: [] }, b = baris_();
  for (var i = 0; i < b.length; i++) if (out[b[i].k]) out[b[i].k].push({ id: b[i].id, data: b[i].data });
  return out;
}

function tulis(op, path, data) {
  var u = pengguna_(), admin = u.peranan === 'admin';
  var p = String(path || '').split('/');
  var k = p[0], id = p[1];
  if (p.length !== 2 || KOLEKSI.indexOf(k) < 0 || !/^[A-Za-z0-9_-]{1,100}$/.test(id || '')) tolak_('Laluan tidak sah.');
  if (['set', 'update', 'delete'].indexOf(op) < 0) tolak_('Operasi tidak sah.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ada = cari_(k, id);
    var milik = !!ada && ada.data.ownerId === u.emel;
    if (op !== 'delete') {
      if (!data || typeof data !== 'object' || Array.isArray(data)) tolak_('Data tidak sah.');
      if (JSON.stringify(data).length > CHUNK * NCHUNK - 100) tolak_('Data terlalu besar.');
    }
    /* ---- peraturan akses (setara firestore.rules) ---- */
    if (k === 'opr') {
      if (op === 'set') {
        if (ada) { if (!(admin || (milik && data.ownerId === ada.data.ownerId))) tolak_('Anda hanya boleh mengedit laporan sendiri.'); }
        else if (data.ownerId !== u.emel) tolak_('ownerId mesti emel anda.');
      } else if (op === 'update') {
        if (!ada) tolak_('Rekod tiada.');
        var kunci = Object.keys(data), hanyaSemakan = kunci.length > 0 && kunci.every(function (x) { return x === 'sigB' || x === 'disemak'; });
        if (!(admin || milik || hanyaSemakan)) tolak_('Anda tidak boleh mengubah laporan ini.');
        if (!admin && milik && !hanyaSemakan && data.ownerId && data.ownerId !== ada.data.ownerId) tolak_('Hak milik tidak boleh dipindahkan.');
      } else if (op === 'delete') {
        if (!ada) { return { ver: versi_() }; }
        if (!(admin || milik)) tolak_('Anda hanya boleh memadam laporan sendiri.');
      }
    } else if (k === 'pilihan') {
      if (op === 'set' && !ada) { if (data.ownerId !== u.emel) tolak_('ownerId mesti emel anda.'); }
      else if (!admin) tolak_('Hanya pentadbir boleh mengubah atau memadam pilihan.');
    } else if (k === 'tetapan') {
      if (!admin) tolak_('Hanya pentadbir boleh mengurus tetapan pilihan.');
    }
    /* ---- tulis ---- */
    var s = sheet_('data', HEAD_DATA);
    if (op === 'delete') {
      if (ada) s.deleteRow(ada.row);
    } else {
      var isi = (op === 'update') ? Object.assign({}, ada ? ada.data : {}, data) : data;
      if (op === 'update' && !ada) tolak_('Rekod tiada.');
      var j = JSON.stringify(isi), row = [k, id];
      for (var c = 0; c < NCHUNK; c++) row.push(j.substr(c * CHUNK, CHUNK));
      row.push(new Date().toISOString());
      if (ada) s.getRange(ada.row, 1, 1, row.length).setValues([row]);
      else s.appendRow(row);
    }
    var ver = naikVersi_();
    if (k === 'opr') segarkanSenarai_();
    return { ver: ver };
  } finally {
    lock.releaseLock();
  }
}

function segarkanSenarai_() {
  var s = sheet_('Senarai OPR', HEAD_SENARAI), b = baris_(), rows = [];
  for (var i = 0; i < b.length; i++) {
    if (b[i].k !== 'opr') continue;
    var d = b[i].data, t = Number(d.target), h = Number(d.hadir);
    rows.push([d.createdAt ? new Date(d.createdAt).toISOString().slice(0, 10) : '', d.nama || '', d.kategori || '', d.bidang || '',
      d.mula || '', d.tamat || '', d.tempat || '', d.target || '', d.hadir || '', t > 0 ? Math.round(h / t * 1000) / 10 : '',
      d.disediakan || '', d.disemak || '', d.ownerId || '', b[i].id]);
  }
  s.clearContents();
  s.getRange(1, 1, 1, HEAD_SENARAI.length).setValues([HEAD_SENARAI]);
  if (rows.length) s.getRange(2, 1, rows.length, HEAD_SENARAI.length).setValues(rows);
}

/* ------------------------------------------------------------------ gambar (Drive) */
function folder_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('FOLDER_GAMBAR');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) { /* dicipta semula di bawah */ } }
  var f = DriveApp.createFolder(NAMA_FOLDER);
  p.setProperty('FOLDER_GAMBAR', f.getId());
  return f;
}
function simpanFoto(dataUrl) {
  var u = pengguna_();
  var m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(dataUrl || ''));
  if (!m) tolak_('Hanya gambar JPEG dibenarkan.');
  if (m[1].length > 1400000) tolak_('Gambar terlalu besar.');
  var blob = Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', 'foto_' + new Date().getTime() + '.jpg');
  var fail = folder_().createFile(blob);
  fail.setDescription('Dimuat naik oleh ' + u.emel);
  return { id: fail.getId() };
}
function ambilFoto(id) {
  pengguna_();
  if (!/^[A-Za-z0-9_-]{10,100}$/.test(String(id || ''))) tolak_('ID gambar tidak sah.');
  var fail = DriveApp.getFileById(id), folder = folder_(), dalam = false, it = fail.getParents();
  while (it.hasNext()) { if (it.next().getId() === folder.getId()) dalam = true; }
  if (!dalam) tolak_('Fail ini bukan gambar OPR.');   // elak pembacaan fail Drive lain milik pemilik skrip
  var b = fail.getBlob();
  return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
}

/* ------------------------------------------------------------------ pengurusan guru (pentadbir) */
function senaraiGuru() { admin_(); return senaraiPengguna_().map(function (x) { return { emel: x.emel, peranan: x.peranan }; }); }
function tambahGuru(emel) {
  admin_();
  emel = String(emel || '').trim().toLowerCase();
  if (!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(emel)) tolak_('Emel tidak sah.');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (!peranan_(emel)) sheet_('Pengguna', HEAD_USER).appendRow([emel, 'guru', new Date().toISOString()]);
  } finally { lock.releaseLock(); }
  return senaraiGuru();
}
function buangGuru(emel) {
  var u = admin_();
  emel = String(emel || '').trim().toLowerCase();
  if (emel === u.emel) tolak_('Anda tidak boleh membuang akaun sendiri.');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var l = senaraiPengguna_();
    for (var i = 0; i < l.length; i++) {
      if (l[i].emel === emel) {
        if (l[i].peranan === 'admin') tolak_('Pentadbir hanya boleh diubah terus dalam helaian Pengguna.');
        sheet_('Pengguna', HEAD_USER).deleteRow(l[i].row);
        break;
      }
    }
  } finally { lock.releaseLock(); }
  return senaraiGuru();
}
