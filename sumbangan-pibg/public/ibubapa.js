{
// TETAPAN: tambah tujuan bayaran di sini. WA = nombor bendahari, format 60123456789 (dipakai kalau borang tak dapat dihantar).
const TUJUAN=['Sumbangan PIBG'],WA='';
const $=i=>document.getElementById(i),F=['nama','telefon','jumlah','tarikh','cara','tujuan','lain','ruj'],pad=n=>String(n).padStart(2,'0'),satu=s=>s.replace(/\s+/g,' ').trim(),set=[...$('borang').querySelectorAll('fieldset')];
let kini=0,slip=null,sibuk=false;
$('tujuan').replaceChildren(...[...TUJUAN,'Lain-lain'].map(t=>new Option(t,t)));
const hari=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};$('tarikh').value=hari();
const sen=()=>{const j=$('jumlah').value.replace(/rm|,|\s/gi,'');return /^\d+(\.\d{1,2})?$/.test(j)?Math.round(+j*100):0},rm=s=>'RM'+(s/100).toLocaleString('en-MY',{minimumFractionDigits:2}),tkh=()=>$('tarikh').value.split('-').reverse().join('/');
const baris=()=>[...$('anakW').children].map(d=>[...d.querySelectorAll('input')].map(i=>satu(i.value.replace(/[;,]/g,' ')))),anak=()=>baris().filter(([n,k])=>n&&k).map(([n,k])=>n+', '+k),tuju=()=>$('tujuan').value==='Lain-lain'?satu($('lain').value):$('tujuan').value;
const papar=()=>{$('lainW').hidden=$('tujuan').value!=='Lain-lain';$('sJumlah').textContent=rm(sen());$('sNama').textContent=[satu($('nama').value),anak().length&&anak().length+' anak'].filter(Boolean).join(', ')||'Isi borang di bawah';$('sTarikh').textContent=[tuju(),tkh(),$('cara').value].filter(Boolean).join(', ')};
const pergi=n=>{kini=n;set.forEach((s,i)=>s.hidden=i!==n);[...$('langkah').children].forEach((l,i)=>{l.className=i===n?'kini':i<n?'siap':'';i===n?l.setAttribute('aria-current','step'):l.removeAttribute('aria-current')});$('undur').hidden=!n;$('terus').textContent=n===2?'Hantar kepada PIBG':'Seterusnya';$('ralat').textContent=''};
const SEMAK=[()=>[[satu($('nama').value),'nama','Isi nama pembayar.'],[$('hubungan').value,'hubungan','Pilih hubungan pembayar dengan murid.'],[anak().length&&baris().every(([n,k])=>!n===!k),'anak1','Isi nama dan kelas bagi setiap anak.'],[/^(0\d{8,10}|[1-9]\d{9,14})$/.test($('telefon').value.replace(/\D/g,'')),'telefon','Isi nombor WhatsApp yang betul, contohnya 012-345 6789.']],()=>[[sen(),'jumlah','Isi jumlah dalam RM, contohnya 25 atau 25.50.'],[$('tarikh').value,'tarikh','Pilih tarikh bayaran.'],[tuju(),'lain','Nyatakan tujuan bayaran.']],()=>[[slip,'slip','Lampirkan slip bayaran.']]];
const lulus=n=>{const x=SEMAK[n]().find(k=>!k[0]);if(!x)return true;pergi(n);$('ralat').textContent=x[2];$(x[1]).focus();return false};
const copy=async(b,t)=>{const o=b.dataset.o||(b.dataset.o=b.textContent);try{await navigator.clipboard.writeText(t);b.textContent='Sudah disalin'}catch{b.textContent='Tekan lama pada teks'}setTimeout(()=>b.textContent=o,2500)};
$('salinAkaun').onclick=e=>copy(e.currentTarget,'1102133373');$('salin').onclick=e=>copy(e.currentTarget,$('mesej').textContent);
// Senarai anak: satu baris bagi setiap anak, sehingga 10
let bil=0;
const tambahAnak=()=>{const d=document.createElement('div'),n=++bil;d.className='anak';for(const[t,i,m]of[['Nama anak','anak'+n,90],['Kelas','kelas'+n,30]]){const l=document.createElement('label'),x=document.createElement('input');l.textContent=t;x.id=i;x.maxLength=m;x.autocomplete='off';l.append(x);d.append(l)}
 if($('anakW').children.length){const b=document.createElement('button');b.type='button';b.textContent='Buang';b.setAttribute('aria-label','Buang anak ini');b.onclick=()=>{d.remove();$('tambahAnak').hidden=false;papar()};d.append(b)}
 $('anakW').append(d);$('tambahAnak').hidden=$('anakW').children.length>=10;return d};
tambahAnak();$('tambahAnak').onclick=()=>tambahAnak().querySelector('input').focus();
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
async function bukaResit(r){ref=r;dataResit=null;$('vIbubapa').hidden=$('vBendahari').hidden=true;$('vResit').hidden=false;for(const i of['rKanvas','rMuat','rSemak'])$(i).hidden=true;$('rTajuk').textContent='Membuka resit...';$('rNota').textContent='';scrollTo(0,0);
 let q,j;try{q=await fetch('/api/resit/'+encodeURIComponent(r));j=await q.json()}catch{}
 if(!q?.ok){$('rTajuk').textContent='Resit tak dapat dibuka';$('rNota').textContent=j?.ralat||'Semak sambungan internet dan cuba lagi.';$('rSemak').hidden=q?.status===404;return}
 if(j.status==='tunggu'){$('rTajuk').textContent='Bayaran anda sedang disemak';$('rNota').textContent=Resit.rm(j.sen)+' untuk '+j.tujuan+'. Resit akan muncul di sini sebaik sahaja bendahari sahkan bayaran.';$('rSemak').hidden=false;return}
 dataResit=j;$('rTajuk').textContent=j.status==='sah'?'Terima kasih, ini resit anda':'Resit ini sudah dibatalkan';$('rNota').textContent=j.status==='sah'?'':'Hubungi bendahari PIBG kalau anda rasa ini satu kesilapan.';
 await Resit.lukis($('rKanvas'),j,j.cop&&new Blob([Uint8Array.from(atob(j.cop),c=>c.charCodeAt(0))],{type:'image/png'}));$('rKanvas').hidden=false;$('rMuat').hidden=j.status!=='sah'}
$('rSemak').onclick=()=>bukaResit(ref);$('rMuat').onclick=()=>$('rKanvas').toBlob(b=>Resit.muatTurun(dataResit.resit+'.png',b));
$('rTutup').onclick=$('tIbubapa').onclick=()=>{if(location.search)history.replaceState(null,'',location.pathname);tab()};
$('lihatResit').onclick=$('resitLama').onclick=()=>bukaResit(ingat());$('salinResit').onclick=e=>copy(e.currentTarget,pautan(ingat()));$('resitLama').hidden=!ingat();
const tamat=(t,n,m)=>{for(const i of['lihatResit','salinResit'])$(i).hidden=!!m;$('siapT').textContent=t;$('siapN').textContent=n;for(const i of['mesej','wa','salin'])$(i).hidden=!m;if(m){$('mesej').textContent=m;$('wa').href='https://wa.me/'+WA+'?text='+encodeURIComponent(m)}$('borangSek').hidden=true;$('siap').hidden=false;$('siap').scrollIntoView({block:'center'});$('siap').focus({preventScroll:true})};
$('borang').onsubmit=async e=>{e.preventDefault();if(sibuk||!lulus(kini))return;if(kini<2){pergi(kini+1);set[kini].querySelector('input,textarea').focus({preventScroll:true});return}
 for(const n of[0,1])if(!lulus(n))return;
 const d={nama:satu($('nama').value),murid:anak().join('; '),hubungan:$('hubungan').value,telefon:$('telefon').value,tujuan:tuju(),sen:sen(),tarikh:$('tarikh').value,cara:$('cara').value,ruj:satu($('ruj').value),laman:$('laman').value};
 sibuk=true;$('terus').disabled=true;$('terus').textContent='Menghantar...';let r,j;
 try{r=await fetch('/api/bayar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...d,slip})});j=await r.json()}catch{}
 sibuk=false;$('terus').disabled=false;$('terus').textContent='Hantar kepada PIBG';
 if(r?.ok&&j?.id){ingat(j.id+'.'+j.kunci);$('resitLama').hidden=false;return tamat('Terima kasih atas sumbangan dan bayaran anda','Slip anda sudah diterima. Rujukan penghantaran '+j.id+'. '+(j.wa?'Resit akan dihantar ke WhatsApp anda selepas bendahari sahkan bayaran.':'Simpan pautan resit di bawah. Resit akan keluar di situ selepas bendahari sahkan bayaran.'))}
 if(j?.ralat&&r.status<500){$('ralat').textContent=j.ralat;return}
 tamat('Satu langkah lagi','Borang tak dapat dihantar terus sekarang. Hantar mesej ini kepada bendahari melalui WhatsApp dan lampirkan slip dalam chat yang sama.',['PENGESAHAN BAYARAN PIBG SKLBJ','Nama pembayar: '+d.nama,'Hubungan: '+d.hubungan,'Murid: '+d.murid,'Telefon: '+(satu(d.telefon)||'-'),'Tujuan: '+d.tujuan,'Jumlah: RM'+(d.sen/100).toFixed(2),'Tarikh bayaran: '+tkh(),'Cara: '+d.cara,'Rujukan: '+(d.ruj||'-')].join('\n'))};
$('baru').onclick=()=>{for(const i of['jumlah','ruj','lain'])$(i).value='';$('slip').value='';slip=null;$('pra').hidden=true;$('slipT').textContent='Pilih gambar atau PDF slip';$('slipN').textContent='Gambar besar akan dikecilkan secara automatik';$('siap').hidden=true;$('borangSek').hidden=false;pergi(0);papar();$('borangSek').scrollIntoView()};
pergi(0);papar();
// Tukar antara bahagian ibu bapa dan bendahari dalam halaman yang sama
const tab=()=>{$('vResit').hidden=true;const b=location.hash==='#bendahari';$('vIbubapa').hidden=b;$('vBendahari').hidden=!b;$('tIbubapa').toggleAttribute('aria-current',!b);$('tBendahari').toggleAttribute('aria-current',b)};addEventListener('hashchange',()=>{tab();scrollTo(0,0)});tab();
const r0=new URLSearchParams(location.search).get('r');if(r0)bukaResit(r0);
}
