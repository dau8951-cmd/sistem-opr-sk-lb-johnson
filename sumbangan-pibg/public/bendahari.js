{
// Bahagian bendahari. Semua id dalam HTML bermula dengan "b-". Data dan cop hanya datang dari API selepas kod disahkan.
const $=i=>document.getElementById('b-'+i),F=['tampal','nama','murid','tujuan','jumlah','tarikh','cara','ruj','telefon'],TUJUAN='Sumbangan PIBG';
const pad=n=>String(n).padStart(2,'0'),satu=s=>String(s).replace(/\s+/g,' ').trim(),tk=t=>String(t||'').split('-').reverse().join('/');
const hari=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const rm=s=>'RM'+(s/100).toLocaleString('en-MY',{minimumFractionDigits:2});
const sen=s=>{s=String(s).replace(/rm|,|\s/gi,'');return /^\d+(\.\d{1,2})?$/.test(s)?Math.round(+s*100):0};
const LABEL={tunggu:'Menunggu semakan',sah:'Disahkan',batal:'Dibatalkan'};
let kod='',cop=null,rows=[],edit=null,sibuk=false,kini=null;

// ---------- API ----------
async function api(p,isi){
 let r;
 try{r=await fetch('/api/'+p,{method:isi?'POST':'GET',headers:{authorization:'Bearer '+encodeURIComponent(kod),...(isi&&{'content-type':'application/json'})},body:isi&&JSON.stringify(isi)})}
 catch{throw{pesan:'Tiada sambungan internet. Cuba lagi.'}}
 if(!r.ok){const j=await r.json().catch(()=>({}));if(r.status===401&&!$('utama').hidden)keluar();throw{pesan:j.ralat||'Rekod tak dapat dibuka di sini.'}}
 return r}
const obj=async(p,isi)=>(await api(p,isi)).json();
const ganti=r=>{const i=rows.findIndex(x=>x.id===r.id);i<0?rows.push(r):rows[i]=r;lukis()};
const segar=async()=>{rows=(await obj('rekod')).rekod;lukis()};
async function kerja(f){if(sibuk)return;sibuk=true;$('lMsg').textContent='';try{await f()}catch(e){$('lMsg').textContent=e?.pesan||'Ada masalah. Cuba lagi.'}finally{sibuk=false}}

// ---------- Log masuk ----------
const simpanKod=k=>{try{k?sessionStorage.setItem('pibg-kod',k):sessionStorage.removeItem('pibg-kod')}catch{}};
function keluar(){kod='';rows=[];cop=null;simpanKod('');$('utama').hidden=true;$('masuk').hidden=false;lukis()}
async function masuk(k){kod=k;await segar();cop=await(await api('cop')).blob();simpanKod(k);$('kod').value='';$('masuk').hidden=true;$('utama').hidden=false}
$('fMasuk').onsubmit=async e=>{e.preventDefault();const b=$('fMasuk').querySelector('button');$('mMsg').textContent='';b.disabled=true;
 try{await masuk($('kod').value)}catch(x){kod='';$('mMsg').textContent=x?.pesan||'Tak dapat log masuk.'}b.disabled=false};
$('keluar').onclick=keluar;$('segar').onclick=()=>kerja(segar);

// ---------- Senarai ----------
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(t,f,biasa,yakin)=>{const b=el('button',biasa?'':'p',t);b.type='button';b.onclick=()=>{if(yakin&&!b.dataset.y){b.dataset.y=1;b.textContent=yakin;setTimeout(()=>{delete b.dataset.y;b.textContent=t},4000);return}f()};return b};
// Satu keluarga = berkongsi anak yang sama (nama dan kelas) atau nombor telefon yang sama
const anak=r=>String(r.murid||'').split(';').map(satu).filter(Boolean),tel=r=>String(r.telefon||'').replace(/\D/g,'').replace(/^60/,'0');
const kunci=r=>new Set([...anak(r).map(a=>a.toLowerCase()),...(tel(r)?[tel(r)]:[])]);
const keluarga=r=>{const k=kunci(r);return rows.filter(y=>y.id!==r.id&&y.status!=='batal'&&y.tarikh.slice(0,4)===r.tarikh.slice(0,4)&&[...kunci(y)].some(x=>k.has(x)))};
function baris(r){
 const li=el('li',r.status),a=el('div'),b=el('div'),c=el('div','acts'),nm=el('p');nm.append(el('b','',r.nama));
 a.append(nm,el('p','keluarga',anak(r).length?'Keluarga '+anak(r).length+' anak':'Anak belum diisi'),...anak(r).map(x=>el('p','s',x)),el('p','s',[r.tujuan,tk(r.tarikh),r.cara,r.ruj&&'Ruj. '+r.ruj,r.telefon].filter(Boolean).join(', ')));
 const sama=r.ruj&&r.status!=='batal'&&rows.find(y=>y.id!==r.id&&y.status!=='batal'&&y.ruj&&y.ruj.toLowerCase()===r.ruj.toLowerCase());
 if(sama)a.append(el('p','bad','Rujukan sama dengan rekod '+sama.nama+'. Semak dahulu.'));
 if(r.status!=='batal')keluarga(r).slice(0,3).forEach(y=>a.append(el('p','s','Keluarga sama: '+y.nama+', '+rm(y.sen)+', '+tk(y.tarikh)+(y.resit?', '+y.resit:', belum disahkan'))));
 b.append(el('div','rm',rm(r.sen)),el('div','tag '+r.status,r.resit?r.resit+(r.status==='batal'?', batal':''):LABEL[r.status]));
 if(r.status==='tunggu')c.append(btn('Sahkan, wang sudah masuk',()=>sahkan(r)));else c.append(btn('Lihat resit',()=>resit(r),r.status!=='sah'));
 if(r.slip)c.append(btn('Lihat slip',()=>kerja(()=>lihatSlip(r)),1));
 if(r.status==='tunggu')c.append(btn('Edit',()=>buka(r),1),btn('Padam',()=>kerja(async()=>{await api('padam/'+r.id,{});rows=rows.filter(x=>x.id!==r.id);lukis()}),1,'Tekan lagi untuk padam'));
 if(r.status==='sah')c.append(btn('Batalkan',()=>kerja(async()=>ganti(await obj('batal/'+r.id,{}))),1,'Tekan lagi untuk batal'));
 li.append(a,b,c);return li}
// Rekod dan jumlah dipaparkan ikut tahun bayaran, bermula dengan tahun semasa
const thn=r=>r.tarikh.slice(0,4);let tahun=hari().slice(0,4);
const pilihan=()=>rows.filter(r=>!tahun||thn(r)===tahun);
// Yang menunggu semakan sentiasa dipaparkan, supaya bayaran hujung tahun tak tercicir
$('tahun').onchange=()=>{tahun=$('tahun').value;lukis()};
function lukis(){
 const T0=[...new Set([hari().slice(0,4),...rows.map(thn)])].sort().reverse();$('tahun').replaceChildren(...T0.map(t=>new Option(t,t)),new Option('Semua tahun',''));$('tahun').value=tahun;
 const ada=rows.filter(r=>r.status==='tunggu'||!tahun||thn(r)===tahun),j=s=>ada.filter(r=>r.status===s),t=a=>a.reduce((n,r)=>n+r.sen,0),S=j('sah'),T=j('tunggu');
 $('tSah').textContent=rm(t(S));$('nSah').textContent='Disahkan, '+S.length+' bayaran';$('tTunggu').textContent=rm(t(T));$('nTunggu').textContent='Menunggu semakan, '+T.length+' bayaran';
 const by={};S.forEach(r=>by[r.tujuan]=(by[r.tujuan]||0)+r.sen);const K=Object.entries(by).sort((a,b)=>b[1]-a[1]);$('ikut').hidden=!K.length;
 $('bar').replaceChildren(...K.map(([k,v])=>{const d=el('div'),p=el('p'),i=el('i');p.append(el('span','',k),el('b','',rm(v)));i.style.width=Math.max(3,v/K[0][1]*100)+'%';d.append(p,i);return d}));
 $('senTujuan').replaceChildren(...[...new Set([TUJUAN,...rows.map(r=>r.tujuan)])].map(x=>{const o=el('option');o.value=x;return o}));
 const q=$('cari').value.toLowerCase().trim(),st=$('status').value;
 const L=ada.filter(r=>(!st||r.status===st)&&(!q||[r.nama,r.murid,r.telefon,r.ruj,r.resit,r.tujuan].join(' ').toLowerCase().includes(q))).sort((a,b)=>b.dicipta-a.dicipta);
 $('kosong').hidden=!!L.length;$('kosong').textContent=rows.length?'Tiada rekod yang sepadan dengan tahun, status atau carian ini.':'Belum ada rekod. Slip yang dihantar ibu bapa akan muncul di sini.';
 $('senarai').replaceChildren(...L.slice(0,200).map(baris));
 if(L.length>200)$('senarai').append(el('li','','200 rekod terbaru dipaparkan. Guna carian untuk rekod lain.'))}
$('cari').oninput=$('status').onchange=lukis;
async function lihatSlip(r){const w=r.slip==='pdf'?open('','_blank'):null;
 try{const u=URL.createObjectURL(await(await api('slip/'+r.id)).blob());if(r.slip==='pdf'){if(w)w.location=u;else location.assign(u)}else{$('gSlip').src=u;$('dSlip').showModal()}setTimeout(()=>URL.revokeObjectURL(u),6e4)}
 catch(e){w?.close();throw e}}
$('tSlip').onclick=()=>$('dSlip').close();
try{$('pengesah').value=localStorage.getItem('pibg-pengesah')||''}catch{}
$('pengesah').oninput=()=>{try{localStorage.setItem('pibg-pengesah',$('pengesah').value)}catch{}};
function sahkan(r){const oleh=satu($('pengesah').value);if(!oleh){$('lMsg').textContent='Isi nama pengesah dahulu.';$('pengesah').focus();return}
 kerja(async()=>{const x=await obj('sahkan/'+r.id,{oleh});ganti(x);await resit(x)})}

// ---------- Tambah dan edit ----------
const fMsg=(t,b)=>{$('fMsg').textContent=t;$('fMsg').className='msg w'+(b?' bad':'')};
function kosongkan(){edit=null;F.forEach(i=>$(i).value='');$('tujuan').value=TUJUAN;$('tarikh').value=hari();$('cara').value='DuitNow QR';$('fTajuk').textContent='Tambah bayaran'}
$('kosongkan').onclick=()=>{kosongkan();fMsg('')};
function buka(r){edit=r.id;$('tampal').value='';['nama','murid','tujuan','tarikh','cara','ruj','telefon'].forEach(i=>$(i).value=r[i]||'');$('jumlah').value=(r.sen/100).toFixed(2);$('fTajuk').textContent='Edit bayaran';fMsg('');$('fTajuk').scrollIntoView({block:'center'});$('nama').focus({preventScroll:true})}
$('tampal').addEventListener('input',()=>{const m=$('tampal').value,g=k=>satu((m.match(new RegExp('^[ \\t]*'+k+'[ \\t]*:[ \\t]*(.*)$','im'))||[])[1]||'').replace(/^-$/,'');
 if(!g('Nama pembayar')&&!g('Jumlah')){if(m.trim())fMsg('Format mesej tak dikenali. Isi ruang di bawah secara manual.',1);return}
 $('nama').value=g('Nama pembayar');$('murid').value=g('Murid');$('tujuan').value=g('Tujuan');$('jumlah').value=g('Jumlah').replace(/rm|,/gi,'').trim();$('ruj').value=g('Rujukan');$('telefon').value=g('Telefon');
 const t=g('Tarikh bayaran').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);$('tarikh').value=t?t[3]+'-'+pad(t[2])+'-'+pad(t[1]):'';
 if([...$('cara').options].some(o=>o.value===g('Cara')))$('cara').value=g('Cara');fMsg('Maklumat sudah diisi. Semak dengan slip sebelum simpan.')});
$('borang').onsubmit=async e=>{e.preventDefault();if(sibuk)return;
 const r={nama:satu($('nama').value),murid:satu($('murid').value),tujuan:satu($('tujuan').value),sen:sen($('jumlah').value),tarikh:$('tarikh').value,cara:$('cara').value,ruj:satu($('ruj').value),telefon:satu($('telefon').value)};
 const x=[['nama','Isi nama pembayar.'],['tujuan','Isi tujuan.'],['sen','Isi jumlah yang sah, contohnya 25.50.'],['tarikh','Pilih tarikh bayaran.']].find(k=>!r[k[0]]);if(x){fMsg(x[1],1);$(x[0]==='sen'?'jumlah':x[0]).focus();return}
 const sama=r.ruj&&rows.find(y=>y.id!==edit&&y.status!=='batal'&&String(y.ruj).toLowerCase()===r.ruj.toLowerCase());if(sama){fMsg('Rujukan ini sudah ada pada rekod '+sama.nama+', '+rm(sama.sen)+'.',1);return}
 sibuk=true;$('simpan').disabled=true;
 try{ganti(await obj(edit?'edit/'+edit:'rekod',r));kosongkan();fMsg('Disimpan. Sahkan selepas jumlah ini muncul dalam penyata bank.')}
 catch(z){fMsg(z?.pesan||'Tak dapat simpan. Cuba lagi.',1)}finally{sibuk=false;$('simpan').disabled=false}};

// ---------- Resit ----------
const A=['','satu','dua','tiga','empat','lima','enam','tujuh','lapan','sembilan'];
function kata(n){if(n<10)return A[n];if(n===10)return'sepuluh';if(n===11)return'sebelas';if(n<20)return A[n-10]+' belas';
 for(const[u,w,s]of[[1e6,'juta','satu juta'],[1000,'ribu','seribu'],[100,'ratus','seratus'],[10,'puluh','']])if(n>=u){const a=Math.floor(n/u);return satu((a===1?s:kata(a)+' '+w)+' '+kata(n%u))}}
const perkataan=s=>{const r=Math.floor(s/100),c=s%100;return'Ringgit Malaysia '+[r&&kata(r),c&&(r?'dan ':'')+'sen '+kata(c)].filter(Boolean).join(' ')+' sahaja'};
const gmb=s=>new Promise((a,b)=>{const i=new Image;i.onload=()=>a(i);i.onerror=b;i.src=s});
async function resit(r){kini=r;$('dMsg').textContent='';$('waResit').hidden=r.status!=='sah';
 const c=$('resit'),x=c.getContext('2d'),M='Sora,Arial,sans-serif',B='Figtree,Arial,sans-serif',G='#0b1530';
 const[lg,cp]=await Promise.all([gmb(self.LOGO||'logo.png'),cop&&gmb(URL.createObjectURL(cop)),document.fonts.load('700 40px Sora'),document.fonts.load('500 28px Figtree'),document.fonts.load('700 28px Figtree')].map(p=>Promise.resolve(p).catch(()=>null)));
 const wrap=(t,w)=>{const o=[];let l='';for(const k of String(t||'-').split(' ')){if(l&&x.measureText(l+' '+k).width>w){o.push(l);l=k}else l=l?l+' '+k:k}o.push(l);return o};
 const D=[['Diterima daripada',r.nama],['Murid ('+anak(r).length+' anak)',r.murid],['Tujuan',r.tujuan],['Ringgit',perkataan(r.sen)],['Tarikh bayaran',tk(r.tarikh)],['Cara dan rujukan',[r.cara,r.ruj].filter(Boolean).join(', ')]];
 x.font='700 28px '+B;const W=D.map(([k,v])=>[k,wrap(v,820)]),tinggi=W.reduce((n,[,l])=>n+l.length*36+18,0);
 c.width=1240;c.height=620+tinggi;
 x.fillStyle='#fff';x.fillRect(0,0,1240,c.height);const g=x.createLinearGradient(0,0,1240,220);g.addColorStop(0,'#080d1a');g.addColorStop(1,'#163a94');x.fillStyle=g;x.fillRect(0,0,1240,220);x.fillStyle='#2f74ff';x.fillRect(0,220,1240,8);
 if(lg)x.drawImage(lg,50,22,176*lg.width/lg.height,176);
 x.fillStyle='#fff';x.font='700 36px '+M;x.fillText('PIBG SK LB Johnson',236,92);x.font='500 25px '+B;x.fillText('Persatuan Ibu Bapa dan Guru',236,132);x.fillText('71760 Bandar Enstek, Negeri Sembilan',236,166);
 x.textAlign='right';x.font='700 34px '+M;x.fillText('Resit rasmi',1190,92);x.font='700 28px '+B;x.fillText(r.resit,1190,134);x.font='500 25px '+B;x.fillText('Tarikh resit '+tk(r.disah),1190,168);x.textAlign='left';
 let y=290;for(const[k,l]of W){x.fillStyle='#4b587a';x.font='500 26px '+B;x.fillText(k,60,y);x.fillStyle=G;x.font='700 28px '+B;l.forEach((t,i)=>x.fillText(t,340,y+i*36));y+=l.length*36+18}
 y+=20;x.font='700 50px '+M;const lebar=x.measureText(rm(r.sen)).width+48;x.fillStyle='#e6eeff';x.fillRect(60,y,lebar,110);x.fillStyle=G;x.fillText(rm(r.sen),84,y+73);
 x.font='500 25px '+B;x.fillText('Disahkan oleh',60,y+168);x.font='700 28px '+B;x.fillText(wrap(r.oleh,560)[0],60,y+204);
 if(cp&&r.status==='sah'){x.save();x.translate(1010,y+110);x.rotate(-.06);x.drawImage(cp,-125,-125,250,250*cp.height/cp.width);x.restore()}
 if(r.status==='batal'){x.save();x.translate(620,c.height/2+60);x.rotate(-.35);x.globalAlpha=.3;x.fillStyle='#b3121f';x.textAlign='center';x.font='700 220px '+M;x.fillText('BATAL',0,70);x.restore()}
 if(!$('dlg').open)$('dlg').showModal()}
$('tutup').onclick=()=>$('dlg').close();
const muatTurun=(nama,b)=>{const a=el('a'),u=URL.createObjectURL(b);a.href=u;a.download=nama;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
$('muat').onclick=()=>$('resit').toBlob(b=>{muatTurun(kini.resit+'.png',b);$('dMsg').textContent='Lampirkan fail resit ini dalam chat WhatsApp pembayar.'});
$('waResit').onclick=()=>open('https://wa.me/'+String(kini.telefon||'').replace(/\D/g,'').replace(/^0/,'60')+'?text='+encodeURIComponent('Terima kasih. Ini resit '+kini.resit+' untuk bayaran '+rm(kini.sen)+', '+kini.tujuan+'.'),'_blank','noopener');
$('csv').onclick=()=>{const q=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const isi=pilihan().sort((a,b)=>a.tarikh.localeCompare(b.tarikh)).map(r=>[r.resit,LABEL[r.status],tk(r.tarikh),r.nama,r.telefon,anak(r).length,r.murid,r.tujuan,(r.sen/100).toFixed(2),r.cara,r.ruj,r.oleh,tk(r.disah)]);
 const t='\ufeff'+[['No. resit','Status','Tarikh bayaran','Nama pembayar','Telefon','Bilangan anak','Murid dan kelas','Tujuan','Jumlah (RM)','Cara','Rujukan','Disahkan oleh','Tarikh resit'],...isi].map(l=>l.map(q).join(',')).join('\r\n');
 muatTurun('rekod-bayaran-pibg-'+(tahun||'semua')+'.csv',new Blob([t],{type:'text/csv'}))};

$('tarikh').value=hari();lukis();
let lama='';try{lama=sessionStorage.getItem('pibg-kod')||''}catch{}
if(lama)masuk(lama).catch(e=>{kod='';$('mMsg').textContent=e?.pesan||''});
}
