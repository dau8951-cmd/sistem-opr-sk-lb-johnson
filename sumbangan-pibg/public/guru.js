{
// Bahagian guru kelas: satu kod bagi satu kelas, baca sahaja
const $=i=>document.getElementById('g-'+i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let kod='';const simpan=k=>{try{k?sessionStorage.setItem('pibg-guru',k):sessionStorage.removeItem('pibg-guru')}catch{}};
async function buka(k){let q,j;try{q=await fetch('/api/guru',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kod:k})});j=await q.json()}catch{}
 if(!q?.ok)throw j?.ralat||'Tak dapat dibuka. Semak sambungan internet.';kod=k;simpan(k);
 const M=j.murid,L={sah:'Sudah bayar',tunggu:'Sedang disemak',belum:'Belum bayar'},bil=s=>M.filter(m=>m.status===s).length;
 $('nama').textContent='Kelas '+j.kelas;$('nota').textContent='Tahun '+j.tahun+'. '+bil('sah')+' sudah bayar, '+bil('tunggu')+' sedang disemak, '+bil('belum')+' belum bayar. Jumlah disahkan '+Resit.rm(M.flatMap(m=>m.bayaran).reduce((n,b)=>n+(b.status==='sah'&&b.sen||0),0))+'.';
 $('senarai').replaceChildren(...M.map(m=>{const li=el('li'),a=el('div');a.append(el('b','',m.nama),...m.bayaran.flatMap(b=>[el('p','s',(b.sen?Resit.rm(b.sen)+', ':'')+b.tujuan+', '+Resit.tk(b.tarikh)+(b.status==='tunggu'?', sedang disemak':'')),...(b.nota?[el('p','keluarga',b.nota)]:[])]));li.append(a,el('div','tag '+m.status,L[m.status]));return li}));
 $('kosong').hidden=!!M.length;$('masuk').hidden=true;$('utama').hidden=false}
const keluar=()=>{kod='';simpan('');$('senarai').replaceChildren();$('masuk').hidden=false;$('utama').hidden=true};
$('borang').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');$('ralat').textContent='';if(!$('kod').value.trim()){$('ralat').textContent='Isi kod kelas dahulu.';return}b.disabled=true;try{await buka($('kod').value);$('kod').value=''}catch(x){$('ralat').textContent=String(x)}b.disabled=false};
$('segar').onclick=()=>buka(kod).catch(x=>$('nota').textContent=x);$('keluar').onclick=keluar;
let lama='';try{lama=sessionStorage.getItem('pibg-guru')||''}catch{}if(lama)buka(lama).catch(()=>simpan(''));
}
