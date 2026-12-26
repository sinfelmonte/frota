/* Instalação do app (PWA) e aviso de versão nova. Independente do restante do sistema. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const ua=navigator.userAgent;
const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
const android=/Android/.test(ua);
const instalado=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

/* ---------- service worker ---------- */
let reg=null;
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'})
    .then(r=>{reg=r}).catch(e=>console.warn('Service worker não registrado:',e));
}

/* ---------- botão "Instalar app" ---------- */
let convite=null;
function atualizarBotoes(){
  const mostrar=!instalado()&&(!!convite||ios||android);
  document.querySelectorAll('[data-instalar]').forEach(b=>{b.hidden=!mostrar});
}
const ajuda=$('#ajuda-instalar');
let voltarFoco=null;
function abrirAjuda(){
  $('#ajuda-ios').hidden=!ios;$('#ajuda-android').hidden=ios;
  voltarFoco=document.activeElement;
  ajuda.hidden=false;$('#ajuda-fechar').focus();
}
function fecharAjuda(){ajuda.hidden=true;if(voltarFoco)voltarFoco.focus()}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();convite=e;atualizarBotoes()});
window.addEventListener('appinstalled',()=>{
  convite=null;
  document.querySelectorAll('[data-instalar]').forEach(b=>{b.hidden=true});
});
document.querySelectorAll('[data-instalar]').forEach(b=>b.addEventListener('click',async()=>{
  if(!convite){abrirAjuda();return}
  const c=convite;convite=null; // o convite do navegador só pode ser usado uma vez
  try{await c.prompt();await c.userChoice}catch(e){console.warn(e)}
  atualizarBotoes();
}));
$('#ajuda-fechar').addEventListener('click',fecharAjuda);
ajuda.addEventListener('click',e=>{if(e.target===ajuda)fecharAjuda()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ajuda.hidden)fecharAjuda()});
atualizarBotoes();

/* ---------- versão nova ----------
   O app instalado pode ficar dias aberto em segundo plano. Ao voltar para ele, confere se o
   site mudou e oferece "Atualizar". Não recarrega sozinho, para não perder o que foi digitado. */
let versao=null,ultima=0;
async function lerVersao(){
  const r=await fetch('/',{method:'HEAD',cache:'no-store'});
  return r.ok?(r.headers.get('etag')||r.headers.get('last-modified')||'').replace(/^W\//,''):'';
}
async function conferir(){
  if(document.hidden||Date.now()-ultima<60000)return;
  ultima=Date.now();
  try{
    const v=await lerVersao();
    if(!v)return;
    if(versao===null)versao=v;
    else if(v!==versao)$('#versao-nova').hidden=false;
    if(reg)reg.update().catch(()=>{});
  }catch(e){ultima=0} // sem internet: tenta de novo na próxima vez
}
$('#versao-atualizar').addEventListener('click',()=>location.reload());
document.addEventListener('visibilitychange',conferir);
window.addEventListener('online',conferir);
setInterval(conferir,30*60000);
conferir();
})();
