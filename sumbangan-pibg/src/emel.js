// Hantar email melalui Gmail PIBG (SMTP, port 465, TLS). Perlu secret GMAIL_USER dan GMAIL_APP_PASSWORD.
import { connect } from 'cloudflare:sockets';
const b64 = s => { let o = ''; for (const b of new TextEncoder().encode(s)) o += String.fromCharCode(b); return btoa(o); };
const lapis = s => b64(s).replace(/.{76}/g, '$&\r\n');
const tapis = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Ketat supaya alamat tak boleh menyelitkan arahan SMTP
export const emelSah = e => e.length <= 120 && /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e);
export const adaEmel = env => !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);

async function smtp(env, ke, subjek, teks, html) {
  const ujian = env.SMTP_ALAMAT; // pelayan tiruan semasa ujian sahaja
  const s = connect(ujian || 'smtp.gmail.com:465', { secureTransport: ujian ? 'off' : 'on', allowHalfOpen: false });
  const w = s.writable.getWriter(), r = s.readable.pipeThrough(new TextDecoderStream()).getReader(), sempadan = 'pibg' + crypto.randomUUID();
  let baki = '';
  const arah = async (t, kod, nama) => {
    if (t) await w.write(new TextEncoder().encode(t + '\r\n'));
    for (;;) {
      const m = baki.match(/^(?:\d{3}-.*\r\n)*(\d{3}) .*\r\n/);
      if (m) { baki = baki.slice(m[0].length); if (m[1] !== kod) throw new Error(`SMTP ${nama}: ${m[0].trim().slice(0, 150)}`); return; }
      const { value, done } = await r.read(); if (done) throw new Error(`SMTP ${nama}: sambungan ditutup`);
      baki += value;
    }
  };
  const bahagian = (jenis, isi) => `--${sempadan}\r\nContent-Type: text/${jenis}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${lapis(isi)}\r\n`;
  try {
    await arah('', '220', 'sambung'); await arah('EHLO sumbangan-pibg', '250', 'EHLO');
    await arah('AUTH PLAIN ' + b64(`\0${env.GMAIL_USER}\0${env.GMAIL_APP_PASSWORD.replace(/\s/g, '')}`), '235', 'log masuk');
    await arah(`MAIL FROM:<${env.GMAIL_USER}>`, '250', 'pengirim'); await arah(`RCPT TO:<${ke}>`, '250', 'penerima'); await arah('DATA', '354', 'DATA');
    await arah([`From: "PIBG SK LB Johnson" <${env.GMAIL_USER}>`, `To: <${ke}>`, `Subject: =?utf-8?B?${b64(subjek)}?=`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${crypto.randomUUID()}@${env.GMAIL_USER.split('@')[1]}>`, 'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${sempadan}"`, '', bahagian('plain', teks) + bahagian('html', html) + `--${sempadan}--`, '.'].join('\r\n'), '250', 'mesej');
    await w.write(new TextEncoder().encode('QUIT\r\n')).catch(() => {});
  } finally { s.close().catch(() => {}); }
}
async function cuba(env, ...isi) {
  let t; const kerja = smtp(env, ...isi);
  try { await Promise.race([kerja, new Promise((_, z) => { t = setTimeout(() => z(new Error('SMTP terlalu lama')), 15000); })]); return 'dihantar'; }
  catch (e) { kerja.catch(() => {}); console.error('Email', e?.message); return 'gagal'; }
  finally { clearTimeout(t); }
}
const bingkai = isi => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#14203a;max-width:520px">${isi}<p style="color:#5a6785;font-size:14px">PIBG SK LB Johnson</p></div>`;
export function emelResit(env, r, asal) {
  const rm = 'RM' + (r.sen / 100).toFixed(2), u = `${asal}/?r=${r.id}.${r.kunci}`;
  return cuba(env, r.emel, `Resit ${r.resit}, ${rm}`,
    `Terima kasih ${r.nama} atas sumbangan dan bayaran anda.\n\nResit ${r.resit}\n${r.tujuan}, ${rm}\n\nLihat dan muat turun resit: ${u}\n\nPIBG SK LB Johnson`,
    bingkai(`<p>Terima kasih ${tapis(r.nama)} atas sumbangan dan bayaran anda.</p><p><b>Resit ${r.resit}</b><br>${tapis(r.tujuan)}, ${rm}</p><p><a href="${u}" style="display:inline-block;background:#1a50cc;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Lihat dan muat turun resit</a></p>`));
}
export const emelKod = (env, ke, kod, apa = 'PIN') => cuba(env, ke, `Kod tukar ${apa} Sumbangan PIBG`,
  `Kod untuk tukar ${apa} anda: ${kod}\n\nKod ini sah selama 15 minit. Jangan beri kepada sesiapa. Kalau anda tak minta kod ini, abaikan email ini.\n\nPIBG SK LB Johnson`,
  bingkai(`<p>Kod untuk tukar ${apa} anda:</p><p style="font-size:30px;font-weight:bold;letter-spacing:6px">${kod}</p><p>Kod ini sah selama 15 minit. Jangan beri kepada sesiapa. Kalau anda tak minta kod ini, abaikan email ini.</p>`));
