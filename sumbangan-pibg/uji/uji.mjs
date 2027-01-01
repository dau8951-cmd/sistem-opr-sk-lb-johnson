// Ujian API. Jalankan: npm run uji
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { pelayan, fail, konflik, mesej, gagalWa } from './github-tiruan.mjs';
import { smtp, peti, gagalEmel } from './emel-tiruan.mjs';
await new Promise(r => pelayan.listen(9911, '127.0.0.1', r)); await new Promise(r => smtp.listen(9912, '127.0.0.1', r));
const tunggu = async f => { for (let i = 0; i < 50 && !f(); i++) await new Promise(r => setTimeout(r, 100)); };
const w = spawn('npx', ['wrangler', 'dev', '--port', '8799', '--persist-to', '/tmp/uji-pibg-' + Date.now(), '--var', 'WA_TOKEN:x', 'WA_PHONE_ID:1', 'WA_API:http://127.0.0.1:9911', 'GITHUB_TOKEN:token-ujian', 'GMAIL_USER:pibg@example.com', 'GMAIL_APP_PASSWORD:abcd efgh', 'SMTP_ALAMAT:127.0.0.1:9912', 'KOD_BENDAHARI:kod-ujian-1234', 'GITHUB_API:http://127.0.0.1:9911'], { detached: true, stdio: 'ignore', env: { ...process.env, HTTP_PROXY: '', HTTPS_PROXY: '', http_proxy: '', https_proxy: '' } });
const U = 'http://127.0.0.1:8799';
const minta = async (p, isi, kod = 'kod-ujian-1234') => { const r = await fetch(U + '/api/' + p, { method: isi ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + kod, ...(isi && { 'content-type': 'application/json' }) }, body: isi && JSON.stringify(isi) }); return { s: r.status, j: await r.json().catch(() => null) }; };
const THN = new Date(Date.now() + 8 * 36e5).getUTCFullYear();
let ok = 0; const semak = (n, f) => { f(); ok++; console.log('lulus:', n); };
try {
  for (let i = 0; ; i++) { try { await fetch(U); break; } catch { if (i > 60) throw Error('wrangler tak hidup'); await new Promise(r => setTimeout(r, 400)); } }
  const b = { nama: 'Contoh A', hubungan: 'Abang atau kakak', murid: 'Murid A, 3 Bestari', tujuan: 'Sumbangan PIBG', sen: 5000, tarikh: '2027-01-02', cara: 'DuitNow QR', ruj: 'T1', telefon: '012-555 0100', emel: 'a@example.com', pin: '264813', slip: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]).toString('base64') };
  let r = await minta('bayar', b, ''); assert.equal(r.j.wa, true); const A = r.j.id, KA = A + '.' + r.j.kunci;
  semak('borang disimpan bersama slip', () => { assert.equal(r.s, 201); assert.ok(fail.has(`rekod/${A}.json`) && fail.has(`slip/${A}.jpg`)); });
  r = await minta('resit/' + KA, null, ''); semak('ibu bapa nampak status tanpa cop', () => { assert.equal(r.j.status, 'tunggu'); assert.ok(!r.j.cop); });
  r = await minta('resit/' + A + '.' + '0'.repeat(32), null, ''); semak('kunci resit salah ditolak', () => assert.equal(r.s, 404));
  r = await minta('bayar', { ...b, telefon: '123' }, ''); semak('nombor telefon salah ditolak', () => assert.equal(r.s, 400));
  fail.set('cop.png', Buffer.from('cop'));
  fail.set('rekod/lama.json', Buffer.from(JSON.stringify({ id: 'lama', status: 'sah', resit: 'PIBG2020-0099' })));
  konflik.n = 2; r = await minta('bayar', { ...b, ruj: 'T2', slip: undefined }, ''); const B = r.j.id;
  semak('cuba semula bila commit serentak', () => assert.equal(r.s, 201));
  r = await minta('bayar', { ...b, sen: -1 }, ''); semak('jumlah negatif ditolak', () => assert.equal(r.s, 400));
  r = await minta('bayar', { ...b, slip: Buffer.from('<html>bukan slip').toString('base64') }, ''); semak('slip palsu ditolak', () => assert.equal(r.s, 400));
  for (const p of ['rekod', 'cop', 'slip/' + A]) { r = await minta(p, null, 'salah'); semak(p.split('/')[0] + ' terkunci tanpa kod', () => assert.equal(r.s, 401)); }
  r = await minta('sahkan/' + A, { oleh: 'X' }, ''); semak('pengesahan terkunci tanpa kod', () => assert.equal(r.s, 401));
  r = await minta('rekod'); semak('bendahari nampak rekod', () => assert.equal(r.j.rekod.length, 3));
  const [x, y] = await Promise.all([minta('sahkan/' + A, { oleh: 'Bendahari' }), minta('sahkan/' + B, { oleh: 'Bendahari' })]);
  semak('dua pengesahan serentak dapat nombor berlainan, bermula semula ikut tahun', () => { assert.deepEqual([x.s, y.s], [200, 200]); assert.deepEqual([x.j.resit, y.j.resit].sort(), [`PIBG${THN}-0001`, `PIBG${THN}-0002`]); });
  semak('resit dihantar automatik ke WhatsApp', () => { assert.equal(x.j.hantar, 'dihantar'); assert.equal(mesej.length, 2); const m = mesej.find(m => m.template.components[1].parameters[0].text === KA); assert.equal(m.to, '60125550100'); assert.equal(m.template.components[0].parameters[1].text, x.j.resit); });
  r = await minta('resit/' + KA, null, ''); semak('ibu bapa dapat resit bercop, tanpa telefon dan kunci', () => { assert.equal(r.j.resit, x.j.resit); assert.ok(r.j.cop); assert.equal(r.j.hubungan, 'Abang atau kakak'); assert.ok(!('telefon' in r.j) && !('kunci' in r.j)); });
  gagalWa.ya = true; r = await minta('hantar/' + A, {}); semak('gagal hantar dilaporkan, resit kekal sah', () => { assert.equal(r.j.hantar, 'gagal'); assert.equal(r.j.status, 'sah'); });
  gagalWa.ya = false; r = await minta('hantar/' + A, {}); semak('hantar semula', () => assert.equal(r.j.hantar, 'dihantar'));
  r = await minta('hantar/' + A, {}, ''); semak('hantar terkunci tanpa kod', () => assert.equal(r.s, 401));
  r = await minta('edit/' + A, b); semak('rekod sah tak boleh diedit', () => assert.equal(r.s, 409));
  r = await minta('padam/' + A, {}); semak('rekod sah tak boleh dipadam', () => assert.equal(r.s, 409));
  r = await minta('batal/' + A, {}); semak('resit boleh dibatalkan', () => assert.equal(r.j.status, 'batal'));
  // Akaun ibu bapa
  const c = { ...b, telefon: '013-555 0200', pin: '482915', ruj: 'P1', slip: undefined };
  r = await minta('bayar', { ...c, pin: '123456' }, ''); semak('PIN mudah ditolak', () => assert.equal(r.s, 400));
  r = await minta('bayar', c, ''); const C = r.j.id; semak('akaun dicipta semasa hantar slip', () => { assert.equal(r.s, 201); const f = [...fail].find(([p]) => p.startsWith('akaun/')); assert.ok(f && !f[1].toString().includes('482915')); });
  r = await minta('bayar', { ...c, pin: '739104', ruj: 'P2' }, ''); semak('PIN lain untuk nombor sama ditolak', () => assert.equal(r.s, 403));
  r = await minta('bayar', { ...c, pin: '', ruj: 'P3' }, ''); semak('bayar tanpa akaun ditolak', () => assert.equal(r.s, 400));
  r = await minta('masuk', { telefon: '+60135550200', pin: '482915' }, ''); semak('log masuk hanya nampak bayaran akaun sendiri', () => { assert.deepEqual(r.j.rekod.map(x => x.id), [C]); assert.ok(!('akaun' in r.j.rekod[0])); });
  r = await minta('masuk', { telefon: '0125550199', pin: '482915' }, ''); semak('nombor tanpa akaun ditolak', () => assert.equal(r.s, 403));
  r = await minta('reset-pin/' + C, {}, ''); semak('reset PIN terkunci tanpa kod', () => assert.equal(r.s, 401));
  { const p = [...fail.keys()].filter(p => p.startsWith('akaun/')).at(-1), a = JSON.parse(fail.get(p)); fail.set(p, Buffer.from(JSON.stringify({ ...a, gagal: 4 }))); }
  await minta('masuk', { telefon: '0135550200', pin: '111222' }, ''); r = await minta('masuk', { telefon: '0135550200', pin: '482915' }, ''); semak('akaun dikunci selepas lima cubaan salah, PIN betul pun ditolak', () => { assert.equal(r.s, 403); assert.match(r.j.ralat, /dikunci/); });
  r = await minta('reset-pin/' + C, {}); const pinBaru = r.j.pin; r = await minta('masuk', { telefon: '0135550200', pin: pinBaru }, ''); semak('reset PIN membuka akaun', () => assert.equal(r.j.rekod.length, 1));
  // Email
  peti.length = 0;
  r = await minta('rekod', { ...b, emel: 'a@b.com>\r\nRCPT TO:<x@y.com' }); semak('alamat email jahat ditolak', () => assert.equal(r.s, 400));
  r = await minta('bayar', { ...c, telefon: '014-555 0300', emel: 'Ibu@Example.com', ruj: 'E1' }, ''); const E = r.j.id; semak('borang dengan email diterima', () => assert.equal(r.j.emel, true));
  semak('tiada email sebelum disahkan', () => assert.equal(peti.length, 0));
  gagalEmel.ya = true; r = await minta('sahkan/' + E, { oleh: 'X' }); semak('email gagal, resit kekal sah', () => { assert.equal(r.j.status, 'sah'); assert.equal(r.j.hantarEmel, 'gagal'); });
  gagalEmel.ya = false; r = await minta('hantar/' + E, {}); semak('resit dihantar ke email', () => { assert.equal(r.j.hantarEmel, 'dihantar'); assert.equal(peti[0].ke, 'ibu@example.com'); assert.ok(peti[0].teks.includes(`/?r=${E}.${r.j.kunci}`) && peti[0].teks.includes(r.j.resit)); });
  await minta('hantar/' + E, {}); semak('email tak dihantar dua kali', () => assert.equal(peti.length, 1));
  r = await minta('lupa', { telefon: '0199990000' }, ''); semak('nombor tanpa akaun dapat jawapan sama', () => assert.deepEqual([r.s, r.j], [200, { ok: true }]));
  r = await minta('lupa', { telefon: '0145550300' }, ''); await tunggu(() => peti.length > 1); const kod = peti[1].teks.match(/anda: (\d{6})/)[1]; semak('kod dihantar ke email akaun', () => { assert.deepEqual(r.j, { ok: true }); assert.equal(peti[1].ke, 'ibu@example.com'); assert.ok(![...fail.values()].some(v => v.toString().includes(kod))); });
  await minta('lupa', { telefon: '0145550300' }, ''); await new Promise(r => setTimeout(r, 800)); semak('kod kedua dalam 2 minit tak dihantar', () => assert.equal(peti.length, 2));
  r = await minta('tukar-pin', { telefon: '0145550300', kod: kod === '111112' ? '111113' : '111112', pin: '830274' }, ''); semak('kod salah ditolak', () => assert.equal(r.s, 403));
  r = await minta('tukar-pin', { telefon: '0145550300', kod, pin: '830274' }, ''); semak('kod betul menukar PIN', () => assert.equal(r.s, 200));
  r = await minta('tukar-pin', { telefon: '0145550300', kod, pin: '830275' }, ''); semak('kod tak boleh diguna dua kali', () => assert.equal(r.s, 403));
  r = await minta('masuk', { telefon: '0145550300', pin: '830274' }, ''); semak('log masuk dengan PIN baru', () => { assert.equal(r.j.rekod[0].id, E); assert.equal(r.j.emel, 'ibu@example.com'); });
  await minta('reset-pin/' + E, {}); await minta('lupa', { telefon: '0145550300' }, ''); await new Promise(r => setTimeout(r, 800)); semak('reset bendahari membuang email akaun', () => assert.equal(peti.length, 2));
  // Daftar akaun dan guru kelas
  const d = { nama: 'Contoh D', hubungan: 'Ibu', murid: 'Murid D, 4 Cerdas; Murid E, tahun 1 cerdas', telefon: '016-555 0400', emel: 'd@example.com', pin: '571936' };
  r = await minta('daftar', { ...d, murid: '' }, ''); semak('daftar tanpa anak ditolak', () => assert.equal(r.s, 400));
  r = await minta('daftar', { ...d, emel: '' }, ''); semak('daftar tanpa email ditolak', () => assert.equal(r.s, 400));
  r = await minta('daftar', d, ''); semak('daftar akaun', () => assert.equal(r.s, 201));
  r = await minta('daftar', { ...d, pin: '571937', nama: 'Orang lain' }, ''); semak('nombor yang sudah didaftar tak boleh diambil', () => assert.equal(r.s, 403));
  r = await minta('daftar', { ...d, nama: 'Contoh D Baru' }, ''); r = await minta('masuk', { telefon: d.telefon, pin: d.pin }, ''); semak('kemas kini maklumat akaun', () => { assert.equal(r.j.nama, 'Contoh D Baru'); assert.equal(r.j.murid, d.murid); assert.ok(!('garam' in r.j)); });
  r = await minta('guru-kod', { kelas: '1 Cerdas' }, ''); semak('kod guru hanya dibuat oleh bendahari', () => assert.equal(r.s, 401));
  r = await minta('guru-kod', { kelas: '1 Cerdas' }); const g1 = r.j.kod; r = await minta('guru-kod', { kelas: '3 Bestari' }); const g3 = r.j.kod; semak('kod guru tidak disimpan secara terbuka', () => { assert.match(g1, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert.ok(!fail.get('guru.json').toString().includes(g1)); });
  r = await minta('kelas-tambah', { kelas: 'X' }, ''); semak('senarai kelas hanya diubah oleh bendahari', () => assert.equal(r.s, 401));
  r = await minta('kelas-tambah', { kelas: '4 Cerdas\n1 CERDAS, 5 Amanah' }); semak('tambah banyak kelas tanpa berulang', () => assert.deepEqual(r.j.kelas, ['1 Cerdas', '3 Bestari', '4 Cerdas', '5 Amanah']));
  r = await minta('daftar', { ...d, murid: 'Murid D, 9 Entah' }, ''); semak('kelas luar senarai ditolak', () => { assert.equal(r.s, 400); assert.match(r.j.ralat, /Murid D/); });
  r = await minta('guru', { kod: '' }, ''); semak('kelas tanpa kod tak boleh dibuka dengan kod kosong', () => assert.equal(r.s, 403));
  r = await minta('guru', { kod: 'AAAA-AAAA-AAAA' }, ''); semak('kod guru salah ditolak', () => assert.equal(r.s, 403));
  r = await minta('guru', { kod: g1.toLowerCase().replace(/-/g, ' ') }, ''); semak('guru nampak murid kelasnya sahaja, belum bayar', () => assert.deepEqual(r.j.murid, [{ nama: 'Murid E', status: 'belum', bayaran: [] }]));
  await minta('rekod', { ...b, murid: d.murid, slip: undefined, tarikh: THN + '-01-01', ruj: 'G1' }); semak('nama kelas diseragamkan', () => assert.ok([...fail].some(([p, v]) => p.startsWith('rekod/') && v.toString().includes('Murid E, 1 Cerdas')))); r = await minta('guru', { kod: g1 }, ''); semak('status murid berubah selepas bayar, tanpa telefon atau jumlah', () => { assert.equal(r.j.murid[0].status, 'tunggu'); assert.ok(!/telefon|"sen"|0125550100/.test(JSON.stringify(r.j))); });
  r = await minta('guru-kod', { kelas: '1 CERDAS' }); await minta('guru-buang', { kelas: '3 Bestari' }); const [q1, q3] = [await minta('guru', { kod: g1 }, ''), await minta('guru', { kod: g3 }, '')]; semak('kod lama dan kelas yang dibuang tak berfungsi', () => assert.deepEqual([q1.s, q3.s], [403, 403]));
  r = await minta('reset-telefon', { telefon: d.telefon }); const pd = r.j.pin; r = await minta('masuk', { telefon: d.telefon, pin: pd }, ''); semak('bendahari reset PIN ikut nombor', () => { assert.equal(r.j.murid, d.murid); assert.equal(r.j.emel, ''); });
  let had = 0; for (let i = 0; i < 14; i++) had += (await minta('bayar', { laman: 'bot' }, '')).s === 429; semak('had cubaan borang', () => assert.ok(had > 0));
  console.log(ok, 'ujian lulus');
} finally { process.kill(-w.pid); pelayan.close(); smtp.close(); }
