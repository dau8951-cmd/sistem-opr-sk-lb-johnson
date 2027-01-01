{
// Resit dan fungsi kecil yang dikongsi oleh bahagian ibu bapa dan bendahari
const satu=s=>String(s).replace(/\s+/g,' ').trim(),tk=t=>String(t||'').split('-').reverse().join('/'),rm=s=>'RM'+(s/100).toLocaleString('en-MY',{minimumFractionDigits:2});
const anak=r=>String(r.murid||'').split(';').map(satu).filter(Boolean);
// Catatan untuk keluarga lebih seorang anak. Abang atau adik ditentukan daripada tahun pada nama kelas.
const darjah=x=>+(x.slice(x.lastIndexOf(',')+1).match(/\d+/)||[0])[0];
const hub=(a,b)=>{const x=darjah(a),y=darjah(b);return!x||!y||x===y?'adik-beradik':y<x?'adik':'abang atau kakak'}; // b dari sudut a
// Jumlah hanya pada nama anak yang membayar. Anak lain masuk dalam catatan.
const utama=r=>r.anakBayar&&anak(r).length>1?r.anakBayar:'';
const catatan=r=>{const b=utama(r),G={};if(!b)return'';for(const x of anak(r))if(x!==b)(G[hub(b,x)]??=[]).push(x);return'Bayaran ini meliputi '+Object.entries(G).map(([h,l])=>h+': '+l.join('; ')).join(', dan ')+'.'};
const A=['','satu','dua','tiga','empat','lima','enam','tujuh','lapan','sembilan'];
function kata(n){if(n<10)return A[n];if(n===10)return'sepuluh';if(n===11)return'sebelas';if(n<20)return A[n-10]+' belas';
 for(const[u,w,s]of[[1e6,'juta','satu juta'],[1000,'ribu','seribu'],[100,'ratus','seratus'],[10,'puluh','']])if(n>=u){const a=Math.floor(n/u);return satu((a===1?s:kata(a)+' '+w)+' '+kata(n%u))}}
const perkataan=s=>{const r=Math.floor(s/100),c=s%100;return'Ringgit Malaysia '+[r&&kata(r),c&&(r?'dan ':'')+'sen '+kata(c)].filter(Boolean).join(' ')+' sahaja'};
const gmb=s=>new Promise((a,b)=>{const i=new Image;i.onload=()=>a(i);i.onerror=b;i.src=s});
async function lukis(c,r,cop){
 const x=c.getContext('2d'),M='Sora,Arial,sans-serif',B='Figtree,Arial,sans-serif',G='#0b1530';
 const[lg,cp]=await Promise.all([gmb(self.LOGO||'logo.png'),cop&&gmb(URL.createObjectURL(cop)),document.fonts.load('700 40px Sora'),document.fonts.load('500 28px Figtree'),document.fonts.load('700 28px Figtree')].map(p=>Promise.resolve(p).catch(()=>null)));
 const wrap=(t,w)=>{const o=[];let l='';for(const k of String(t||'-').split(' ')){if(l&&x.measureText(l+' '+k).width>w){o.push(l);l=k}else l=l?l+' '+k:k}o.push(l);return o};
 const D=[['Diterima daripada',r.nama+(r.hubungan?' ('+r.hubungan.toLowerCase()+')':'')],utama(r)?['Murid',utama(r)]:['Murid ('+anak(r).length+' anak)',r.murid],...(catatan(r)?[['Catatan',catatan(r)]]:[]),['Tujuan',r.tujuan],['Ringgit',perkataan(r.sen)],['Tarikh bayaran',tk(r.tarikh)],['Cara dan rujukan',[r.cara,r.ruj].filter(Boolean).join(', ')]];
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
 if(r.status==='batal'){x.save();x.translate(620,c.height/2+60);x.rotate(-.35);x.globalAlpha=.3;x.fillStyle='#b3121f';x.textAlign='center';x.font='700 220px '+M;x.fillText('BATAL',0,70);x.restore()}}
const muatTurun=(nama,b)=>{const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=nama;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
self.Resit={satu,tk,rm,anak,catatan,utama,hub,lukis,muatTurun};
}
