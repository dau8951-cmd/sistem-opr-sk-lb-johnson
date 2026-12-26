/* Lapisan sambungan Cloudflare (Pages Functions + D1) untuk Sistem OPR SK LB Johnson.
   app.js bercakap dengan "window.claude.use(...)". Fail ini menyediakan antara muka yang sama
   menggunakan fungsi pelayan dalam functions/api/[fn].js. */
(function () {
  "use strict";
  const KOLEKSI = ["opr", "pilihan", "tetapan"];
  const root = document.getElementById("root");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LOGO = () => window.OPR_LOGO || "";

  const css = `
  .fb-gate{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:#e4e9f2;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#14213d}
  .fb-card{background:#e4e9f2;border-radius:22px;box-shadow:8px 8px 18px #bcc4d6,-8px -8px 18px #fff;padding:28px;max-width:440px;width:100%;text-align:center;border-top:5px solid #c59d2e}
  .fb-card img{width:84px;height:84px}
  .fb-card h1{font-size:1.05rem;margin:10px 0 2px;color:#0b2a5b}
  .fb-card p{color:#56607a;font-size:.92rem;margin:6px 0 16px;line-height:1.5}
  .fb-btn{border:0;border-radius:14px;padding:12px 18px;font:inherit;font-weight:700;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#143a7a);color:#fff;box-shadow:4px 4px 9px #bcc4d6,-4px -4px 9px #fff}
  .fb-btn.alt{background:#e4e9f2;color:#0b2a5b}
  .fb-err{color:#b3261e;font-size:.88rem;margin-top:12px}
  .fb-pill{position:fixed;left:10px;bottom:10px;z-index:80;background:#fff;border-radius:99px;box-shadow:0 4px 14px rgba(0,0,0,.25);padding:5px 6px 5px 12px;font:12px system-ui,sans-serif;color:#14213d;display:flex;gap:6px;align-items:center;max-width:calc(100vw - 20px)}
  .fb-pill span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}
  .fb-pill button{border:0;border-radius:99px;padding:5px 10px;background:#c59d2e;color:#1a1a1a;cursor:pointer;font:inherit}
  .fb-ov{position:fixed;inset:0;background:rgba(11,42,91,.55);z-index:95;overflow:auto;padding:16px;font-family:system-ui,sans-serif}
  .fb-panel{background:#e4e9f2;border-radius:20px;max-width:520px;margin:8vh auto;padding:18px;box-shadow:8px 8px 18px #bcc4d6,-8px -8px 18px #fff;color:#14213d}
  .fb-panel h2{margin:0 0 6px;color:#0b2a5b;font-size:1.1rem}
  .fb-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;box-shadow:3px 3px 7px #bcc4d6,-3px -3px 7px #fff;margin:8px 0;font-size:.9rem;word-break:break-all}
  .fb-panel input{width:100%;border:0;border-radius:12px;padding:10px 12px;font:inherit;background:#e4e9f2;box-shadow:inset 4px 4px 9px #bcc4d6,inset -4px -4px 9px #fff}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  function gate(html) { root.innerHTML = `<div class="fb-gate"><div class="fb-card"><img src="${LOGO()}" alt="Lencana SK LB Johnson"><h1>SISTEM PENGURUSAN OPR DIGITAL</h1><div style="font-weight:800;color:#0b2a5b;letter-spacing:.04em">SEKOLAH KEBANGSAAN LB JOHNSON</div>${html}</div></div>`; }

  const call = async (fn, args) => {
    let res;
    try {
      res = await fetch('/api/' + fn, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args: args || [] }) });
    } catch (e) { throw new Error('Tiada sambungan internet. Cuba lagi.'); }
    let j;
    try { j = await res.json(); } catch (e) {
      // Cloudflare Access memulangkan halaman log masuk jika sesi tamat.
      throw new Error('SESI_TAMAT: Sesi log masuk tamat. Muat semula halaman.');
    }
    if (j.err) throw new Error(j.err);
    return j.ok;
  };
  const bersih = s => String(s || "").replace(/^Error:\s*/, "");
  const clone = o => JSON.parse(JSON.stringify(o));

  let cur = null;

  /* ---------- simpanan dokumen + pengundian berkala ---------- */
  const store = { opr: [], pilihan: [], tetapan: [] }, subs = { opr: new Set(), pilihan: new Set(), tetapan: new Set() };
  let ver = null, loaded = false, muatBerjalan = null;
  function snap(k) { return { docs: store[k].map(d => ({ id: d.id, data: () => clone(d.data) })) }; }
  function emit(k) { const s = snap(k); subs[k].forEach(x => { try { x.ok(s); } catch (e) { console.error(e); } }); }
  async function muat(paksa) {
    if (muatBerjalan && !paksa) return muatBerjalan;
    const p = (async () => {
      const r = await call("muatSemua", [paksa ? null : ver]);
      if (r.sama) return;
      ver = r.ver; KOLEKSI.forEach(k => { store[k] = r[k] || []; }); loaded = true; KOLEKSI.forEach(emit);
    })();
    muatBerjalan = p; try { await p; } finally { muatBerjalan = null; }
  }
  setInterval(() => { if (cur && document.visibilityState === "visible") muat().catch(e => console.warn("muat:", e.message)); }, 15000);
  document.addEventListener("visibilitychange", () => { if (cur && document.visibilityState === "visible") muat().catch(() => {}); });

  const tulis = async (op, path, d) => { await call("tulis", [op, path, d == null ? null : clone(d)]); await muat(true); };
  const dbApi = {
    collection: k => ({
      onSnapshot: (ok, err) => {
        const s = { ok, err }; subs[k].add(s);
        if (loaded) setTimeout(() => ok(snap(k)), 0);
        else muat(true).catch(e => err && err(e));
        return () => subs[k].delete(s);
      }
    }),
    doc: path => ({ set: d => tulis("set", path, d), update: d => tulis("update", path, d), delete: () => tulis("delete", path, null) })
  };

  /* ---------- gambar (Drive) ---------- */
  const fotoCache = new Map();
  window.OPR_BLOB = id => "fs:" + id;
  window.OPR_FETCH_FOTO = id => {
    if (fotoCache.has(id)) return fotoCache.get(id);
    const p = call("ambilFoto", [id]); fotoCache.set(id, p); p.catch(() => fotoCache.delete(id)); return p;
  };
  function kecilkan(blob) {
    return createImageBitmap(blob).then(bm => {
      let max = 1100, q = 0.8, url = "";
      for (let i = 0; i < 5; i++) {
        const k = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement("canvas");
        c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bm, 0, 0, c.width, c.height);
        url = c.toDataURL("image/jpeg", q);
        if (url.length < 900000) break;
        max = Math.round(max * 0.8); q = Math.max(0.55, q - 0.07);
      }
      return url;
    });
  }
  const assetsApi = {
    upload: async blob => {
      const data = await kecilkan(blob), r = await call("simpanFoto", [data]);
      fotoCache.set(r.id, Promise.resolve(data));
      return { id: r.id, url: "" };
    }
  };
  const downloadsApi = {
    save: async ({ filename, data }) => {
      const b = data instanceof Blob ? data : new Blob([data]);
      const u = URL.createObjectURL(b), a = document.createElement("a");
      a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 15000);
      return { status: "saved" };
    }
  };
  const userApi = { id: async () => cur.email, canEdit: async () => !!cur.admin };
  window.claude = { use: async n => ({ db: dbApi, user: userApi, assets: assetsApi, downloads: downloadsApi })[n] || null };

  /* ---------- pengurusan guru ---------- */
  async function urusGuru() {
    const ov = document.createElement("div"); ov.className = "fb-ov";
    ov.innerHTML = `<div class="fb-panel"><h2>Urus guru yang dibenarkan</h2>
      <div style="font-size:.85rem;color:#56607a">Masukkan emel DELIMa setiap guru. Hanya emel dalam senarai ini boleh menggunakan sistem.</div>
      <div style="display:flex;gap:8px;margin:12px 0"><input id="fb-em" type="email" placeholder="cth: cikgu.aminah@moe-dl.edu.my"><button class="fb-btn" id="fb-add">Tambah</button></div>
      <div id="fb-list">Memuatkan...</div><div class="fb-err" id="fb-e"></div>
      <div style="margin-top:14px"><button class="fb-btn alt" id="fb-close">Tutup</button></div></div>`;
    document.body.appendChild(ov);
    const list = ov.querySelector("#fb-list"), er = ov.querySelector("#fb-e");
    const lukis = l => {
      list.innerHTML = l.length ? l.map(x => `<div class="fb-row"><span>${esc(x.emel)}${x.peranan === "admin" ? " <b>(pentadbir)</b>" : ""}</span>${x.peranan === "admin" || x.emel === cur.email ? "" : `<button class="fb-btn alt" data-e="${esc(x.emel)}" style="padding:6px 12px">Buang</button>`}</div>`).join("") : "Tiada.";
      list.querySelectorAll("button[data-e]").forEach(b => b.onclick = async () => { er.textContent = ""; try { lukis(await call("buangGuru", [b.dataset.e])); } catch (e) { er.textContent = bersih(e.message); } });
    };
    try { lukis(await call("senaraiGuru")); } catch (e) { list.textContent = ""; er.textContent = bersih(e.message); }
    ov.querySelector("#fb-add").onclick = async () => {
      er.textContent = "";
      const em = ov.querySelector("#fb-em").value.trim().toLowerCase();
      try { lukis(await call("tambahGuru", [em])); ov.querySelector("#fb-em").value = ""; } catch (e) { er.textContent = bersih(e.message); }
    };
    ov.querySelector("#fb-close").onclick = () => ov.remove();
  }
  function pill() {
    const d = document.createElement("div"); d.className = "fb-pill";
    d.innerHTML = `<span>${esc(cur.email)}${cur.admin ? " (pentadbir)" : ""}</span>${cur.admin ? '<button id="fb-guru">Urus guru</button>' : ""}<button id="fb-keluar">Keluar</button>`;
    document.body.appendChild(d);
    if (cur.admin) document.getElementById("fb-guru").onclick = urusGuru;
    document.getElementById("fb-keluar").onclick = () => { location.href = '/cdn-cgi/access/logout'; };
  }

  /* ---------- permulaan ---------- */
  gate(`<p>Menyemak akaun anda...</p>`);
  (async () => {
    try {
      const m = await call("mula");
      if (!m.peranan) { gate(`<p>Akaun <b>${esc(m.emel)}</b> belum didaftarkan sebagai guru. Sila minta pentadbir sekolah menambah emel ini, kemudian muat semula halaman.</p>`); return; }
      cur = { email: m.emel, admin: m.peranan === "admin" };
      await muat(true);
      root.innerHTML = ""; pill();
      window.OPR_BOOT();
    } catch (e) {
      const t = bersih(e.message);
      gate(`<p>${/TIADA_EMEL/.test(t) ? "Emel anda tidak dapat dikesan. Buka sistem melalui pautan rasmi dan log masuk dengan emel DELIMa, kemudian muat semula." : "Sistem tidak dapat dimulakan."}</p><div class="fb-err">${esc(t)}</div>`);
    }
  })();
})();
