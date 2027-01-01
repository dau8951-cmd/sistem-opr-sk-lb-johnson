// Akaun ibu bapa (nombor telefon + PIN) dan bendahari (email + password).
// Fail akaun/<cincang nombor>.json dan bendahari/<cincang email>.json. PIN dan password disimpan sebagai cincang sahaja.
import { nombor } from './hantar.js';
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const enc = s => new TextEncoder().encode(s);
const id40 = async s => hex(await crypto.subtle.digest('SHA-256', enc(s))).slice(0, 40);
export const idAkaun = t => id40('pibg:' + nombor(t));
export const idBendahari = emel => id40('bendahari:' + emel);
async function cincang(pin, garam) {
  const k = await crypto.subtle.importKey('raw', enc(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(garam), iterations: 10000 }, k, 256)); // rendah supaya muat had CPU pelan percuma
}
export const pinSah = p => /^\d{6}$/.test(p) && !/^(\d)\1{5}$/.test(p) && !'0123456789 9876543210'.includes(p);
export async function buatPin(pin) { const garam = crypto.randomUUID(); return { garam, pin: await cincang(pin, garam), gagal: 0, kunciHingga: 0 }; }
export const pinRawak = () => { for (;;) { const p = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0'); if (pinSah(p)) return p; } };

// Pulangan { ok, pesan }. Lima cubaan salah mengunci akaun 15 minit, kemudian berganda sehingga 24 jam.
export async function semakPin(gh, id, pin, dir = 'akaun') {
  const B = dir === 'bendahari', salah = B ? 'Email atau password salah.' : 'Nombor telefon atau PIN salah.', p = `${dir}/${id}.json`, f = await gh.baca(p);
  if (!f) { await cincang(pin, 'tiada'); return { ok: false, tiada: true, pesan: salah }; }
  const a = f.data;
  if (a.kunciHingga > Date.now()) return { ok: false, pesan: `Akaun dikunci sementara. Cuba lagi selepas ${Math.ceil((a.kunciHingga - Date.now()) / 6e4)} minit, atau ${B ? 'tekan Lupa password' : 'minta bendahari reset PIN'}.` };
  if (await cincang(pin, a.garam) === a.pin) {
    if (a.gagal) await gh.kemas(p, { ...a, gagal: 0, kunciHingga: 0 }, f.sha, 'Akaun');
    return { ok: true, data: a };
  }
  const gagal = a.gagal + 1;
  await gh.kemas(p, { ...a, gagal, kunciHingga: gagal < 5 ? 0 : Date.now() + Math.min(1440, 15 * 2 ** (gagal - 5)) * 6e4 }, f.sha, 'Akaun');
  return { ok: false, pesan: salah };
}

// Tukar PIN dengan kod email. Seorang hanya boleh minta satu kod setiap 2 minit dan lima kod sehari.
export async function mintaKod(gh, id, hantar, dir = 'akaun') {
  const p = `${dir}/${id}.json`, f = await gh.baca(p), kini = Date.now(); if (!f?.data.emel) return;
  const lama = f.data.kod, hari = new Date(kini).toISOString().slice(0, 10), bil = lama?.hari === hari ? lama.bil : 0;
  if (bil >= 5 || (lama && kini - lama.masa < 12e4)) return;
  const kod = pinRawak(), garam = crypto.randomUUID();
  await gh.kemas(p, { ...f.data, kod: { garam, nilai: await cincang(kod, garam), masa: kini, hari, bil: bil + 1, cuba: 0 } }, f.sha, 'Akaun');
  await hantar(f.data.emel, kod);
}
export async function guna(gh, id, kod, pin, dir = 'akaun') {
  const p = `${dir}/${id}.json`, f = await gh.baca(p), k = f?.data.kod;
  if (!k?.nilai || Date.now() - k.masa > 9e5 || k.cuba >= 5) return false;
  // Kira cubaan dahulu, baru semak, supaya cubaan serentak tak terlepas daripada had.
  const d = await gh.kemas(p, { ...f.data, kod: { ...k, cuba: k.cuba + 1 } }, f.sha, 'Akaun');
  if (await cincang(kod, k.garam) !== k.nilai) return false;
  await gh.kemas(p, { ...f.data, ...await buatPin(pin), kod: { ...k, nilai: '', garam: '' } }, d.content.sha, 'Tukar PIN');
  return true;
}

// Token log masuk bendahari: ditandatangani, sah 12 jam, dan terbatal bila password ditukar atau akaun dibuang.
const kunciToken = env => crypto.subtle.importKey('raw', enc(env.GITHUB_TOKEN + '|' + env.KOD_BENDAHARI), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
export async function buatToken(env, id, a) {
  const isi = `${id}.${Date.now() + 432e5}.${a.garam.slice(0, 8)}`;
  return isi + '.' + hex(await crypto.subtle.sign('HMAC', await kunciToken(env), enc(isi)));
}
export async function semakToken(gh, env, token) {
  const m = /^(([a-f0-9]{40})\.(\d{13})\.([a-f0-9]{8}))\.([a-f0-9]{64})$/.exec(token); if (!m || +m[3] < Date.now()) return null;
  const t = Uint8Array.from(m[5].match(/../g), x => parseInt(x, 16));
  if (!await crypto.subtle.verify('HMAC', await kunciToken(env), t, enc(m[1]))) return null;
  const a = (await gh.baca(`bendahari/${m[2]}.json`))?.data;
  return a && a.garam.startsWith(m[4]) ? a : null;
}
