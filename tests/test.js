const {chromium}=require('playwright');const fs=require('fs');const {PDFDocument}=require('pdf-lib');
const R='/home/user/opr-sk-lb-johnson/',NM='/home/user/t/node_modules/';
const cdn={'react.production.min.js':NM+'react/umd/react.production.min.js','react-dom.production.min.js':NM+'react-dom/umd/react-dom.production.min.js','htm.umd.js':NM+'htm/dist/htm.umd.js','html2canvas.min.js':NM+'html2canvas/dist/html2canvas.min.js','jspdf.umd.min.js':NM+'jspdf/dist/jspdf.umd.min.js'};
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:900}});const page=await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('PAGEERR '+e.message));page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
 const blobs={};
 await page.exposeFunction('putBlob',(id,b64,type)=>{blobs[id]={b:Buffer.from(b64,'base64'),type};fs.writeFileSync('up-'+id+'.jpg',blobs[id].b)});
 let pdfBuf=null;await page.exposeFunction('putPdf',b64=>{pdfBuf=Buffer.from(b64,'base64')});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());const f=u.pathname.split('/').pop();
  if(u.host==='app.test'){
    if(u.pathname.startsWith('/_blob/')){const x=blobs[u.pathname.slice(7)];return x?route.fulfill({body:x.b,contentType:x.type}):route.fulfill({status:404})}
    const name=f||'index.html';return route.fulfill({path:R+name,contentType:name.endsWith('.css')?'text/css':name.endsWith('.js')?'text/javascript':name.endsWith('.png')?'image/png':'text/html'})}
  if(cdn[f])return route.fulfill({path:cdn[f],contentType:'text/javascript'});
  route.abort();
 });
 await page.addInitScript(()=>{
  const C={opr:{},pilihan:{},tetapan:{}},S={opr:new Set(),pilihan:new Set(),tetapan:new Set()};const snap=c=>({docs:Object.entries(C[c]).map(([id,d])=>({id,data:()=>JSON.parse(JSON.stringify(d))}))});
  const emit=c=>S[c].forEach(f=>f(snap(c)));
  const db={collection:c=>({onSnapshot:(f)=>{S[c].add(f);setTimeout(()=>f(snap(c)),30);return()=>S[c].delete(f)}}),
   doc:p=>{const[c,id]=p.split('/');return{set:async d=>{C[c][id]=JSON.parse(JSON.stringify(d));emit(c)},delete:async()=>{delete C[c][id];emit(c)},update:async p=>{C[c][id]=Object.assign({},C[c][id],JSON.parse(JSON.stringify(p)));emit(c)}}}};
  let n=0;
  const assets={upload:async blob=>{const id='a'+(++n);const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result.split(',')[1]);fr.readAsDataURL(blob)});await window.putBlob(id,b64,blob.type);return{id,url:'/_blob/'+id}}};
  const downloads={save:async({filename,data})=>{const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result.split(',')[1]);fr.readAsDataURL(data)});await window.putPdf(b64);return{status:'saved'}}};
  const user={id:async()=>(window.__me||'guru1'),canEdit:async()=>false};
  window.claude={use:async n=>({db,assets,downloads,user})[n]||null};
  window.__docs=C.opr;window.__pil=C.pilihan;
 });
 await page.goto('https://app.test/index.html');
 await page.waitForSelector('text=Dashboard');
 await page.screenshot({path:'s1-dash.png'});
 await page.click('text=Daftar OPR Baharu');
 const nama='Bengkel Literasi Bahasa Melayu Tahun 4 hingga 6';
 await page.fill('input[maxlength="120"]',nama);
 const sel=page.locator('select');await sel.nth(0).selectOption('__new__');await page.fill('input[placeholder="Taip kategori baharu"]','Taklimat Khas');await page.click('button:text-is("Tambah")');await page.waitForTimeout(200);console.log('kategori terpilih:',await page.locator('select').nth(0).inputValue());await page.locator('select').nth(1).selectOption('__new__');await page.fill('input[placeholder="Taip bidang baharu"]','Bidang Baharu Ujian');await page.press('input[placeholder="Taip bidang baharu"]','Enter');await page.waitForTimeout(200);console.log('bidang terpilih:',await page.locator('select').nth(1).inputValue(),'| pilihan disimpan:',JSON.stringify(await page.evaluate(()=>Object.values(window.__pil).map(x=>x.jenis+':'+x.nilai))));
 const dates=page.locator('input[type=date]');await dates.nth(0).fill('2026-12-10');await dates.nth(1).fill('2026-12-11');
 await page.fill('input[placeholder^="cth: 8.00"]','8.00 pagi - 12.30 tengah hari');
 const txt=page.locator('input:not([type]),input[type=text]');
 await page.fill('input[maxlength="100"] >> nth=0','Dewan Besar SK LB Johnson');
 await page.fill('input[placeholder^="cth: Panitia"]','Panitia Bahasa Melayu');
 await page.fill('input[placeholder^="cth: Murid"]','Murid Tahun 4 hingga 6');
 await page.fill('input[list=kewangan]','PIBG');
 await page.fill('input[type=number] >> nth=0','120');await page.fill('input[type=number] >> nth=1','108');
 const long='Murid sangat aktif dan bersemangat. '.repeat(30).slice(0,600);
 const ta=page.locator('textarea');await ta.nth(0).fill(long);await ta.nth(1).fill(long);await ta.nth(2).fill(long);
 const fi=page.locator('input[type=file]');
 for(let i=0;i<4;i++){await fi.nth(i).setInputFiles('/home/user/t/foto'+(i+1)+(i%2?'.png':'.jpg'))}
 const kap=page.locator('input[placeholder^="Kapsyen"]');for(let i=0;i<4;i++)await kap.nth(i).fill('Aktiviti '+(i+1)+' murid menulis karangan');
 const pdis=await page.locator('input[readonly]').inputValue();console.log('peratus auto:',pdis);
 await page.fill('input[placeholder=""] >> nth=0','x').catch(()=>{});
 const names=page.locator('.card:has(h3:text("Pengesahan")) input');await names.nth(0).fill('Cikgu Aminah binti Ali, Guru Panitia BM');await names.nth(1).fill('En. Rahman bin Hassan, GPK Kurikulum');
 const dim=async sel=>JSON.stringify(await page.locator(sel).evaluateAll(e=>e.map(x=>{const r=x.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)+'('+(r.width/r.height).toFixed(3)+')'})));
 console.log('saiz kotak borang:',await dim('.slot .foto-box'));
 await page.locator('.slot input[type=range]').nth(1).fill('20');
 console.log('selepas laras gambar 1 (atas-bawah=20):',await page.locator('.slot .foto-img').first().evaluate(x=>x.style.objectPosition));
 await page.screenshot({path:'s2-form.png',fullPage:true});
 const draw=async(sel)=>{const bb=await page.locator(sel).boundingBox();await page.mouse.move(bb.x+bb.width*.15,bb.y+bb.height*.6);await page.mouse.down();for(let i=0;i<=20;i++)await page.mouse.move(bb.x+bb.width*(.15+i*.035),bb.y+bb.height*(.5+.25*Math.sin(i/2)),{steps:2});await page.mouse.up()};
 await page.locator('.sigpad canvas').scrollIntoViewIfNeeded();await draw('.sigpad canvas');await page.click('text=Simpan tandatangan');await page.waitForSelector('.sig-view img');console.log('tandatangan penyedia disimpan dalam borang: ya');
 await page.click('text=JANA OPR');await page.waitForSelector('.ov .rp');
 await page.waitForTimeout(500);
 console.log('saiz kotak dalam laporan A4:',await dim('.cap-wrap .foto-box'));
 console.log('saiz imej sebenar (px dlm laporan):',await page.locator('.cap-wrap .foto-img').evaluateAll(e=>e.map(x=>x.naturalWidth+'x'+x.naturalHeight)));
 await page.screenshot({path:'s3-preview.png'});
 await page.click('.ov >> text=Muat turun PDF');await page.waitForFunction(()=>true);
 for(let i=0;i<60&&!pdfBuf;i++)await page.waitForTimeout(250);
 const check=async(label)=>{if(!pdfBuf){console.log(label,'PDF TIADA');return}const d=await PDFDocument.load(pdfBuf);console.log(label,'halaman PDF:',d.getPageCount(),'saiz',d.getPage(0).getSize());fs.writeFileSync(label+'.pdf',pdfBuf);pdfBuf=null};
 await check('pdf-pratonton');
 await page.click('.ov >> text=Simpan OPR');
 await page.waitForSelector('text=OPR berjaya disimpan');await page.waitForSelector('.pv-wrap');
 const saved=await page.evaluate(()=>Object.values(window.__docs));console.log('rekod disimpan:',saved.length,'fotos id:',saved[0].fotos.map(x=>x.id).join(','),'masa:',saved[0].masa);
 await page.waitForTimeout(500);await page.screenshot({path:'s4-lihat.png'});
 await page.click('main >> text=Muat turun PDF');for(let i=0;i<60&&!pdfBuf;i++)await page.waitForTimeout(250);await check('pdf-tersimpan');
 console.log('sigA dalam rekod:',await page.evaluate(()=>{const d=Object.values(window.__docs)[0];return d.sigA?('png '+d.sigA.img.length+' aksara, tarikh '+d.sigA.tarikh):'TIADA'}));
 await page.evaluate(()=>{window.__me='gpk1'});
 // tandatangan semakan oleh penyemak
 await page.click('main >> text=Tandatangan semakan');await page.waitForSelector('.dlg canvas');await page.fill('.dlg input','En. Rahman bin Hassan, GPK Kurikulum');await draw('.dlg canvas');await page.click('.dlg >> text=Sahkan tandatangan');await page.click('.dlg >> text=Simpan semakan');await page.waitForSelector('text=Tandatangan semakan disimpan');await page.waitForTimeout(400);
 console.log('sigB dalam rekod:',await page.evaluate(()=>{const d=Object.values(window.__docs)[0];return d.sigB?('png, oleh '+d.sigB.oleh+', disemak='+d.disemak):'TIADA'}));
 await page.click('main >> text=Muat turun PDF');for(let i=0;i<60&&!pdfBuf;i++)await page.waitForTimeout(250);await check('pdf-bertandatangan');
 // edit
 await page.click('main >> text=Edit');await page.waitForSelector('text=Kemas Kini OPR');
 await page.fill('textarea >> nth=1','Kelemahan dikemas kini.');
 const thumbs=await page.locator('.slot .foto-img').evaluateAll(e=>e.map(x=>x.getAttribute('src')+' @ '+x.style.objectPosition));console.log('gambar dimuat semula semasa edit:',thumbs);
 await page.click('text=JANA OPR');await page.click('.ov >> text=Simpan perubahan');await page.waitForSelector('text=OPR berjaya disimpan');
 console.log('selepas edit rekod:',await page.evaluate(()=>Object.values(window.__docs).length),(await page.evaluate(()=>Object.values(window.__docs)[0].kelemahan)));
 // carian
 await page.click('.nav >> text=Rekod OPR');await page.fill('input[placeholder^="Cari"]','literasi');
 console.log('opsi baharu dlm penapis:',await page.locator('select[aria-label=Kategori] option').allTextContents(),await page.locator('select[aria-label=Bidang] option').allTextContents());console.log('carian literasi:',await page.locator('.rec').count());
 await page.fill('input[placeholder^="Cari"]','tiada-padanan');console.log('carian salah:',await page.locator('.rec').count());
 await page.fill('input[placeholder^="Cari"]','');
 await page.screenshot({path:'s5-rekod.png'});
 // padam
 await page.click('.rec >> text=Padam');await page.click('.dlg >> text=Ya, padam');await page.waitForTimeout(300);
 console.log('selepas padam:',await page.locator('.rec').count());
 await page.click('.nav >> text=Daftar OPR');await page.waitForSelector('text=Daftar OPR Baharu');console.log('SELEPAS REKOD DIPADAM, menu kategori masih ada Taklimat Khas:',(await page.locator('select').nth(0).locator('option').allTextContents()).includes('Taklimat Khas'),'| bidang baharu:',(await page.locator('select').nth(1).locator('option').allTextContents()).includes('Bidang Baharu Ujian'));console.log('RALAT:',errs.length?errs:'tiada');
 await b.close();
})().catch(e=>{console.error('UJIAN GAGAL',e);process.exit(1)});
