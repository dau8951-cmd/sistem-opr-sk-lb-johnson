// D1 tiruan di atas node:sqlite untuk ujian tempatan.
const {DatabaseSync}=require('node:sqlite');
function d1(){const db=new DatabaseSync(':memory:');
 const mk=(sql,args=[])=>({bind:(...a)=>mk(sql,a),first:async()=>db.prepare(sql).get(...args)??null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>{db.prepare(sql).run(...args);return{success:true}},_run:()=>db.prepare(sql).run(...args)});
 return{db,prepare:sql=>mk(sql),batch:async st=>{for(const s of st)s._run();return[]}}}
module.exports={d1};
