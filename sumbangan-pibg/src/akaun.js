// Akaun ibu bapa: nombor telefon + PIN 6 digit. Fail akaun/<cincang nombor>.json, PIN disimpan sebagai cincang sahaja.
import { nombor } from './hantar.js';
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const enc = s => new TextEncoder().encode(s);
export const idAkaun = async t => hex(await crypto.subtle.digest('SHA-256', enc('pibg:' + nombor(t)))).slice(0, 40);
async function cincang(pin, garam) {
  const k = await crypto.subtle.importKey('raw', enc(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(garam), iterations: 10000 }, k, 256)); // rendah supaya muat had CPU pelan percuma
}
export const pinSah = p => /^\d{6}$/.test(p) && !/^(\d)\1{5}$/.test(p) && !'0123456789 9876543210'.includes(p);
export async function buatPin(pin) { const garam = crypto.randomUUID(); return { garam, pin: await cincang(pin, garam), gagal: 0, kunciHingga: 0 }; }
export const pinRawak = () => { for (;;) { const p = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0'); if (pinSah(p)) return p; } };

// Pulangan { ok, pesan }. Lima cubaan salah mengunci akaun 15 minit, kemudian berganda sehingga 24 jam.
export async function semakPin(gh, id, pin) {
  const salah = 'Nombor telefon atau PIN salah.', p = `akaun/${id}.json`, f = await gh.baca(p);
  if (!f) { await cincang(pin, 'tiada'); return { ok: false, tiada: true, pesan: salah }; }
  const a = f.data;
  if (a.kunciHingga > Date.now()) return { ok: false, pesan: `Akaun dikunci sementara. Cuba lagi selepas ${Math.ceil((a.kunciHingga - Date.now()) / 6e4)} minit, atau minta bendahari reset PIN.` };
  if (await cincang(pin, a.garam) === a.pin) {
    if (a.gagal) await gh.kemas(p, { ...a, gagal: 0, kunciHingga: 0 }, f.sha, 'Akaun');
    return { ok: true };
  }
  const gagal = a.gagal + 1;
  await gh.kemas(p, { ...a, gagal, kunciHingga: gagal < 5 ? 0 : Date.now() + Math.min(1440, 15 * 2 ** (gagal - 5)) * 6e4 }, f.sha, 'Akaun');
  return { ok: false, pesan: salah };
}

// Tukar PIN dengan kod email. Seorang hanya boleh minta satu kod setiap 2 minit dan lima kod sehari.
export async function mintaKod(gh, id, hantar) {
  const p = `akaun/${id}.json`, f = await gh.baca(p), kini = Date.now(); if (!f?.data.emel) return;
  const lama = f.data.kod, hari = new Date(kini).toISOString().slice(0, 10), bil = lama?.hari === hari ? lama.bil : 0;
  if (bil >= 5 || (lama && kini - lama.masa < 12e4)) return;
  const kod = pinRawak(), garam = crypto.randomUUID();
  await gh.kemas(p, { ...f.data, kod: { garam, nilai: await cincang(kod, garam), masa: kini, hari, bil: bil + 1, cuba: 0 } }, f.sha, 'Akaun');
  await hantar(f.data.emel, kod);
}
export async function guna(gh, id, kod, pin) {
  const p = `akaun/${id}.json`, f = await gh.baca(p), k = f?.data.kod;
  if (!k?.nilai || Date.now() - k.masa > 9e5 || k.cuba >= 5) return false;
  // Kira cubaan dahulu, baru semak, supaya cubaan serentak tak terlepas daripada had.
  const d = await gh.kemas(p, { ...f.data, kod: { ...k, cuba: k.cuba + 1 } }, f.sha, 'Akaun');
  if (await cincang(kod, k.garam) !== k.nilai) return false;
  await gh.kemas(p, { ...f.data, ...await buatPin(pin), kod: { ...k, nilai: '', garam: '' } }, d.content.sha, 'Tukar PIN');
  return true;
}
