/* Service worker da Frota de Entrega.
   De propósito, NÃO guarda nada no aparelho: não usa a Cache API.
   - Página e arquivos deste site: sempre conferidos com o servidor, sem usar cópia vencida.
   - Supabase, fontes e bibliotecas (outros endereços): passam direto, sem interferência.
   - Sem internet: mostra um aviso simples, em vez de uma tela antiga. */
'use strict';

const SEM_INTERNET = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light dark"><title>Sem internet · Frota Sinfel</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;
  background:#EDF0F3;color:#14202B;font:16px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-align:center}
main{max-width:340px}h1{font-size:24px;margin:0 0 8px}p{margin:0 0 20px}
button{font:600 16px system-ui,sans-serif;padding:12px 20px;border:0;border-radius:6px;background:#0F4C75;color:#fff}
@media (prefers-color-scheme:dark){body{background:#0D141A;color:#E6ECF1}button{background:#62B3EA;color:#06202F}}
</style></head><body><main>
<h1>Sem internet</h1>
<p>O sistema da frota precisa de conexão. Confira o Wi-Fi ou os dados móveis e tente de novo.</p>
<button type="button" onclick="location.reload()">Tentar de novo</button>
</main><script>addEventListener('online',()=>location.reload())</script></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // 'no-cache' = sempre pergunta ao servidor se há versão nova antes de usar a cópia do navegador.
  const rede = fetch(req, { cache: 'no-cache' });
  e.respondWith(req.mode !== 'navigate' ? rede : rede.catch(() =>
    new Response(SEM_INTERNET, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })));
});

/* ---------- notificações ---------- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  // Todo push precisa mostrar uma notificação, mesmo que o conteúdo venha vazio.
  e.waitUntil(self.registration.showNotification(d.titulo || 'Frota Sinfel', {
    body: d.texto || 'Há um aviso sobre a frota.',
    icon: '/icons/icon-192.png',
    tag: d.tag || undefined
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(janelas => janelas.length ? janelas[0].focus() : self.clients.openWindow('/')));
});
