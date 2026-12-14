/* ==========================================================================
   Economiza XP - script principal
   Site 100% estático: HTML + CSS + JS puro, sem backend e sem chaves de API.

   Fontes de dados (todas sem chave):
   - CheapShark: preços, lojas, descontos, mínimo histórico, links de redirecionamento.
   - Loja Steam (appdetails/appreviews): descrição, gêneros, screenshots, trailer,
     desenvolvedora, publicadora, lançamento, Metacritic, avaliações.
     Essas chamadas passam por proxies CORS públicos, com fallback gracioso.
   ========================================================================== */
(() => {
  'use strict';

  /* ======================================================================
     1. CONFIGURAÇÃO
     ====================================================================== */

  // Base da API da CheapShark (gratuita, sem chave, com CORS liberado)
  const CS_BASE = 'https://www.cheapshark.com/api/1.0';
  const CS_SITE = 'https://www.cheapshark.com';
  // Todo clique para loja DEVE usar o redirecionamento oficial da CheapShark
  const CS_REDIRECT = CS_SITE + '/redirect?dealID=';

  // Endpoints públicos da loja Steam (sem chave, mas sem CORS: usamos proxy)
  const STEAM_DETAILS = 'https://store.steampowered.com/api/appdetails';
  const STEAM_REVIEWS = 'https://store.steampowered.com/appreviews/';
  const STEAM_SEARCH = 'https://store.steampowered.com/api/storesearch/';
  const STEAM_DECK = 'https://store.steampowered.com/saleaction/ajaxgetdeckappcompatibilityreport';

  // Proxies CORS públicos, tentados em sequência. O último que funcionou vira o primeiro.
  const PROXIES = [
    (u) => 'https://corsproxy.io/?url=' + encodeURIComponent(u),
    (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u),
    (u) => 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u)
  ];

  const PAGE_SIZE = 30;                    // itens por página na listagem
  const DAY = 24 * 3600 * 1000;
  const META_TTL = 7 * DAY;                // validade do cache de metadados
  const META_MAX = 150;                    // máximo de jogos no cache de metadados

  // Chaves do localStorage (toda a persistência do site fica aqui)
  const LS = {
    theme: 'exp_theme',
    wish: 'exp_wishlist',        // array de gameIDs
    snap: 'exp_wish_snap',       // snapshot de preço no momento em que o jogo foi salvo
    profile: 'exp_profile',
    themes: 'exp_themes_used',
    stores: 'exp_stores_v1',
    meta: 'exp_steam_v1',        // cache de metadados da Steam por appId
    match: 'exp_match_v1',       // cache do casamento CheapShark -> Steam por gameID
    hist: 'exp_price_hist'       // histórico local de preços observados
  };

  const THEMES = [
    { id: 'oled', name: 'Preto OLED', icon: 'moon', color: '#000000' },
    { id: 'sakura', name: 'Sakura', icon: 'flower', color: '#fff5f8' },
    { id: 'midnight', name: 'Meia-noite', icon: 'star', color: '#0b1020' }
  ];

  // Gêneros da Steam usados no filtro (id estável da Steam -> rótulo)
  const GENRES = [
    ['1', 'Ação'], ['25', 'Aventura'], ['3', 'RPG'], ['2', 'Estratégia'], ['28', 'Simulação'],
    ['23', 'Indie'], ['18', 'Esportes'], ['9', 'Corrida'], ['4', 'Casual'],
    ['29', 'Multijogador massivo'], ['37', 'Gratuito'], ['70', 'Acesso antecipado']
  ];

  /* ======================================================================
     2. UTILITÁRIOS
     ====================================================================== */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Escapa HTML para inserir texto de terceiros com segurança
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Ícone SVG inline usando o sprite do index.html
  const icon = (name, cls = '') =>
    `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

  const fmtUSD = (n) => (isFinite(n)
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD' }).format(n) : '-');
  const fmtDateEpoch = (sec) => (sec
    ? new Date(sec * 1000).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '');

  function debounce(fn, ms) {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  }

  // Leitura e escrita seguras no localStorage (nunca lançam exceção)
  function lsGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }

  // Remove HTML de um texto vindo da Steam, devolvendo apenas texto puro.
  // DOMParser cria um documento inerte: nada é executado nem carregado.
  function stripHtml(html) {
    if (!html) return '';
    const s = String(html)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|h[1-6]|div|ul|ol)>/gi, '\n\n')
      .replace(/<li[^>]*>/gi, '- ')
      .replace(/<\/li>/gi, '\n');
    const doc = new DOMParser().parseFromString(s, 'text/html');
    return (doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  }

  // Normaliza um título para comparação entre catálogos (remove edições, símbolos, ano)
  function normalizeTitle(t) {
    return String(t || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\(.*?\)|\[.*?\]/g, ' ')
      .replace(/[™®©]/g, ' ')
      .replace(/\b(game of the year|goty|deluxe|ultimate|definitive|complete|gold|standard|premium|remastered|remaster|edition|collection|bundle|pack|anniversary|digital|director'?s cut)\b/g, ' ')
      .replace(/\b(19|20)\d{2}\b/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  // Similaridade simples (Jaccard sobre palavras) entre dois títulos
  function similarity(a, b) {
    const A = new Set(normalizeTitle(a).split(' ').filter(Boolean));
    const B = new Set(normalizeTitle(b).split(' ').filter(Boolean));
    if (!A.size || !B.size) return 0;
    let inter = 0;
    A.forEach((w) => { if (B.has(w)) inter++; });
    return inter / (A.size + B.size - inter);
  }

  // Separa título principal e subtítulo (edição, DLC, pacote)
  function splitTitle(t) {
    const m = String(t || '').match(/^(.*?)\s*(?:[-:]\s*|\()(.*(?:Edition|Deluxe|Bundle|Collection|Pack|DLC|GOTY|Remaster\w*|Definitive|Ultimate|Complete|Anniversary|Season Pass).*?)\)?$/i);
    if (m && m[1]) return { main: m[1], sub: m[2] };
    return { main: t, sub: '' };
  }

  function metaClass(score) {
    const n = +score;
    return n >= 75 ? 'mc-good' : n >= 50 ? 'mc-mid' : 'mc-bad';
  }

  // Imagens da Steam por appId (não exigem CORS para <img>)
  const steamHeader = (id) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`;
  const steamCover = (id) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900.jpg`;
  const redirectUrl = (dealID) => CS_REDIRECT + encodeURIComponent(dealID);

  // Se uma imagem falhar, troca pela alternativa indicada em data-fallback (uma vez)
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img && img.tagName === 'IMG' && img.dataset.fallback && !img.dataset.fellback) {
      img.dataset.fellback = '1';
      img.src = img.dataset.fallback;
    }
  }, true);

  /* ======================================================================
     3. ESTADO GLOBAL E NOTIFICAÇÕES
     ====================================================================== */

  const state = {
    stores: {},
    wish: (lsGet(LS.wish, []) || []).map(String),
    snaps: lsGet(LS.snap, {}) || {},
    profile: lsGet(LS.profile, { name: '', avatar: '' }) || { name: '', avatar: '' },
    known: new Map()   // gameID -> dados básicos vistos em cards (usado para snapshot da wishlist)
  };
  let currentRoute = 'home';
  let navToken = 0;     // invalida respostas assíncronas de telas já abandonadas

  const app = $('#app');

  function toast(msg, type = 'ok') {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = icon(type === 'error' ? 'alert' : 'check') + `<span>${esc(msg)}</span>`;
    box.appendChild(el);
    setTimeout(() => el.remove(), 4800);
  }

  /* ======================================================================
     4. REDE: CheapShark (direto) e Steam (via proxy CORS)
     ====================================================================== */

  // Chamada à CheapShark. Observação: navegadores não permitem definir o cabeçalho
  // User-Agent em fetch (e enviar cabeçalhos extras causaria preflight CORS), por isso
  // ele não é enviado. O tráfego é identificado pela própria origem do site.
  async function csFetch(path, params = {}) {
    const url = new URL(CS_BASE + path);
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v != null) url.searchParams.set(k, v);
    });
    const res = await fetch(url.toString());
    // Rate limit: lê Retry-After (se o navegador expuser) e avisa de forma amigável
    if (res.status === 429) {
      const err = new Error('rate-limit');
      err.code = 429;
      err.retry = parseInt(res.headers.get('Retry-After') || '30', 10) || 30;
      throw err;
    }
    if (!res.ok) throw new Error('http ' + res.status);
    return res.json();
  }

  function friendlyError(e) {
    if (e && e.code === 429) {
      return `Muitas requisições em pouco tempo. Aguarde cerca de ${e.retry} segundos e tente novamente.`;
    }
    if (!navigator.onLine) return 'Você parece estar sem conexão com a internet.';
    return 'Não foi possível carregar os dados da CheapShark agora. Tente novamente em instantes.';
  }

  // Busca JSON via proxy CORS, tentando cada proxy até um responder
  let proxyStart = 0;
  async function proxyJson(url, timeout = 12000) {
    let lastErr;
    for (let i = 0; i < PROXIES.length; i++) {
      const idx = (proxyStart + i) % PROXIES.length;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeout);
      try {
        const res = await fetch(PROXIES[idx](url), { signal: ctrl.signal });
        if (!res.ok) throw new Error('proxy http ' + res.status);
        const data = await res.json();
        proxyStart = idx;            // lembra o proxy que funcionou
        return data;
      } catch (e) {
        lastErr = e;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr || new Error('proxy indisponível');
  }

  // Limita chamadas simultâneas aos proxies/Steam (evita bloqueio por excesso)
  function createLimiter(max) {
    let active = 0;
    const queue = [];
    const next = () => {
      if (active >= max || !queue.length) return;
      active++;
      const { fn, res, rej } = queue.shift();
      fn().then(res, rej).finally(() => { active--; next(); });
    };
    return (fn) => new Promise((res, rej) => { queue.push({ fn, res, rej }); next(); });
  }
  const steamLimit = createLimiter(3);

  /* ---------- Lojas (nomes e logos) ---------- */
  async function loadStores() {
    const cached = lsGet(LS.stores, null);
    if (cached && Date.now() - cached.ts < DAY) { state.stores = cached.data; return; }
    try {
      const list = await csFetch('/stores');
      const map = {};
      list.forEach((s) => {
        map[s.storeID] = {
          id: s.storeID,
          name: s.storeName,
          active: String(s.isActive) === '1',
          logo: s.images && s.images.logo ? CS_SITE + s.images.logo : ''
        };
      });
      state.stores = map;
      lsSet(LS.stores, { ts: Date.now(), data: map });
    } catch (e) {
      if (cached) state.stores = cached.data;   // usa cache vencido se a rede falhar
    }
  }
  const storeName = (id) => (state.stores[id] ? state.stores[id].name : 'Loja ' + id);
  const storeLogo = (id) => (state.stores[id] ? state.stores[id].logo : '');

  /* ---------- Metadados da Steam (com cache em localStorage) ---------- */
  let metaCache = lsGet(LS.meta, {}) || {};
  const steamMem = new Map();   // requisições em andamento (evita duplicar)

  function saveMeta(appId, data) {
    metaCache[appId] = { ts: Date.now(), d: data };
    const keys = Object.keys(metaCache);
    if (keys.length > META_MAX) {
      // descarta os mais antigos
      keys.sort((a, b) => metaCache[a].ts - metaCache[b].ts)
        .slice(0, keys.length - META_MAX).forEach((k) => delete metaCache[k]);
    }
    if (!lsSet(LS.meta, metaCache)) {
      // cota estourada: libera metade do cache e tenta de novo
      Object.keys(metaCache).sort((a, b) => metaCache[a].ts - metaCache[b].ts)
        .slice(0, Math.ceil(keys.length / 2)).forEach((k) => delete metaCache[k]);
      lsSet(LS.meta, metaCache);
    }
  }

  function ageLabel(d) {
    const r = d.ratings || {};
    if (r.dejus && r.dejus.rating) {
      return 'Classificação indicativa: ' + (String(r.dejus.rating).toUpperCase() === 'L' ? 'Livre' : r.dejus.rating + ' anos');
    }
    if (r.esrb && r.esrb.rating) return 'ESRB: ' + String(r.esrb.rating).toUpperCase();
    if (+d.required_age > 0) return 'Idade mínima: ' + d.required_age + '+';
    return '';
  }

  // Converte a resposta bruta da Steam num objeto enxuto (menos espaço no cache)
  function normalizeSteam(d) {
    const rel = d.release_date || {};
    const pr = d.price_overview;
    const pick = (o) => (o ? (o.max || o['480'] || '') : '');
    return {
      appId: String(d.steam_appid),
      name: d.name || '',
      short: stripHtml(d.short_description || ''),
      desc: stripHtml(d.about_the_game || d.detailed_description || '').slice(0, 3500),
      genres: (d.genres || []).map((g) => ({ id: String(g.id), name: g.description })),
      tags: (d.categories || []).map((c) => c.description),
      platforms: d.platforms || {},
      developers: d.developers || [],
      publishers: d.publishers || [],
      release: rel.date || '',
      metacritic: d.metacritic ? { score: d.metacritic.score, url: d.metacritic.url } : null,
      background: d.background_raw || d.background || '',
      shots: (d.screenshots || []).slice(0, 12).map((s) => s.path_full),
      movies: (d.movies || []).slice(0, 3)
        .map((m) => ({ name: m.name, thumb: m.thumbnail, mp4: pick(m.mp4), webm: pick(m.webm) }))
        .filter((m) => m.mp4 || m.webm),
      website: d.website || '',
      age: ageLabel(d),
      brPrice: pr ? { final: pr.final_formatted || '', initial: pr.initial_formatted || '', discount: pr.discount_percent } : null
    };
  }

  // Obtém os metadados de um jogo pela Steam. Retorna null se indisponível.
  function getSteamData(appId) {
    appId = String(appId || '');
    if (!appId || appId === '0') return Promise.resolve(null);
    const c = metaCache[appId];
    if (c) {
      const age = Date.now() - c.ts;
      if ((c.d && age < META_TTL) || (!c.d && age < DAY)) return Promise.resolve(c.d);
    }
    if (steamMem.has(appId)) return steamMem.get(appId);
    const p = steamLimit(async () => {
      // l=brazilian traz textos em português; cc=br traz o preço em reais
      const json = await proxyJson(`${STEAM_DETAILS}?appids=${encodeURIComponent(appId)}&l=brazilian&cc=br`);
      const entry = json && json[appId];
      const data = entry && entry.success && entry.data ? normalizeSteam(entry.data) : null;
      saveMeta(appId, data);
      return data;
    }).catch(() => null).finally(() => steamMem.delete(appId));
    steamMem.set(appId, p);
    return p;
  }

  // Avaliações dos usuários da Steam (percentual positivo e texto)
  const revMem = new Map();
  function getSteamReviews(appId) {
    appId = String(appId || '');
    if (!appId || appId === '0') return Promise.resolve(null);
    if (revMem.has(appId)) return revMem.get(appId);
    const p = steamLimit(async () => {
      const j = await proxyJson(`${STEAM_REVIEWS}${encodeURIComponent(appId)}?json=1&language=all&purchase_type=all&num_per_page=0`);
      const q = j && j.query_summary;
      if (!q || !q.total_reviews) return null;
      return { desc: q.review_score_desc, total: q.total_reviews, pct: Math.round((q.total_positive / q.total_reviews) * 100) };
    }).catch(() => null);
    revMem.set(appId, p);
    return p;
  }

  // Compatibilidade com Steam Deck (opcional; 3 = verificado, 2 = jogável)
  function getDeck(appId) {
    return steamLimit(async () => {
      const j = await proxyJson(`${STEAM_DECK}?nAppID=${encodeURIComponent(appId)}`);
      const c = j && j.results ? +j.results.resolved_category : 0;
      return c;
    }).catch(() => 0);
  }

  // Casamento CheapShark -> Steam: usa o steamAppID quando existe; senão busca por título
  // normalizado, valida pela similaridade e guarda o resultado em cache.
  async function resolveSteamAppId(gameID, info) {
    if (info.steamAppID && info.steamAppID !== '0') return String(info.steamAppID);
    const matches = lsGet(LS.match, {}) || {};
    if (gameID in matches) return matches[gameID] || '';
    try {
      const term = normalizeTitle(info.title);
      if (!term) return '';
      const j = await steamLimit(() => proxyJson(`${STEAM_SEARCH}?term=${encodeURIComponent(term)}&l=brazilian&cc=br`));
      let best = null, bestScore = 0;
      ((j && j.items) || []).forEach((it) => {
        const s = similarity(info.title, it.name);
        if (s > bestScore) { bestScore = s; best = it; }
      });
      const id = best && bestScore >= 0.8 ? String(best.id) : '';
      matches[gameID] = id;
      lsSet(LS.match, matches);
      return id;
    } catch (e) { return ''; }
  }

  /* ======================================================================
     5. WISHLIST, HISTÓRICO LOCAL DE PREÇOS E PERFIL
     ====================================================================== */

  const isWished = (id) => state.wish.includes(String(id));

  function persistWish() {
    lsSet(LS.wish, state.wish);
    lsSet(LS.snap, state.snaps);
  }

  // Adiciona ou remove um jogo. Ao adicionar, guarda um snapshot do preço do momento.
  function toggleWish(gid) {
    gid = String(gid);
    if (isWished(gid)) {
      state.wish = state.wish.filter((x) => x !== gid);
      delete state.snaps[gid];
      toast('Removido da lista de desejos.');
    } else {
      const k = state.known.get(gid) || {};
      state.wish.unshift(gid);
      state.snaps[gid] = {
        title: k.title || 'Jogo ' + gid,
        thumb: k.thumb || '',
        steamAppID: k.steamAppID || '',
        price: isFinite(k.price) ? k.price : null,
        retail: isFinite(k.retail) ? k.retail : null,
        savedAt: Date.now()
      };
      toast('Adicionado à lista de desejos.');
    }
    persistWish();
    syncWishUI();
  }

  // Atualiza todos os botões de wishlist e o contador da navbar
  function syncWishUI() {
    $$('[data-wish]').forEach((b) => {
      const on = isWished(b.dataset.wish);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      const label = b.querySelector('[data-wish-label]');
      if (label) label.textContent = on ? 'Remover da wishlist' : 'Adicionar à wishlist';
      else b.setAttribute('aria-label', on ? 'Remover da lista de desejos' : 'Adicionar à lista de desejos');
    });
    const c = $('#wishCount');
    c.textContent = state.wish.length;
    c.hidden = state.wish.length === 0;
  }

  const wishIcon = () => icon('heart', 'heart');
  const wishBtn = (gid) =>
    `<button class="icon-btn wish" type="button" data-wish="${esc(gid)}" aria-pressed="${isWished(gid)}" aria-label="${isWished(gid) ? 'Remover da lista de desejos' : 'Adicionar à lista de desejos'}">${wishIcon()}</button>`;

  // Histórico local: guarda o menor preço observado a cada dia em que o jogo foi visto
  function recordPrice(gid, price) {
    if (!isFinite(price)) return;
    const hist = lsGet(LS.hist, {}) || {};
    const arr = hist[gid] || [];
    const day = new Date().toISOString().slice(0, 10);
    const last = arr[arr.length - 1];
    if (last && last.d === day) last.p = price; else arr.push({ d: day, p: price });
    hist[gid] = arr.slice(-60);
    lsSet(LS.hist, hist);
  }
  const getHistory = (gid) => ((lsGet(LS.hist, {}) || {})[gid] || []);

  function sparkline(points) {
    const w = 300, h = 70, pad = 8;
    const vals = points.map((p) => p.p);
    const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
    const step = (w - pad * 2) / (points.length - 1);
    const xy = points.map((p, i) => [pad + i * step, h - pad - ((p.p - min) / span) * (h - pad * 2)]);
    const circles = xy.map((a) => `<circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="3"></circle>`).join('');
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="Evolução do menor preço observado, de ${fmtUSD(vals[0])} para ${fmtUSD(vals[vals.length - 1])}">
      <polyline points="${xy.map((a) => a.map((n) => n.toFixed(1)).join(',')).join(' ')}"></polyline>${circles}</svg>`;
  }

  /* ---------- Tema ---------- */
  function setTheme(id) {
    const t = THEMES.find((x) => x.id === id) || THEMES[0];
    document.documentElement.setAttribute('data-theme', t.id);
    lsSet(LS.theme, t.id);
    const used = lsGet(LS.themes, []) || [];
    if (!used.includes(t.id)) { used.push(t.id); lsSet(LS.themes, used); }
    const btn = $('#themeBtn');
    const next = THEMES[(THEMES.indexOf(t) + 1) % THEMES.length];
    btn.innerHTML = icon(t.icon);
    btn.setAttribute('aria-label', `Tema atual: ${t.name}. Alternar para ${next.name}`);
    btn.title = `Tema: ${t.name}`;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.color);
  }
  function cycleTheme() {
    const cur = document.documentElement.getAttribute('data-theme');
    const i = THEMES.findIndex((x) => x.id === cur);
    setTheme(THEMES[(i + 1) % THEMES.length].id);
  }

  /* ---------- Avatar na navbar ---------- */
  function renderAvatar() {
    const b = $('#profileBtn');
    const p = state.profile;
    if (p.avatar) {
      b.innerHTML = `<img src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">`;
    } else if (p.name) {
      b.textContent = p.name.trim().charAt(0).toUpperCase() || '';
      if (!b.textContent) b.innerHTML = icon('user');
    } else {
      b.innerHTML = icon('user');
    }
    b.setAttribute('aria-label', p.name ? `Abrir perfil de ${p.name}` : 'Abrir perfil');
    const img = b.querySelector('img');
    if (img) img.addEventListener('error', () => { b.innerHTML = icon('user'); });
  }

  /* ======================================================================
     6. COMPONENTES DE INTERFACE
     ====================================================================== */

  function skeletonCards(n) {
    return Array.from({ length: n }, () =>
      `<div class="card glass sk-card" aria-hidden="true"><div class="skeleton sk-img"></div><div class="sk-body"><div class="skeleton sk-line"></div><div class="skeleton sk-line w60"></div><div class="skeleton sk-line w40"></div></div></div>`).join('');
  }

  function stateBlock(kind, title, text, actionsHtml = '') {
    const ic = kind === 'error' ? 'alert' : kind === 'empty-heart' ? 'heart' : 'info';
    return `<div class="state glass ${kind === 'error' ? 'error' : ''}" role="${kind === 'error' ? 'alert' : 'status'}">
      ${icon(ic)}<h2>${esc(title)}</h2><p>${esc(text)}</p>${actionsHtml}</div>`;
  }

  // Cria um bloco de erro com botão "Tentar novamente"
  function errorBlock(msg, retry) {
    const wrap = document.createElement('div');
    wrap.innerHTML = stateBlock('error', 'Algo deu errado', msg,
      retry ? `<button class="btn btn-primary" type="button">${icon('refresh')} Tentar novamente</button>` : '');
    const el = wrap.firstElementChild;
    const b = el.querySelector('button');
    if (b && retry) b.addEventListener('click', retry);
    return el;
  }

  function starsHtml(pct) {
    const five = icon('star').repeat(5);
    return `<span class="stars" role="img" aria-label="Nota ${(pct / 20).toFixed(1)} de 5"><span>${five}</span><span class="stars-fill" style="--p:${Math.max(0, Math.min(100, pct))}%">${five}</span></span>`;
  }

  function platformsHtml(p) {
    const list = [];
    if (p.windows) list.push(['windows', 'Windows']);
    if (p.mac) list.push(['laptop', 'macOS']);
    if (p.linux) list.push(['terminal', 'Linux']);
    return list.map(([i, n]) => `<span class="plat" title="${n}" role="img" aria-label="${n}">${icon(i)}</span>`).join('');
  }

  // Card de promoção usado na home
  function dealCard(d) {
    const gid = String(d.gameID);
    const appId = d.steamAppID && d.steamAppID !== '0' ? String(d.steamAppID) : '';
    const price = +d.salePrice, retail = +d.normalPrice, save = Math.round(+d.savings);
    state.known.set(gid, { title: d.title, thumb: d.thumb, steamAppID: appId, price, retail });
    const img = appId ? steamHeader(appId) : d.thumb;
    const logo = storeLogo(d.storeID);
    const mc = +d.metacriticScore > 0
      ? `<span class="pill ${metaClass(d.metacriticScore)}" title="Metacritic">MC ${esc(d.metacriticScore)}</span>` : '';
    const rating = +d.steamRatingPercent > 0
      ? `<span title="Avaliações dos usuários na Steam">${icon('star')} ${esc(d.steamRatingPercent)}%</span>` : '';
    return `<article class="card glass" data-game="${esc(gid)}" data-app="${esc(appId)}">
      <a class="card-img" href="#/game/${esc(gid)}" tabindex="-1" aria-hidden="true">
        <img loading="lazy" src="${esc(img)}" data-fallback="${esc(d.thumb)}" alt="">
        ${save > 0 ? `<span class="badge-disc">-${save}%</span>` : ''}
      </a>
      <div class="card-body">
        <h3 class="card-title"><a href="#/game/${esc(gid)}">${esc(d.title)}</a></h3>
        <div class="chips card-genres"></div>
        <p class="card-desc"></p>
        <div class="card-meta">${mc}${rating}</div>
        <div class="card-foot">
          <div class="price-box">
            ${save > 0 ? `<span class="price-old">${fmtUSD(retail)}</span>` : ''}
            <span class="price-now">${fmtUSD(price)}</span>
            <span class="store-line">${logo ? `<img src="${esc(logo)}" alt="" loading="lazy">` : ''}${esc(storeName(d.storeID))}</span>
          </div>
          ${wishBtn(gid)}
        </div>
      </div>
    </article>`;
  }

  // Card de destaque (hero) da home
  function heroCard(d, rank) {
    const gid = String(d.gameID);
    const appId = d.steamAppID && d.steamAppID !== '0' ? String(d.steamAppID) : '';
    state.known.set(gid, { title: d.title, thumb: d.thumb, steamAppID: appId, price: +d.salePrice, retail: +d.normalPrice });
    const img = appId ? steamHeader(appId) : d.thumb;
    return `<article class="hero-card glass" data-game="${esc(gid)}">
      <a href="#/game/${esc(gid)}" aria-label="Ver ${esc(d.title)}">
        <img src="${esc(img)}" data-fallback="${esc(d.thumb)}" alt="">
        <span class="hero-rank">Destaque ${rank}</span>
        <span class="badge-disc">-${Math.round(+d.savings)}%</span>
      </a>
      <div class="hero-info">
        <h3><a href="#/game/${esc(gid)}">${esc(d.title)}</a></h3>
        <div class="card-foot">
          <div class="price-box"><span class="price-old">${fmtUSD(+d.normalPrice)}</span><span class="price-now">${fmtUSD(+d.salePrice)}</span>
            <span class="store-line">${esc(storeName(d.storeID))}</span></div>
          ${wishBtn(gid)}
        </div>
      </div>
    </article>`;
  }

  /* ---------- Enriquecimento dos cards com metadados da Steam (sob demanda) ---------- */
  const filters = { sort: 'DealRating', lower: '', upper: '', store: '', minDisc: 0, genre: '' };

  function applyGenreFilter(card) {
    if (card.dataset.nofilter) return;
    if (!filters.genre) { card.hidden = false; return; }
    const g = card.dataset.genres;
    if (g === undefined) return;                 // ainda sem dados: mantém visível
    card.hidden = !g.split(',').includes(filters.genre);
  }

  async function enrichCard(card) {
    const appId = card.dataset.app;
    if (!appId) { card.dataset.genres = ''; applyGenreFilter(card); return; }
    const d = await getSteamData(appId);
    if (!card.isConnected) return;
    if (!d) { card.dataset.genres = ''; applyGenreFilter(card); return; }
    const gbox = $('.card-genres', card);
    if (gbox) {
      gbox.innerHTML = d.genres.slice(0, 3)
        .map((g) => `<button class="chip" type="button" data-genre="${esc(g.id)}">${esc(g.name)}</button>`).join('');
    }
    const desc = $('.card-desc', card);
    if (desc && d.short) desc.textContent = d.short;
    card.dataset.genres = d.genres.map((g) => g.id).join(',');
    applyGenreFilter(card);
  }

  const cardObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { cardObserver.unobserve(en.target); enrichCard(en.target); }
      });
    }, { rootMargin: '300px' })
    : null;

  function observeCard(card) {
    // com filtro de gênero ativo, precisamos dos dados de todos os cards
    if ((filters.genre && !card.dataset.nofilter) || !cardObserver) enrichCard(card);
    else cardObserver.observe(card);
  }

  /* ======================================================================
     7. TELAS (roteamento por hash)
     ====================================================================== */

  /* ---------- 7.1 Home ---------- */
  function renderHome(params) {
    const token = navToken;
    if (params && params.get('genre')) filters.genre = params.get('genre');
    document.title = 'Economiza XP - Promoções de jogos de PC';

    app.innerHTML = `
      <section aria-labelledby="h-dest">
        <h2 class="section-title" id="h-dest">Destaques do dia</h2>
        <div class="hero-grid" id="heroGrid" aria-busy="true">
          ${Array.from({ length: 3 }, () => '<div class="glass sk-card" aria-hidden="true"><div class="skeleton sk-img"></div><div class="sk-body"><div class="skeleton sk-line"></div><div class="skeleton sk-line w40"></div></div></div>').join('')}
        </div>
      </section>
      <section aria-labelledby="h-promos">
        <h2 class="section-title" id="h-promos">Promoções</h2>
        <form class="filters glass" id="filters" aria-label="Filtros de promoções">
          <div class="field"><label for="fSort">Ordenar por</label>
            <select id="fSort">
              <option value="DealRating">Melhor oferta</option><option value="Savings">Maior desconto</option>
              <option value="Price">Menor preço</option><option value="Metacritic">Metacritic</option>
              <option value="Reviews">Avaliações</option><option value="Release">Lançamento</option>
              <option value="recent">Mais recentes</option>
            </select></div>
          <div class="field"><label for="fStore">Loja</label><select id="fStore"><option value="">Todas</option></select></div>
          <div class="field"><label for="fGenre">Gênero</label>
            <select id="fGenre"><option value="">Todos</option>${GENRES.map(([id, n]) => `<option value="${id}">${n}</option>`).join('')}</select></div>
          <div class="field"><label for="fDisc">Desconto mínimo</label>
            <select id="fDisc"><option value="0">Qualquer</option><option value="25">25%</option><option value="50">50%</option><option value="75">75%</option></select></div>
          <div class="field"><label for="fLow">Preço mín. (US$)</label><input id="fLow" type="number" min="0" step="1" inputmode="decimal" placeholder="0"></div>
          <div class="field"><label for="fUp">Preço máx. (US$)</label><input id="fUp" type="number" min="0" step="1" inputmode="decimal" placeholder="Sem limite"></div>
          <div class="actions">
            <button class="btn btn-primary" type="submit">${icon('filter')} Aplicar</button>
            <button class="btn" type="button" id="fReset">Limpar</button>
          </div>
        </form>
        <p class="note" id="genreNote" hidden>Filtro de gênero: os resultados são refinados conforme os dados de cada jogo carregam.</p>
        <div class="grid" id="grid" aria-live="polite" aria-busy="true"></div>
        <div class="more-wrap"><button class="btn" type="button" id="moreBtn" hidden>Carregar mais</button></div>
      </section>`;

    const $grid = $('#grid'), $more = $('#moreBtn'), $hero = $('#heroGrid');
    const $store = $('#fStore');
    Object.values(state.stores).filter((s) => s.active).sort((a, b) => a.name.localeCompare(b.name))
      .forEach((s) => { const o = document.createElement('option'); o.value = s.id; o.textContent = s.name; $store.appendChild(o); });

    const fill = () => {
      $('#fSort').value = filters.sort; $store.value = filters.store; $('#fGenre').value = filters.genre;
      $('#fDisc').value = String(filters.minDisc); $('#fLow').value = filters.lower; $('#fUp').value = filters.upper;
      $('#genreNote').hidden = !filters.genre;
    };
    fill();

    let page = 0, end = false, busy = false;

    // Destaques: top 3 por DealRating
    (async () => {
      try {
        const list = await csFetch('/deals', { sortBy: 'DealRating', pageSize: 3, onSale: 1, upperPrice: 1000 });
        if (token !== navToken) return;
        $hero.innerHTML = list.slice(0, 3).map((d, i) => heroCard(d, i + 1)).join('');
        $hero.setAttribute('aria-busy', 'false');
      } catch (e) {
        if (token !== navToken) return;
        $hero.replaceChildren(errorBlock(friendlyError(e), () => renderHome()));
      }
    })();

    async function load(reset) {
      if (busy) return;
      busy = true;
      if (reset) { page = 0; end = false; $grid.innerHTML = skeletonCards(8); }
      $more.hidden = true;
      $grid.setAttribute('aria-busy', 'true');
      let added = 0, tries = 0, cleared = !reset;
      try {
        while (added < 8 && !end && tries < 4) {
          // upperPrice padrão da API é 50; usamos 1000 para não esconder jogos caros
          const list = await csFetch('/deals', {
            storeID: filters.store,
            lowerPrice: filters.lower,
            upperPrice: filters.upper !== '' ? filters.upper : 1000,
            sortBy: filters.sort,
            desc: filters.sort === 'Price' ? 0 : 1,
            pageNumber: page,
            pageSize: PAGE_SIZE,
            onSale: 1
          });
          if (token !== navToken) return;
          page++; tries++;
          if (!Array.isArray(list) || list.length < PAGE_SIZE) end = true;
          if (!cleared) { $grid.innerHTML = ''; cleared = true; }
          // desconto mínimo é aplicado no cliente (a API não possui esse filtro)
          const keep = (Array.isArray(list) ? list : []).filter((d) => +d.savings >= filters.minDisc);
          if (keep.length) {
            const tpl = document.createElement('template');
            tpl.innerHTML = keep.map(dealCard).join('');
            const cards = Array.from(tpl.content.children);
            $grid.appendChild(tpl.content);
            cards.forEach(observeCard);
            added += keep.length;
          }
        }
        if (!cleared) { $grid.innerHTML = ''; cleared = true; }
        if (!$grid.children.length) {
          $grid.innerHTML = stateBlock('empty', 'Nenhuma promoção encontrada', 'Ajuste os filtros ou tente outra ordenação.');
        }
        syncWishUI();
      } catch (e) {
        if (token !== navToken) return;
        if (!$grid.querySelector('.card')) $grid.replaceChildren(errorBlock(friendlyError(e), () => load(true)));
        else toast(friendlyError(e), 'error');
      } finally {
        busy = false;
        $grid.setAttribute('aria-busy', 'false');
        $more.hidden = end || !$grid.querySelector('.card');
      }
    }

    $('#filters').addEventListener('submit', (e) => {
      e.preventDefault();
      filters.sort = $('#fSort').value; filters.store = $store.value; filters.genre = $('#fGenre').value;
      filters.minDisc = +$('#fDisc').value || 0;
      filters.lower = $('#fLow').value.trim(); filters.upper = $('#fUp').value.trim();
      $('#genreNote').hidden = !filters.genre;
      load(true);
    });
    $('#fReset').addEventListener('click', () => {
      Object.assign(filters, { sort: 'DealRating', lower: '', upper: '', store: '', minDisc: 0, genre: '' });
      fill(); load(true);
    });
    $more.addEventListener('click', () => load(false));
    load(true);
  }

  /* ---------- 7.2 Página de detalhes do jogo ---------- */
  async function renderGame(gameID) {
    const token = navToken;
    document.title = 'Carregando jogo - Economiza XP';
    app.innerHTML = `<div class="glass sk-card" style="margin-top:1rem" aria-hidden="true"><div class="skeleton sk-block"></div></div>
      <div class="g-layout"><div class="glass sk-card"><div class="skeleton sk-block"></div></div><div class="glass sk-card"><div class="skeleton sk-block"></div></div></div>`;

    let game;
    try {
      game = await csFetch('/games', { id: gameID });
      if (!game || !game.info) throw new Error('not-found');
    } catch (e) {
      if (token !== navToken) return;
      app.replaceChildren(e.message === 'not-found'
        ? htmlToEl(stateBlock('empty', 'Jogo não encontrado', 'Este jogo não está mais disponível na CheapShark.', '<a class="btn btn-primary" href="#/">Voltar às promoções</a>'))
        : errorBlock(friendlyError(e), () => renderGame(gameID)));
      return;
    }
    if (token !== navToken) return;

    const info = game.info;
    const gid = String(gameID);
    const deals = (game.deals || []).map((d) => ({ ...d, price: +d.price, retail: +d.retailPrice, savings: +d.savings }))
      .sort((a, b) => a.price - b.price);
    const best = deals[0] || null;
    const ever = game.cheapestPriceEver ? { price: +game.cheapestPriceEver.price, date: game.cheapestPriceEver.date } : null;
    // selo "Melhor preço já visto": preço atual igual (ou menor) ao mínimo histórico
    const isBestEver = !!(best && ever && best.price <= ever.price + 0.005);
    let appId = info.steamAppID && info.steamAppID !== '0' ? String(info.steamAppID) : '';
    const { main, sub } = splitTitle(info.title);

    state.known.set(gid, { title: info.title, thumb: info.thumb, steamAppID: appId, price: best ? best.price : NaN, retail: best ? best.retail : NaN });
    if (best) recordPrice(gid, best.price);
    document.title = `${info.title} - Economiza XP`;

    const coverSrc = appId ? steamCover(appId) : info.thumb;
    const coverFallback = appId ? steamHeader(appId) : info.thumb;

    app.innerHTML = `
    <article class="game" aria-labelledby="gTitle">
      <header class="g-hero glass" id="gHero">
        <div class="g-bg" id="gBg"></div>
        <div class="g-hero-inner">
          <img class="g-cover glass" id="gCover" src="${esc(coverSrc)}" data-fallback="${esc(coverFallback)}" alt="Capa de ${esc(info.title)}">
          <div class="g-head">
            ${sub ? `<p class="eyebrow">${esc(sub)}</p>` : ''}
            <h1 id="gTitle">${esc(main)}</h1>
            <div class="g-facts" id="gFacts"></div>
            <div class="chips" id="gGenres"></div>
            <div class="g-actions">
              <button class="btn" type="button" data-wish="${esc(gid)}" aria-pressed="${isWished(gid)}">${icon('heart', 'heart')}<span data-wish-label>${isWished(gid) ? 'Remover da wishlist' : 'Adicionar à wishlist'}</span></button>
              ${best ? `<a class="btn btn-primary" href="${esc(redirectUrl(best.dealID))}" target="_blank" rel="noopener noreferrer sponsored">${icon('external')} Ir à loja</a>` : ''}
              <button class="btn" type="button" id="shareBtn">${icon('share')} Compartilhar</button>
            </div>
          </div>
        </div>
      </header>

      <div class="g-layout">
        <div class="g-main">
          <section class="glass block" id="gStatus"><div class="inline-error">${icon('clock')}<span>Carregando detalhes do jogo...</span></div></section>
          <section class="glass block" id="gShots" hidden></section>
          <section class="glass block" id="gTrailer" hidden></section>
          <section class="glass block" id="gAbout" hidden></section>
          <details class="glass block" id="gTags" hidden></details>
        </div>
        <aside class="g-side" aria-label="Preços e informações">
          <section class="glass block" id="gPrice"></section>
          <section class="glass block" id="gStores"></section>
          <section class="glass block" id="gInfo" hidden></section>
          <section class="glass block" id="gHist"></section>
        </aside>
      </div>
    </article>`;

    // Cada bloco é montado de forma independente: se um falhar, os outros continuam.
    const safe = (fn) => { try { fn(); } catch (e) { /* bloco opcional: ignora */ } };

    // Fundo do herói (provisório até chegar a imagem da Steam)
    safe(() => { if (appId) $('#gBg').style.setProperty('--bg-img', `url("${steamHeader(appId)}")`); });

    // --- Bloco de preços ---
    safe(() => {
      const box = $('#gPrice');
      if (!best) {
        box.innerHTML = `<h2 class="block-title">${icon('tag')} Preço</h2><p class="muted">Nenhuma oferta disponível no momento.</p>`;
        return;
      }
      const save = Math.round(best.savings);
      box.innerHTML = `
        <h2 class="block-title">${icon('tag')} Melhor preço agora</h2>
        <div class="price-main">
          ${save > 0 ? `<span class="badge-disc">-${save}%</span>` : ''}
          <div class="price-box">${save > 0 ? `<span class="price-old">${fmtUSD(best.retail)}</span>` : ''}<span class="price-now">${fmtUSD(best.price)}</span></div>
        </div>
        ${isBestEver ? `<p class="best-ever">${icon('award')} Melhor preço já visto</p>` : ''}
        <dl class="kv">
          <div><dt>Loja com o menor preço</dt><dd>${esc(storeName(best.storeID))}</dd></div>
          ${ever ? `<div><dt>Mínimo histórico</dt><dd>${fmtUSD(ever.price)}${ever.date ? ' em ' + esc(fmtDateEpoch(ever.date)) : ''}</dd></div>` : ''}
          <div id="gBrPrice" hidden><dt>Na Steam Brasil</dt><dd></dd></div>
        </dl>
        <a class="btn btn-primary" style="width:100%;margin-top:0.9rem" href="${esc(redirectUrl(best.dealID))}" target="_blank" rel="noopener noreferrer sponsored">${icon('external')} Ir à loja</a>`;
    });

    // --- Comparativo entre lojas ---
    safe(() => {
      const box = $('#gStores');
      if (!deals.length) { box.hidden = true; return; }
      box.innerHTML = `<h2 class="block-title">${icon('store')} Comparar lojas</h2><ul class="store-list">` +
        deals.map((d, i) => {
          const logo = storeLogo(d.storeID);
          const sv = Math.round(d.savings);
          return `<li class="store-row ${i === 0 ? 'best' : ''}">
            ${logo ? `<img src="${esc(logo)}" alt="" loading="lazy">` : `<span class="store-logo-ph">${icon('store')}</span>`}
            <div><div class="store-name">${esc(storeName(d.storeID))}</div>
              <div class="store-sub">${sv > 0 ? `-${sv}% sobre ${fmtUSD(d.retail)}` : 'Sem desconto'}</div></div>
            <div class="store-go"><strong>${fmtUSD(d.price)}</strong>
              <a class="btn btn-sm ${i === 0 ? 'btn-primary' : ''}" href="${esc(redirectUrl(d.dealID))}" target="_blank" rel="noopener noreferrer sponsored" aria-label="Ir à loja ${esc(storeName(d.storeID))}">${icon('external')}</a></div>
          </li>`;
        }).join('') + '</ul>';
    });

    // --- Histórico local de preços ---
    safe(() => {
      const pts = getHistory(gid);
      const box = $('#gHist');
      box.innerHTML = `<h2 class="block-title">${icon('trending-down')} Seu histórico de preços</h2>` +
        (pts.length >= 2 ? sparkline(pts) : '') +
        `<p class="muted small">${pts.length >= 2
          ? `Menor preço observado em ${pts.length} dias em que você visitou este jogo.`
          : 'Este histórico é montado a cada visita sua ao jogo neste navegador. Volte outro dia para ver a evolução.'}
        ${ever ? ` Mínimo histórico geral: ${fmtUSD(ever.price)}.` : ''}</p>`;
    });

    // --- Compartilhar (Web Share API com fallback de copiar o link) ---
    $('#shareBtn').addEventListener('click', async () => {
      const data = { title: info.title, text: `Olha essa oferta de ${info.title} no Economiza XP`, url: location.href };
      try {
        if (navigator.share) { await navigator.share(data); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      try {
        await navigator.clipboard.writeText(location.href);
        toast('Link copiado para a área de transferência.');
      } catch (e) { toast('Copie o link na barra de endereços: ' + location.href, 'error'); }
    });

    // --- Metadados enriquecidos (Steam) ---
    const status = $('#gStatus');
    async function loadMeta() {
      status.hidden = false;
      status.innerHTML = `<div class="inline-error">${icon('clock')}<span>Carregando detalhes do jogo...</span></div>`;
      if (!appId) appId = await resolveSteamAppId(gid, info);
      if (token !== navToken) return;
      const d = appId ? await getSteamData(appId) : null;
      if (token !== navToken) return;
      if (!d) {
        status.innerHTML = `<div class="inline-error">${icon('info')}<span>Informações adicionais (descrição, imagens e avaliações) indisponíveis no momento.</span>
          <button class="btn btn-sm" type="button" id="metaRetry">${icon('refresh')} Tentar de novo</button></div>`;
        $('#metaRetry').addEventListener('click', () => { if (appId) delete metaCache[appId]; loadMeta(); });
        return;
      }
      status.hidden = true;

      // Imagem de fundo do herói e capa
      safe(() => {
        const bg = d.background || (d.shots && d.shots[0]) || '';
        if (bg) $('#gBg').style.setProperty('--bg-img', `url("${bg.replace(/"/g, '%22')}")`);
        if (!$('#gCover').dataset.fellback) { $('#gCover').src = steamCover(appId); }
      });

      // Plataformas, Metacritic, idade
      safe(() => {
        const facts = $('#gFacts');
        let h = `<span class="plats" id="gPlats">${platformsHtml(d.platforms)}</span>`;
        if (d.metacritic) h += `<span class="pill ${metaClass(d.metacritic.score)}" title="Metacritic">Metacritic ${esc(d.metacritic.score)}</span>`;
        if (d.age) h += `<span class="chip">${esc(d.age)}</span>`;
        h += '<span id="gRating"></span>';
        facts.innerHTML = h;
      });

      // Gêneros clicáveis (filtram a listagem da home)
      safe(() => {
        $('#gGenres').innerHTML = d.genres.map((g) => `<button class="chip" type="button" data-genre="${esc(g.id)}">${esc(g.name)}</button>`).join('');
      });

      // Preço na Steam Brasil
      safe(() => {
        if (d.brPrice && d.brPrice.final) {
          const row = $('#gBrPrice');
          if (row) { row.hidden = false; $('dd', row).textContent = d.brPrice.final; }
        }
      });

      // Descrição completa (texto puro, sem HTML)
      safe(() => {
        if (!d.desc) return;
        const box = $('#gAbout'); box.hidden = false;
        box.innerHTML = `<h2 class="block-title">${icon('info')} Sobre o jogo</h2><div class="desc clamp" id="descText"></div>
          <button class="link-btn" type="button" id="descToggle" aria-expanded="false">Ler mais ${icon('chevron-down')}</button>`;
        $('#descText').textContent = d.desc;
        $('#descToggle').addEventListener('click', (e) => {
          const t = $('#descText'); const open = t.classList.toggle('clamp') === false;
          e.currentTarget.setAttribute('aria-expanded', open);
          e.currentTarget.innerHTML = (open ? 'Ler menos ' : 'Ler mais ') + icon(open ? 'chevron-down' : 'chevron-down');
        });
      });

      // Screenshots em carrossel
      safe(() => {
        if (!d.shots.length) return;
        const box = $('#gShots'); box.hidden = false;
        box.innerHTML = `<h2 class="block-title">${icon('image')} Capturas de tela</h2>`;
        box.appendChild(buildCarousel(d.shots, info.title));
      });

      // Trailer (carregado apenas ao clicar, sem autoplay)
      safe(() => {
        const mv = d.movies[0];
        if (!mv) return;
        const box = $('#gTrailer'); box.hidden = false;
        box.innerHTML = `<h2 class="block-title">${icon('play')} Trailer</h2>
          <div class="trailer"><button class="trailer-btn" type="button" aria-label="Carregar trailer: ${esc(mv.name || info.title)}">
            <img src="${esc(mv.thumb || '')}" alt=""><span class="play">${icon('play')}</span></button></div>`;
        $('.trailer-btn', box).addEventListener('click', () => {
          const wrap = $('.trailer', box);
          const v = document.createElement('video');
          v.controls = true; v.preload = 'metadata'; v.playsInline = true;
          if (mv.thumb) v.poster = mv.thumb;
          if (mv.mp4) { const s = document.createElement('source'); s.src = mv.mp4; s.type = 'video/mp4'; v.appendChild(s); }
          if (mv.webm) { const s = document.createElement('source'); s.src = mv.webm; s.type = 'video/webm'; v.appendChild(s); }
          wrap.replaceChildren(v);
          v.focus();
        });
      });

      // Informações (desenvolvedora, publicadora, lançamento...)
      safe(() => {
        const rows = [];
        if (d.developers.length) rows.push(['Desenvolvedora', d.developers.join(', ')]);
        if (d.publishers.length) rows.push(['Publicadora', d.publishers.join(', ')]);
        if (d.release) rows.push(['Lançamento', d.release]);
        if (d.age) rows.push(['Classificação', d.age.replace(/^[^:]+:\s*/, '')]);
        if (!rows.length && !d.website) return;
        const box = $('#gInfo'); box.hidden = false;
        box.innerHTML = `<h2 class="block-title">${icon('info')} Informações</h2><dl class="kv" style="margin-top:0">` +
          rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('') + '</dl>' +
          (/^https?:\/\//i.test(d.website) ? `<a class="btn btn-sm" style="margin-top:0.8rem" href="${esc(d.website)}" target="_blank" rel="noopener noreferrer">${icon('external')} Site oficial</a>` : '');
      });

      // Tags (categorias) colapsáveis
      safe(() => {
        if (!d.tags.length) return;
        const box = $('#gTags'); box.hidden = false;
        box.innerHTML = `<summary>${icon('tag')} Tags e recursos</summary><div class="chips">${d.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>`;
      });

      // Avaliação da comunidade (estrelas) e Steam Deck: carregam depois, sem bloquear
      getSteamReviews(appId).then((r) => {
        if (token !== navToken || !r) return;
        const el = $('#gRating'); if (!el) return;
        el.innerHTML = `${starsHtml(r.pct)} <span class="rating-txt">${r.pct}% positivas${r.desc ? ' - ' + esc(r.desc) : ''} (${r.total.toLocaleString('pt-BR')} avaliações)</span>`;
      });
      if (d.platforms && d.platforms.linux !== undefined) {
        getDeck(appId).then((c) => {
          if (token !== navToken || c < 2) return;
          const p = $('#gPlats'); if (!p) return;
          const label = c === 3 ? 'Steam Deck: verificado' : 'Steam Deck: jogável';
          p.insertAdjacentHTML('beforeend', `<span class="plat" title="${label}" role="img" aria-label="${label}">${icon('gamepad')}</span>`);
        });
      }
    }
    loadMeta();
    syncWishUI();
  }

  // Carrossel de screenshots leve: setas, miniaturas e teclado
  function buildCarousel(shots, title) {
    const root = document.createElement('div');
    root.className = 'carousel';
    root.tabIndex = 0;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'carrossel');
    root.setAttribute('aria-label', 'Capturas de tela de ' + title);
    root.innerHTML = `
      <div class="car-stage">
        <img alt="" loading="lazy">
        <button class="car-btn prev" type="button" aria-label="Imagem anterior">${icon('chevron-left')}</button>
        <button class="car-btn next" type="button" aria-label="Próxima imagem">${icon('chevron-right')}</button>
        <span class="car-count" aria-live="polite"></span>
      </div>
      <div class="car-thumbs">${shots.map((s, i) => `<button type="button" aria-label="Ver imagem ${i + 1}"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join('')}</div>`;
    let i = 0;
    const img = $('.car-stage img', root), count = $('.car-count', root), thumbs = $$('.car-thumbs button', root);
    function show(n) {
      i = (n + shots.length) % shots.length;
      img.src = shots[i];
      img.alt = `Captura de tela ${i + 1} de ${shots.length}`;
      count.textContent = `${i + 1} / ${shots.length}`;
      thumbs.forEach((t, k) => t.setAttribute('aria-current', k === i ? 'true' : 'false'));
      const th = thumbs[i]; if (th && th.scrollIntoView) th.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    $('.prev', root).addEventListener('click', () => show(i - 1));
    $('.next', root).addEventListener('click', () => show(i + 1));
    thumbs.forEach((t, k) => t.addEventListener('click', () => show(k)));
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1); }
    });
    show(0);
    return root;
  }

  function htmlToEl(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  /* ---------- 7.3 Wishlist ---------- */
  async function renderWishlist() {
    const token = navToken;
    document.title = 'Lista de desejos - Economiza XP';
    const emptyHtml = stateBlock('empty-heart', 'Sua lista de desejos está vazia',
      'Toque no coração de um jogo para acompanhá-lo aqui e ver como o preço varia desde que você o salvou.',
      '<a class="btn btn-primary" href="#/">Ver promoções</a>');
    if (!state.wish.length) {
      app.innerHTML = `<h1 class="page-title">Lista de desejos</h1>${emptyHtml}`;
      return;
    }
    app.innerHTML = `<h1 class="page-title">Lista de desejos</h1><p class="lead">Salva apenas neste navegador.</p>
      <div class="wl-list" aria-busy="true">${Array.from({ length: Math.min(4, state.wish.length) }, () => '<div class="glass wl-row"><div class="skeleton sk-block" style="height:6rem"></div></div>').join('')}</div>`;

    const data = {};
    try {
      // a CheapShark aceita até 25 ids por chamada
      for (let i = 0; i < state.wish.length; i += 25) {
        const chunk = state.wish.slice(i, i + 25);
        const r = await csFetch('/games', { ids: chunk.join(',') });
        if (r && typeof r === 'object') Object.assign(data, r);
        if (token !== navToken) return;
      }
    } catch (e) {
      if (token !== navToken) return;
      app.replaceChildren(htmlToEl(`<div><h1 class="page-title">Lista de desejos</h1></div>`));
      app.appendChild(errorBlock(friendlyError(e), () => renderWishlist()));
      return;
    }

    const rows = state.wish.map((id) => {
      const g = data[id];
      const snap = state.snaps[id] || {};
      const deals = g ? (g.deals || []).map((d) => ({ ...d, price: +d.price, retail: +d.retailPrice })).sort((a, b) => a.price - b.price) : [];
      const best = deals[0];
      const title = g && g.info ? g.info.title : (snap.title || 'Jogo ' + id);
      const appId = g && g.info && g.info.steamAppID && g.info.steamAppID !== '0' ? g.info.steamAppID : (snap.steamAppID || '');
      const thumb = g && g.info ? g.info.thumb : snap.thumb;
      if (best) recordPrice(id, best.price);
      let variation = '<span class="var-same">Sem dados</span>';
      if (best && isFinite(snap.price) && snap.price !== null) {
        const diff = best.price - snap.price;
        const pct = snap.price ? (diff / snap.price) * 100 : 0;
        if (Math.abs(diff) < 0.005) variation = '<span class="var-same">Sem variação</span>';
        else if (diff < 0) variation = `<span class="var-down">${icon('trending-down')} ${fmtUSD(diff)} (${pct.toFixed(0)}%)</span>`;
        else variation = `<span class="var-up">${icon('trending-up')} +${fmtUSD(diff)} (+${pct.toFixed(0)}%)</span>`;
      }
      return `<article class="glass wl-row" data-id="${esc(id)}">
        <a href="#/game/${esc(id)}" tabindex="-1" aria-hidden="true"><img loading="lazy" src="${esc(appId ? steamHeader(appId) : thumb)}" data-fallback="${esc(thumb || '')}" alt=""></a>
        <div>
          <a class="wl-title" href="#/game/${esc(id)}">${esc(title)}</a>
          <div class="wl-prices">
            <span><small>Preço atual</small>${best ? `<strong>${fmtUSD(best.price)}</strong> <span class="muted">(${esc(storeName(best.storeID))})</span>` : '<span class="muted">Indisponível</span>'}</span>
            <span><small>Quando salvou</small>${isFinite(snap.price) && snap.price !== null ? fmtUSD(snap.price) : '-'}</span>
            <span><small>Variação</small>${variation}</span>
          </div>
        </div>
        <div class="wl-actions">
          ${best ? `<a class="btn btn-primary btn-sm" href="${esc(redirectUrl(best.dealID))}" target="_blank" rel="noopener noreferrer sponsored">${icon('external')} Ir à loja</a>` : ''}
          <button class="btn btn-sm" type="button" data-remove="${esc(id)}" aria-label="Remover ${esc(title)} da lista">${icon('trash')} Remover</button>
        </div>
      </article>`;
    }).join('');

    app.innerHTML = `<h1 class="page-title">Lista de desejos</h1><p class="lead">Salva apenas neste navegador. A variação compara o preço atual com o preço do dia em que você salvou o jogo.</p>
      <div class="wl-list" id="wlList">${rows}</div>`;
  }

  /* ---------- 7.4 Resultados de busca ---------- */
  async function renderSearch(term) {
    const token = navToken;
    document.title = `Busca: ${term} - Economiza XP`;
    app.innerHTML = `<h1 class="page-title">Resultados para "${esc(term)}"</h1><div class="grid" id="grid" aria-busy="true">${skeletonCards(8)}</div>`;
    const $grid = $('#grid');
    try {
      const list = await csFetch('/games', { title: term, limit: 30 });
      if (token !== navToken) return;
      if (!list.length) {
        $grid.outerHTML = stateBlock('empty', 'Nenhum jogo encontrado', `Não encontramos resultados para "${term}". Tente outro nome.`);
        return;
      }
      $grid.innerHTML = list.map((g) => {
        const gid = String(g.gameID);
        const appId = g.steamAppID && g.steamAppID !== '0' ? String(g.steamAppID) : '';
        state.known.set(gid, { title: g.external, thumb: g.thumb, steamAppID: appId, price: +g.cheapest, retail: +g.cheapest });
        return `<article class="card glass" data-game="${esc(gid)}" data-app="${esc(appId)}" data-nofilter="1">
          <a class="card-img" href="#/game/${esc(gid)}" tabindex="-1" aria-hidden="true"><img loading="lazy" src="${esc(appId ? steamHeader(appId) : g.thumb)}" data-fallback="${esc(g.thumb)}" alt=""></a>
          <div class="card-body">
            <h3 class="card-title"><a href="#/game/${esc(gid)}">${esc(g.external)}</a></h3>
            <div class="chips card-genres"></div><p class="card-desc"></p>
            <div class="card-foot"><div class="price-box"><span class="muted small">A partir de</span><span class="price-now">${fmtUSD(+g.cheapest)}</span></div>${wishBtn(gid)}</div>
          </div></article>`;
      }).join('');
      $grid.setAttribute('aria-busy', 'false');
      $$('.card', $grid).forEach(observeCard);
      syncWishUI();
    } catch (e) {
      if (token !== navToken) return;
      $grid.replaceChildren(errorBlock(friendlyError(e), () => renderSearch(term)));
    }
  }

  /* ---------- 7.5 Roteador ---------- */
  function route() {
    navToken++;
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, query] = raw.split('?');
    const params = new URLSearchParams(query || '');
    const seg = path.split('/').filter(Boolean);
    closeSuggest();
    window.scrollTo(0, 0);
    if (seg[0] === 'game' && seg[1]) { currentRoute = 'game'; renderGame(decodeURIComponent(seg[1])); }
    else if (seg[0] === 'wishlist') { currentRoute = 'wishlist'; renderWishlist(); }
    else if (seg[0] === 'busca' && seg[1]) { currentRoute = 'search'; renderSearch(decodeURIComponent(seg[1])); }
    else { currentRoute = 'home'; renderHome(params); }
    $$('[data-route]').forEach((a) => {
      const on = a.dataset.route === currentRoute;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    app.focus({ preventScroll: true });
    syncWishUI();
  }

  // Atalho: clicar em um gênero aplica o filtro na home
  function goGenre(id) {
    filters.genre = String(id);
    if (currentRoute === 'home') { navToken++; renderHome(); }
    else location.hash = '#/';
  }

  /* ======================================================================
     8. BUSCA COM DEBOUNCE E LISTA DE SUGESTÕES (ARIA combobox)
     ====================================================================== */
  const qInput = $('#q'), sug = $('#suggest'), searchForm = $('#searchForm');
  let sugItems = [], sugIdx = -1, sugToken = 0;
  const searchCache = new Map();

  function closeSuggest() {
    sug.hidden = true; sug.innerHTML = ''; sugItems = []; sugIdx = -1;
    qInput.setAttribute('aria-expanded', 'false');
    qInput.removeAttribute('aria-activedescendant');
  }
  function openSuggest() { sug.hidden = false; qInput.setAttribute('aria-expanded', 'true'); }
  function setSugMsg(msg) {
    sug.innerHTML = `<li class="sg-msg" role="presentation">${esc(msg)}</li>`; openSuggest();
  }
  function setSugActive(i) {
    sugIdx = i;
    $$('li[role="option"]', sug).forEach((li, k) => li.setAttribute('aria-selected', k === i ? 'true' : 'false'));
    if (i >= 0) qInput.setAttribute('aria-activedescendant', 'sg-' + i); else qInput.removeAttribute('aria-activedescendant');
  }
  function renderSuggest(list) {
    sugItems = list;
    if (!list.length) { setSugMsg('Nenhum jogo encontrado.'); return; }
    sug.innerHTML = list.map((g, i) => {
      const appId = g.steamAppID && g.steamAppID !== '0' ? g.steamAppID : '';
      return `<li role="option" id="sg-${i}" aria-selected="false" data-id="${esc(g.gameID)}">
        <img src="${esc(appId ? steamHeader(appId) : g.thumb)}" data-fallback="${esc(g.thumb)}" alt="" loading="lazy">
        <span class="sg-title">${esc(g.external)}</span><span class="sg-price">${fmtUSD(+g.cheapest)}</span></li>`;
    }).join('');
    openSuggest(); setSugActive(-1);
  }

  // Debounce de 500 ms: só consulta a API quando o usuário para de digitar
  const runSearch = debounce(async (term) => {
    const my = ++sugToken;
    try {
      let list = searchCache.get(term);
      if (!list) {
        list = await csFetch('/games', { title: term, limit: 8 });
        searchCache.set(term, list);
      }
      if (my !== sugToken) return;           // descarta resposta antiga
      renderSuggest(list);
    } catch (e) {
      if (my !== sugToken) return;
      setSugMsg(e && e.code === 429 ? friendlyError(e) : 'Não foi possível buscar agora. Tente novamente.');
    }
  }, 500);

  qInput.addEventListener('input', () => {
    const t = qInput.value.trim();
    sugToken++;
    if (t.length < 2) { closeSuggest(); return; }
    setSugMsg('Buscando...');
    runSearch(t);
  });
  qInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeSuggest(); return; }
    if (!sugItems.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setSugActive((sugIdx + 1) % sugItems.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSugActive((sugIdx - 1 + sugItems.length) % sugItems.length); }
  });
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = qInput.value.trim();
    if (sugIdx >= 0 && sugItems[sugIdx]) {
      const id = sugItems[sugIdx].gameID; closeSuggest(); location.hash = '#/game/' + encodeURIComponent(id);
    } else if (t.length >= 2) {
      closeSuggest(); location.hash = '#/busca/' + encodeURIComponent(t);
    }
  });
  sug.addEventListener('mousedown', (e) => {
    const li = e.target.closest('li[data-id]');
    if (!li) return;
    e.preventDefault();
    closeSuggest(); location.hash = '#/game/' + encodeURIComponent(li.dataset.id);
  });
  document.addEventListener('click', (e) => { if (!searchForm.contains(e.target)) closeSuggest(); });

  /* ======================================================================
     9. PERFIL (modal): nome, avatar, estatísticas, exportar/importar
     ====================================================================== */
  function openProfile() {
    const prevFocus = document.activeElement;
    let draftAvatar = state.profile.avatar || '';
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `
      <div class="modal glass" role="dialog" aria-modal="true" aria-labelledby="pTitle">
        <div class="modal-head"><h2 id="pTitle">Seu perfil</h2>
          <button class="icon-btn" type="button" id="pClose" aria-label="Fechar">${icon('x')}</button></div>

        <div class="p-top">
          <div class="p-avatar" id="pAvatar" aria-hidden="true"></div>
          <div class="field"><label for="pName">Nome</label><input id="pName" type="text" maxlength="30" placeholder="Como devemos te chamar?" autocomplete="nickname"></div>
        </div>

        <div class="tabs" role="tablist" aria-label="Escolher avatar">
          <button class="tab" role="tab" id="t-up" aria-controls="tp-up" aria-selected="true" type="button">Enviar imagem</button>
          <button class="tab" role="tab" id="t-url" aria-controls="tp-url" aria-selected="false" type="button" tabindex="-1">Link</button>
          <button class="tab" role="tab" id="t-lib" aria-controls="tp-lib" aria-selected="false" type="button" tabindex="-1">Biblioteca de anime</button>
        </div>
        <div class="tabpanel" role="tabpanel" id="tp-up" aria-labelledby="t-up">
          <div class="field"><label for="pFile">Imagem do seu computador</label><input id="pFile" type="file" accept="image/*"></div>
          <p class="muted small" style="margin-top:0.4rem">A imagem é reduzida e fica salva só neste navegador.</p>
        </div>
        <div class="tabpanel" role="tabpanel" id="tp-url" aria-labelledby="t-url" hidden>
          <div class="row"><div class="field"><label for="pUrl">Endereço da imagem (https://...)</label><input id="pUrl" type="url" placeholder="https://exemplo.com/avatar.png"></div>
            <button class="btn" type="button" id="pUrlBtn">Usar link</button></div>
        </div>
        <div class="tabpanel" role="tabpanel" id="tp-lib" aria-labelledby="t-lib" hidden>
          <div class="row"><div class="field"><label for="pSrc">Categoria</label>
            <select id="pSrc"><option value="neko">Neko (nekos.best)</option><option value="waifu">Waifu (nekos.best)</option>
              <option value="husbando">Husbando (nekos.best)</option><option value="kitsune">Kitsune (nekos.best)</option>
              <option value="waifuim">Waifu.im</option></select></div>
            <button class="btn" type="button" id="pLoad">Carregar imagens</button></div>
          <div class="avatar-grid" id="pGrid" role="group" aria-label="Avatares disponíveis"></div>
          <div id="pLibMsg" class="muted small"></div>
          <button class="btn btn-sm" type="button" id="pMore" hidden>${icon('plus')} Carregar mais</button>
        </div>

        <h3>Suas estatísticas</h3>
        <div class="stats" id="pStats"></div>

        <h3>Backup</h3>
        <div class="row">
          <button class="btn btn-sm" type="button" id="pExport">${icon('download')} Exportar JSON</button>
          <label class="btn btn-sm" for="pImport" style="cursor:pointer">${icon('upload')} Importar JSON</label>
          <input id="pImport" type="file" accept="application/json,.json" class="sr-only">
        </div>

        <div class="modal-foot">
          <p class="muted small">Perfil e wishlist ficam apenas neste navegador.</p>
          <div class="row" style="gap:0.5rem"><button class="btn" type="button" id="pCancel">Cancelar</button>
            <button class="btn btn-primary" type="button" id="pSave">Salvar</button></div>
        </div>
      </div>`;
    $('#modalRoot').appendChild(back);
    document.body.style.overflow = 'hidden';

    const modal = $('.modal', back);
    const nameIn = $('#pName', back);
    nameIn.value = state.profile.name || '';

    function drawAvatar() {
      const box = $('#pAvatar', back);
      if (draftAvatar) {
        box.innerHTML = `<img src="${esc(draftAvatar)}" alt="" referrerpolicy="no-referrer">`;
        $('img', box).addEventListener('error', () => { box.innerHTML = icon('user', 'lg'); toast('Não foi possível carregar essa imagem.', 'error'); draftAvatar = ''; });
      } else {
        const n = nameIn.value.trim();
        box.innerHTML = n ? esc(n.charAt(0).toUpperCase()) : icon('user', 'lg');
      }
    }
    nameIn.addEventListener('input', () => { if (!draftAvatar) drawAvatar(); });
    drawAvatar();

    function drawStats() {
      const snaps = Object.values(state.snaps);
      const eco = snaps.reduce((s, x) => s + (isFinite(x.retail) && isFinite(x.price) && x.retail !== null && x.price !== null ? Math.max(0, x.retail - x.price) : 0), 0);
      const used = (lsGet(LS.themes, []) || []).map((id) => (THEMES.find((t) => t.id === id) || {}).name).filter(Boolean);
      $('#pStats', back).innerHTML = `
        <div class="stat"><b>${state.wish.length}</b><span>Jogos na wishlist</span></div>
        <div class="stat"><b>${fmtUSD(eco)}</b><span>Economia estimada na wishlist</span></div>
        <div class="stat"><b>${used.length}</b><span>Temas usados: ${esc(used.join(', ') || '-')}</span></div>`;
    }
    drawStats();

    // Abas (setas do teclado alternam entre elas)
    const tabs = $$('[role="tab"]', back);
    function selectTab(t) {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        $('#' + x.getAttribute('aria-controls'), back).hidden = !on;
      });
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => selectTab(t));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
          selectTab(n); n.focus();
        }
      });
    });

    // Avatar 1: upload local, reduzido a 256x256 num canvas para economizar espaço
    $('#pFile', back).addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (!/^image\//.test(f.type) || f.size > 8 * 1024 * 1024) { toast('Escolha uma imagem de até 8 MB.', 'error'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const im = new Image();
        im.onload = () => {
          const s = Math.min(im.width, im.height), c = document.createElement('canvas');
          c.width = c.height = 256;
          c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256);
          draftAvatar = c.toDataURL('image/jpeg', 0.85); drawAvatar();
        };
        im.onerror = () => toast('Não foi possível ler essa imagem.', 'error');
        im.src = reader.result;
      };
      reader.onerror = () => toast('Falha ao ler o arquivo.', 'error');
      reader.readAsDataURL(f);
    });

    // Avatar 2: endereço manual
    $('#pUrlBtn', back).addEventListener('click', () => {
      const u = $('#pUrl', back).value.trim();
      if (!/^https?:\/\//i.test(u)) { toast('Informe um endereço que comece com http:// ou https://', 'error'); return; }
      draftAvatar = u; drawAvatar();
    });

    // Avatar 3: biblioteca de anime (APIs públicas, somente conteúdo seguro)
    const seen = new Set();
    async function fetchAnime(src) {
      if (src === 'waifuim') {
        // is_nsfw=false garante apenas imagens seguras
        const r = await fetch('https://api.waifu.im/search?is_nsfw=false&many=true&included_tags=waifu');
        if (!r.ok) throw new Error('waifu.im');
        const j = await r.json();
        return (j.images || []).filter((i) => !i.is_nsfw).map((i) => i.url);
      }
      // nekos.best: API 100% segura para trabalho, até 20 imagens por chamada
      const r = await fetch(`https://nekos.best/api/v2/${encodeURIComponent(src)}?amount=20`);
      if (!r.ok) throw new Error('nekos.best');
      const j = await r.json();
      return (j.results || []).map((i) => i.url);
    }
    async function loadAnime(reset) {
      const grid = $('#pGrid', back), msg = $('#pLibMsg', back), more = $('#pMore', back);
      if (reset) { grid.innerHTML = ''; seen.clear(); }
      msg.textContent = 'Carregando...'; more.hidden = true;
      try {
        const urls = (await fetchAnime($('#pSrc', back).value)).filter((u) => !seen.has(u));
        urls.forEach((u) => {
          seen.add(u);
          const b = document.createElement('button');
          b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Escolher este avatar');
          b.innerHTML = `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
          b.addEventListener('click', () => {
            $$('button', grid).forEach((x) => x.setAttribute('aria-pressed', 'false'));
            b.setAttribute('aria-pressed', 'true'); draftAvatar = u; drawAvatar();
          });
          grid.appendChild(b);
        });
        msg.textContent = urls.length ? '' : 'Nenhuma imagem nova. Tente carregar mais.';
        more.hidden = false;
      } catch (e) {
        msg.textContent = 'Não foi possível carregar a biblioteca agora. Tente outra categoria ou use um link.';
      }
    }
    $('#pLoad', back).addEventListener('click', () => loadAnime(true));
    $('#pMore', back).addEventListener('click', () => loadAnime(false));
    $('#pSrc', back).addEventListener('change', () => loadAnime(true));

    // Exportar o perfil e a wishlist em JSON
    $('#pExport', back).addEventListener('click', () => {
      const payload = {
        app: 'economiza-xp', version: 1, exportedAt: new Date().toISOString(),
        profile: { name: nameIn.value.trim(), avatar: draftAvatar },
        wishlist: state.wish, snapshots: state.snaps, themesUsed: lsGet(LS.themes, []),
        theme: document.documentElement.getAttribute('data-theme')
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'economiza-xp-backup.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });

    // Importar um backup (valida a estrutura antes de aplicar)
    $('#pImport', back).addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const j = JSON.parse(r.result);
          if (!j || j.app !== 'economiza-xp' || !Array.isArray(j.wishlist)) throw new Error('formato');
          state.wish = j.wishlist.map(String).filter((x) => /^\d+$/.test(x));
          const snaps = {};
          Object.keys(j.snapshots || {}).forEach((k) => {
            if (!/^\d+$/.test(k)) return;
            const s = j.snapshots[k] || {};
            snaps[k] = { title: String(s.title || ''), thumb: String(s.thumb || ''), steamAppID: String(s.steamAppID || ''), price: isFinite(s.price) ? +s.price : null, retail: isFinite(s.retail) ? +s.retail : null, savedAt: +s.savedAt || Date.now() };
          });
          state.snaps = snaps;
          const p = j.profile || {};
          state.profile = { name: String(p.name || '').slice(0, 30), avatar: typeof p.avatar === 'string' ? p.avatar : '' };
          if (Array.isArray(j.themesUsed)) lsSet(LS.themes, j.themesUsed.filter((x) => THEMES.some((t) => t.id === x)));
          if (THEMES.some((t) => t.id === j.theme)) setTheme(j.theme);
          persistWish(); lsSet(LS.profile, state.profile);
          renderAvatar(); syncWishUI();
          nameIn.value = state.profile.name; draftAvatar = state.profile.avatar; drawAvatar(); drawStats();
          toast('Backup importado com sucesso.');
          if (currentRoute === 'wishlist') renderWishlist();
        } catch (err) { toast('Arquivo inválido. Use um backup exportado pelo Economiza XP.', 'error'); }
      };
      r.onerror = () => toast('Falha ao ler o arquivo.', 'error');
      r.readAsText(f);
      e.target.value = '';
    });

    function close() {
      document.removeEventListener('keydown', onKey);
      back.remove(); document.body.style.overflow = '';
      if (prevFocus && prevFocus.focus) prevFocus.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {   // mantém o foco dentro do modal
        const f = $$('button:not([disabled]), input:not([disabled]), select, [href], [tabindex]:not([tabindex="-1"])', modal).filter((x) => !x.hidden && x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
    $('#pClose', back).addEventListener('click', close);
    $('#pCancel', back).addEventListener('click', close);
    $('#pSave', back).addEventListener('click', () => {
      state.profile = { name: nameIn.value.trim(), avatar: draftAvatar };
      if (!lsSet(LS.profile, state.profile)) toast('Não foi possível salvar: o armazenamento do navegador está cheio.', 'error');
      else toast('Perfil salvo.');
      renderAvatar(); close();
    });
    nameIn.focus();
  }

  /* ======================================================================
     10. EVENTOS GLOBAIS E INICIALIZAÇÃO
     ====================================================================== */
  document.addEventListener('click', (e) => {
    const wish = e.target.closest('[data-wish]');
    if (wish) { e.preventDefault(); toggleWish(wish.dataset.wish); return; }

    const genre = e.target.closest('[data-genre]');
    if (genre) { e.preventDefault(); goGenre(genre.dataset.genre); return; }

    const rm = e.target.closest('[data-remove]');
    if (rm) {
      const id = rm.dataset.remove;
      toggleWish(id);
      const row = rm.closest('.wl-row');
      if (row) row.remove();
      if (!state.wish.length) renderWishlist();
    }
  });

  $('#themeBtn').addEventListener('click', cycleTheme);
  $('#profileBtn').addEventListener('click', openProfile);
  window.addEventListener('hashchange', route);

  (async function init() {
    const saved = lsGet(LS.theme, 'oled');
    setTheme(THEMES.some((t) => t.id === saved) ? saved : 'oled');
    renderAvatar();
    syncWishUI();
    await loadStores();      // nomes e logos das lojas antes de desenhar a home
    route();
  })();
})();
