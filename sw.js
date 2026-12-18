/* Service worker do app Homologação de fornecedores.
   Os caches usam o prefixo exclusivo "homologacao-fornecedores-" e só esses são apagados
   na atualização: os outros apps publicados no mesmo domínio (github.io) não são afetados. */
const PREFIXO = 'homologacao-fornecedores-';
const CACHE = PREFIXO + 'v12';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-192.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './portal.html', './apps-script/Codigo.gs'];
const ESCOPO = new URL('./', self.location).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  const fonte = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com'
    || (url.host === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/'));
  if (!r.url.startsWith(ESCOPO) && !fonte) return; // nada fora deste app

  // Páginas: rede primeiro (recebe atualizações), cache se estiver offline.
  if (r.mode === 'navigate') {
    const chave = /\/(index\.html)?$/.test(url.pathname) ? './index.html' : url.origin + url.pathname;
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(chave, cp)); }
      return res;
    }).catch(() => caches.match(chave)));
    return;
  }

  // Fontes: cache primeiro. Arquivos do app: rede primeiro (sempre a versão mais recente), cache se offline.
  if (fonte) {
    e.respondWith(caches.open(CACHE).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { c.put(r, res.clone()); return res; }))));
    return;
  }
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
    if (res.ok && !url.search) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true })));
});
