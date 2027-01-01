{
// Bahagian bendahari. Semua id dalam HTML bermula dengan "b-". Data dan cop hanya datang dari API selepas kod disahkan.
const $=i=>document.getElementById('b-'+i),F=['tampal','nama','murid','tujuan','jumlah','tarikh','cara','ruj','telefon','emel','hubungan'],TUJUAN='Sumbangan PIBG';
const {satu,tk,rm,anak,muatTurun,lukis:lukisResit}=Resit,pad=n=>String(n).padStart(2,'0');
const hari=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const sen=s=>{s=String(s).replace(/rm|,|\s/gi,'');return /^\d+(\.\d{1,2})?$/.test(s)?Math.round(+s*100):0};
const LABEL={tunggu:'Menunggu semakan',sah:'Disahkan',batal:'Dibatalkan'};
let kod='',cop=null,rows=[],edit=null,sibuk=false,kini=null;

// ---------- API ----------
async function api(p,isi){
 let r;
 try{r=await fetch('/api/'+p,{method:isi?'POST':'GET',headers:{authorization:'Bearer '+kod,...(isi&&{'content-type':'application/json'})},body:isi&&JSON.stringify(isi)})}
 catch{throw{pesan:'Tiada sambungan internet. Cuba lagi.'}}
 if(!r.ok){const j=await r.json().catch(()=>({}));if(r.status===401&&!$('utama').hidden)keluar();throw{pesan:j.ralat||'Rekod tak dapat dibuka di sini.'}}
 return r}
const obj=async(p,isi)=>(await api(p,isi)).json();
const ganti=r=>{const i=rows.findIndex(x=>x.id===r.id);i<0?rows.push(r):rows[i]=r;lukis()};
const segar=async()=>{rows=(await obj('rekod')).rekod;lukis()};
async function kerja(f){if(sibuk)return;sibuk=true;$('lMsg').textContent='';$('lMsg').className='msg bad';try{await f()}catch(e){$('lMsg').textContent=e?.pesan||'Ada masalah. Cuba lagi.'}finally{sibuk=false}}

// ---------- Log masuk ----------
let saya='';
const simpanKod=k=>{try{k?sessionStorage.setItem('pibg-bendahari',k):sessionStorage.removeItem('pibg-bendahari')}catch{}};
const skrin=x=>{for(const i of['masuk','daftar','lupa','utama'])$(i).hidden=i!==x;for(const i of['mMsg','dMsg','kMsg','kNota'])$(i).textContent=''};
function keluar(){kod='';rows=[];cop=null;saya='';simpanKod('');for(const i of['gMsg','pMsg','lMsg','xMsg'])$(i).textContent='';$('xPass').value='';$('xSenarai').replaceChildren();skrin('masuk');lukis()}
async function masuk(k){kod=k;const[s,K]=await Promise.all([obj('siapa'),obj('kelas'),segar(),api('cop').then(r=>r.blob()).then(b=>cop=b)]);saya=s.nama;$('saya').textContent=s.nama;simpanKod(k);guru(K.kelas);ahli(s.senarai,s.emel);skrin('utama')}
const hantar=(f,msg,g)=>$(f).onsubmit=async e=>{e.preventDefault();const b=$(f).querySelector('.p');$(msg).textContent='';b.disabled=true;try{await g()}catch(x){kod='';$(msg).textContent=x?.pesan||'Ada masalah. Cuba lagi.'}b.disabled=false};
const padam=(...I)=>I.forEach(i=>$(i).value='');
hantar('fMasuk','mMsg',async()=>{const j=await obj('b-masuk',{emel:$('mEmel').value,pass:$('mPass').value});await masuk(j.token);padam('mPass')});
hantar('fDaftar','dMsg',async()=>{const j=await obj('b-daftar',{nama:$('dNama').value,emel:$('dEmel').value,pass:$('dPass').value});await masuk(j.token);padam('dNama','dEmel','dPass');$('keDaftar').hidden=true});
hantar('fLupa','kMsg',async()=>{const emel=$('kEmel').value,pass=$('kPass').value;await obj('b-tukar',{emel,pass,kod:$('kKod').value});const j=await obj('b-masuk',{emel,pass});await masuk(j.token);padam('kKod','kPass')});
$('kHantar').onclick=async()=>{$('kMsg').textContent=$('kNota').textContent='';$('kHantar').disabled=true;try{await obj('b-lupa',{emel:$('kEmel').value});$('kNota').textContent='Kalau email ini ada akaun, kod akan sampai sekejap lagi. Semak folder spam juga. Tunggu 2 minit sebelum minta kod baru.'}catch(x){$('kMsg').textContent=x?.pesan||'Cuba lagi.'}$('kHantar').disabled=false};
$('keDaftar').onclick=()=>skrin('daftar');$('keLupa').onclick=()=>{$('kEmel').value=$('mEmel').value;skrin('lupa')};document.querySelectorAll('.b-balik').forEach(b=>b.onclick=()=>skrin('masuk'));
$('keluar').onclick=keluar;$('segar').onclick=()=>kerja(segar);

// ---------- Senarai ----------
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(t,f,biasa,yakin)=>{const b=el('button',biasa?'':'p',t);b.type='button';b.onclick=()=>{if(yakin&&!b.dataset.y){b.dataset.y=1;b.textContent=yakin;setTimeout(()=>{delete b.dataset.y;b.textContent=t},4000);return}f()};return b};
// Satu keluarga = berkongsi anak yang sama (nama dan kelas) atau nombor telefon yang sama
const tel=r=>String(r.telefon||'').replace(/\D/g,'').replace(/^60/,'0');
const kunci=r=>new Set([...anak(r).map(a=>a.toLowerCase()),...(tel(r)?[tel(r)]:[])]);
const keluarga=r=>{const k=kunci(r);return rows.filter(y=>y.id!==r.id&&y.status!=='batal'&&y.tarikh.slice(0,4)===r.tarikh.slice(0,4)&&[...kunci(y)].some(x=>k.has(x)))};
function baris(r){
 const li=el('li',r.status),a=el('div'),b=el('div'),c=el('div','acts'),nm=el('p');nm.append(el('b','',r.nama),r.hubungan?' ('+r.hubungan.toLowerCase()+')':'');
 a.append(nm,el('p','keluarga',anak(r).length?'Keluarga '+anak(r).length+' anak':'Anak belum diisi'),...anak(r).map(x=>{const u=Resit.utama(r);return u?el('p',x===u?'':'s',x===u?x+', '+rm(r.sen):x+', dibayar oleh '+Resit.hub(x,u)):el('p','s',x)}),el('p','s',[r.tujuan,tk(r.tarikh),r.cara,r.ruj&&'Ruj. '+r.ruj,r.telefon,r.emel].filter(Boolean).join(', ')));
 const sama=r.ruj&&r.status!=='batal'&&rows.find(y=>y.id!==r.id&&y.status!=='batal'&&y.ruj&&y.ruj.toLowerCase()===r.ruj.toLowerCase());
 if(sama)a.append(el('p','bad','Rujukan sama dengan rekod '+sama.nama+'. Semak dahulu.'));
 if(r.status!=='batal')keluarga(r).slice(0,3).forEach(y=>a.append(el('p','s','Keluarga sama: '+y.nama+', '+rm(y.sen)+', '+tk(y.tarikh)+(y.resit?', '+y.resit:', belum disahkan'))));
 b.append(el('div','rm',rm(r.sen)),el('div','tag '+r.status,r.resit?r.resit+(r.status==='batal'?', batal':''):LABEL[r.status]));
 if(r.status==='sah'){for(const[s,k]of[[r.hantarEmel,'email'],[r.hantar,'WhatsApp']])if(s==='dihantar'||s==='gagal')a.append(el('p',s==='gagal'?'bad':'keluarga','Resit '+(s==='gagal'?'gagal':'sudah')+' dihantar ke '+k));if(r.hantar!=='dihantar'&&r.hantarEmel!=='dihantar')a.append(el('p','keluarga','Resit sudah ada pada pautan ibu bapa'));if(r.hantar==='gagal'||r.hantarEmel==='gagal')c.append(btn('Hantar semula',()=>kerja(async()=>ganti(await obj('hantar/'+r.id,{})))))}
 if(r.status==='tunggu')c.append(btn('Sahkan, wang sudah masuk',()=>sahkan(r)));else c.append(btn('Lihat resit',()=>resit(r),1));
 if(r.slip)c.append(btn('Lihat slip',()=>kerja(()=>lihatSlip(r)),1));
 if(r.status==='tunggu')c.append(btn('Edit',()=>buka(r),1),btn('Padam',()=>kerja(async()=>{await api('padam/'+r.id,{});rows=rows.filter(x=>x.id!==r.id);lukis()}),1,'Tekan lagi untuk padam'));
 if(r.akaun)c.append(btn('Reset PIN',()=>kerja(async()=>{const{pin}=await obj('reset-pin/'+r.id,{});$('lMsg').className='msg keluarga';$('lMsg').textContent='PIN baru untuk '+(r.telefon||r.nama)+': '+pin+'. Beritahu melalui nombor itu sahaja. PIN ini tak akan dipaparkan lagi.';$('lMsg').scrollIntoView({block:'center'})}),1,'Tekan lagi untuk reset'));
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
const sahkan=r=>kerja(async()=>ganti(await obj('sahkan/'+r.id,{})));

// ---------- Tambah dan edit ----------
const isiBayar=v=>{const K=anak({murid:$('murid').value}),s=$('anakBayar');v??=s.value;$('anakBayarW').hidden=K.length<2;s.replaceChildren(new Option('Pilih',''),...K.map(k=>new Option(k,k)));s.value=K.includes(v)?v:''};$('murid').oninput=()=>isiBayar();
const fMsg=(t,b)=>{$('fMsg').textContent=t;$('fMsg').className='msg w'+(b?' bad':'')};
function kosongkan(){edit=null;F.forEach(i=>$(i).value='');$('tujuan').value=TUJUAN;$('tarikh').value=hari();$('cara').value='DuitNow QR';$('fTajuk').textContent='Tambah bayaran';isiBayar('')}
$('kosongkan').onclick=()=>{kosongkan();fMsg('')};
function buka(r){edit=r.id;$('tampal').value='';['nama','murid','tujuan','tarikh','cara','ruj','telefon','emel','hubungan'].forEach(i=>$(i).value=r[i]||'');$('jumlah').value=(r.sen/100).toFixed(2);$('fTajuk').textContent='Edit bayaran';isiBayar(r.anakBayar);fMsg('');$('fTajuk').scrollIntoView({block:'center'});$('nama').focus({preventScroll:true})}
$('tampal').addEventListener('input',()=>{const m=$('tampal').value,g=k=>satu((m.match(new RegExp('^[ \\t]*'+k+'[ \\t]*:[ \\t]*(.*)$','im'))||[])[1]||'').replace(/^-$/,'');
 if(!g('Nama pembayar')&&!g('Jumlah')){if(m.trim())fMsg('Format mesej tak dikenali. Isi ruang di bawah secara manual.',1);return}
 $('nama').value=g('Nama pembayar');$('murid').value=g('Murid');isiBayar(g('Anak yang membayar'));$('tujuan').value=g('Tujuan');$('jumlah').value=g('Jumlah').replace(/rm|,/gi,'').trim();$('ruj').value=g('Rujukan');$('telefon').value=g('Telefon');$('emel').value=g('Email');$('hubungan').value=g('Hubungan');if($('hubungan').selectedIndex<0)$('hubungan').value='';
 const t=g('Tarikh bayaran').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);$('tarikh').value=t?t[3]+'-'+pad(t[2])+'-'+pad(t[1]):'';
 if([...$('cara').options].some(o=>o.value===g('Cara')))$('cara').value=g('Cara');fMsg('Maklumat sudah diisi. Semak dengan slip sebelum simpan.')});
$('borang').onsubmit=async e=>{e.preventDefault();if(sibuk)return;
 const r={nama:satu($('nama').value),murid:satu($('murid').value),anakBayar:$('anakBayar').value,tujuan:satu($('tujuan').value),sen:sen($('jumlah').value),tarikh:$('tarikh').value,cara:$('cara').value,ruj:satu($('ruj').value),telefon:satu($('telefon').value),emel:satu($('emel').value),hubungan:$('hubungan').value};
 const x=[['nama','Isi nama pembayar.'],['tujuan','Isi tujuan.'],['sen','Isi jumlah yang sah, contohnya 25.50.'],['tarikh','Pilih tarikh bayaran.'],...($('anakBayarW').hidden?[]:[['anakBayar','Pilih anak yang membayar.']])].find(k=>!r[k[0]]);if(x){fMsg(x[1],1);$(x[0]==='sen'?'jumlah':x[0]).focus();return}
 const sama=r.ruj&&rows.find(y=>y.id!==edit&&y.status!=='batal'&&String(y.ruj).toLowerCase()===r.ruj.toLowerCase());if(sama){fMsg('Rujukan ini sudah ada pada rekod '+sama.nama+', '+rm(sama.sen)+'.',1);return}
 sibuk=true;$('simpan').disabled=true;
 try{ganti(await obj(edit?'edit/'+edit:'rekod',r));kosongkan();fMsg('Disimpan. Sahkan selepas jumlah ini muncul dalam penyata bank.')}
 catch(z){fMsg(z?.pesan||'Tak dapat simpan. Cuba lagi.',1)}finally{sibuk=false;$('simpan').disabled=false}};

// ---------- Kod guru dan PIN ibu bapa ----------
const pesan=(i,t,b)=>{$(i).textContent=t;$(i).className='msg '+(b?'bad':'keluarga')};
const buatKod=k=>kerjaDi('gMsg',async()=>{const j=await obj('guru-kod',{kelas:k});guru(j.kelas);pesan('gMsg','Kod kelas '+k+': '+j.kod+'. Salin sekarang dan beri kepada guru kelas itu. Kod lama tak lagi berfungsi dan kod ini tak akan dipaparkan semula.')});
async function kerjaDi(i,f){if(sibuk)return;sibuk=true;pesan(i,'');try{await f()}catch(e){pesan(i,e?.pesan||'Ada masalah. Cuba lagi.',1)}finally{sibuk=false}}
function guru(K){dispatchEvent(new CustomEvent('kelas',{detail:[...K]}));$('gSenarai').replaceChildren(...K.sort((a,b)=>a.localeCompare(b,'ms',{numeric:true})).map(k=>{const li=el('li'),c=el('div','acts');c.append(btn('Buat kod guru',()=>buatKod(k),1,'Tekan lagi, kod lama terbatal'),btn('Buang',()=>kerjaDi('gMsg',async()=>guru((await obj('guru-buang',{kelas:k})).kelas)),1,'Tekan lagi untuk buang'));li.append(el('b','',k),c);return li}))}
$('fGuru').onsubmit=e=>{e.preventDefault();const k=$('gKelas').value;if(!k.trim())return pesan('gMsg','Isi nama kelas dahulu.',1);kerjaDi('gMsg',async()=>{guru((await obj('kelas-tambah',{kelas:k})).kelas);$('gKelas').value='';pesan('gMsg','Senarai kelas sudah disimpan.')})};
$('fPin').onsubmit=e=>{e.preventDefault();const t=satu($('pTel').value);if(!t)return pesan('pMsg','Isi nombor telefon dahulu.',1);kerjaDi('pMsg',async()=>{const{pin}=await obj('reset-telefon',{telefon:t});$('pTel').value='';pesan('pMsg','PIN baru untuk '+t+': '+pin+'. Beritahu melalui nombor itu sahaja. PIN ini tak akan dipaparkan lagi.')})};

let emelSaya='';
$('fTambah').onsubmit=e=>{e.preventDefault();kerjaDi('xMsg',async()=>{const nama=satu($('xNama').value);ahli((await obj('b-tambah',{nama,emel:$('xEmel').value,pass:$('xPass').value})).senarai,emelSaya);padam('xNama','xEmel','xPass');pesan('xMsg',nama+' sudah ditambah dan boleh log masuk sekarang.')})};
function ahli(S,emel){emelSaya=emel;$('xSenarai').replaceChildren(...S.map(a=>{const li=el('li'),d=el('div'),c=el('div','acts');d.append(el('b','',a.nama),el('p','s',a.emel));li.append(d);
 if(a.emel!==emel){c.append(btn('Buang',()=>kerjaDi('xMsg',async()=>{ahli((await obj('b-buang',{emel:a.emel})).senarai,emel);pesan('xMsg','Akaun '+a.nama+' sudah dibuang.')}),1,'Tekan lagi untuk buang'));li.append(el('div','tag'),c)}else li.append(el('div','tag sah','Anda'));return li}))}

// ---------- Resit ----------
async function resit(r){kini=r;$('waResit').hidden=r.status!=='sah';await lukisResit($('resit'),r,cop);if(!$('dlg').open)$('dlg').showModal()}
$('tutup').onclick=()=>$('dlg').close();
$('muat').onclick=()=>$('resit').toBlob(b=>{muatTurun(kini.resit+'.png',b);});
const pautan=r=>location.origin+'/?r='+r.id+'.'+r.kunci;
const bukaWa=r=>open('https://wa.me/'+tel(r).replace(/^0/,'60')+'?text='+encodeURIComponent('Terima kasih atas sumbangan dan bayaran anda. Resit '+r.resit+', '+rm(r.sen)+': '+pautan(r)),'_blank','noopener');
$('waResit').onclick=()=>bukaWa(kini);
$('csv').onclick=()=>{const q=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const isi=pilihan().sort((a,b)=>a.tarikh.localeCompare(b.tarikh)).map(r=>[r.resit,LABEL[r.status],tk(r.tarikh),r.nama,r.hubungan,r.telefon,r.emel,anak(r).length,Resit.utama(r)||r.murid,Resit.catatan(r),r.tujuan,(r.sen/100).toFixed(2),r.cara,r.ruj,r.oleh,tk(r.disah)]);
 const t='\ufeff'+[['No. resit','Status','Tarikh bayaran','Nama pembayar','Hubungan','Telefon','Email','Bilangan anak','Murid dan kelas','Catatan','Tujuan','Jumlah (RM)','Cara','Rujukan','Disahkan oleh','Tarikh resit'],...isi].map(l=>l.map(q).join(',')).join('\r\n');
 muatTurun('rekod-bayaran-pibg-'+(tahun||'semua')+'.csv',new Blob([t],{type:'text/csv'}))};

$('tarikh').value=hari();lukis();
// Borang daftar hanya ditunjukkan selagi belum ada bendahari langsung
let disemak=false;const semakKosong=async()=>{if(disemak||kod||location.hash!=='#bendahari')return;disemak=true;try{if((await obj('b-status')).kosong){$('keDaftar').hidden=false;if(!$('masuk').hidden)skrin('daftar')}}catch{disemak=false}};addEventListener('hashchange',semakKosong);
let lama='';try{lama=sessionStorage.getItem('pibg-bendahari')||''}catch{}
if(lama)masuk(lama).catch(e=>{keluar();$('mMsg').textContent=e?.pesan||''});else semakKosong();
}
