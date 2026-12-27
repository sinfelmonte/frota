/* Lançamentos feitos sem internet: ficam guardados no aparelho (IndexedDB, com a foto) até o envio. */
(function(){
'use strict';
let abrindo=null;
const abrir=()=>abrindo||(abrindo=new Promise((ok,erro)=>{
  const r=indexedDB.open('frota',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('fila',{keyPath:'id'});
  r.onsuccess=()=>ok(r.result);
  r.onerror=()=>{abrindo=null;erro(r.error)};
}));
async function usar(modo,fn){
  const db=await abrir();
  return new Promise((ok,erro)=>{
    const t=db.transaction('fila',modo),r=fn(t.objectStore('fila'));
    t.oncomplete=()=>ok(r&&r.result);
    t.onerror=t.onabort=()=>erro(t.error);
  });
}
window.FrotaFila={
  listar:async()=>(await usar('readonly',s=>s.getAll())).sort((a,b)=>a.quando-b.quando),
  guardar:item=>usar('readwrite',s=>s.put(item)),
  remover:id=>usar('readwrite',s=>s.delete(id))
};
})();
