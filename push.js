/* Notificações no celular. Cada aparelho se inscreve para o usuário que está conectado. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const suporta='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
let sb=null,chave=null;

const botao=()=>$('#push-ativar');
const avisar=(m,erro)=>document.dispatchEvent(new CustomEvent('frota-aviso',{detail:{m,erro}}));
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const inscricao=async()=>(await navigator.serviceWorker.ready).pushManager.getSubscription();

async function gravar(sub){
  const j=sub.toJSON();
  const {error}=await sb.rpc('push_registrar',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth});
  if(error)throw error;
}
function mostrar(ativo){
  const b=botao();
  b.hidden=false;
  b.textContent=ativo?'Desativar avisos neste celular':'Ativar avisos neste celular';
  b.dataset.ativo=ativo?'1':'';
}
/* Chamado depois de entrar. Devolve true se o banco já tem a parte de notificações. */
async function entrar(cliente){
  sb=cliente;botao().hidden=true;
  const r=await sb.rpc('push_chave_publica');
  if(r.error)return false;
  chave=r.data;
  if(!suporta||!chave)return true;
  try{
    const sub=Notification.permission==='granted'?await inscricao():null;
    if(sub)await gravar(sub); // o aparelho passa a ser de quem entrou agora
    mostrar(!!sub);
  }catch(e){console.warn(e);mostrar(false)}
  return true;
}
/* Chamado antes de sair: o aparelho deixa de receber os avisos deste usuário. */
async function sair(){
  botao().hidden=true;
  if(!suporta||!sb)return;
  try{
    const reg=await navigator.serviceWorker.getRegistration();
    const sub=reg&&await reg.pushManager.getSubscription();
    if(!sub)return;
    try{await sb.rpc('push_remover',{p_endpoint:sub.endpoint})}catch(e){console.warn(e)}
    await sub.unsubscribe(); // mesmo sem internet, o endereço antigo deixa de valer
  }catch(e){console.warn(e)}
}
async function alternar(){
  const b=botao();b.disabled=true;
  try{
    if(b.dataset.ativo){await sair();mostrar(false);avisar('Avisos desativados neste celular.');return}
    if(await Notification.requestPermission()!=='granted'){
      avisar('O celular bloqueou os avisos. Libere as notificações deste app nos ajustes e tente de novo.',true);return;
    }
    const reg=await navigator.serviceWorker.ready;
    const sub=await reg.pushManager.getSubscription()||
      await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(chave)});
    await gravar(sub);
    mostrar(true);avisar('Pronto. Este celular vai receber os avisos.');
  }catch(e){
    console.error(e);avisar('Não foi possível ativar os avisos agora. Tente de novo.',true);
  }finally{b.disabled=false}
}
botao().addEventListener('click',alternar);
window.FrotaPush={entrar,sair};
})();
