const {chromium}=require('playwright');
const R='/home/user/opr-sk-lb-johnson/',NM='/home/user/t/node_modules/';
const cdn={'react.production.min.js':NM+'react/umd/react.production.min.js','react-dom.production.min.js':NM+'react-dom/umd/react-dom.production.min.js','htm.umd.js':NM+'htm/dist/htm.umd.js','html2canvas.min.js':NM+'html2canvas/dist/html2canvas.min.js','jspdf.umd.min.js':NM+'jspdf/dist/jspdf.umd.min.js'};
const ok=(c,m)=>console.log((c?'LULUS  ':'GAGAL  ')+m);
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:900}});const page=await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());const f=u.pathname.split('/').pop();
  if(u.host==='app.test'){const n=f||'index.html';return route.fulfill({path:R+n,contentType:n.endsWith('.css')?'text/css':n.endsWith('.js')?'text/javascript':n.endsWith('.png')?'image/png':'text/html'})}
  if(cdn[f])return route.fulfill({path:cdn[f],contentType:'text/javascript'});route.abort()});
 await page.addInitScript(()=>{
  const KEY='fakedb';let C=JSON.parse(localStorage.getItem(KEY)||'{"opr":{},"pilihan":{},"tetapan":{}}');
  ['opr','pilihan','tetapan'].forEach(k=>C[k]=C[k]||{});const S={opr:new Set(),pilihan:new Set(),tetapan:new Set()};
  const save=()=>localStorage.setItem(KEY,JSON.stringify(C));
  const snap=c=>({docs:Object.entries(C[c]).map(([id,d])=>({id,data:()=>JSON.parse(JSON.stringify(d))}))});
  const emit=c=>{save();S[c].forEach(f=>f(snap(c)))};
  const isAdmin=()=>!!localStorage.getItem('adm');
  const db={collection:c=>({onSnapshot:f=>{S[c].add(f);setTimeout(()=>f(snap(c)),30);return()=>S[c].delete(f)}}),
   doc:p=>{const[c,id]=p.split('/');
    const guard=()=>{if(c==='tetapan'&&!isAdmin())throw new Error('ditolak: hanya admin')};
    return{set:async d=>{guard();C[c][id]=JSON.parse(JSON.stringify(d));emit(c)},delete:async()=>{guard();delete C[c][id];emit(c)},update:async p=>{C[c][id]=Object.assign({},C[c][id],p);emit(c)}}}};
  window.claude={use:async n=>({db,user:{id:async()=>isAdmin()?'admin1':'guru1',canEdit:async()=>isAdmin()},assets:null,downloads:null})[n]||null};
  window.__C=()=>C;
 });
 const goto=async(h)=>{await page.goto('https://app.test/index.html#'+h);await page.reload();await page.waitForSelector('.top');await page.waitForTimeout(250)};
 const opsDaftar=async j=>{await goto('daftar');return (await page.locator('select').nth(j==='kategori'?0:1).locator('option').allTextContents())};
 const buatRekod=async(nama,kat,bid)=>{await goto('daftar');
   await page.fill('input[maxlength="120"]',nama);await page.locator('select').nth(0).selectOption(kat);await page.locator('select').nth(1).selectOption(bid);
   await page.fill('input[maxlength="100"] >> nth=0','Dewan');await page.fill('input[type=number] >> nth=0','50');await page.fill('input[type=number] >> nth=1','40');
   const ta=page.locator('textarea');for(let i=0;i<3;i++)await ta.nth(i).fill('Ujian '+i);
   await page.locator('.card:has(h3:text("Pengesahan")) input').nth(0).fill('Cikgu Ujian');
   await page.click('text=JANA OPR');await page.waitForSelector('.ov .rp');await page.click('.ov >> text=Simpan OPR');await page.waitForSelector('text=OPR berjaya disimpan')};

 // 1. guru biasa: tiada butang pengurusan; tambah pilihan tersalah
 await goto('rekod');
 ok(await page.locator('text=PENGURUSAN KATEGORI').count()===0,'guru biasa TIDAK nampak butang Pengurusan');
 await goto('daftar');await page.locator('select').nth(0).selectOption('__new__');await page.fill('input[placeholder="Taip kategori baharu"]','Salah Taip');await page.click('button:text-is("Tambah")');await page.waitForTimeout(300);
 await page.locator('select').nth(1).selectOption('__new__');await page.fill('input[placeholder="Taip bidang baharu"]','Bidang Silap');await page.click('button:text-is("Tambah")');await page.waitForTimeout(300);
 ok((await opsDaftar('kategori')).includes('Salah Taip'),'guru boleh tambah pilihan baharu (Salah Taip)');
 // rekod sebenar guna kategori lalai "Lawatan" dan bidang "Kokurikulum"
 await buatRekod('Lawatan Sambil Belajar ke Muzium','Lawatan','Kokurikulum');

 // 2. admin
 await page.evaluate(()=>localStorage.setItem('adm','1'));
 await goto('rekod');
 ok(await page.locator('text=PENGURUSAN KATEGORI').count()===1&&await page.locator('text=PENGURUSAN BIDANG').count()===1,'admin nampak kedua-dua butang Pengurusan');
 await page.click('text=PENGURUSAN KATEGORI');await page.waitForSelector('.urus-row');
 const nama=async()=>page.locator('.panel > .urus-row .nm b').allTextContents();
 console.log('   senarai kategori dalam pengurusan:',await nama());
 ok((await nama()).includes('Salah Taip'),'pilihan tersalah tambah dipaparkan dalam senarai pengurusan');
 // padam yang tidak digunakan
 await page.locator('.urus-row:has-text("Salah Taip") >> text=Padam').click();
 ok(await page.locator('.dlg:has-text("Padam pilihan?")').count()===1,'pengesahan dipaparkan sebelum padam');
 await page.click('.dlg >> text=Batal');ok((await nama()).includes('Salah Taip'),'batal: pilihan kekal');
 await page.locator('.urus-row:has-text("Salah Taip") >> text=Padam').click();await page.click('.dlg >> text=Ya, padam');await page.waitForTimeout(300);
 ok(!(await nama()).includes('Salah Taip'),'padam: hilang daripada senarai pengurusan');
 // padam yang digunakan => amaran + arkib
 await page.locator('.urus-row:has-text("Lawatan") >> text=Padam').click();
 const amaran=await page.locator('.dlg').innerText();console.log('   amaran:',amaran.replace(/\n/g,' | '));
 ok(/digunakan dalam 1 rekod/.test(amaran)&&/diarkibkan/.test(amaran),'pilihan digunakan: amaran + tawaran arkib (bukan padam)');
 ok(await page.locator('.dlg >> text=Ya, padam').count()===0,'tiada butang padam paksa untuk pilihan yang digunakan');
 await page.click('.dlg >> text=Ya, arkibkan');await page.waitForTimeout(300);
 ok(await page.locator('.urus-h:has-text("Diarkibkan")').count()===1,'Lawatan dipindahkan ke bahagian Diarkibkan');
 // padam built-in tidak digunakan
 await page.locator('.urus-row:has-text("Pertandingan") >> text=Padam').click();await page.click('.dlg >> text=Ya, padam');await page.waitForTimeout(300);
 await page.screenshot({path:'u2-kategori.png'});await page.click('.panel >> text=Tutup');

 // 3. dropdown
 let ops=await opsDaftar('kategori');console.log('   dropdown kategori:',ops.join(' | '));
 ok(!ops.includes('Salah Taip')&&!ops.includes('Lawatan')&&!ops.includes('Pertandingan'),'pilihan dipadam/diarkib hilang daripada dropdown');
 ok(ops.includes('Bengkel / Kursus'),'pilihan lain kekal');
 // 4. selepas buka semula aplikasi (reload penuh)
 await page.reload();await page.waitForSelector('.top');await page.waitForTimeout(300);
 ops=await opsDaftar('kategori');
 ok(!ops.includes('Salah Taip')&&!ops.includes('Lawatan')&&!ops.includes('Pertandingan'),'selepas buka semula: pilihan tidak muncul semula');
 // 5. rekod lama kekal
 await goto('rekod');
 ok(await page.locator('.rec:has-text("Lawatan Sambil Belajar") .tag:text-is("Lawatan")').count()===1,'rekod lama masih memaparkan teks kategori asal "Lawatan"');
 ok((await page.locator('select[aria-label=Kategori] option').allTextContents()).includes('Lawatan'),'penapis Rekod masih boleh tapis kategori arkib');
 await page.click('.rec:has-text("Lawatan Sambil Belajar") >> text=Edit');await page.waitForSelector('text=Kemas Kini OPR');
 ok((await page.locator('select').nth(0).inputValue())==='Lawatan','edit rekod lama: kategori asal masih terpilih (tidak aktif)');
 // 6. guru biasa cuba tambah semula pilihan yang dipadam
 await page.evaluate(()=>localStorage.removeItem('adm'));await goto('daftar');
 await page.locator('select').nth(0).selectOption('__new__');await page.fill('input[placeholder="Taip kategori baharu"]','pertandingan');await page.click('button:text-is("Tambah")');await page.waitForTimeout(300);
 ok(await page.locator('.toast.err:has-text("hubungi pentadbir")').count()>=1,'guru biasa tidak boleh menghidupkan semula pilihan yang dipadam pentadbir');
 // server menolak tulis tetapan oleh bukan admin
 const tolak=await page.evaluate(async()=>{try{await (await claude.use('db')).doc('tetapan/x').set({jenis:'kategori',nilai:'x',status:'padam'});return false}catch{return true}});
 ok(tolak,'tulis ke tetapan oleh bukan pentadbir ditolak oleh storan');
 // 7. admin aktifkan semula & pulihkan
 await page.evaluate(()=>localStorage.setItem('adm','1'));await goto('rekod');await page.click('text=PENGURUSAN KATEGORI');
 await page.locator('.urus-row:has-text("Lawatan") >> text=Aktifkan semula').click();await page.waitForTimeout(300);
 await page.locator('details summary').click();await page.locator('.urus-row:has-text("Pertandingan") >> text=Pulihkan').click();await page.waitForTimeout(300);
 await page.click('.panel >> text=Tutup');ops=await opsDaftar('kategori');
 ok(ops.includes('Lawatan')&&ops.includes('Pertandingan'),'aktifkan semula/pulihkan: pilihan muncul kembali dalam dropdown');
 // 8. bidang
 await goto('rekod');await page.click('text=PENGURUSAN BIDANG');await page.waitForSelector('.urus-row');
 console.log('   senarai bidang:',await nama());
 await page.locator('.urus-row:has-text("Bidang Silap") >> text=Padam').click();await page.click('.dlg >> text=Ya, padam');await page.waitForTimeout(300);
 ok(!(await nama()).includes('Bidang Silap'),'pengurusan bidang berfungsi (padam Bidang Silap)');
 await page.screenshot({path:'u1-modal.png'});await page.evaluate(()=>0);
 console.log('RALAT:',errs.length?errs:'tiada');
 await b.close();
})().catch(e=>{console.error('UJIAN GAGAL',e);process.exit(1)});
