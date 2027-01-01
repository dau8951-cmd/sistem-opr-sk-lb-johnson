// API sumbangan PIBG. Semua data disimpan sebagai fail dalam repo GitHub private (env.REPO):
//   rekod/<id>.json   satu fail bagi setiap bayaran
//   slip/<id>.jpg     gambar atau PDF slip
//   resit/<no>.json   penanda supaya nombor resit tidak berulang
//   akaun/<id>.json   PIN ibu bapa (cincang) dan email untuk tukar PIN
//   bendahari/<id>.json  akaun bendahari: nama, email dan password (cincang)
//   guru.json         kelas dan kod guru (cincang)
//   cop.png           cop PIBG, dihantar kepada bendahari yang sudah log masuk sahaja
import { hantarResit, nombor } from './hantar.js';
import { idAkaun, semakPin, buatPin, pinSah, pinRawak, mintaKod, guna, idBendahari, buatToken, semakToken } from './akaun.js';
import { kunciKelas, kodBaru, cincangKod, senaraiKelas } from './guru.js';
import { adaEmel, emelSah, emelResit, emelKod } from './emel.js';

class Ralat extends Error { constructor(kod, pesan) { super(pesan); this.kod = kod; } }
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const bait = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
const keB64 = s => { let o = ''; for (const b of new TextEncoder().encode(s)) o += String.fromCharCode(b); return btoa(o); };
const dariB64 = s => new TextDecoder().decode(bait(s.replace(/\s/g, '')));
const satu = (v, max) => String(v ?? '').replace(/[\s\u0000-\u001f]+/g, ' ').trim().slice(0, max);
const hariIni = () => new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10); // waktu Malaysia
const rawak = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const ID = /^[0-9]{8}-[a-f0-9]{10}$/;

function github(env) {
  const api = env.GITHUB_API || 'https://api.github.com';
  const minta = (path, method = 'GET', body, accept = 'application/vnd.github+json') => fetch(api + path, {
    method, body: body && JSON.stringify(body),
    headers: { authorization: 'Bearer ' + env.GITHUB_TOKEN, accept, 'user-agent': 'sumbangan-pibg', 'x-github-api-version': '2022-11-28' },
  });
  const fail = p => `/repos/${env.REPO}/contents/${p}`;
  // 409 bermaksud ada commit lain serentak, jadi cuba semula.
  async function tulis(method, p, isi) {
    for (let i = 0; ; i++) {
      const r = await minta(fail(p), method, { ...isi, branch: env.BRANCH });
      if (r.ok) return r.json();
      const teks = await r.text();
      const shaLapuk = /does not match|expected/i.test(teks);
      if (r.status === 409 && !shaLapuk && i < 4) { await new Promise(s => setTimeout(s, 250 * 2 ** i * (1 + Math.random()))); continue; }
      if (r.status === 422 && !isi.sha) return null; // fail sudah wujud
      if (r.status === 409) throw new Ralat(409, 'Rekod ini baru sahaja diubah. Muat semula dan cuba lagi.');
      console.error('GitHub', method, r.status, teks.slice(0, 200));
      throw new Ralat(502, 'Data tak dapat disimpan sekarang. Cuba lagi sebentar.');
    }
  }
  return {
    cipta: (p, b64, message) => tulis('PUT', p, { content: b64, message }),
    kemas: (p, obj, sha, message) => tulis('PUT', p, { content: keB64(JSON.stringify(obj, null, 1)), sha, message }),
    padam: (p, sha, message) => tulis('DELETE', p, { sha, message }),
    async baca(p) {
      const r = await minta(fail(p) + '?ref=' + env.BRANCH);
      if (r.status === 404) return null;
      if (!r.ok) throw new Ralat(502, 'Data tak dapat dibaca sekarang.');
      const d = await r.json();
      return { sha: d.sha, data: JSON.parse(dariB64(d.content)) };
    },
    async mentah(p) {
      const r = await minta(fail(p) + '?ref=' + env.BRANCH, 'GET', null, 'application/vnd.github.raw+json');
      return r.ok ? r.arrayBuffer() : null;
    },
    async semua(dir = 'rekod') {
      const [owner, name] = env.REPO.split('/');
      const r = await minta('/graphql', 'POST', { query: 'query($owner:String!,$name:String!,$e:String!){repository(owner:$owner,name:$name){object(expression:$e){... on Tree{entries{name object{... on Blob{text}}}}}}}', variables: { owner, name, e: env.BRANCH + ':' + dir } });
      const d = r.ok ? await r.json() : null;
      if (!d?.data?.repository) { console.error('GitHub graphql', r.status, JSON.stringify(d?.errors || '').slice(0, 200)); throw new Ralat(502, 'Rekod tak dapat dibaca dari GitHub. Semak GITHUB_TOKEN.'); }
      return (d.data.repository.object?.entries || []).filter(e => e.name.endsWith('.json') && e.object?.text).map(e => JSON.parse(e.object.text));
    },
  };
}

function semak(b) {
  const r = { nama: satu(b.nama, 120), murid: satu(b.murid, 1300), hubungan: satu(b.hubungan, 30), telefon: satu(b.telefon, 20).replace(/[^\d+]/g, ''), tujuan: satu(b.tujuan, 120), sen: Number(b.sen), tarikh: satu(b.tarikh, 10), cara: satu(b.cara, 30), ruj: satu(b.ruj, 60), emel: satu(b.emel, 200).toLowerCase() };
  if (r.emel && !emelSah(r.emel)) throw new Ralat(400, 'Alamat email tidak betul.');
  if (!r.nama) throw new Ralat(400, 'Isi nama pembayar.');
  if (!r.tujuan) throw new Ralat(400, 'Isi tujuan bayaran.');
  if (!Number.isInteger(r.sen) || r.sen <= 0 || r.sen > 1e8) throw new Ralat(400, 'Jumlah tidak sah.');
  if (!/^20\d\d-\d\d-\d\d$/.test(r.tarikh) || isNaN(Date.parse(r.tarikh))) throw new Ralat(400, 'Tarikh tidak sah.');
  return r;
}
function semakSlip(s) {
  if (!s) return null;
  if (typeof s !== 'string' || s.length > 2.8e6 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) throw new Ralat(400, 'Fail slip terlalu besar atau rosak.');
  const m = bait(s.slice(0, 8));
  if (m[0] === 0xff && m[1] === 0xd8) return 'jpg';
  if (m[0] === 0x25 && m[1] === 0x50 && m[2] === 0x44 && m[3] === 0x46) return 'pdf';
  throw new Ralat(400, 'Slip mesti gambar atau PDF.');
}
async function samaKod(a, b) {
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}
const hadPin = async (env, id) => { if (env.HAD_PIN && !(await env.HAD_PIN.limit({ key: id })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.'); };
// Nama kelas ditetapkan oleh bendahari. Kalau senarai sudah ada, setiap anak mesti dalam kelas daripada senarai itu.
async function ikutKelas(gh, murid) {
  const K = (await gh.baca('guru.json'))?.data || {}; if (!murid || !Object.keys(K).length) return murid;
  return murid.split(';').map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.lastIndexOf(','), k = i > 0 && K['k' + kunciKelas(x.slice(i + 1))];
    if (!k) throw new Ralat(400, `Kelas bagi ${satu(i > 0 ? x.slice(0, i) : x, 60)} tiada dalam senarai kelas. Pilih kelas semula.`);
    return x.slice(0, i).trim() + ', ' + k.nama;
  }).join('; ');
}
// Anak yang membayar, untuk keluarga lebih seorang anak. Mesti salah seorang daripada senarai murid.
function pilihAnak(murid, v) {
  const K = murid.split(';').map(x => x.trim()).filter(Boolean); if (K.length < 2) return '';
  const rata = x => { const i = x.lastIndexOf(','); return x.slice(0, i).replace(/\s+/g, ' ').trim().toLowerCase() + '|' + kunciKelas(x.slice(i + 1)); }, a = K.find(x => rata(x) === rata(satu(v, 130)));
  if (!a) throw new Ralat(400, 'Pilih anak yang membayar.');
  return a;
}
async function tambah(gh, b, sumber, akaun) {
  const r = semak(b), jenis = semakSlip(b.slip);
  r.murid = await ikutKelas(gh, r.murid); r.anakBayar = pilihAnak(r.murid, b.anakBayar);
  const id = hariIni().replace(/-/g, '') + '-' + rawak(5);
  if (jenis) await gh.cipta(`slip/${id}.${jenis}`, b.slip, 'Slip ' + id);
  const rekod = { id, kunci: rawak(16), ...r, ...(akaun && { akaun }), slip: jenis, sumber, status: 'tunggu', dicipta: Date.now() };
  await gh.cipta(`rekod/${id}.json`, keB64(JSON.stringify(rekod, null, 1)), 'Bayaran ' + id);
  return rekod;
}
// Simpan status penghantaran. Kalau commit ini gagal, resit tetap sah.
async function hantar(gh, env, r, sha, asal) {
  const [wa, em] = await Promise.all([hantarResit(env, r, asal), r.emel && adaEmel(env) ? r.hantarEmel === 'dihantar' ? 'dihantar' : emelResit(env, r, asal) : '']);
  const baru = { ...r, hantar: wa, hantarEmel: em };
  try { await gh.kemas(`rekod/${r.id}.json`, baru, sha, 'Hantar ' + r.resit); } catch (e) { console.error(e?.message); }
  return baru;
}
async function sahkan(gh, env, id, oleh, asal) {
  const f = await gh.baca(`rekod/${id}.json`);
  if (!f) throw new Ralat(404, 'Rekod tidak dijumpai.');
  if (f.data.status !== 'tunggu') throw new Ralat(409, 'Rekod ini sudah disahkan atau dibatalkan.');
  const awalan = `PIBG${hariIni().slice(0, 4)}-`; // tahun semasa, nombor bermula semula setiap tahun
  let n = Math.max(0, ...(await gh.semua()).filter(r => r.resit?.startsWith(awalan)).map(r => +r.resit.slice(awalan.length) || 0)) + 1;
  for (let i = 0; i < 15; i++, n++) {
    const no = awalan + String(n).padStart(4, '0'), p = `resit/${no}.json`;
    // Fail resit hanya boleh dicipta sekali, jadi dua bendahari tak akan dapat nombor sama.
    if (!await gh.cipta(p, keB64(JSON.stringify({ id })), 'Resit ' + no) && (await gh.baca(p))?.data.id !== id) continue;
    const baru = { ...f.data, status: 'sah', resit: no, oleh, disah: hariIni() };
    const d = await gh.kemas(`rekod/${id}.json`, baru, f.sha, 'Sahkan ' + no);
    return hantar(gh, env, baru, d.content.sha, asal);
  }
  throw new Ralat(503, 'Nombor resit sedang digunakan. Cuba lagi.');
}

async function laluan(req, env, ctx) {
  const url = new URL(req.url), [, , apa, id] = url.pathname.split('/'), ip = req.headers.get('cf-connecting-ip') || 'tempatan';
  if (!env.GITHUB_TOKEN) throw new Ralat(503, 'Sistem belum siap dipasang: GITHUB_TOKEN belum diisi.');
  const gh = github(env);
  const badan = async () => {
    if (!/^application\/json/.test(req.headers.get('content-type') || '')) throw new Ralat(415, 'Format tidak disokong.');
    const t = await req.text(); if (t.length > 3e6) throw new Ralat(413, 'Fail terlalu besar.');
    let b; try { b = JSON.parse(t); } catch {} if (!b || typeof b !== 'object') throw new Ralat(400, 'Data tidak sah.'); return b;
  };
  if (apa === 'bayar' && req.method === 'POST') {
    if (env.HAD_BORANG && !(await env.HAD_BORANG.limit({ key: ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    const b = await badan();
    if (b.laman) return json({ id: '' }); // perangkap bot
    if (!satu(b.murid, 1300)) throw new Ralat(400, 'Isi nama murid dan kelas.');
    if (!nombor(b.telefon)) throw new Ralat(400, 'Isi nombor WhatsApp yang betul, contohnya 012-345 6789.');
    if (!satu(b.emel, 200)) throw new Ralat(400, 'Isi alamat email.'); // bendahari masih boleh tambah bayaran tanpa email
    let akaun; const pin = String(b.pin || ''); if (!pin) throw new Ralat(400, 'Daftar akaun atau log masuk dahulu.');
    {
      if (!pinSah(pin)) throw new Ralat(400, 'PIN mesti 6 digit dan bukan nombor mudah seperti 123456 atau 000000.');
      semak(b); semakSlip(b.slip); b.murid = await ikutKelas(gh, satu(b.murid, 1300)); pilihAnak(b.murid, b.anakBayar); // pastikan borang betul sebelum akaun dicipta
      akaun = await idAkaun(b.telefon); await hadPin(env, akaun);
      const { emel, nama, hubungan, murid } = semak(b), p = `akaun/${akaun}.json`, tahun = hariIni().slice(0, 4), profil = { nama, hubungan, murid, tahun };
      const s = await semakPin(gh, akaun, pin);
      if (s.tiada) { if (!await gh.cipta(p, keB64(JSON.stringify({ ...await buatPin(pin), ...profil, emel })), 'Akaun')) throw new Ralat(409, 'Cuba hantar sekali lagi.'); }
      else if (!s.ok) throw new Ralat(403, s.pesan.startsWith('Akaun') ? s.pesan : 'PIN akaun ini sudah bertukar. Log masuk semula.');
      else { // PIN betul: isi email baru, dan maklumat anak kalau belum ada untuk tahun ini
        const a = await gh.baca(p), baru = { ...a.data, ...(a.data.tahun !== tahun && profil), ...(emel && { emel }) };
        if (JSON.stringify(baru) !== JSON.stringify(a.data)) await gh.kemas(p, baru, a.sha, 'Akaun');
      }
    }
    const r = await tambah(gh, b, 'borang', akaun);
    return json({ id: r.id, kunci: r.kunci, wa: !!((env.WA_TOKEN && env.WA_PHONE_ID) || env.WASENDER_KEY), emel: !!r.emel && adaEmel(env) }, 201);
  }
  // Daftar akaun, atau kemas kini maklumat kalau nombor dan PIN sudah ada.
  if (apa === 'daftar' && req.method === 'POST') {
    if (env.HAD_BORANG && !(await env.HAD_BORANG.limit({ key: 'daftar' + ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    const b = await badan(), pin = String(b.pin || ''), emel = satu(b.emel, 200).toLowerCase();
    const profil = { nama: satu(b.nama, 120), hubungan: satu(b.hubungan, 30), murid: satu(b.murid, 1300), emel, tahun: hariIni().slice(0, 4) };
    if (!profil.nama) throw new Ralat(400, 'Isi nama penuh.');
    if (!profil.murid) throw new Ralat(400, 'Isi nama dan kelas anak.');
    if (!nombor(b.telefon)) throw new Ralat(400, 'Isi nombor telefon yang betul, contohnya 012-345 6789.');
    if (!emel) throw new Ralat(400, 'Isi alamat email.');
    if (!emelSah(emel)) throw new Ralat(400, 'Alamat email tidak betul.');
    if (!/^\d{6}$/.test(pin)) throw new Ralat(400, 'PIN mesti 6 digit.');
    profil.murid = await ikutKelas(gh, profil.murid);
    const akaun = await idAkaun(b.telefon), p = `akaun/${akaun}.json`; await hadPin(env, akaun);
    const s = await semakPin(gh, akaun, pin);
    if (s.tiada) {
      if (!pinSah(pin)) throw new Ralat(400, 'PIN mesti 6 digit dan bukan nombor mudah seperti 123456 atau 000000.');
      if (!await gh.cipta(p, keB64(JSON.stringify({ ...await buatPin(pin), ...profil })), 'Akaun')) throw new Ralat(409, 'Cuba sekali lagi.');
      return json({ ok: true }, 201);
    }
    if (!s.ok) throw new Ralat(403, s.pesan.startsWith('Akaun') ? s.pesan : 'Nombor ini sudah didaftarkan. Log masuk, atau tekan Lupa PIN.');
    const a = await gh.baca(p); await gh.kemas(p, { ...a.data, ...profil }, a.sha, 'Akaun');
    return json({ ok: true });
  }
  if (apa === 'kelas' && req.method === 'GET') {
    if (env.HAD_BENDAHARI && !(await env.HAD_BENDAHARI.limit({ key: 'kelas' + ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    return json({ kelas: Object.values((await gh.baca('guru.json'))?.data || {}).map(x => x.nama) });
  }
  if (apa === 'guru' && req.method === 'POST') {
    if (env.HAD_BORANG && !(await env.HAD_BORANG.limit({ key: 'guru' + ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    const h = await cincangKod((await badan()).kod), k = Object.values((await gh.baca('guru.json'))?.data || {}).find(x => x.kod === h);
    if (!k) throw new Ralat(403, 'Kod kelas salah. Semak dengan bendahari.');
    const tahun = hariIni().slice(0, 4), [rekod, akaun] = await Promise.all([gh.semua(), gh.semua('akaun')]);
    return json({ kelas: k.nama, tahun, murid: senaraiKelas(k.nama, tahun, rekod, akaun) });
  }
  // Log masuk ibu bapa: hanya bayaran yang dihantar dengan PIN akaun itu dipaparkan.
  if (apa === 'masuk' && req.method === 'POST') {
    if (env.HAD_BORANG && !(await env.HAD_BORANG.limit({ key: 'masuk' + ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    const b = await badan(), pin = String(b.pin || '');
    if (!nombor(b.telefon) || !/^\d{6}$/.test(pin)) throw new Ralat(400, 'Isi nombor telefon dan PIN 6 digit.');
    const akaun = await idAkaun(b.telefon); await hadPin(env, akaun);
    const s = await semakPin(gh, akaun, pin); if (!s.ok) throw new Ralat(403, s.pesan);
    const a = (await gh.baca(`akaun/${akaun}.json`))?.data || {};
    return json({ emel: a.emel || '', nama: a.nama || '', hubungan: a.hubungan || '', murid: a.murid || '', tahun: a.tahun || '', rekod: (await gh.semua()).filter(r => r.akaun === akaun).sort((a, b) => b.dicipta - a.dicipta).map(({ id, kunci, nama, hubungan, murid, telefon, tujuan, sen, tarikh, status, resit }) => ({ id, kunci, nama, hubungan, murid, telefon, tujuan, sen, tarikh, status, resit })) });
  }
  // Lupa PIN. Jawapan sentiasa sama, jadi orang luar tak boleh tahu nombor mana yang ada akaun.
  if ((apa === 'lupa' || apa === 'tukar-pin') && req.method === 'POST') {
    if (!adaEmel(env)) throw new Ralat(503, 'Kod email belum diaktifkan. Minta bendahari reset PIN.');
    if (env.HAD_BORANG && !(await env.HAD_BORANG.limit({ key: 'lupa' + ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    const b = await badan(); if (!nombor(b.telefon)) throw new Ralat(400, 'Isi nombor telefon yang betul.');
    const akaun = await idAkaun(b.telefon); await hadPin(env, 'kod' + akaun);
    if (apa === 'lupa') { ctx.waitUntil(mintaKod(gh, akaun, (ke, kod) => emelKod(env, ke, kod)).catch(e => console.error(e?.message))); return json({ ok: true }); }
    if (!pinSah(String(b.pin || ''))) throw new Ralat(400, 'PIN baru mesti 6 digit dan bukan nombor mudah seperti 123456 atau 000000.');
    if (!/^\d{6}$/.test(String(b.kod || '')) || !await guna(gh, akaun, String(b.kod), String(b.pin))) throw new Ralat(403, 'Kod salah atau sudah tamat. Minta kod baru kalau perlu.');
    return json({ ok: true });
  }
  // Resit untuk ibu bapa: pautan ada kunci rawak 128-bit, jadi tak boleh diteka.
  if (apa === 'resit' && req.method === 'GET') {
    if (env.HAD_BENDAHARI && !(await env.HAD_BENDAHARI.limit({ key: 'resit' + ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    const [rid, k] = String(id).split('.'), f = ID.test(rid) && /^[a-f0-9]{32}$/.test(k || '') && await gh.baca(`rekod/${rid}.json`);
    if (!f || !f.data.kunci || !await samaKod(k, f.data.kunci)) throw new Ralat(404, 'Pautan resit ini tidak dijumpai.');
    const { nama, hubungan, murid, anakBayar, tujuan, sen, tarikh, cara, ruj, status, resit, oleh, disah } = f.data, cop = status === 'sah' && await gh.mentah('cop.png');
    let c = ''; if (cop) for (const x of new Uint8Array(cop)) c += String.fromCharCode(x);
    return json({ nama, hubungan, murid, anakBayar, tujuan, sen, tarikh, cara, ruj, status, resit, oleh, disah, cop: c && btoa(c) });
  }
  // Akaun bendahari. Pendaftaran hanya terbuka selagi belum ada sesiapa. Selepas itu, bendahari sedia ada yang tambah akaun baru.
  const passSah = p => { if (p.length < 10 || p.length > 100 || new Set(p).size < 5) throw new Ralat(400, 'Password mesti sekurang-kurangnya 10 aksara dan tidak berulang-ulang.'); };
  const ciptaBendahari = async b => {
    const nama = satu(b.nama, 80), emel = satu(b.emel, 200).toLowerCase(), pass = String(b.pass || '');
    if (!nama) throw new Ralat(400, 'Isi nama penuh.'); if (!emelSah(emel)) throw new Ralat(400, 'Isi alamat email yang betul.'); passSah(pass);
    const bid = await idBendahari(emel), a = { nama, emel, ...await buatPin(pass) };
    if (!await gh.cipta(`bendahari/${bid}.json`, keB64(JSON.stringify(a)), 'Akaun bendahari')) throw new Ralat(409, 'Email ini sudah ada akaun.');
    return { bid, a };
  };
  if (apa === 'b-status' && req.method === 'GET') {
    if (env.HAD_BENDAHARI && !(await env.HAD_BENDAHARI.limit({ key: 'status' + ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    return json({ kosong: !(await gh.semua('bendahari')).length });
  }
  if (/^b-(daftar|masuk|lupa|tukar)$/.test(apa) && req.method === 'POST') {
    if (env.HAD_BORANG && !(await env.HAD_BORANG.limit({ key: 'bendahari' + ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
    const b = await badan(), emel = satu(b.emel, 200).toLowerCase(), pass = String(b.pass || '');
    if (!emelSah(emel)) throw new Ralat(400, 'Isi alamat email yang betul.');
    if (apa === 'b-daftar') {
      if ((await gh.semua('bendahari')).length) throw new Ralat(403, 'Pendaftaran sudah ditutup. Minta bendahari sedia ada tambah akaun anda.');
      const { bid, a } = await ciptaBendahari(b); return json({ token: await buatToken(env, bid, a), nama: a.nama }, 201);
    }
    const bid = await idBendahari(emel);
    await hadPin(env, apa + bid);
    if (apa === 'b-masuk') {
      const s = await semakPin(gh, bid, pass.slice(0, 100), 'bendahari'); if (!s.ok) throw new Ralat(403, s.pesan);
      return json({ token: await buatToken(env, bid, s.data), nama: s.data.nama });
    }
    if (!adaEmel(env)) throw new Ralat(503, 'Kod email belum diaktifkan. GMAIL_USER dan GMAIL_APP_PASSWORD perlu diisi di Cloudflare.');
    if (apa === 'b-lupa') { ctx.waitUntil(mintaKod(gh, bid, (ke, kod) => emelKod(env, ke, kod, 'password'), 'bendahari').catch(e => console.error(e?.message))); return json({ ok: true }); }
    passSah(pass);
    if (!/^\d{6}$/.test(String(b.kod || '')) || !await guna(gh, bid, String(b.kod), pass, 'bendahari')) throw new Ralat(403, 'Kod salah atau sudah tamat. Minta kod baru kalau perlu.');
    return json({ ok: true });
  }
  // Semua laluan di bawah untuk bendahari sahaja.
  if (env.HAD_BENDAHARI && !(await env.HAD_BENDAHARI.limit({ key: ip })).success) throw new Ralat(429, 'Terlalu banyak cubaan. Tunggu seminit.');
  const saya = await semakToken(gh, env, (req.headers.get('authorization') || '').replace(/^Bearer /, ''));
  if (!saya) throw new Ralat(401, 'Log masuk sudah tamat. Log masuk semula.');
  const senarai = async () => (await gh.semua('bendahari')).map(({ nama, emel }) => ({ nama, emel }));
  if (req.method === 'GET') {
    if (apa === 'siapa') return json({ nama: saya.nama, emel: saya.emel, senarai: await senarai() });
    if (apa === 'rekod') return json({ rekod: await gh.semua() });
    if (apa === 'cop') return new Response(await gh.mentah('cop.png') || new Uint8Array(), { headers: { 'content-type': 'image/png', 'cache-control': 'private, no-store' } });
    if (apa === 'slip' && ID.test(id)) {
      const f = await gh.baca(`rekod/${id}.json`), j = f?.data.slip, d = j && await gh.mentah(`slip/${id}.${j}`);
      if (!d) throw new Ralat(404, 'Slip tidak dijumpai.');
      return new Response(d, { headers: { 'content-type': j === 'pdf' ? 'application/pdf' : 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
    }
  }
  if (req.method === 'POST') {
    const b = await badan();
    if (apa === 'rekod') return json(await tambah(gh, b, 'bendahari'), 201);
    if (apa === 'b-tambah') { await ciptaBendahari(b); return json({ senarai: await senarai() }, 201); }
    if (apa === 'b-buang') {
      if (b.emel === saya.emel) throw new Ralat(400, 'Anda tak boleh buang akaun sendiri.');
      const p = `bendahari/${await idBendahari(String(b.emel))}.json`, a = await gh.baca(p); if (!a) throw new Ralat(404, 'Akaun ini tidak dijumpai.');
      await gh.padam(p, a.sha, 'Buang akaun bendahari'); return json({ senarai: (await senarai()).filter(x => x.emel !== b.emel) });
    }
    const resetPin = async (akaun, wajib) => { // email lama dibuang, supaya bekas pemegang akaun tak boleh ambil semula
      const p = `akaun/${akaun}.json`, a = await gh.baca(p), pin = pinRawak(); if (!a && wajib) throw new Ralat(404, 'Nombor ini belum ada akaun.');
      const { nama, hubungan, murid, tahun } = a?.data || {}, baru = { nama, hubungan, murid, tahun, ...await buatPin(pin) };
      if (a) await gh.kemas(p, baru, a.sha, 'Reset akaun'); else await gh.cipta(p, keB64(JSON.stringify(baru)), 'Reset akaun');
      return json({ pin });
    };
    if (apa === 'reset-telefon') { if (!nombor(b.telefon)) throw new Ralat(400, 'Isi nombor telefon yang betul.'); return resetPin(await idAkaun(b.telefon), true); }
    if (apa === 'kelas-tambah') { // boleh banyak sekali, dipisahkan dengan koma atau baris baru
      const N = String(b.kelas || '').split(/[,;\n]/).map(x => satu(x, 30)).filter(kunciKelas); if (!N.length || N.length > 100) throw new Ralat(400, 'Isi nama kelas, sehingga 100 kelas sekali.');
      const f = await gh.baca('guru.json'), d = { ...f?.data }; for (const n of N) d['k' + kunciKelas(n)] ||= { nama: n, kod: '' };
      if (f) await gh.kemas('guru.json', d, f.sha, 'Senarai kelas'); else if (!await gh.cipta('guru.json', keB64(JSON.stringify(d)), 'Senarai kelas')) throw new Ralat(409, 'Cuba sekali lagi.');
      return json({ kelas: Object.values(d).map(x => x.nama) });
    }
    if (apa === 'guru-kod' || apa === 'guru-buang') {
      const nama = satu(b.kelas, 30).replace(/[;,]/g, ' '), k = kunciKelas(nama); if (!k) throw new Ralat(400, 'Isi nama kelas.');
      const f = await gh.baca('guru.json'), d = { ...f?.data }; let kod;
      if (apa === 'guru-buang') delete d['k' + k]; else { kod = kodBaru(); d['k' + k] = { nama: d['k' + k]?.nama || nama, kod: await cincangKod(kod) }; }
      if (f) await gh.kemas('guru.json', d, f.sha, 'Kod guru'); else if (!await gh.cipta('guru.json', keB64(JSON.stringify(d)), 'Kod guru')) throw new Ralat(409, 'Cuba sekali lagi.');
      return json({ kod, kelas: Object.values(d).map(x => x.nama) });
    }
    if (!ID.test(id || '')) throw new Ralat(404, 'Tidak dijumpai.');
    if (apa === 'sahkan') return json(await sahkan(gh, env, id, saya.nama, url.origin));
    const f = await gh.baca(`rekod/${id}.json`); if (!f) throw new Ralat(404, 'Rekod tidak dijumpai.');
    if (apa === 'reset-pin') { if (!f.data.akaun) throw new Ralat(404, 'Bayaran ini tiada akaun ibu bapa.'); return resetPin(f.data.akaun); }
    if (apa === 'hantar') {
      if (f.data.status !== 'sah') throw new Ralat(409, 'Hanya resit yang sah boleh dihantar.');
      return json(await hantar(gh, env, f.data, f.sha, url.origin));
    }
    if (apa === 'batal') {
      if (f.data.status !== 'sah') throw new Ralat(409, 'Hanya resit yang sah boleh dibatalkan.');
      const baru = { ...f.data, status: 'batal', dibatal: hariIni(), dibatalOleh: saya.nama }; await gh.kemas(`rekod/${id}.json`, baru, f.sha, 'Batal ' + f.data.resit); return json(baru);
    }
    if (f.data.status !== 'tunggu') throw new Ralat(409, 'Rekod ini sudah disahkan, jadi tak boleh diubah.');
    if (apa === 'edit') { const baru = { ...f.data, ...semak(b) }; baru.murid = await ikutKelas(gh, baru.murid); baru.anakBayar = pilihAnak(baru.murid, b.anakBayar); await gh.kemas(`rekod/${id}.json`, baru, f.sha, 'Edit ' + id); return json(baru); }
    if (apa === 'padam') { await gh.padam(`rekod/${id}.json`, f.sha, 'Padam ' + id); return json({ id }); }
  }
  throw new Ralat(404, 'Tidak dijumpai.');
}
export default {
  async fetch(req, env, ctx) {
    try { return await laluan(req, env, ctx); }
    catch (e) { if (!(e instanceof Ralat)) console.error(e?.stack || e); return json({ ralat: e instanceof Ralat ? e.message : 'Ada masalah pada sistem. Cuba lagi sebentar.' }, e.kod || 500); }
  },
};
