// Pelayan Sistem OPR SK LB Johnson untuk Cloudflare Pages Functions + D1.
// Semua semakan kebenaran dibuat di sini (setara dengan apps-script/Code.gs).
const KOLEKSI = ['opr', 'pilihan', 'tetapan'];
const HAD_JSON = 179900;
const HAD_FOTO = 1400000;   // aksara base64

class Tolak extends Error {}
const tolak = (m) => { throw new Tolak('TIDAK_DIBENARKAN: ' + m); };

/* ---------------------------------------------------------------- identiti (Cloudflare Access) */
let kunciCache = { t: 0, jwks: null };
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function emelDariAccess(request, env) {
  // Hanya untuk ujian tempatan (.dev.vars). JANGAN tetapkan ALLOW_DEV_HEADER di production.
  if (env.ALLOW_DEV_HEADER === '1') return (request.headers.get('x-dev-email') || '').trim().toLowerCase();

  const jwt = request.headers.get('cf-access-jwt-assertion');
  if (!jwt || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return '';
  const [h, p, s] = jwt.split('.');
  if (!h || !p || !s) return '';
  const head = JSON.parse(new TextDecoder().decode(b64u(h)));
  const claim = JSON.parse(new TextDecoder().decode(b64u(p)));
  const iss = 'https://' + env.ACCESS_TEAM_DOMAIN;
  if (claim.iss !== iss) return '';
  const aud = Array.isArray(claim.aud) ? claim.aud : [claim.aud];
  if (!aud.includes(env.ACCESS_AUD)) return '';
  if (!claim.exp || claim.exp * 1000 < Date.now()) return '';

  if (!kunciCache.jwks || Date.now() - kunciCache.t > 3600e3) {
    const r = await fetch(iss + '/cdn-cgi/access/certs');
    if (!r.ok) return '';
    kunciCache = { t: Date.now(), jwks: await r.json() };
  }
  const jwk = (kunciCache.jwks.keys || []).find((k) => k.kid === head.kid);
  if (!jwk) return '';
  const kunci = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const sah = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', kunci, b64u(s), new TextEncoder().encode(h + '.' + p));
  return sah ? String(claim.email || '').trim().toLowerCase() : '';
}

/* ---------------------------------------------------------------- pangkalan data */
let siap = false;
async function sediakan(env) {
  if (!siap) {
    await env.DB.batch([
      env.DB.prepare('CREATE TABLE IF NOT EXISTS pengguna (emel TEXT PRIMARY KEY, peranan TEXT NOT NULL, ditambah TEXT)'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS dokumen (koleksi TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, dikemas TEXT, PRIMARY KEY (koleksi, id))'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS foto (id TEXT PRIMARY KEY, data TEXT NOT NULL, oleh TEXT, dibuat TEXT)'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)')
    ]);
    siap = true;
  }
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM pengguna').first();
  const pemilik = String(env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (n.n === 0 && pemilik) {
    await env.DB.prepare('INSERT OR IGNORE INTO pengguna (emel, peranan, ditambah) VALUES (?, ?, ?)').bind(pemilik, 'admin', new Date().toISOString()).run();
  }
}
const perananDari = async (env, emel) => {
  const r = await env.DB.prepare('SELECT peranan FROM pengguna WHERE emel = ?').bind(emel).first();
  return r ? (r.peranan === 'admin' ? 'admin' : 'guru') : null;
};
async function pengguna(env, emel) {
  if (!emel) throw new Tolak('TIADA_EMEL: Emel anda tidak dapat dikesan. Log masuk melalui pautan sistem.');
  const p = await perananDari(env, emel);
  if (!p) throw new Tolak('TIDAK_DIDAFTAR: Emel ' + emel + ' belum didaftarkan. Minta pentadbir menambahnya.');
  return { emel, peranan: p };
}
const admin = async (env, emel) => { const u = await pengguna(env, emel); if (u.peranan !== 'admin') tolak('Hanya pentadbir.'); return u; };
const versi = async (env) => { const r = await env.DB.prepare("SELECT v FROM meta WHERE k = 'ver'").first(); return r ? Number(r.v) : 0; };
const naikVersi = async (env) => {
  await env.DB.prepare("INSERT INTO meta (k, v) VALUES ('ver', '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1").run();
  return versi(env);
};
const ambilDok = async (env, k, id) => {
  const r = await env.DB.prepare('SELECT json FROM dokumen WHERE koleksi = ? AND id = ?').bind(k, id).first();
  return r ? JSON.parse(r.json) : null;
};

/* ---------------------------------------------------------------- fungsi API */
const API = {
  async mula(env, emel) {
    if (!emel) throw new Tolak('TIADA_EMEL: Emel anda tidak dapat dikesan. Log masuk melalui pautan sistem.');
    return { emel, peranan: await perananDari(env, emel) };
  },

  async muatSemua(env, emel, [verKlien]) {
    await pengguna(env, emel);
    const v = await versi(env);
    if (verKlien !== null && verKlien !== undefined && Number(verKlien) === v) return { ver: v, sama: true };
    const out = { ver: v, sama: false, opr: [], pilihan: [], tetapan: [] };
    const { results } = await env.DB.prepare('SELECT koleksi, id, json FROM dokumen').all();
    for (const r of results) if (out[r.koleksi]) out[r.koleksi].push({ id: r.id, data: JSON.parse(r.json) });
    return out;
  },

  async tulis(env, emel, [op, path, data]) {
    const u = await pengguna(env, emel), adm = u.peranan === 'admin';
    const p = String(path || '').split('/'), k = p[0], id = p[1];
    if (p.length !== 2 || !KOLEKSI.includes(k) || !/^[A-Za-z0-9_-]{1,100}$/.test(id || '')) tolak('Laluan tidak sah.');
    if (!['set', 'update', 'delete'].includes(op)) tolak('Operasi tidak sah.');
    const ada = await ambilDok(env, k, id), milik = !!ada && ada.ownerId === u.emel;
    if (op !== 'delete') {
      if (!data || typeof data !== 'object' || Array.isArray(data)) tolak('Data tidak sah.');
      if (JSON.stringify(data).length > HAD_JSON) tolak('Data terlalu besar.');
    }
    if (k === 'opr') {
      if (op === 'set') {
        if (ada) { if (!(adm || (milik && data.ownerId === ada.ownerId))) tolak('Anda hanya boleh mengedit laporan sendiri.'); }
        else if (data.ownerId !== u.emel) tolak('ownerId mesti emel anda.');
      } else if (op === 'update') {
        if (!ada) tolak('Rekod tiada.');
        const kunci = Object.keys(data), hanyaSemakan = kunci.length > 0 && kunci.every((x) => x === 'sigB' || x === 'disemak');
        if (!(adm || milik || hanyaSemakan)) tolak('Anda tidak boleh mengubah laporan ini.');
        if (!adm && milik && !hanyaSemakan && data.ownerId && data.ownerId !== ada.ownerId) tolak('Hak milik tidak boleh dipindahkan.');
      } else if (op === 'delete') {
        if (!ada) return { ver: await versi(env) };
        if (!(adm || milik)) tolak('Anda hanya boleh memadam laporan sendiri.');
      }
    } else if (k === 'pilihan') {
      if (op === 'set' && !ada) { if (data.ownerId !== u.emel) tolak('ownerId mesti emel anda.'); }
      else if (!adm) tolak('Hanya pentadbir boleh mengubah atau memadam pilihan.');
    } else if (k === 'tetapan') {
      if (!adm) tolak('Hanya pentadbir boleh mengurus tetapan pilihan.');
    }
    if (op === 'delete') {
      await env.DB.prepare('DELETE FROM dokumen WHERE koleksi = ? AND id = ?').bind(k, id).run();
    } else {
      if (op === 'update' && !ada) tolak('Rekod tiada.');
      const isi = op === 'update' ? Object.assign({}, ada, data) : data;
      const j = JSON.stringify(isi);
      if (j.length > HAD_JSON) tolak('Data terlalu besar.');
      await env.DB.prepare('INSERT INTO dokumen (koleksi, id, json, dikemas) VALUES (?, ?, ?, ?) ON CONFLICT(koleksi, id) DO UPDATE SET json = excluded.json, dikemas = excluded.dikemas')
        .bind(k, id, j, new Date().toISOString()).run();
    }
    return { ver: await naikVersi(env) };
  },

  async simpanFoto(env, emel, [dataUrl]) {
    const u = await pengguna(env, emel);
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(dataUrl || ''));
    if (!m) tolak('Hanya gambar JPEG dibenarkan.');
    if (m[1].length > HAD_FOTO) tolak('Gambar terlalu besar.');
    const id = 'f' + crypto.randomUUID().replace(/-/g, '');
    await env.DB.prepare('INSERT INTO foto (id, data, oleh, dibuat) VALUES (?, ?, ?, ?)').bind(id, m[1], u.emel, new Date().toISOString()).run();
    return { id };
  },

  async ambilFoto(env, emel, [id]) {
    await pengguna(env, emel);
    if (!/^f[a-f0-9]{32}$/.test(String(id || ''))) tolak('ID gambar tidak sah.');
    const r = await env.DB.prepare('SELECT data FROM foto WHERE id = ?').bind(id).first();
    if (!r) tolak('Gambar tidak dijumpai.');
    return 'data:image/jpeg;base64,' + r.data;
  },

  async senaraiGuru(env, emel) {
    await admin(env, emel);
    const { results } = await env.DB.prepare('SELECT emel, peranan FROM pengguna ORDER BY ditambah').all();
    return results.map((x) => ({ emel: x.emel, peranan: x.peranan === 'admin' ? 'admin' : 'guru' }));
  },

  async tambahGuru(env, emel, [baru]) {
    await admin(env, emel);
    baru = String(baru || '').trim().toLowerCase();
    if (!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(baru)) tolak('Emel tidak sah.');
    await env.DB.prepare('INSERT OR IGNORE INTO pengguna (emel, peranan, ditambah) VALUES (?, ?, ?)').bind(baru, 'guru', new Date().toISOString()).run();
    return API.senaraiGuru(env, emel);
  },

  async buangGuru(env, emel, [sasaran]) {
    await admin(env, emel);
    sasaran = String(sasaran || '').trim().toLowerCase();
    if (sasaran === emel) tolak('Anda tidak boleh membuang akaun sendiri.');
    const p = await perananDari(env, sasaran);
    if (p === 'admin') tolak('Pentadbir hanya boleh diubah terus dalam jadual pengguna.');
    await env.DB.prepare("DELETE FROM pengguna WHERE emel = ? AND peranan != 'admin'").bind(sasaran).run();
    return API.senaraiGuru(env, emel);
  }
};

const balas = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export async function onRequestPost({ request, env, params }) {
  const fn = String(params.fn || '');
  if (!Object.prototype.hasOwnProperty.call(API, fn)) return balas({ err: 'Fungsi tidak dikenali.' }, 404);
  let args = [];
  try { const b = await request.json(); args = Array.isArray(b.args) ? b.args : []; } catch (e) { return balas({ err: 'Permintaan tidak sah.' }, 400); }
  try {
    await sediakan(env);
    const emel = await emelDariAccess(request, env);
    return balas({ ok: (await API[fn](env, emel, args)) ?? null });
  } catch (e) {
    if (e instanceof Tolak) return balas({ err: e.message });
    console.error(e);
    return balas({ err: 'Ralat pelayan. Cuba lagi.' }, 500);
  }
}
