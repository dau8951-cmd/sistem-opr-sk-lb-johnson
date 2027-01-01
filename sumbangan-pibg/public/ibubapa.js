{
// TETAPAN: tambah tujuan bayaran di sini. WA = nombor bendahari, format 60123456789 (dipakai kalau borang tak dapat dihantar).
const TUJUAN=['Sumbangan PIBG'],WA='';
const $=i=>document.getElementById(i),F=['nama','telefon','jumlah','tarikh','cara','tujuan','lain','ruj'],pad=n=>String(n).padStart(2,'0'),satu=s=>s.replace(/\s+/g,' ').trim(),set=[...$('borang').querySelectorAll('fieldset')];
let kini=0,slip=null,sibuk=false;
$('tujuan').replaceChildren(...[...TUJUAN,'Lain-lain'].map(t=>new Option(t,t)));
const hari=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};$('tarikh').value=hari();
const sen=()=>{const j=$('jumlah').value.replace(/rm|,|\s/gi,'');return /^\d+(\.\d{1,2})?$/.test(j)?Math.round(+j*100):0},rm=s=>'RM'+(s/100).toLocaleString('en-MY',{minimumFractionDigits:2}),tkh=()=>$('tarikh').value.split('-').reverse().join('/');
const baris=(W='anakW')=>[...$(W).children].map(d=>[...d.querySelectorAll('input,select')].map(i=>satu(i.value.replace(/[;,]/g,' ')))),anak=W=>baris(W).filter(([n,k])=>n&&k).map(([n,k])=>n+', '+k),tuju=()=>$('tujuan').value==='Lain-lain'?satu($('lain').value):$('tujuan').value;
const papar=()=>{$('lainW').hidden=$('tujuan').value!=='Lain-lain';$('sJumlah').textContent=rm(sen());$('sNama').textContent=[satu($('nama').value),anak().length&&anak().length+' anak'].filter(Boolean).join(', ')||'Isi borang di bawah';$('sTarikh').textContent=[tuju(),tkh(),$('cara').value].filter(Boolean).join(', ')};
const pergi=n=>{kini=n;set.forEach((s,i)=>s.hidden=i!==n);[...$('langkah').children].forEach((l,i)=>{l.className=i===n?'kini':i<n?'siap':'';i===n?l.setAttribute('aria-current','step'):l.removeAttribute('aria-current')});$('undur').hidden=!n;$('terus').textContent=n===2?'Hantar kepada PIBG':'Seterusnya';$('ralat').textContent=''};
const SEMAK=[()=>[[satu($('nama').value),'nama','Isi nama pembayar.'],[$('hubungan').value,'hubungan','Pilih hubungan pembayar dengan murid.'],[anak().length&&baris().every(([n,k])=>!n===!k),'anak1','Isi nama dan kelas bagi setiap anak.'],[/^(0\d{8,10}|[1-9]\d{9,14})$/.test($('telefon').value.replace(/\D/g,'')),'telefon','Isi nombor WhatsApp yang betul, contohnya 012-345 6789.'],[$('emel').value.trim(),'emel','Isi alamat email.'],[$('emel').checkValidity(),'emel','Alamat email tidak betul.'],[/^(\d{6})?$/.test($('pin').value),'pin','PIN mesti 6 digit, atau biarkan kosong.']],()=>[[sen(),'jumlah','Isi jumlah dalam RM, contohnya 25 atau 25.50.'],[$('tarikh').value,'tarikh','Pilih tarikh bayaran.'],[tuju(),'lain','Nyatakan tujuan bayaran.']],()=>[[slip,'slip','Lampirkan slip bayaran.']]];
const lulus=n=>{const x=SEMAK[n]().find(k=>!k[0]);if(!x)return true;pergi(n);$('ralat').textContent=x[2];$(x[1]).focus();return false};
const copy=async(b,t)=>{const o=b.dataset.o||(b.dataset.o=b.textContent);try{await navigator.clipboard.writeText(t);b.textContent='Sudah disalin'}catch{b.textContent='Tekan lama pada teks'}setTimeout(()=>b.textContent=o,2500)};
$('salinAkaun').onclick=e=>copy(e.currentTarget,'1102133373');$('salin').onclick=e=>copy(e.currentTarget,$('mesej').textContent);
// Senarai anak: satu baris bagi setiap anak, sehingga 10
// Kelas dipilih daripada senarai bendahari. Selagi senarai belum ditetapkan, kelas ditaip sendiri.
let KELAS=[];const samaKelas=s=>String(s).toLowerCase().replace(/^\s*(tahun|darjah)\b/,'').replace(/[^a-z0-9]/g,'');
const pembina=(W,B,awal)=>{let n=0;const buat=(nama='',kelas='')=>{const d=document.createElement('div');n++;d.className='anak';for(const[t,i,m,v]of[['Nama anak',awal+'nak'+n,90,nama],['Kelas',(awal==='a'?'':'d')+'kelas'+n,30,kelas]]){const l=document.createElement('label'),P=t==='Kelas'&&KELAS.length,x=document.createElement(P?'select':'input');l.textContent=t;x.id=i;if(P){x.append(new Option('Pilih',''),...KELAS.map(k=>new Option(k,k)));x.value=KELAS.find(k=>samaKelas(k)===samaKelas(v))||''}else{x.maxLength=m;x.autocomplete='off';x.value=v}l.append(x);d.append(l)}
 if($(W).children.length){const b=document.createElement('button');b.type='button';b.textContent='Buang';b.setAttribute('aria-label','Buang anak ini');b.onclick=()=>{d.remove();$(B).hidden=false;papar()};d.append(b)}
 $(W).append(d);$(B).hidden=$(W).children.length>=10;return d};
 $(B).onclick=()=>buat().querySelector('input').focus();buat();
 return m=>{$(W).replaceChildren();n=0;String(m||'').split(';').map(satu).filter(Boolean).forEach(x=>{const i=x.lastIndexOf(',');i<0?buat(x):buat(x.slice(0,i),x.slice(i+1).trim())});if(!n)buat()}};
const isiAnak=pembina('anakW','tambahAnak','a'),isiDaftar=pembina('dAnakW','dTambah','dA');
$('undur').onclick=()=>pergi(kini-1);$('borang').addEventListener('input',papar);
const b64=b=>new Promise((a,z)=>{const r=new FileReader;r.onload=()=>a(r.result.split(',')[1]);r.onerror=z;r.readAsDataURL(b)});
async function ambil(f){if(!f)return;slip=null;$('ralat').textContent='';$('pra').hidden=true;$('slipT').textContent='Menyediakan slip...';
 try{let b=f;if(f.type==='application/pdf'){if(f.size>2e6)throw 'PDF melebihi 2 MB. Guna screenshot slip.'}
  else{const u=URL.createObjectURL(f),i=new Image;i.src=u;try{await i.decode()}catch{throw 'Gambar tak dapat dibaca. Cuba screenshot slip.'}
   const k=Math.min(1,1500/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);b=await new Promise(r=>c.toBlob(r,'image/jpeg',.8));$('pra').src=c.toDataURL('image/jpeg',.6);URL.revokeObjectURL(u)}
  slip=await b64(b);$('pra').hidden=f.type==='application/pdf';$('slipT').textContent=f.name;$('slipN').textContent='Tekan untuk tukar'}
 catch(e){$('slipT').textContent='Pilih gambar atau PDF slip';$('ralat').textContent=typeof e==='string'?e:'Fail tak dapat dibaca.'}}
$('slip').onchange=e=>ambil(e.target.files[0]);
for(const t of['dragover','dragleave','drop'])$('lepas').addEventListener(t,e=>{e.preventDefault();$('lepas').classList.toggle('atas',t==='dragover');if(t==='drop')ambil(e.dataTransfer.files[0])});
// Resit ibu bapa: dibuka melalui pautan /?r=<id>.<kunci>
let ref='',dataResit=null;
const ingat=r=>{try{if(r)localStorage.setItem('pibg-resit',r);return localStorage.getItem('pibg-resit')||''}catch{return r||''}},pautan=r=>location.origin+'/?r='+r;
async function bukaResit(r){ref=r;dataResit=null;$('vIbubapa').hidden=$('vBendahari').hidden=$('vAkaun').hidden=$('vGuru').hidden=true;$('vResit').hidden=false;for(const i of['rKanvas','rMuat','rSemak'])$(i).hidden=true;$('rTajuk').textContent='Membuka resit...';$('rNota').textContent='';scrollTo(0,0);
 let q,j;try{q=await fetch('/api/resit/'+encodeURIComponent(r));j=await q.json()}catch{}
 if(!q?.ok){$('rTajuk').textContent='Resit tak dapat dibuka';$('rNota').textContent=j?.ralat||'Semak sambungan internet dan cuba lagi.';$('rSemak').hidden=q?.status===404;return}
 if(j.status==='tunggu'){$('rTajuk').textContent='Bayaran anda sedang disemak';$('rNota').textContent=Resit.rm(j.sen)+' untuk '+j.tujuan+'. Resit akan muncul di sini sebaik sahaja bendahari sahkan bayaran.';$('rSemak').hidden=false;return}
 dataResit=j;$('rTajuk').textContent=j.status==='sah'?'Terima kasih, ini resit anda':'Resit ini sudah dibatalkan';$('rNota').textContent=j.status==='sah'?'':'Hubungi bendahari PIBG kalau anda rasa ini satu kesilapan.';
 await Resit.lukis($('rKanvas'),j,j.cop&&new Blob([Uint8Array.from(atob(j.cop),c=>c.charCodeAt(0))],{type:'image/png'}));$('rKanvas').hidden=false;$('rMuat').hidden=j.status!=='sah'}
$('rSemak').onclick=()=>bukaResit(ref);$('rMuat').onclick=()=>$('rKanvas').toBlob(b=>Resit.muatTurun(dataResit.resit+'.png',b));
$('rTutup').onclick=$('tIbubapa').onclick=$('tAkaun').onclick=$('tGuru').onclick=()=>{if(location.search)history.replaceState(null,'',location.pathname+location.hash);tab()};
$('lihatResit').onclick=$('resitLama').onclick=()=>bukaResit(ingat());$('salinResit').onclick=e=>copy(e.currentTarget,pautan(ingat()));$('resitLama').hidden=!ingat();
// Akaun ibu bapa. Nombor dan PIN hanya disimpan dalam memori, jadi refresh bermaksud log masuk semula.
let akaun=null;
async function muatAkaun(telefon,pin){let q,j;try{q=await fetch('/api/masuk',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({telefon,pin})});j=await q.json()}catch{}
 if(!q?.ok)throw j?.ralat||'Tak dapat log masuk. Semak sambungan internet.';akaun={...j,telefon,pin};paparAkaun()}
const mod=x=>{for(const i of['aDaftar','aMasuk','aTukar','aUtama'])$(i).hidden=i!==x};
function paparAkaun(){const R=akaun?.rekod||[];mod(akaun?'aUtama':'aMasuk');$('tAkaun').textContent=akaun?'Akaun saya':'Daftar Akaun';$('pinW').hidden=!!akaun;$('telefon').readOnly=!!akaun;if(!akaun)return;
 $('aNama').textContent=akaun.nama||R[0]?.nama||'Akaun saya';const K=Resit.anak(akaun);$('aAnak').textContent=K.length?'Anak: '+K.join('; '):'Maklumat anak belum diisi. Tekan Kemas kini maklumat.';$('aNota').textContent=R.length?R.length+' bayaran dihantar dengan akaun ini.':'Belum ada bayaran dalam akaun ini.';
 const el=(t,c,x)=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e};
 $('aSenarai').replaceChildren(...R.map(r=>{const li=el('li',r.status,''),a=el('div','',''),b=el('div','',''),c=el('div','acts',''),k=el('button',r.status==='sah'?'p':'',r.status==='tunggu'?'Lihat status':'Lihat resit');
  a.append(el('b','',r.tujuan),el('p','s',Resit.tk(r.tarikh)+', '+Resit.anak(r).length+' anak'));b.append(el('div','rm',Resit.rm(r.sen)),el('div','tag '+r.status,{tunggu:'Sedang disemak',sah:r.resit,batal:r.resit+', batal'}[r.status]));k.type='button';k.onclick=()=>bukaResit(r.id+'.'+r.kunci);c.append(k);li.append(a,b,c);return li}))}
$('aBorang').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');$('aRalat').textContent='';if(!/^\d{6}$/.test($('aPin').value)||!$('aTel').value.trim()){$('aRalat').textContent='Isi nombor telefon dan PIN 6 digit.';return}
 b.disabled=true;try{await muatAkaun($('aTel').value,$('aPin').value);$('aPin').value=''}catch(x){$('aRalat').textContent=typeof x==='string'?x:'Tak dapat log masuk.'}b.disabled=false};
$('aSegar').onclick=()=>muatAkaun(akaun.telefon,akaun.pin).catch(x=>$('aNota').textContent=x);
$('aKeluar').onclick=()=>{akaun=null;$('aTel').value='';$('telefon').value='';$('emel').value='';paparAkaun()};
// Lupa PIN: kod dihantar ke email
const pos=async(p,d)=>{let q,j;try{q=await fetch('/api/'+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)});j=await q.json()}catch{}if(!q?.ok)throw j?.ralat||'Tak dapat dihantar. Semak sambungan internet.'};
const kata=(r,n)=>{$('kRalat').textContent=r;$('kNota').textContent=n||''},tukar=x=>{mod(x?'aTukar':'aMasuk');kata('')};
$('aLupa').onclick=()=>{$('kTel').value=$('aTel').value;tukar(true);$('kTel').focus()};$('kBatal').onclick=()=>tukar(false);
$('kHantar').onclick=async e=>{const b=e.currentTarget;if(!$('kTel').value.trim())return kata('Isi nombor telefon dahulu.');b.disabled=true;kata('');try{await pos('lupa',{telefon:$('kTel').value});kata('','Kalau nombor ini ada akaun dan email, kod akan sampai sekejap lagi. Semak folder spam juga. Tunggu 2 minit sebelum minta kod baru.');$('kKod').focus()}catch(x){kata(String(x))}b.disabled=false};
$('aKodBorang').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.p'),telefon=$('kTel').value,pin=$('kPin').value;if(!/^\d{6}$/.test($('kKod').value)||!/^\d{6}$/.test(pin))return kata('Isi kod daripada email dan PIN baru, kedua-duanya 6 digit.');
 b.disabled=true;kata('');try{await pos('tukar-pin',{telefon,kod:$('kKod').value,pin});$('kKod').value=$('kPin').value='';await muatAkaun(telefon,pin)}catch(x){kata(String(x))}b.disabled=false};
// Isi borang guna maklumat bayaran terakhir
$('aBayar').onclick=()=>{const r=akaun.murid?akaun:akaun.rekod[0];if(!$('siap').hidden)$('baru').click();$('telefon').value=akaun.telefon;$('emel').value=akaun.emel||'';if(r){$('nama').value=r.nama;$('hubungan').value=r.hubungan||'';isiAnak(r.murid)}pergi(0);papar();location.hash='ibubapa'};
// Daftar akaun. Borang yang sama diguna untuk kemas kini selepas log masuk.
const bukaDaftar=()=>{const a=akaun;$('dTajuk').textContent=a?'Kemas kini maklumat':'Daftar akaun';$('dHantar').textContent=a?'Simpan':'Daftar akaun';$('dNota').hidden=$('dMasuk').hidden=$('dPinW').hidden=!!a;$('dBatal').hidden=!a;$('dTel').readOnly=!!a;$('dRalat').textContent='';
 if(a){const r=a.murid?a:a.rekod[0]||a;$('dNama').value=r.nama||'';$('dHubungan').value=r.hubungan||'';isiDaftar(r.murid);$('dTel').value=a.telefon;$('dEmel').value=a.emel||''}mod('aDaftar')};
const kosongDaftar=()=>{for(const i of['dNama','dHubungan','dTel','dEmel','dPin'])$(i).value='';isiDaftar('')};
$('dMasuk').onclick=()=>{mod('aMasuk');$('aTel').focus()};$('aKeDaftar').onclick=()=>{kosongDaftar();bukaDaftar()};$('aKemas').onclick=bukaDaftar;$('dBatal').onclick=()=>mod('aUtama');
$('dBorang').onsubmit=async e=>{e.preventDefault();const A=anak('dAnakW'),pin=akaun?akaun.pin:$('dPin').value,telefon=$('dTel').value;
 const x=[[satu($('dNama').value),'dNama','Isi nama penuh.'],[$('dHubungan').value,'dHubungan','Pilih hubungan anda dengan murid.'],[A.length&&baris('dAnakW').every(([n,k])=>!n===!k),'dAnak1','Isi nama dan kelas bagi setiap anak.'],[/^(0\d{8,10}|[1-9]\d{9,14})$/.test(telefon.replace(/\D/g,'')),'dTel','Isi nombor telefon yang betul, contohnya 012-345 6789.'],[$('dEmel').value.trim(),'dEmel','Isi alamat email.'],[$('dEmel').checkValidity(),'dEmel','Alamat email tidak betul.'],[/^\d{6}$/.test(pin),'dPin','PIN mesti 6 digit.']].find(k=>!k[0]);
 $('dRalat').textContent=x?x[2]:'';if(x){($(x[1])||$('dAnakW').querySelector('input')).focus();return}
 $('dHantar').disabled=true;try{await pos('daftar',{nama:satu($('dNama').value),hubungan:$('dHubungan').value,murid:A.join('; '),telefon,emel:$('dEmel').value.trim(),pin});await muatAkaun(telefon,pin);kosongDaftar();scrollTo(0,0)}catch(z){$('dRalat').textContent=String(z)}$('dHantar').disabled=false};
const setKelas=K=>{KELAS=[...K].sort((a,b)=>a.localeCompare(b,'ms',{numeric:true}));for(const[W,f]of[['anakW',isiAnak],['dAnakW',isiDaftar]])f(baris(W).map(x=>x.join(', ')).join(';'))};
fetch('/api/kelas').then(r=>r.ok?r.json():{kelas:[]}).then(j=>j.kelas.length&&setKelas(j.kelas)).catch(()=>{});addEventListener('kelas',e=>setKelas(e.detail));
const tamat=(t,n,m)=>{for(const i of['lihatResit','salinResit'])$(i).hidden=!!m;$('siapT').textContent=t;$('siapN').textContent=n;for(const i of['mesej','wa','salin'])$(i).hidden=!m;if(m){$('mesej').textContent=m;$('wa').href='https://wa.me/'+WA+'?text='+encodeURIComponent(m)}$('borangSek').hidden=true;$('siap').hidden=false;$('siap').scrollIntoView({block:'center'});$('siap').focus({preventScroll:true})};
$('borang').onsubmit=async e=>{e.preventDefault();if(sibuk||!lulus(kini))return;if(kini<2){pergi(kini+1);set[kini].querySelector('input,textarea').focus({preventScroll:true});return}
 for(const n of[0,1])if(!lulus(n))return;
 const d={nama:satu($('nama').value),murid:anak().join('; '),hubungan:$('hubungan').value,telefon:$('telefon').value,emel:$('emel').value.trim(),pin:akaun?akaun.pin:$('pin').value,tujuan:tuju(),sen:sen(),tarikh:$('tarikh').value,cara:$('cara').value,ruj:satu($('ruj').value),laman:$('laman').value};
 sibuk=true;$('terus').disabled=true;$('terus').textContent='Menghantar...';let r,j;
 try{r=await fetch('/api/bayar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...d,slip})});j=await r.json()}catch{}
 sibuk=false;$('terus').disabled=false;$('terus').textContent='Hantar kepada PIBG';
 if(r?.ok&&j?.id){if(akaun)muatAkaun(akaun.telefon,akaun.pin).catch(()=>{});$('pin').value='';ingat(j.id+'.'+j.kunci);$('resitLama').hidden=false;return tamat('Terima kasih atas sumbangan dan bayaran anda','Slip anda sudah diterima. Rujukan penghantaran '+j.id+'. '+(j.emel?'Resit akan dihantar ke '+d.emel+' selepas bendahari sahkan bayaran.':j.wa?'Resit akan dihantar ke WhatsApp anda selepas bendahari sahkan bayaran.':'Simpan pautan resit di bawah. Resit akan keluar di situ selepas bendahari sahkan bayaran.'))}
 if(j?.ralat&&r.status===403)pergi(0);if(j?.ralat&&r.status<500){$('ralat').textContent=j.ralat;return}
 tamat('Satu langkah lagi','Borang tak dapat dihantar terus sekarang. Hantar mesej ini kepada bendahari melalui WhatsApp dan lampirkan slip dalam chat yang sama.',['PENGESAHAN BAYARAN PIBG SKLBJ','Nama pembayar: '+d.nama,'Hubungan: '+d.hubungan,'Murid: '+d.murid,'Telefon: '+(satu(d.telefon)||'-'),'Email: '+(d.emel||'-'),'Tujuan: '+d.tujuan,'Jumlah: RM'+(d.sen/100).toFixed(2),'Tarikh bayaran: '+tkh(),'Cara: '+d.cara,'Rujukan: '+(d.ruj||'-')].join('\n'))};
$('baru').onclick=()=>{for(const i of['jumlah','ruj','lain'])$(i).value='';$('slip').value='';slip=null;$('pra').hidden=true;$('slipT').textContent='Pilih gambar atau PDF slip';$('slipN').textContent='Gambar besar akan dikecilkan secara automatik';$('siap').hidden=true;$('borangSek').hidden=false;pergi(0);papar();$('borangSek').scrollIntoView()};
pergi(0);papar();
// Tukar antara bahagian ibu bapa dan bendahari dalam halaman yang sama
const TAB={akaun:'Akaun',ibubapa:'Ibubapa',bendahari:'Bendahari',guru:'Guru'},tab=()=>{$('vResit').hidden=true;const k=TAB[location.hash.slice(1)]||'Akaun';for(const t of Object.values(TAB)){$('v'+t).hidden=t!==k;$('t'+t).toggleAttribute('aria-current',t===k)}};addEventListener('hashchange',()=>{tab();scrollTo(0,0)});tab();
const r0=new URLSearchParams(location.search).get('r');if(r0)bukaResit(r0);
}
