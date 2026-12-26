const vm=require('vm'),fs=require('fs');
function makeGas(owner){
  const state={sheets:{},props:{},files:{},folders:{},n:0,email:owner,owner};
  const Sheet=name=>{const s={name,rows:[]};
    const o={
      appendRow(r){r.forEach(c=>{if(String(c).length>50000)throw new Error('cell >50000')});s.rows.push(r.slice())},
      getLastRow(){return s.rows.length},
      getDataRange(){const w=Math.max(0,...s.rows.map(r=>r.length));return{getValues:()=>s.rows.map(r=>{const x=r.slice();while(x.length<w)x.push('');return x})}},
      getRange(r,c,nr,nc){return{setValues(v){v.forEach((row,i)=>{row.forEach(x=>{if(String(x).length>50000)throw new Error('cell >50000')});const t=s.rows[r-1+i]=s.rows[r-1+i]||[];row.forEach((x,j)=>t[c-1+j]=x)})},getValues:()=>[]}},
      deleteRow(r){s.rows.splice(r-1,1)},clearContents(){s.rows=[]}};
    s.o=o;return s};
  const ctx={
    HtmlService:{XFrameOptionsMode:{ALLOWALL:1},createHtmlOutputFromFile:n=>({getContent:()=>fs.readFileSync('/home/user/opr-drive/out/'+n+'.html','utf8')}),createTemplateFromFile:n=>({evaluate(){const o={setTitle(){return o},addMetaTag(){return o},setXFrameOptionsMode(){return o}};return o}})},
    SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>state.sheets[n]?state.sheets[n].o:null,insertSheet:n=>(state.sheets[n]=Sheet(n)).o})},
    Session:{getActiveUser:()=>({getEmail:()=>state.email}),getEffectiveUser:()=>({getEmail:()=>state.owner})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>state.props[k]??null,setProperty:(k,v)=>{state.props[k]=v}})},
    Utilities:{newBlob:(b,t,n)=>({bytes:b,type:t,name:n}),base64Decode:s=>Buffer.from(s,'base64'),base64Encode:b=>Buffer.from(b).toString('base64')},
    DriveApp:{
      createFolder:n=>{const id='F'+(++state.n)+'xxxxxxxxxxxx';const f={id,name:n,getId:()=>id};state.folders[id]=f;return Object.assign(f,{createFile(b){const fid='FILE'+(++state.n)+'yyyyyyyyyy';const fl={id:fid,parent:id,blob:b,getId:()=>fid,setDescription(){},getParents(){let d=false;return{hasNext:()=>!d,next:()=>{d=true;return state.folders[id]}}},getBlob:()=>({getContentType:()=>b.type,getBytes:()=>b.bytes})};state.files[fid]=fl;return fl}})},
      getFolderById:id=>{if(!state.folders[id])throw new Error('no folder');return state.folders[id]},
      getFileById:id=>{if(!state.files[id])throw new Error('no file');return state.files[id]}}
  };
  vm.createContext(ctx);vm.runInContext(fs.readFileSync('/home/user/opr-drive/Code.gs','utf8'),ctx);
  return{ctx,state};
}
module.exports=makeGas;
