// GitHub tiruan dalam memori, untuk ujian sahaja.
import http from 'node:http';
import { createHash } from 'node:crypto';
export const fail = new Map(); export const log = []; export const mesej = [], gagalWa = { ya: false }; export const konflik = { n: 0 };
const sha = b => createHash('sha1').update(b).digest('hex');
export const pelayan = http.createServer(async (q, s) => {
  let t = ''; for await (const c of q) t += c;
  const b = t && JSON.parse(t), u = new URL(q.url, 'http://x'), out = (k, d) => { s.writeHead(k, { 'content-type': 'application/json' }); s.end(JSON.stringify(d)); };
  if (u.pathname.endsWith('/messages')) { mesej.push(b); return out(gagalWa.ya ? 500 : 200, {}); }
  if (q.headers.authorization !== 'Bearer token-ujian') return out(401, {});
  if (u.pathname === '/graphql') return out(200, { data: { repository: { object: { entries: [...fail].filter(([p]) => p.startsWith(b.variables.e.split(':')[1] + '/')).map(([p, v]) => ({ name: p.split('/')[1], object: { text: v.toString() } })) } } } });
  const p = u.pathname.split('/contents/')[1], ada = fail.get(p); log.push(q.method + ' ' + p);
  if (q.method === 'GET') { if (!ada) return out(404, {}); if (/raw/.test(q.headers.accept)) return s.end(ada); return out(200, { sha: sha(ada), content: ada.toString('base64').replace(/.{60}/g, '$&\n') }); }
  if (konflik.n > 0) { konflik.n--; return out(409, { message: 'is at abc but was at def' }); }
  if (ada && !b.sha) return out(422, { message: '"sha" wasn\'t supplied.' });
  if (b.sha && (!ada || b.sha !== sha(ada))) return out(409, { message: p + ' does not match ' + b.sha });
  if (q.method === 'DELETE') fail.delete(p); else fail.set(p, Buffer.from(b.content, 'base64'));
  out(200, { content: b.content ? { sha: sha(Buffer.from(b.content, 'base64')) } : null });
});
