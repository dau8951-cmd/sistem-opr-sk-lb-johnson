const {chromium}=require('playwright');const fs=require('fs');const {PDFDocument}=require('pdf-lib');const makeGas=require('./gasmock');
const O='/home/user/opr-drive/out/',NM='/home/user/t/node_modules/';
const cdn={'react.production.min.js':NM+'react/umd/react.production.min.js','react-dom.production.min.js':NM+'react-dom/umd/react-dom.production.min.js','htm.umd.js':NM+'htm/dist/htm.umd.js','html2canvas.min.js':NM+'html2canvas/dist/html2canvas.min.js','jspdf.umd.min.js':NM+'jspdf/dist/jspdf.umd.min.js'};
const ok=(c,m)=>{console.log((c?'LULUS  ':'GAGAL  ')+m);if(!c)process.exitCode=1};
const {ctx:g,state:s}=makeGas('admin@moe-dl.edu.my');
const html=fs.readFileSync(O+'index.html','utf8').replace(/<\?!= include\('(\w+)'\) \?>/g,(_,n)=>fs.readFileSync(O+n+'.html','utf8'));
const GSR=`window.google={script:{get run(){const mk=(ok,fail)=>new Proxy({},{get:(t,fn)=>(...a)=>{window.__gas(fn,JSON.stringify(a)).then(r=>{const o=JSON.parse(r);o.err?fail(new Error(o.err)):ok(o.ok)})}});const o={withSuccessHandler(f){o.s=f;return o},withFailureHandler(f){o.f=f;return mk2(o)}};const mk2=o=>mk(o.s,o.f);return o}}};`;
(async()=>{
 const b=await chromium.launch();
 const mkp=async(email)=>{const c=await b.newContext({viewport:{width:1100,height:900}});const p=await c.newPage();p.errs=[];
  p.on('pageerror',e=>p.errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|net::ERR/.test(m.text()))p.errs.push('CONSOLE '+m.text())});
  await p.exposeFunction('__gas',(fn,args)=>{s.email=email;try{return JSON.stringify({ok:g[fn](...JSON.parse(args))??null})}catch(e){return JSON.stringify({err:e.message})}});
  let pdf=null;await p.exposeFunction('capturePdf',x=>{pdf=Buffer.from(x,'base64')});p.getPdf=()=>pdf;
  await p.addInitScript(GSR);
  await p.addInitScript(()=>{const o=URL.createObjectURL;const bl=new Map();URL.createObjectURL=b=>{const u=o.call(URL,b);bl.set(u,b);return u};HTMLAnchorElement.prototype.click=function(){const b=bl.get(this.href);if(b&&this.download){const fr=new FileReader();fr.onload=()=>window.capturePdf(fr.result.split(',')[1]);fr.readAsDataURL(b)}}});
  await p.route('**/*',r=>{const u=new URL(r.request().url());const f=u.pathname.split('/').pop();if(u.host==='gas.test')return r.fulfill({contentType:'text/html',body:html});if(cdn[f])return r.fulfill({path:cdn[f],contentType:'text/javascript'});r.abort()});
  await p.goto('http://gas.test/#dashboard');return p};
 // luar
 const o=await mkp('orang.luar@moe-dl.edu.my');await o.waitForSelector('.fb-card:has-text("belum didaftarkan")');ok(await o.locator('.top').count()===0,'orang luar disekat dengan mesej jelas');
 const n=await mkp('');await n.waitForSelector('.fb-card:has-text("tidak dapat dikesan")');ok(true,'emel tak dikesan: mesej jelas');
 // admin
 const a=await mkp('admin@moe-dl.edu.my');await a.waitForSelector('.top');
 ok(await a.locator('.fb-pill:has-text("pentadbir")').count()===1,'admin masuk');
 ok(await a.locator('text=PENGURUSAN KATEGORI').count()===1,'admin nampak pengurusan');
 await a.click('#fb-guru');await a.fill('#fb-em','Cikgu.Guru@Moe-DL.edu.my');await a.click('#fb-add');await a.waitForSelector('.fb-row:has-text("cikgu.guru@moe-dl.edu.my")');ok(true,'admin tambah guru');await a.click('#fb-close');
 // guru
 const t=await mkp('cikgu.guru@moe-dl.edu.my');await t.waitForSelector('.top');
 ok(await t.locator('text=PENGURUSAN KATEGORI').count()===0&&await t.locator('#fb-guru').count()===0,'guru tak nampak alat admin');
 await t.goto('http://gas.test/#daftar');await t.reload();await t.waitForSelector('text=Daftar OPR Baharu');await t.waitForTimeout(500);
 await t.fill('input[maxlength="120"]','Program Drive Ujian');
 await t.locator('select').nth(0).selectOption('Bengkel / Kursus');await t.locator('select').nth(1).selectOption('Kurikulum');
 await t.fill('input[maxlength="100"] >> nth=0','Dewan');await t.fill('input[type=number] >> nth=0','100');await t.fill('input[type=number] >> nth=1','85');
 const ta=t.locator('textarea');for(let i=0;i<3;i++)await ta.nth(i).fill('Ulasan '+(i+1));
 const fi=t.locator('input[type=file]');for(let i=0;i<4;i++)await fi.nth(i).setInputFiles('/home/user/t/foto'+(i+1)+(i%2?'.png':'.jpg'));
 await t.waitForTimeout(1500);
 await t.locator('.card:has(h3:text("Pengesahan")) input').nth(0).fill('Cikgu Guru');
 await t.locator('.sigpad canvas').scrollIntoViewIfNeeded();const bb=await t.locator('.sigpad canvas').boundingBox();await t.mouse.move(bb.x+40,bb.y+bb.height*.6);await t.mouse.down();for(let i=0;i<20;i++)await t.mouse.move(bb.x+40+i*12,bb.y+bb.height*(.5+.25*Math.sin(i/2)),{steps:2});await t.mouse.up();await t.click('text=Simpan tandatangan');
 await t.click('text=JANA OPR');await t.waitForSelector('.ov .rp');await t.waitForTimeout(800);
 await t.click('.ov >> text=Simpan OPR');await t.waitForSelector('text=OPR berjaya disimpan',{timeout:30000});await t.waitForSelector('.pv-wrap');ok(true,'guru simpan OPR + 4 gambar + tandatangan');
 ok(Object.keys(s.files).length===4,'4 fail gambar dalam Drive (mock)');
 ok(Object.keys(s.sheets).includes('Senarai OPR')&&s.sheets['Senarai OPR'].rows.length===2,'helaian Senarai OPR dijana');
 await t.waitForTimeout(1500);
 const imgs=await t.evaluate(()=>[...document.querySelectorAll('.foto-img')].map(i=>i.complete&&i.naturalWidth>0));console.log('   imej dimuat:',imgs.join());ok(imgs.length>0&&imgs.every(Boolean),'gambar dari Drive dipaparkan');
 // PDF
 await t.click('text=Muat turun PDF');await t.waitForFunction(()=>true);for(let i=0;i<40&&!t.getPdf();i++)await t.waitForTimeout(500);
 const pdf=t.getPdf();ok(!!pdf,'PDF dimuat turun');if(pdf){const d=await PDFDocument.load(pdf);ok(d.getPageCount()===1,'PDF satu muka surat');fs.writeFileSync('drive.pdf',pdf)}
 // padam ditolak untuk admin lain? admin nampak rekod guru, kongsi
 await a.waitForTimeout(100);await a.reload();await a.waitForSelector('.top');await a.goto('http://gas.test/#rekod');await a.reload();await a.waitForSelector('.rec');ok(await a.locator('.rec:has-text("Program Drive Ujian")').count()===1,'admin nampak rekod guru (data dikongsi)');
 // pengurusan pilihan: tambah baharu oleh guru
 await t.goto('http://gas.test/#daftar');await t.reload();await t.waitForSelector('text=Daftar OPR Baharu');await t.waitForTimeout(500);
 await t.locator('select').nth(0).selectOption({label:'+ Tambah baharu...'});
 const inp=t.locator('input[placeholder*="baharu" i]').first();if(await inp.count()){await inp.fill('Kategori Drive Baru');await t.click('text=Tambah >> nth=0');await t.waitForTimeout(800)}
 await a.goto('http://gas.test/#dashboard');await a.reload();await a.waitForSelector('.top');await a.click('text=PENGURUSAN KATEGORI');await a.waitForSelector('.urus-row:has-text("Kategori Drive Baru")',{state:'attached'});ok(true,'pilihan baharu guru muncul di pengurusan admin');
 const errs=[...o.errs,...n.errs,...a.errs,...t.errs];console.log('ralat konsol:',errs.length?errs:'tiada');if(errs.length)process.exitCode=1;
 await t.screenshot({path:'drive-guru.png'});await b.close();
})();
