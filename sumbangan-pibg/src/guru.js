// Guru kelas: satu kod rawak bagi setiap kelas. Fail guru.json simpan nama kelas dan cincang kod sahaja.
export const kunciKelas = s => String(s || '').toLowerCase().replace(/^\s*(tahun|darjah)\b/, '').replace(/[^a-z0-9]/g, '');
const H = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // tanpa I, L, O, 0 dan 1 supaya senang dibaca
export const kodBaru = () => { let o = ''; while (o.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(16))) if (x < 248 && o.length < 12) o += H[x % 31]; return o.replace(/.{4}(?=.)/g, '$&-'); };
export async function cincangKod(k) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('guru:' + String(k).toUpperCase().replace(/[^A-Z0-9]/g, ''))))].map(x => x.toString(16).padStart(2, '0')).join(''); }
// Guru nampak nama murid, status dan jumlah, tanpa telefon, slip atau resit. Jumlah keluarga hanya pada anak yang membayar.
export function senaraiKelas(kelas, tahun, rekod, akaun) {
  const k = kunciKelas(kelas), M = new Map();
  const anak = m => String(m || '').split(';').map(x => { const i = x.lastIndexOf(','); return i < 0 ? null : [x.slice(0, i).replace(/\s+/g, ' ').trim(), kunciKelas(x.slice(i + 1))]; }).filter(x => x && x[0] && x[1] === k);
  // Catatan dari sudut anak ini: siapa dalam keluarga yang membayar
  const darjah = x => +(x.slice(x.lastIndexOf(',') + 1).match(/\d+/) || [0])[0];
  const nota = (r, n) => {
    const b = r.anakBayar, bil = String(r.murid).split(';').filter(x => x.trim()).length; if (!b || bil < 2) return '';
    if (b.slice(0, b.lastIndexOf(',')).trim().toLowerCase() === n.toLowerCase()) return `Membayar untuk ${bil} beradik`;
    const d = darjah(b), y = darjah(',' + kelas); return `Dibayar oleh ${!d || !y || d === y ? 'adik-beradik' : d > y ? 'abang atau kakak' : 'adik'}: ${b}`;
  };
  const ambil = n => { const q = n.toLowerCase(); if (!M.has(q)) M.set(q, { nama: n, status: 'belum', bayaran: [] }); return M.get(q); };
  for (const a of akaun) if (a.tahun === tahun) for (const [n] of anak(a.murid)) ambil(n);
  for (const r of rekod) if (r.status !== 'batal' && String(r.tarikh).startsWith(tahun)) for (const [n] of anak(r.murid)) {
    const m = ambil(n); if (m.status !== 'sah') m.status = r.status; m.bayaran.push({ tujuan: r.tujuan, tarikh: r.tarikh, status: r.status, ...(!/^Dibayar oleh/.test(nota(r, n)) && { sen: r.sen }), nota: nota(r, n) });
  }
  return [...M.values()].sort((a, b) => a.nama.localeCompare(b.nama));
}
