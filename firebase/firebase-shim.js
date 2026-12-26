/* Lapisan sambungan Firebase untuk Sistem OPR SK LB Johnson.
   app.js bercakap dengan "window.claude.use(...)". Fail ini menyediakan antara muka yang sama
   menggunakan Firebase Auth (log masuk Google) dan Cloud Firestore (rekod, gambar, tetapan). */
(function () {
  "use strict";
  const cfg = window.FIREBASE_CONFIG;
  const root = document.getElementById("root");

  /* ---------- skrin mesej / log masuk ---------- */
  const css = `
  .fb-gate{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:#e4e9f2;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#14213d}
  .fb-card{background:#e4e9f2;border-radius:22px;box-shadow:8px 8px 18px #bcc4d6,-8px -8px 18px #fff;padding:28px;max-width:420px;width:100%;text-align:center;border-top:5px solid #c59d2e}
  .fb-card img{width:84px;height:84px}
  .fb-card h1{font-size:1.05rem;margin:10px 0 2px;color:#0b2a5b}
  .fb-card p{color:#56607a;font-size:.92rem;margin:6px 0 16px;line-height:1.5}
  .fb-btn{border:0;border-radius:14px;padding:12px 18px;font:inherit;font-weight:700;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#143a7a);color:#fff;box-shadow:4px 4px 9px #bcc4d6,-4px -4px 9px #fff}
  .fb-btn.alt{background:#e4e9f2;color:#0b2a5b}
  .fb-err{color:#b3261e;font-size:.88rem;margin-top:12px}
  .fb-pill{position:fixed;left:10px;bottom:10px;z-index:80;background:#fff;border-radius:99px;box-shadow:0 4px 14px rgba(0,0,0,.25);padding:5px 6px 5px 12px;font:12px system-ui,sans-serif;color:#14213d;display:flex;gap:6px;align-items:center;max-width:calc(100vw - 20px)}
  .fb-pill span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}
  .fb-pill button{border:0;border-radius:99px;padding:5px 10px;background:#0b2a5b;color:#fff;cursor:pointer;font:inherit}
  .fb-pill button.g{background:#c59d2e;color:#1a1a1a}
  .fb-ov{position:fixed;inset:0;background:rgba(11,42,91,.55);z-index:95;overflow:auto;padding:16px;font-family:system-ui,sans-serif}
  .fb-panel{background:#e4e9f2;border-radius:20px;max-width:520px;margin:8vh auto;padding:18px;box-shadow:8px 8px 18px #bcc4d6,-8px -8px 18px #fff;color:#14213d}
  .fb-panel h2{margin:0 0 6px;color:#0b2a5b;font-size:1.1rem}
  .fb-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;box-shadow:3px 3px 7px #bcc4d6,-3px -3px 7px #fff;margin:8px 0;font-size:.9rem;word-break:break-all}
  .fb-panel input{width:100%;border:0;border-radius:12px;padding:10px 12px;font:inherit;background:#e4e9f2;box-shadow:inset 4px 4px 9px #bcc4d6,inset -4px -4px 9px #fff}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function gate(html) { root.innerHTML = `<div class="fb-gate"><div class="fb-card"><img src="logo.png" alt="Lencana SK LB Johnson"><h1>SISTEM PENGURUSAN OPR DIGITAL</h1><div style="font-weight:800;color:#0b2a5b;letter-spacing:.04em">SEKOLAH KEBANGSAAN LB JOHNSON</div>${html}</div></div>`; }
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  if (!cfg || !cfg.apiKey || String(cfg.apiKey).startsWith("ISI") || String(cfg.projectId).startsWith("ISI")) {
    gate(`<p>Konfigurasi Firebase belum diisi. Buka fail <b>firebase-config.js</b> dan tampal nilai daripada Firebase Console (lihat PANDUAN.md, Langkah 3).</p>`);
    return;
  }
  if (typeof firebase === "undefined") { gate(`<p>Pustaka Firebase gagal dimuatkan. Semak sambungan internet dan cuba lagi.</p>`); return; }

  firebase.initializeApp(cfg);
  const auth = firebase.auth(), fs = firebase.firestore();
  if (window.FIREBASE_EMULATOR) { auth.useEmulator("http://127.0.0.1:9099", { disableWarnings: true }); fs.useEmulator("127.0.0.1", 8080); }

  let cur = null;           // { uid, email, admin }
  let appLoaded = false;

  /* ---------- antara muka serasi dengan app.js ---------- */
  const fotoCache = new Map();
  window.OPR_BLOB = id => "fs:" + id;
  window.OPR_FETCH_FOTO = id => {
    if (fotoCache.has(id)) return fotoCache.get(id);
    const p = fs.collection("foto").doc(id).get().then(d => { if (!d.exists) throw new Error("gambar tiada"); return d.data().d; });
    fotoCache.set(id, p); p.catch(() => fotoCache.delete(id));
    return p;
  };

  function kecilkan(blob) {   // pastikan setiap gambar < ~700 KB (had dokumen Firestore 1 MiB)
    return createImageBitmap(blob).then(bm => {
      let max = 1100, q = 0.8, url = "";
      for (let i = 0; i < 5; i++) {
        const k = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement("canvas");
        c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bm, 0, 0, c.width, c.height);
        url = c.toDataURL("image/jpeg", q);
        if (url.length < 650000) break;
        max = Math.round(max * 0.8); q = Math.max(0.55, q - 0.07);
      }
      return url;
    });
  }

  const dbApi = {
    collection: name => ({
      onSnapshot: (ok, err) => fs.collection(name).onSnapshot(
        s => ok({ docs: s.docs.map(d => ({ id: d.id, data: () => d.data() })) }),
        e => { console.error("Firestore:", e); if (err) err(e); })
    }),
    doc: path => ({
      set: d => fs.doc(path).set(d),
      update: d => fs.doc(path).update(d),
      delete: () => fs.doc(path).delete()
    })
  };
  const assetsApi = {
    upload: async blob => {
      const data = await kecilkan(blob);
      const id = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await fs.collection("foto").doc(id).set({ d: data, ownerId: cur.uid, createdAt: Date.now() });
      fotoCache.set(id, Promise.resolve(data));
      return { id, url: "" };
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
  const userApi = { id: async () => cur.uid, canEdit: async () => !!cur.admin };
  window.claude = { use: async n => ({ db: dbApi, user: userApi, assets: assetsApi, downloads: downloadsApi })[n] || null };

  /* ---------- log masuk ---------- */
  function showLogin(msg) {
    document.querySelectorAll(".fb-pill").forEach(e => e.remove());
    gate(`<p>Log masuk menggunakan akaun Google anda untuk membuka sistem. Hanya guru yang telah didaftarkan oleh pentadbir boleh masuk.</p>
      <button class="fb-btn" id="fb-login">Log masuk dengan Google</button>
      <p style="font-size:.8rem;margin-top:14px">Jika dibuka dari WhatsApp atau Facebook dan log masuk gagal, buka pautan ini dalam Chrome atau Safari.</p>
      ${msg ? `<div class="fb-err">${esc(msg)}</div>` : ""}`);
    document.getElementById("fb-login").onclick = async () => {
      try { await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); }
      catch (e) {
        if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) { auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider()); return; }
        if (e && e.code === "auth/popup-closed-by-user") return;
        showLogin("Log masuk gagal: " + (e && e.code ? e.code : e && e.message));
      }
    };
  }

  function showDenied(email) {
    gate(`<p>Akaun <b>${esc(email)}</b> belum didaftarkan sebagai guru. Sila minta pentadbir sekolah menambah emel ini, kemudian log masuk semula.</p>
      <button class="fb-btn alt" id="fb-out">Log keluar</button>`);
    document.getElementById("fb-out").onclick = () => auth.signOut();
  }

  function pill() {
    document.querySelectorAll(".fb-pill").forEach(e => e.remove());
    const d = document.createElement("div"); d.className = "fb-pill";
    d.innerHTML = `<span>${esc(cur.email)}${cur.admin ? " (pentadbir)" : ""}</span>${cur.admin ? '<button class="g" id="fb-guru">Urus guru</button>' : ""}<button id="fb-keluar">Log keluar</button>`;
    document.body.appendChild(d);
    document.getElementById("fb-keluar").onclick = () => auth.signOut().then(() => location.reload());
    if (cur.admin) document.getElementById("fb-guru").onclick = urusGuru;
  }

  /* ---------- pengurusan senarai guru (pentadbir) ---------- */
  async function urusGuru() {
    const ov = document.createElement("div"); ov.className = "fb-ov";
    ov.innerHTML = `<div class="fb-panel"><h2>Urus guru yang dibenarkan</h2>
      <div style="font-size:.85rem;color:#56607a">Masukkan emel Google setiap guru. Hanya emel dalam senarai ini boleh log masuk.</div>
      <div style="display:flex;gap:8px;margin:12px 0"><input id="fb-em" type="email" placeholder="cth: cikgu.aminah@gmail.com"><button class="fb-btn" id="fb-add">Tambah</button></div>
      <div id="fb-list">Memuatkan...</div><div class="fb-err" id="fb-e"></div>
      <div style="margin-top:14px"><button class="fb-btn alt" id="fb-close">Tutup</button></div></div>`;
    document.body.appendChild(ov);
    const list = ov.querySelector("#fb-list"), er = ov.querySelector("#fb-e");
    const load = async () => {
      try {
        const s = await fs.collection("guru").get(), emails = s.docs.map(d => d.id).sort();
        list.innerHTML = emails.length ? emails.map(e => `<div class="fb-row"><span>${esc(e)}</span><button class="fb-btn alt" data-e="${esc(e)}" style="padding:6px 12px">Buang</button></div>`).join("") : "<div style='color:#56607a'>Belum ada guru didaftarkan.</div>";
        list.querySelectorAll("button[data-e]").forEach(b => b.onclick = async () => { try { await fs.doc("guru/" + b.dataset.e).delete(); load(); } catch (e) { er.textContent = "Gagal membuang: " + e.message; } });
      } catch (e) { list.textContent = ""; er.textContent = "Gagal memuatkan senarai: " + e.message; }
    };
    ov.querySelector("#fb-add").onclick = async () => {
      er.textContent = "";
      const em = ov.querySelector("#fb-em").value.trim().toLowerCase();
      if (!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(em)) { er.textContent = "Emel tidak sah."; return; }
      try { await fs.doc("guru/" + em).set({ email: em, tarikh: Date.now(), oleh: cur.email }); ov.querySelector("#fb-em").value = ""; load(); }
      catch (e) { er.textContent = "Gagal menambah: " + e.message; }
    };
    ov.querySelector("#fb-close").onclick = () => ov.remove();
    load();
  }

  /* ---------- aliran pengesahan ---------- */
  function loadApp() {
    if (appLoaded) return; appLoaded = true;
    root.innerHTML = "";
    const s = document.createElement("script"); s.src = "app.js"; document.body.appendChild(s);
  }

  gate(`<p>Menyemak log masuk...</p>`);
  auth.onAuthStateChanged(async u => {
    if (!u) { if (appLoaded) { location.reload(); return; } showLogin(); return; }
    const email = (u.email || "").toLowerCase();
    try {
      const a = await fs.doc("admins/" + email).get();
      let ok = a.exists, admin = a.exists;
      if (!ok) { const g = await fs.doc("guru/" + email).get(); ok = g.exists; }
      if (!ok) { showDenied(email); return; }
      cur = { uid: u.uid, email, admin };
      loadApp(); pill();
    } catch (e) {
      gate(`<p>Tidak dapat menyemak kebenaran akaun. Pastikan peraturan Firestore telah dipasang (PANDUAN.md, Langkah 6).</p><div class="fb-err">${esc(e.code || e.message)}</div><button class="fb-btn alt" id="fb-out">Log keluar</button>`);
      document.getElementById("fb-out").onclick = () => auth.signOut();
    }
  });
})();
