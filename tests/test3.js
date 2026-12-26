const {chromium}=require('playwright');const fs=require('fs');const {PDFDocument}=require('pdf-lib');
const R='/home/user/opr-firebase/',NM='/home/user/t/node_modules/';
const cdn={'react.production.min.js':NM+'react/umd/react.production.min.js','react-dom.production.min.js':NM+'react-dom/umd/react-dom.production.min.js','htm.umd.js':NM+'htm/dist/htm.umd.js','html2canvas.min.js':NM+'html2canvas/dist/html2canvas.min.js','jspdf.umd.min.js':NM+'jspdf/dist/jspdf.umd.min.js','firebase-app-compat.js':NM+'firebase/firebase-app-compat.js','firebase-auth-compat.js':NM+'firebase/firebase-auth-compat.js','firebase-firestore-compat.js':NM+'firebase/firebase-firestore-compat.js'};
const ok=(c,m)=>{console.log((c?'LULUS  ':'GAGAL  ')+m);if(!c)process.exitCode=1};
const FS='http://127.0.0.1:8080/v1/projects/demo-opr/databases/(default)/documents/';
const seed=(p,f)=>fetch(FS+p,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:Object.fromEntries(Object.entries(f).map(([k,v])=>[k,{stringValue:v}]))})});
(async()=>{
 await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-opr/databases/(default)/documents',{method:'DELETE'});
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-opr/accounts',{method:'DELETE'});
 await seed('admins/admin@gmail.com',{email:'admin@gmail.com'});
 await seed('guru/guru@gmail.com',{email:'guru@gmail.com'});
 const b=await chromium.launch({args:['--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights']});
 const mk=async(label)=>{const ctx=await b.newContext({viewport:{width:1100,height:900}});const page=await ctx.newPage();const errs=[];page.errs=errs;
  page.on('pageerror',e=>errs.push(label+' PAGEERR '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|WebChannel|net::ERR/.test(m.text()))errs.push(label+' CONSOLE '+m.text())});
  let pdf=null;await page.exposeFunction('capturePdf',b64=>{pdf=Buffer.from(b64,'base64')});page.getPdf=()=>pdf;page.clearPdf=()=>{pdf=null};
  await page.route('**/*',async route=>{const u=new URL(route.request().url());const f=u.pathname.split('/').pop();
   if(u.host==='localhost:5000'){if(f==='firebase-config.js')return route.fulfill({contentType:'text/javascript',body:'window.FIREBASE_CONFIG={apiKey:"demo-key",authDomain:"demo-opr.firebaseapp.com",projectId:"demo-opr",appId:"1:1:web:1"};window.FIREBASE_EMULATOR=true;'});
    const n=f||'index.html';return route.fulfill({path:R+n,contentType:n.endsWith('.css')?'text/css':n.endsWith('.js')?'text/javascript':n.endsWith('.png')?'image/png':'text/html'})}
   if(u.hostname==='127.0.0.1')return route.continue();
   if(cdn[f])return route.fulfill({path:cdn[f],contentType:'text/javascript'});
   route.abort()});
  // tangkap muat turun PDF: gantikan anchor download
  await page.addInitScript(()=>{const o=URL.createObjectURL;const blobs=new Map();URL.createObjectURL=b=>{const u=o.call(URL,b);blobs.set(u,b);return u};
   HTMLAnchorElement.prototype.click=function(){const b=blobs.get(this.href);if(b&&this.download){const fr=new FileReader();fr.onload=()=>window.capturePdf(fr.result.split(',')[1]);fr.readAsDataURL(b)}}});
  await page.goto('http://localhost:5000/index.html#dashboard');await page.waitForSelector('#fb-login');return page};
 const login=async(page,email,sub)=>{await page.evaluate(async c=>{await firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(c))},JSON.stringify({sub,email,email_verified:true}))};
 const sdk=(page,code,arg)=>page.evaluate(`(async()=>{try{const fs=firebase.firestore();${code};return 'OK'}catch(e){return e.code||e.message}})()`);

 // --- 1. orang luar
 const o=await mk('luar');ok(await o.locator('#fb-login').count()===1,'skrin log masuk dipaparkan sebelum log masuk');
 await login(o,'orang.luar@gmail.com','x1');await o.waitForSelector('.fb-card:has-text("belum didaftarkan")');ok(true,'emel tak berdaftar: akses ditolak dengan mesej jelas');
 ok(await o.locator('.top').count()===0,'aplikasi tidak dimuatkan untuk orang luar');
 ok((await sdk(o,"await fs.collection('opr').get()"))==='permission-denied','storan menolak bacaan rekod oleh orang luar');
 ok((await sdk(o,"await fs.doc('guru/orang.luar@gmail.com').set({email:'x'})"))==='permission-denied','orang luar tak boleh mendaftar dirinya sebagai guru');

 // --- 2. pentadbir
 const a=await mk('admin');await login(a,'admin@gmail.com','a1');await a.waitForSelector('.top');
 ok(await a.locator('.fb-pill:has-text("pentadbir")').count()===1,'pentadbir log masuk, aplikasi dimuatkan');
 ok(await a.locator('text=PENGURUSAN KATEGORI').count()===1,'pentadbir nampak butang Pengurusan Kategori');
 await a.click('#fb-guru');await a.waitForSelector('.fb-row');await a.fill('#fb-em','Cikgu.Baru@Gmail.com');await a.click('#fb-add');await a.waitForSelector('.fb-row:has-text("cikgu.baru@gmail.com")');ok(true,'pentadbir menambah guru baharu (emel dinormalkan huruf kecil)');
 await a.click('#fb-close');

 // --- 3. guru
 const g=await mk('guru');await login(g,'guru@gmail.com','g1');await g.waitForSelector('.top');
 ok(await g.locator('text=PENGURUSAN KATEGORI').count()===0,'guru biasa tak nampak butang Pengurusan');
 ok(await g.locator('#fb-guru').count()===0,'guru biasa tak nampak "Urus guru"');
 await g.goto('http://localhost:5000/index.html#daftar');await g.reload();await g.waitForSelector('text=Daftar OPR Baharu');await g.waitForTimeout(500);
 await g.fill('input[maxlength="120"]','Program Firebase Ujian Hujung ke Hujung');
 await g.locator('select').nth(0).selectOption('Bengkel / Kursus');await g.locator('select').nth(1).selectOption('Kurikulum');
 await g.fill('input[maxlength="100"] >> nth=0','Dewan Besar');await g.fill('input[type=number] >> nth=0','100');await g.fill('input[type=number] >> nth=1','85');
 const ta=g.locator('textarea');for(let i=0;i<3;i++)await ta.nth(i).fill('Ulasan ujian nombor '+(i+1)+'. '.repeat(1));
 const fi=g.locator('input[type=file]');for(let i=0;i<4;i++)await fi.nth(i).setInputFiles('/home/user/t/foto'+(i+1)+(i%2?'.png':'.jpg'));
 await g.waitForTimeout(1200);
 const kap=g.locator('input[placeholder^="Kapsyen"]');for(let i=0;i<4;i++)await kap.nth(i).fill('Gambar '+(i+1));
 await g.locator('.card:has(h3:text("Pengesahan")) input').nth(0).fill('Cikgu Guru, Guru Panitia');
 await g.locator('.sigpad canvas').scrollIntoViewIfNeeded();const bb=await g.locator('.sigpad canvas').boundingBox();await g.mouse.move(bb.x+40,bb.y+bb.height*.6);await g.mouse.down();for(let i=0;i<20;i++)await g.mouse.move(bb.x+40+i*12,bb.y+bb.height*(.5+.25*Math.sin(i/2)),{steps:2});await g.mouse.up();await g.click('text=Simpan tandatangan');
 await g.click('text=JANA OPR');await g.waitForSelector('.ov .rp');await g.waitForTimeout(800);
 await g.click('.ov >> text=Simpan OPR');await g.waitForSelector('text=OPR berjaya disimpan',{timeout:30000});await g.waitForSelector('.pv-wrap');ok(true,'guru menyimpan OPR dengan 4 gambar + tandatangan ke Firestore');
 const cnt=await fetch(FS+'foto',{headers:{Authorization:'Bearer owner'}}).then(r=>r.json());
 const sizes=(cnt.documents||[]).map(d=>Math.round(d.fields.d.stringValue.length/1024)+'KB');console.log('   gambar dalam Firestore:',sizes.join(', '));
 ok(sizes.length===4,'4 dokumen gambar disimpan');
 await g.waitForTimeout(1500);
 const nGambar=await g.locator('.pv-wrap .foto-img').count();ok(nGambar===4,'4 gambar dimuat dari Firestore dalam paparan rekod ('+nGambar+')');
 await g.screenshot({path:'f1-lihat.png'});
 await g.click('main >> text=Muat turun PDF');for(let i=0;i<80&&!g.getPdf();i++)await g.waitForTimeout(250);
 if(g.getPdf()){const d=await PDFDocument.load(g.getPdf());ok(d.getPageCount()===1,'PDF 1 halaman A4 (halaman: '+d.getPageCount()+')');fs.writeFileSync('firebase.pdf',g.getPdf())}else ok(false,'PDF tidak dihasilkan');
 // kekal selepas muat semula
 await g.reload();await g.waitForSelector('.pv-wrap');await g.waitForTimeout(1200);
 ok(await g.locator('h2:has-text("Program Firebase Ujian")').count()===1&&await g.locator('.pv-wrap .foto-img').count()===4,'selepas muat semula: rekod dan gambar masih ada');
 // padam dari rekod? hanya semak senarai
 await g.click('.nav >> text=Rekod OPR');await g.waitForSelector('.rec');ok(await g.locator('.rec:has-text("Program Firebase Ujian")').count()===1,'rekod muncul dalam Rekod OPR');

 // --- 4. peraturan keselamatan sebagai guru
 const opr=await fetch(FS+'opr',{headers:{Authorization:'Bearer owner'}}).then(r=>r.json());const id=opr.documents[0].name.split('/').pop();
 await seed('opr/rekodlain',{nama:'Rekod guru lain',ownerId:'orang-lain',kategori:'x',bidang:'y'});
 ok((await sdk(g,"await fs.doc('tetapan/x').set({jenis:'kategori',nilai:'x',status:'padam'})"))==='permission-denied','guru tak boleh tulis ke tetapan (arkib/padam pilihan)');
 ok((await sdk(g,"await fs.doc('opr/rekodlain').update({nama:'diubah'})"))==='permission-denied','guru tak boleh ubah rekod guru lain');
 ok((await sdk(g,"await fs.doc('opr/rekodlain').delete()"))==='permission-denied','guru tak boleh padam rekod guru lain');
 ok((await sdk(g,"await fs.doc('opr/rekodlain').update({sigB:{img:'data:image/png;base64,AA',tarikh:'2026-12-21'},disemak:'GPK'})"))==='OK','mana-mana guru boleh menambah tandatangan semakan (sigB + disemak sahaja)');
 ok((await sdk(g,"await fs.doc('admins/guru@gmail.com').set({email:'guru@gmail.com'})"))==='permission-denied','guru tak boleh melantik dirinya pentadbir');
 ok((await sdk(g,"await fs.doc('opr/palsu').set({nama:'x',ownerId:'orang-lain'})"))==='permission-denied','guru tak boleh cipta rekod atas nama orang lain');
 ok((await sdk(g,"await fs.doc('opr/"+id+"').update({ownerId:'orang-lain'})"))==='permission-denied','pemilik tak boleh memindahkan hak milik rekod');
 // --- 5. pentadbir nampak rekod guru + urus pilihan
 await a.reload();await a.waitForSelector('.top');await a.click('.nav >> text=Rekod OPR');await a.waitForSelector('.rec');
 ok(await a.locator('.rec:has-text("Program Firebase Ujian")').count()===1,'pentadbir nampak rekod yang dibuat guru (rekod bersama)');
 await a.click('text=PENGURUSAN KATEGORI');await a.waitForSelector('.urus-row');await a.locator('.urus-row:has-text("Pertandingan") >> text=Padam').click();await a.click('.dlg >> text=Ya, padam');await a.waitForTimeout(500);
 await g.reload();await g.waitForSelector('.top');await g.goto('http://localhost:5000/index.html#daftar');await g.reload();await g.waitForSelector('text=Daftar OPR Baharu');await g.waitForTimeout(500);
 ok(!(await g.locator('select').nth(0).locator('option').allTextContents()).includes('Pertandingan'),'pilihan dipadam pentadbir hilang daripada dropdown guru (storan bersama)');
 // guru tambah pilihan baharu
 await g.locator('select').nth(0).selectOption('__new__');await g.fill('input[placeholder="Taip kategori baharu"]','Kategori Guru Baharu');await g.click('button:text-is("Tambah")');await g.waitForTimeout(600);
 ok(await g.locator('select').nth(0).inputValue()==='Kategori Guru Baharu','guru menambah kategori baharu ke Firestore');
 console.log('RALAT:',[...o.errs,...a.errs,...g.errs].length?[...o.errs,...a.errs,...g.errs].slice(0,6):'tiada');
 await b.close();
})().catch(e=>{console.error('UJIAN GAGAL',e);process.exit(1)});
