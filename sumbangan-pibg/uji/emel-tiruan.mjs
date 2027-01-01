// Pelayan SMTP tiruan, untuk ujian sahaja. peti = email yang diterima.
import net from 'node:net';
export const peti = [], gagalEmel = { ya: false };
export const smtp = net.createServer(s => {
  let b = '', data = false, m = {}; s.write('220 tiruan\r\n'); s.on('error', () => {});
  s.on('data', d => { b += d;
    for (;;) {
      if (data) { const i = b.indexOf('\r\n.\r\n'); if (i < 0) return; m.isi = b.slice(0, i); b = b.slice(i + 5); data = false;
        m.teks = m.isi.split(/--pibg[^\r]*\r\n/).slice(1).map(x => Buffer.from(x.split('\r\n\r\n')[1] || '', 'base64').toString()).join('\n'); peti.push(m); m = {}; s.write('250 ok\r\n'); continue; }
      const i = b.indexOf('\r\n'); if (i < 0) return; const l = b.slice(0, i); b = b.slice(i + 2);
      if (/^EHLO/.test(l)) s.write('250-tiruan\r\n250 AUTH PLAIN\r\n');
      else if (/^AUTH/.test(l)) s.write(!gagalEmel.ya && Buffer.from(l.slice(11), 'base64').toString() === '\0pibg@example.com\0abcdefgh' ? '235 ok\r\n' : '535 salah\r\n');
      else if (/^RCPT/.test(l)) { m.ke = l.slice(9, -1); s.write('250 ok\r\n'); }
      else if (l === 'DATA') { data = true; s.write('354 ya\r\n'); }
      else if (l === 'QUIT') return s.end('221 bye\r\n'); else s.write('250 ok\r\n');
    } });
});
