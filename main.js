/* =========================================================
   FLOW MOVIES & ANIME — main.js
   Streaming, Anime, TV Ao Vivo (Pluto + IPTV-org + M3U),
   Dock 4 Abas, TV D-Pad, Natal & Modo Infantil
========================================================= */

const TRAKT_ID = '-KuK7V0AKxGKrQga25LIor3r52njL40Voi5remeeFsI';
const TRAKT = 'https://api.trakt.tv';
const CINE = 'https://v3-cinemeta.strem.io';
const ANILIST = 'https://graphql.anilist.co';
const JIKAN = 'https://api.jikan.moe/v4';
const PH = 'https://placehold.co/300x450/08080a/888?text=Sem+Capa';
const PH_WIDE = 'https://placehold.co/480x300/08080a/888?text=Flow+Movies';
const APP_VERSION = '2.7.0';

const TV_SOURCES = {
  plutoBr: 'https://raw.githubusercontent.com/BuddyChewChew/pluto/refs/heads/main/pluto_br.m3u',
  iptvBr: 'https://iptv-org.github.io/iptv/countries/br.m3u',
  iptvKids: 'https://iptv-org.github.io/iptv/categories/kids.m3u',
  iptvAnim: 'https://iptv-org.github.io/iptv/categories/animation.m3u',
  iptvSports: 'https://iptv-org.github.io/iptv/categories/sports.m3u'
};

const AVS = [
  'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=FlowMono&backgroundColor=18181b',
  'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=FlowGold&backgroundColor=d4af37',
  'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=FlowPurp&backgroundColor=7c3aed',
  'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=FlowKids&backgroundColor=10b981'
];

const STREAM_GENRES = [
  { id: 'all', label: 'Todos', trakt: null, cine: null },
  { id: 'Action', label: 'Ação', trakt: 'action', cine: 'Action' },
  { id: 'Adventure', label: 'Aventura', trakt: 'adventure', cine: 'Adventure' },
  { id: 'Animation', label: 'Animação', trakt: 'animation', cine: 'Animation' },
  { id: 'Comedy', label: 'Comédia', trakt: 'comedy', cine: 'Comedy' },
  { id: 'Family', label: 'Família', trakt: 'family', cine: 'Family' },
  { id: 'Fantasy', label: 'Fantasia', trakt: 'fantasy', cine: 'Fantasy' },
  { id: 'Sci-Fi', label: 'Ficção Científica', trakt: 'science-fiction', cine: 'Sci-Fi' },
  { id: 'Drama', label: 'Drama', trakt: 'drama', cine: 'Drama' },
  { id: 'Horror', label: 'Terror', trakt: 'horror', cine: 'Horror' },
  { id: 'Mystery', label: 'Mistério', trakt: 'mystery', cine: 'Mystery' },
  { id: 'Romance', label: 'Romance', trakt: 'romance', cine: 'Romance' },
  { id: 'Thriller', label: 'Suspense', trakt: 'thriller', cine: 'Thriller' }
];

const ANIME_GENRES = [
  { id: 'all', label: 'Todos', ani: null },
  { id: 'Action', label: 'Ação', ani: 'Action' },
  { id: 'Adventure', label: 'Aventura', ani: 'Adventure' },
  { id: 'Comedy', label: 'Comédia', ani: 'Comedy' },
  { id: 'Drama', label: 'Drama', ani: 'Drama' },
  { id: 'Fantasy', label: 'Fantasia', ani: 'Fantasy' },
  { id: 'Sci-Fi', label: 'Ficção', ani: 'Sci-Fi' },
  { id: 'Sports', label: 'Esportes', ani: 'Sports' },
  { id: 'Horror', label: 'Terror', ani: 'Horror' },
  { id: 'Romance', label: 'Romance', ani: 'Romance' }
];

const TV_GENRES = [
  { id: 'all', label: 'Todos' },
  { id: 'abertos', label: 'Abertos BR' },
  { id: 'desenhos', label: 'Desenhos & Kids' },
  { id: 'esportes', label: 'Esportes' },
  { id: 'filmes', label: 'Filmes & Séries' },
  { id: 'noticias', label: 'Notícias' },
  { id: 'musica', label: 'Música & Variedades' },
  { id: 'custom', label: 'Minha Lista M3U' }
];

const KIDS_SAFE_GENRES = new Set(['Animation', 'Family', 'Kids', 'Animação', 'Família', 'Adventure', 'Comedy', 'Fantasy', 'Sports', 'desenhos']);
const KIDS_BLOCK_GENRES = new Set(['Horror', 'Crime', 'Thriller', 'Ecchi', 'Hentai', 'Psychological', 'War', 'Terror', 'Mystery']);
const KIDS_MATURE_TITLE_RE = /south park|family guy|uma fam[ií]lia da pesada|rick and morty|rick & morty|bojack|american dad|archer|big mouth|hazbin|helluva|invincible|invenc[ií]vel|futurama|robot chicken|sausage party|festa da salsicha|castlevania|arcane|cyberpunk|vox machina|love, death|f is for family|disenchantment|smiling friends|velma|harley quinn|aqua teen|beavis|butt-head|celebrity deathmatch|happy tree|drawn together|boondocks|primal|metalocalypse|venture bros|mr\. pickles|superjail|moral orel|pantheon|scavengers reign|blue eye samurai|devilman|chainsaw man|attack on titan|shingeki|berserk|tokyo ghoul|jujutsu|elfen lied|higurashi|goblin slayer|high school dxd|ecchi|hentai|simpsons/i;

function parseCert(raw) {
  const c = String(raw || '').trim().toUpperCase();
  if (!c) return null;
  if (['G', 'TV-Y', 'TV-G', 'L', 'LIVRE'].includes(c)) return { code: 'L', age: 0, cls: 'cert-L' };
  if (['TV-Y7', 'TV-Y7-FV', '10'].includes(c)) return { code: '10', age: 10, cls: 'cert-10' };
  if (['PG', 'TV-PG', '12'].includes(c)) return { code: '12', age: 12, cls: 'cert-12' };
  if (['PG-13', 'TV-14', '14'].includes(c)) return { code: '14', age: 14, cls: 'cert-14' };
  if (['R', '16'].includes(c)) return { code: '16', age: 16, cls: 'cert-16' };
  if (['NC-17', 'TV-MA', 'X', '18'].includes(c)) return { code: '18', age: 18, cls: 'cert-18' };
  return null;
}

const RATING_LIMIT_AGE = { L: 0, '10': 10, '12': 12, '14': 14, '16': 16, '18': 18 };

let profiles = [];
let curPid = null;
let editPid = null;
let pendingPinProfile = null;
let curCatTab = 'all';
let curLibTab = 'watchlist';
let curDock = 'home';
let appMode = localStorage.getItem('flow_mode') || 'streaming';
let prefLang = localStorage.getItem('flow_lang') || 'dub';
let catalogLoader = localStorage.getItem('flow_cat_loader') || 'skeleton';
let maxRatingPref = localStorage.getItem('flow_max_rating') || '18';
let tvModeEnabled = localStorage.getItem('flow_tv_mode') === '1';
let xmasModeEnabled = localStorage.getItem('flow_xmas') !== '0';
let selectedGenre = 'all';
let sortBy = 'default';
let currentCatalogPool = [];
let tvChannelsCache = null;
let tvChannelsFetchedAt = 0;
const TV_CHANNEL_CACHE_TTL = 3 * 60 * 1000;
let pendingDeepLink = new URLSearchParams(location.search).get('watch');
let sTm = null;
let cloudSaveTm = null;
let hTm = null;
let hItems = [];
let hIdx = 0;

const cache = new Map();
const aniMapCache = new Map();

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const esc = (s) =>
  String(s || '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));

const uid = (i) =>
  i.uid || (i.anilistId ? `ani-${i.anilistId}` : null) || i.imdbId || (i.tmdbId ? `tmdb-${i.tmdbId}` : null);

function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 2500);
}

/* =========================================================
   TEMA NATALINO & SOM DE CLIQUE
========================================================= */
let snowBuilt = false;
function buildSnowflakes() {
  if (snowBuilt) return;
  snowBuilt = true;
  const box = $('#xmas-snow');
  if (!box) return;
  for (let i = 0; i < 22; i++) {
    const f = document.createElement('span');
    f.className = 'snowflake';
    const size = (2.5 + Math.random() * 4).toFixed(1);
    f.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;width:${size}px;height:${size}px;opacity:${(0.35 + Math.random() * 0.5).toFixed(2)};animation-duration:${(7 + Math.random() * 8).toFixed(1)}s;animation-delay:${(-Math.random() * 10).toFixed(1)}s;`;
    box.appendChild(f);
  }
}

function setXmasMode(on, notify = true) {
  xmasModeEnabled = on;
  localStorage.setItem('flow_xmas', on ? '1' : '0');
  document.documentElement.classList.toggle('xmas-mode', on);
  if (on) buildSnowflakes();
  if ($('#tgl-xmas-mode')) $('#tgl-xmas-mode').checked = on;
  if (notify) { toast(on ? 'Tema Natalino ativado!' : 'Tema Natalino desativado.'); scheduleCloudSave(); }
}

let clickSoundEnabled = localStorage.getItem('flow_click_snd') !== '0';
let clickSoundVol = Number(localStorage.getItem('flow_click_vol') || 0.35);
const baseClickAudio = new Audio('som.mp3');
baseClickAudio.preload = 'auto';

function playClickSound() {
  if (!clickSoundEnabled) return;
  try {
    const snd = baseClickAudio.cloneNode();
    snd.volume = Math.min(1, Math.max(0.05, clickSoundVol));
    snd.play().catch(() => {});
  } catch (_) {}
}

document.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, a, .card, .cw-card, .tv-card, .p-card, .ep, .cast-item, .actor-film-card, select, .tgl, .mode-btn')) {
    playClickSound();
  }
}, { passive: true });

/* =========================================================
   MODO TV (D-PAD / CONTROLE REMOTO)
========================================================= */
function setTvMode(on, notify = true) {
  tvModeEnabled = on;
  localStorage.setItem('flow_tv_mode', on ? '1' : '0');
  document.documentElement.classList.toggle('tv-mode', on);
  if ($('#tgl-tv-mode')) $('#tgl-tv-mode').checked = on;
  if (notify) { toast(on ? 'Modo TV ativado! Use as setas e OK.' : 'Modo TV desativado.'); scheduleCloudSave(); }
}

function getFocusableElements() {
  const openModal = [...$$('.modal.open')].pop();
  const activeView = ['#search-overlay', '#library-view', '#profile-hub-view', '#watch-view']
    .map((s) => $(s)).find((el) => el && el.style.display !== 'none');
  const root = openModal || activeView || ($('#app').classList.contains('active') ? $('#app') : $('#prof-scr'));
  const sel = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), .card, .cw-card, .tv-card, .p-card, .ep, .cast-item, .actor-film-card, .cur-av, [tabindex="0"]';
  return [...root.querySelectorAll(sel)].filter((el) => {
    if (el.offsetParent === null) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

function moveFocusDirection(dir) {
  const list = getFocusableElements();
  if (!list.length) return;
  const cur = document.activeElement;
  if (!cur || !list.includes(cur)) { list[0].focus(); return; }
  const cr = cur.getBoundingClientRect(), cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
  let best = null, bestScore = Infinity;
  list.forEach((el) => {
    if (el === cur) return;
    const er = el.getBoundingClientRect(), dx = (er.left + er.width / 2) - cx, dy = (er.top + er.height / 2) - cy;
    let valid = false, primary = 0, secondary = 0;
    if (dir === 'right' && dx > 8) { valid = true; primary = dx; secondary = Math.abs(dy); }
    else if (dir === 'left' && dx < -8) { valid = true; primary = -dx; secondary = Math.abs(dy); }
    else if (dir === 'down' && dy > 8) { valid = true; primary = dy; secondary = Math.abs(dx); }
    else if (dir === 'up' && dy < -8) { valid = true; primary = -dy; secondary = Math.abs(dx); }
    if (!valid) return;
    const score = primary + secondary * 2.4;
    if (score < bestScore) { bestScore = score; best = el; }
  });
  if (best) {
    best.focus({ preventScroll: true });
    best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    playClickSound();
  }
}

function setupTVNavigation() {
  document.addEventListener('keydown', (e) => {
    const k = e.key, tag = document.activeElement?.tagName, inText = tag === 'INPUT' || tag === 'TEXTAREA';
    if (k === 'MediaPlayPause' && $('#watch-view').style.display !== 'none') { e.preventDefault(); $('#ctrl-reload')?.click(); return; }
    if ((k === 'MediaRewind' || k === 'ChannelDown') && $('#watch-view').style.display !== 'none') { e.preventDefault(); $('#ctrl-prev-ep')?.click(); return; }
    if ((k === 'MediaFastForward' || k === 'ChannelUp') && $('#watch-view').style.display !== 'none') { e.preventDefault(); $('#ctrl-next-ep')?.click(); return; }

    if (k === 'Escape' || k === 'BrowserBack' || k === 'GoBack' || (k === 'Backspace' && !inText)) {
      const openModal = [...$$('.modal.open')].pop();
      if (openModal) { openModal.classList.remove('open'); e.preventDefault(); return; }
      if ($('#watch-view')?.style.display !== 'none') { closeWatchView(); e.preventDefault(); return; }
      if (curDock !== 'home') { switchDock('home'); e.preventDefault(); return; }
    }

    if (!tvModeEnabled) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
      if (inText && (k === 'ArrowLeft' || k === 'ArrowRight')) return;
      e.preventDefault(); moveFocusDirection(k.replace('Arrow', '').toLowerCase());
    } else if (k === 'Enter' && !inText) {
      const ae = document.activeElement;
      if (ae && ae !== document.body && ae.tagName !== 'BUTTON' && ae.tagName !== 'A') { e.preventDefault(); ae.click(); }
    }
  });
}

/* =========================================================
   TEMAS, LAYOUT & NUVEM
========================================================= */
function scheduleCloudSave() {
  if (!window.FlowFB?.user) return;
  clearTimeout(cloudSaveTm);
  cloudSaveTm = setTimeout(() => {
    window.FlowFB.saveUserCloud({
      profiles,
      prefs: {
        xmas: xmasModeEnabled, th: localStorage.getItem('flow_th') || 'bw', pal: localStorage.getItem('flow_pal') || 'mono',
        font: localStorage.getItem('flow_font') || 'jakarta', glass: localStorage.getItem('flow_glass') || 'max',
        hdr: localStorage.getItem('flow_hdr_style') || 'glass', nav: localStorage.getItem('flow_nav_style') || 'island',
        gap: localStorage.getItem('flow_grid_gap') || 'normal', maxRating: maxRatingPref, tvMode: tvModeEnabled,
        lang: prefLang, dens: localStorage.getItem('flow_dens') || 'normal', rad: localStorage.getItem('flow_rad') || 'smooth',
        ldr: localStorage.getItem('flow_ldr') || 'rings', catLoader: catalogLoader,
        brDomain: localStorage.getItem('flow_br_domain') || '', customM3u: localStorage.getItem('flow_custom_m3u') || '',
        adblock: localStorage.getItem('flow_adblock') === '1', apkMode: localStorage.getItem('flow_apk_mode') !== '0'
      }
    });
  }, 600);
}

function setTheme(t, notify = true) { document.documentElement.setAttribute('data-theme', t); localStorage.setItem('flow_th', t); $$('.t-opt').forEach((b) => b.classList.toggle('active', b.dataset.th === t)); if (notify) { toast('Tema atualizado!'); scheduleCloudSave(); } }
function setPalette(pal, notify = true) { document.documentElement.setAttribute('data-palette', pal); localStorage.setItem('flow_pal', pal); $$('.pal-btn').forEach((b) => b.classList.toggle('active', b.dataset.pal === pal)); if (notify) { toast('Paleta aplicada!'); scheduleCloudSave(); } }
function setFont(f, notify = true) { document.documentElement.setAttribute('data-font', f); localStorage.setItem('flow_font', f); if ($('#opt-font')) $('#opt-font').value = f; if (notify) { toast('Fonte atualizada!'); scheduleCloudSave(); } }
function setGlassIntensity(g, notify = true) { document.documentElement.setAttribute('data-glass', g); localStorage.setItem('flow_glass', g); if ($('#opt-glass-blur')) $('#opt-glass-blur').value = g; if (notify) { toast('Glass atualizado!'); scheduleCloudSave(); } }
function setHeaderStyle(h, notify = true) { document.documentElement.setAttribute('data-hdr', h); localStorage.setItem('flow_hdr_style', h); if ($('#opt-header-style')) $('#opt-header-style').value = h; if (notify) { toast('Cabeçalho atualizado!'); scheduleCloudSave(); } }
function setNavStyle(n, notify = true) { document.documentElement.setAttribute('data-nav', n); localStorage.setItem('flow_nav_style', n); if ($('#opt-nav-style')) $('#opt-nav-style').value = n; if (notify) { toast('Dock atualizada!'); scheduleCloudSave(); } }
function setGridGap(gp, notify = true) { document.documentElement.setAttribute('data-gap', gp); localStorage.setItem('flow_grid_gap', gp); if ($('#opt-grid-gap')) $('#opt-grid-gap').value = gp; if (notify) { toast('Espaçamento atualizado!'); scheduleCloudSave(); } }
function setCatalogLoader(mode, notify = true) { catalogLoader = mode; localStorage.setItem('flow_cat_loader', mode); if ($('#opt-catalog-loader')) $('#opt-catalog-loader').value = mode; if (notify) { toast('Carregamento atualizado!'); scheduleCloudSave(); } }
function setDensity(d, notify = true) { document.documentElement.setAttribute('data-density', d); localStorage.setItem('flow_dens', d); if ($('#opt-card-size')) $('#opt-card-size').value = d; if (notify) { toast('Tamanho atualizado!'); scheduleCloudSave(); } }
function setRadius(r, notify = true) { document.documentElement.setAttribute('data-radius', r); localStorage.setItem('flow_rad', r); if ($('#opt-card-radius')) $('#opt-card-radius').value = r; if (notify) { toast('Cantos atualizados!'); scheduleCloudSave(); } }
function setCardGlow(on) { document.documentElement.classList.toggle('no-card-glow', !on); localStorage.setItem('flow_card_glow', on ? '1' : '0'); }
function setBadgesVisible(on) { document.documentElement.classList.toggle('hide-badges', !on); localStorage.setItem('flow_badges', on ? '1' : '0'); }
function setCertsVisible(on) { document.documentElement.classList.toggle('hide-certs', !on); localStorage.setItem('flow_certs', on ? '1' : '0'); }
function setAmbientVisible(on) { document.documentElement.classList.toggle('no-ambient', !on); localStorage.setItem('flow_ambient', on ? '1' : '0'); }

function applyMode(mode, reload = true) {
  appMode = mode; selectedGenre = 'all'; localStorage.setItem('flow_mode', mode); document.body.dataset.mode = mode;
  $$('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));

  if (mode === 'tv') {
    if ($('#ct-movies')) $('#ct-movies').textContent = 'Abertos';
    if ($('#ct-shows')) $('#ct-shows').textContent = 'Desenhos';
    if ($('#ct-popular')) $('#ct-popular').textContent = 'Esportes';
    if ($('#ct-liked')) $('#ct-liked').textContent = 'Filmes TV';
    $('#s-in').placeholder = 'Buscar canais de TV...';
  } else if (mode === 'anime') {
    if ($('#ct-movies')) $('#ct-movies').textContent = 'Em Alta';
    if ($('#ct-shows')) $('#ct-shows').textContent = 'Lançando';
    if ($('#ct-popular')) $('#ct-popular').textContent = 'Populares';
    if ($('#ct-liked')) $('#ct-liked').textContent = 'Curtidos';
    $('#s-in').placeholder = 'Buscar animes...';
  } else {
    if ($('#ct-movies')) $('#ct-movies').textContent = 'Filmes';
    if ($('#ct-shows')) $('#ct-shows').textContent = 'Séries';
    if ($('#ct-popular')) $('#ct-popular').textContent = 'Populares';
    if ($('#ct-liked')) $('#ct-liked').textContent = 'Curtidos';
    $('#s-in').placeholder = 'Buscar filmes ou séries...';
  }

  renderFunnelPills();
  if (reload && $('#app').classList.contains('active')) {
    if (typeof closeWatchView === 'function') closeWatchView();
    switchDock('home', false);
    selectCatTab('all');
  }
}

/* =========================================================
   DOCK DE 4 ABAS
========================================================= */
function switchDock(dock, loadContent = true) {
  curDock = dock;
  if (typeof closeWatchView === 'function') closeWatchView();
  $$('#bottom-dock button').forEach((b) => b.classList.toggle('active', b.dataset.dock === dock));
  $('#browse-view').style.display = 'none';
  $('#search-overlay').style.display = 'none';
  $('#library-view').style.display = 'none';
  $('#profile-hub-view').style.display = 'none';
  document.body.classList.remove('in-search');

  if (dock === 'home') { $('#browse-view').style.display = 'block'; if (loadContent) loadCatTab(curCatTab); }
  else if (dock === 'search') openSearchOverlay();
  else if (dock === 'library') { $('#library-view').style.display = 'block'; renderLibraryTab(curLibTab); }
  else if (dock === 'profile') { $('#profile-hub-view').style.display = 'block'; refreshProfileHub(); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function refreshProfileHub() {
  const p = curP(); if (!p) return;
  $('#hub-avatar').src = p.photo || AVS[0];
  $('#hub-avatar').onerror = () => { $('#hub-avatar').src = AVS[0]; };
  $('#hub-name').textContent = p.name;
  const modeTxt = appMode === 'tv' ? 'TV Ao Vivo' : appMode === 'anime' ? 'Animes' : 'Filmes & Séries';
  $('#hub-status').textContent = `${p.isKids ? 'Modo Infantil' : 'Perfil Adulto'} • ${modeTxt}${window.FlowFB?.user ? ' • Nuvem Conectada' : ''}`;
}

async function renderLibraryTab(tab) {
  curLibTab = tab;
  $$('#lib-tabs .lib-pill').forEach((b) => b.classList.toggle('active', b.dataset.ltab === tab));
  const area = $('#lib-content'), p = curP();
  if (tab === 'liked') {
    showCatalogLoading(area, 'Mais Curtidos');
    try {
      const liked = (window.FlowFB ? await window.FlowFB.getMostLiked(24) : []).filter(isAllowedItem);
      renderGrid(liked, area, 'Mais Curtidos pela Comunidade', true);
    } catch (_) { area.innerHTML = '<div class="empty">Nenhuma curtida registrada ainda.</div>'; }
    return;
  }
  const map = {
    watchlist: [(p?.watchlist || []).filter((x) => typeof x === 'object' && isAllowedItem(x)), 'Minha Lista'],
    favorites: [(p?.favorites || []).filter((x) => typeof x === 'object' && isAllowedItem(x)), 'Meus Favoritos'],
    history:   [(p?.continueWatching || []).filter((x) => typeof x === 'object' && isAllowedItem(x)), 'Histórico Recente']
  }[tab] || [[], 'Biblioteca'];
  renderGrid(map[0], area, map[1], true);
}

/* =========================================================
   BUSCA COM TECLADO VIRTUAL
========================================================= */
let vkBuilt = false;
function buildVirtualKeyboard() {
  if (vkBuilt) return;
  vkBuilt = true;
  const kb = $('#virtual-kb'), chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
  let html = '';
  for (let i = 0; i < chars.length; i += 6) {
    html += '<div class="vk-row">' + chars.slice(i, i + 6).map((ch) => `<button type="button" class="vk-key" data-vk="${ch}">${ch}</button>`).join('') + '</div>';
  }
  html += `<div class="vk-row-actions"><button type="button" class="vk-key" data-vk="SPACE"><i class="fas fa-arrows-alt-h"></i> Espaço</button><button type="button" class="vk-key" data-vk="BACK"><i class="fas fa-backspace"></i></button><button type="button" class="vk-key" data-vk="CLR">Limpar</button><button type="button" class="vk-key act" data-vk="GO">Buscar</button></div>`;
  kb.innerHTML = html;

  kb.querySelectorAll('.vk-key').forEach((btn) => {
    btn.onclick = () => {
      const inp = $('#s-in'), v = btn.dataset.vk;
      if (v === 'SPACE') inp.value += ' ';
      else if (v === 'BACK') inp.value = inp.value.slice(0, -1);
      else if (v === 'CLR') inp.value = '';
      else if (v === 'GO') { doSearch(inp.value.trim()); return; }
      else inp.value += v.toLowerCase();
      $('#s-clr').classList.toggle('show', inp.value.length > 0);
      clearTimeout(sTm);
      if (inp.value.trim().length >= 2) sTm = setTimeout(() => doSearch(inp.value.trim()), 350);
      else $('#search-results-area').innerHTML = '<div class="so-hint">Digite ou toque nas letras para buscar títulos ou canais.</div>';
    };
  });
}

function openSearchOverlay() {
  buildVirtualKeyboard();
  $('#search-overlay').style.display = 'block';
  document.body.classList.add('in-search');
  if (tvModeEnabled) { $('#virtual-kb').classList.remove('hidden'); $('#vk-toggle-btn').classList.add('active'); $('#virtual-kb .vk-key')?.focus(); }
  else setTimeout(() => $('#s-in').focus(), 80);
}

function closeSearchOverlay() { if ($('#search-overlay').style.display !== 'none') switchDock('home', false); }

/* =========================================================
   FUNIL, ORDENAÇÃO & ALEATÓRIO
========================================================= */
function sortItems(items) {
  const arr = [...items];
  if (sortBy === 'rating') return arr.sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0));
  if (sortBy === 'year') return arr.sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0));
  if (sortBy === 'az') return arr.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
  return arr;
}

function renderFunnelPills() {
  const wrap = $('#genre-pills'); if (!wrap) return;
  let list = appMode === 'tv' ? TV_GENRES : appMode === 'anime' ? ANIME_GENRES : STREAM_GENRES;
  if (isKidsMode()) list = list.filter((g) => g.id === 'all' || KIDS_SAFE_GENRES.has(g.id));
  wrap.innerHTML = '';
  list.forEach((g) => {
    const b = document.createElement('button');
    b.className = 'genre-pill' + (selectedGenre === g.id ? ' active' : '');
    b.textContent = g.label; b.onclick = () => selectGenre(g.id);
    wrap.appendChild(b);
  });
}

function selectGenre(genreId) {
  selectedGenre = genreId; renderFunnelPills();
  if (typeof closeWatchView === 'function') closeWatchView();
  loadCatTab(curCatTab);
}

async function pickRandomTitle() {
  let pool = currentCatalogPool.filter(isAllowedItem);
  if (!pool.length) {
    toast('Sorteando um título...');
    pool = appMode === 'tv' ? await fetchLiveTVChannels().catch(() => []) : appMode === 'anime' ? await fetchAniList({ sort: ['TRENDING_DESC'] }).catch(() => []) : await smartCat('/movies/trending', 'movie', 'movie', 'top').catch(() => []);
    pool = pool.filter(isAllowedItem);
  }
  if (!pool.length) return toast('Nenhum título disponível.');
  const pick = pool[Math.floor(Math.random() * pool.length)];
  toast(`Sorteado: ${pick.title}`);
  openWatchView(pick, true);
}

/* =========================================================
   PERFIS & HISTÓRICO
========================================================= */
function loadP() {
  profiles = JSON.parse(localStorage.getItem('flow_movies_profiles') || '[]');
  profiles.forEach((p) => {
    p.isKids = Boolean(p.isKids); p.pin = p.pin || ''; p.borderColor = p.borderColor || '#ffffff';
    p.favorites = p.favorites || []; p.watchlist = p.watchlist || []; p.continueWatching = p.continueWatching || [];
  });
}

function saveP() { localStorage.setItem('flow_movies_profiles', JSON.stringify(profiles)); scheduleCloudSave(); }
const curP = () => profiles.find((p) => p.id === curPid) || null;
const isKidsMode = () => Boolean(curP()?.isKids);

function isAllowedItem(item) {
  const title = String(item.title || ''), genres = (item.genres || []).map((g) => String(g)), cert = parseCert(item.certification);
  const maxAge = isKidsMode() ? 10 : (RATING_LIMIT_AGE[maxRatingPref] ?? 18);
  if (cert && cert.age > maxAge) return false;
  if (isKidsMode()) {
    if (item.type === 'tv') return item.category === 'desenhos';
    if (KIDS_MATURE_TITLE_RE.test(title)) return false;
    if (genres.some((g) => KIDS_BLOCK_GENRES.has(g))) return false;
    if (item.type === 'anime') return true;
    if (genres.length && !genres.some((g) => /animation|family|kids|animação|família/i.test(g))) return false;
  }
  return true;
}

const inList = (list, item) => list.some((e) => (typeof e === 'object' && e ? uid(e) === uid(item) || (item.imdbId && e.imdbId === item.imdbId) || (item.anilistId && e.anilistId === item.anilistId) : item.tmdbId && e === item.tmdbId));

function togList(key, item) {
  const p = curP(); if (!p) return false;
  const exists = inList(p[key], item);
  if (exists) p[key] = p[key].filter((e) => (typeof e === 'object' && e ? uid(e) !== uid(item) : e !== item.tmdbId));
  else p[key].unshift({
    uid: uid(item), imdbId: item.imdbId || null, tmdbId: item.tmdbId || null, anilistId: item.anilistId || null, malId: item.malId || null,
    type: item.type || 'movie', format: item.format || '', episodes: item.episodes || null, streams: item.streams || null, category: item.category || '',
    title: item.title, year: item.year || '', poster: item.poster || PH, backdrop: item.backdrop || '', logo: item.logo || null,
    rating: item.rating || '', overview: item.overview || '', genres: item.genres || [], certification: item.certification || ''
  });
  saveP(); return !exists;
}

function getCWEntry(item) { const p = curP(); return p ? p.continueWatching.find((e) => uid(e) === uid(item)) || null : null; }

function addCW(item, extra = {}) {
  if (item.type === 'tv') return; // Canais ao vivo não entram em Continuar Assistindo de filmes
  const p = curP(); if (!p) return;
  const prev = getCWEntry(item) || {};
  p.continueWatching = p.continueWatching.filter((e) => uid(e) !== uid(item));
  p.continueWatching.unshift({
    uid: uid(item), imdbId: item.imdbId || null, tmdbId: item.tmdbId || null, anilistId: item.anilistId || null, malId: item.malId || null,
    type: item.type || 'movie', format: item.format || '', episodes: item.episodes || null,
    title: item.title, year: item.year || '', poster: item.poster || PH, backdrop: item.backdrop || '', logo: item.logo || null,
    rating: item.rating || '', overview: item.overview || '', genres: item.genres || [], certification: item.certification || '',
    resumeTime: prev.resumeTime || '', resumeNote: prev.resumeNote || '', ...extra
  });
  if (p.continueWatching.length > 18) p.continueWatching.pop();
  saveP();
}

function removeCW(item) { const p = curP(); if (!p) return; p.continueWatching = p.continueWatching.filter((e) => uid(e) !== uid(item)); saveP(); }
function clearAllCW() { const p = curP(); if (!p) return; p.continueWatching = []; saveP(); toast('Histórico limpo!'); if ($('#app').classList.contains('active') && curDock === 'home') loadCatTab(curCatTab); }
function updateResumePoint(item, timeStr, noteStr, extra = {}) { addCW(item, { ...extra, resumeTime: timeStr, resumeNote: noteStr }); }

async function processDeepLinkIfNeeded() {
  if (!pendingDeepLink) return;
  const raw = pendingDeepLink; pendingDeepLink = null;
  const [tp, id] = raw.split(':');
  if (!tp || !id) return;
  try {
    if (tp === 'anime') {
      const q = `query($id:Int){Media(id:$id,type:ANIME){id idMal format episodes seasonYear averageScore bannerImage description(asHtml:false) genres title{romaji english} coverImage{extraLarge large} trailer{id site} nextAiringEpisode{episode} studios(isMain:true){nodes{name}} characters(sort:[ROLE,FAVOURITES_DESC],perPage:12){edges{role node{name{full} image{medium}}}}}}`;
      const m = (await (await fetch(ANILIST, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, variables: { id: Number(id) } }) })).json()).data?.Media;
      if (m) { const it = normAni(m); if (isAllowedItem(it)) openWatchView(it, true); }
    } else if (tp !== 'tv') {
      const m = await fMeta(id, tp === 'series' ? 'series' : 'movie');
      if (m && isAllowedItem(m)) openWatchView(m, true);
    }
  } catch (_) {}
}

function enterProfile(p) {
  curPid = p.id; selectedGenre = 'all';
  $('#prof-scr').style.display = 'none';
  $('#app').classList.add('active');
  $('#cur-av').src = p.photo || AVS[0];
  $('#cur-av').style.borderColor = p.borderColor || '#ffffff';
  $('#cur-av').onerror = () => { $('#cur-av').src = AVS[0]; };
  $('#kids-banner').style.display = p.isKids ? 'flex' : 'none';
  applyMode(appMode, false);
  switchDock('home', true);
  processDeepLinkIfNeeded();
}

function requestProfileAccess(p, onSuccess) {
  if (p.isKids || !p.pin) { onSuccess(p); return; }
  pendingPinProfile = { p, onSuccess };
  $('#pin-title').textContent = `Perfil: ${p.name}`; $('#pin-input').value = '';
  $('#pin-modal').classList.add('open'); setTimeout(() => $('#pin-input').focus(), 100);
}

function renderP() {
  const g = $('#p-grid'); g.innerHTML = '';
  if (!profiles.length) {
    profiles.push(
      { id: 'p_adult', name: 'Principal', photo: AVS[0], isKids: false, pin: '', borderColor: '#ffffff', favorites: [], watchlist: [], continueWatching: [] },
      { id: 'p_kids', name: 'Crianças', photo: AVS[3], isKids: true, pin: '', borderColor: '#10b981', favorites: [], watchlist: [], continueWatching: [] }
    );
    saveP();
  }
  profiles.forEach((p) => {
    const d = document.createElement('div'); d.className = 'p-card'; d.tabIndex = 0;
    d.innerHTML = `<div class="p-av-w" style="border-color:${esc(p.borderColor || '#ffffff')}"><img src="${esc(p.photo || AVS[0])}" alt="${esc(p.name)}">${!p.isKids && p.pin ? '<span class="p-lock-ic"><i class="fas fa-lock"></i></span>' : ''}${p.isKids ? '<span class="p-tag">INFANTIL</span>' : ''}</div><div class="p-name">${esc(p.name)}</div><button class="p-edit">Editar</button>`;
    const im = d.querySelector('img'); im.onerror = () => { im.src = AVS[0]; };
    const tryEnter = () => requestProfileAccess(p, enterProfile);
    d.querySelector('.p-av-w').onclick = tryEnter; d.querySelector('.p-name').onclick = tryEnter;
    d.onkeydown = (e) => { if (e.key === 'Enter') tryEnter(); };
    d.querySelector('.p-edit').onclick = (e) => { e.stopPropagation(); requestProfileAccess(p, () => openPE(p.id)); };
    g.appendChild(d);
  });
}

function openPE(id) {
  editPid = id; $('#pe-file').value = '';
  const p = id ? profiles.find((x) => x.id === id) : null;
  $('#pe-tit').textContent = p ? 'Editar Perfil' : 'Novo Perfil';
  $('#pe-name').value = p ? p.name : ''; $('#pe-pin').value = p ? (p.pin || '') : '';
  $('#pe-url').value = p ? (p.photo && !p.photo.startsWith('data:') ? p.photo : '') : AVS[0];
  $('#pe-del').style.display = p && profiles.length > 1 ? 'block' : 'none';
  const isKids = p ? Boolean(p.isKids) : false;
  $$('.ptype-btn').forEach((b) => b.classList.toggle('active', b.dataset.ptype === (isKids ? 'kids' : 'adult')));
  $('#pe-pin-wrap').style.display = isKids ? 'none' : 'block';
  const bCol = p?.borderColor || '#ffffff';
  $$('#pe-border-swatches .sw').forEach((s) => s.classList.toggle('active', s.dataset.pcol === bCol));
  const w = $('#pre-avs'); w.innerHTML = '';
  AVS.forEach((u) => {
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<img src="${u}">`;
    if ($('#pe-url').value === u) b.classList.add('sel');
    b.onclick = () => { $$('.pre-avs button').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); $('#pe-url').value = u; };
    w.appendChild(b);
  });
  $('#pe-mod').classList.add('open');
}

/* =========================================================
   ENGINE DE TV AO VIVO (M3U PARSER + PLUTO + IPTV-ORG + CUSTOM)
========================================================= */
function mapTVCategory(groupRaw = '', nameRaw = '', forceCat = null) {
  if (forceCat) return forceCat;
  const txt = `${groupRaw} ${nameRaw}`.toLowerCase();
  if (/kids|infantil|desenho|cartoon|nick|disney|gloob|discovery kids|anim|anime|turma|bob esponja|naruto|one piece|dora|peppa/.test(txt)) return 'desenhos';
  if (/sport|esport|futebol|nba|ufc|combat|luta|fifa|race|automobilismo|caz[eé]|bandsports|espn|premiere/.test(txt)) return 'esportes';
  if (/movie|filme|cine|series|s[eé]rie|action|a[cç][aã]o|terror|horror|com[eé]dia|comedy|drama|suspense|novela|western|sci-fi/.test(txt)) return 'filmes';
  if (/news|not[ií]cia|jornal|cnn|record news|jovem pan|bandnews|globonews|bbc|bloomberg|nbc/.test(txt)) return 'noticias';
  if (/music|m[uú]sica|mtv|rádio|radio|hits|pop|rock|sertanejo/.test(txt)) return 'musica';
  return 'abertos';
}

function toYouTubeEmbedIfNeeded(url) {
  const m1 = url.match(/youtube\.com\/watch\?v=([a-zA-Z0-9_-]+)/);
  if (m1) return `https://www.youtube.com/embed/${m1[1]}?autoplay=1`;
  const m2 = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
  if (m2) return `https://www.youtube.com/embed/${m2[1]}?autoplay=1`;
  const m3 = url.match(/youtube\.com\/channel\/([a-zA-Z0-9_-]+)/);
  if (m3) return `https://www.youtube.com/embed/live_stream?channel=${m3[1]}&autoplay=1`;
  return null;
}

function parseM3U(text, sourceName, forceCat = null, limit = 140) {
  const lines = String(text || '').split(/\r?\n/);
  const items = [];
  let cur = null;

  for (let i = 0; i < lines.length && items.length < limit; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF:')) {
      const logoM = line.match(/tvg-logo="([^"]*)"/i);
      const grpM = line.match(/group-title="([^"]*)"/i);
      const commaIdx = line.lastIndexOf(',');
      let name = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : 'Canal Ao Vivo';
      name = name.replace(/\[.*?\]|\(.*?\)/g, '').trim() || name;
      cur = {
        name,
        logo: logoM?.[1] || '',
        group: grpM?.[1] || ''
      };
    } else if (!line.startsWith('#') && /^https?:\/\//i.test(line) && cur) {
      const ytEmbed = toYouTubeEmbedIfNeeded(line);
      const isEmbed = Boolean(ytEmbed) || /embed|player|\.html/i.test(line);
      const finalUrl = ytEmbed || line;
      const cat = mapTVCategory(cur.group, cur.name, forceCat);
      items.push({
        uid: `tv-${cur.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        type: 'tv',
        title: cur.name,
        category: cat,
        groupLabel: cur.group || sourceName,
        poster: cur.logo || '',
        backdrop: cur.logo || '',
        overview: `Transmissão ao vivo (${cur.group || sourceName}).`,
        streams: [{ n: sourceName, url: finalUrl, kind: isEmbed ? 'iframe' : 'hls' }]
      });
      cur = null;
    }
  }
  return items;
}

async function fetchM3UText(url, attempts = 2) {
  // Lista de canais é metadado público; não reutiliza cache HTTP para evitar URLs HLS antigas.
  let lastError = null;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, {
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'Accept': 'application/vnd.apple.mpegurl, application/x-mpegURL, audio/mpegurl, text/plain, */*' }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} ao buscar lista M3U`);
      const body = await response.text();
      if (!body.trim() || (!body.includes('#EXTM3U') && !body.includes('#EXTINF:'))) {
        throw new Error('A resposta da fonte não parece ser uma lista M3U válida.');
      }
      return body;
    } catch (error) {
      lastError = error;
      if (attempt + 1 < attempts) await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError || new Error('Não foi possível atualizar a lista M3U.');
}

async function fetchLiveTVChannels(forceRefresh = false) {
  const cacheFresh = tvChannelsCache && (Date.now() - tvChannelsFetchedAt < TV_CHANNEL_CACHE_TTL);
  if (cacheFresh && !forceRefresh) return tvChannelsCache;
  const customM3u = (localStorage.getItem('flow_custom_m3u') || '').trim();

  const loadSource = (url, name, category, limit) => fetchM3UText(url)
    .then(text => parseM3U(text, name, category, limit))
    .catch(error => { console.warn(`[Flow TV] Falha ao atualizar ${name}:`, error); return []; });

  const tasks = [
    loadSource(TV_SOURCES.plutoBr, 'Pluto TV BR', null, 120),
    loadSource(TV_SOURCES.iptvBr, 'IPTV-org BR', null, 120),
    loadSource(TV_SOURCES.iptvKids, 'Kids Global', 'desenhos', 35),
    loadSource(TV_SOURCES.iptvAnim, 'Animação Global', 'desenhos', 30),
    loadSource(TV_SOURCES.iptvSports, 'Esportes Global', 'esportes', 40)
  ];
  if (customM3u) tasks.push(loadSource(customM3u, 'Minha Lista M3U', 'custom', 200));

  const results = await Promise.all(tasks);
  const map = new Map();

  results.flat().forEach((ch) => {
    const existing = map.get(ch.uid);
    if (existing) {
      if (!existing.poster && ch.poster) existing.poster = ch.poster;
      if (!existing.streams.some((s) => s.url === ch.streams[0].url)) {
        existing.streams.push(ch.streams[0]);
      }
    } else {
      map.set(ch.uid, ch);
    }
  });

  // Ordena preferindo canais com HTTPS e logo
  tvChannelsCache = [...map.values()].sort((a, b) => {
    const aHttps = a.streams.some((s) => s.url.startsWith('https://')) ? 1 : 0;
    const bHttps = b.streams.some((s) => s.url.startsWith('https://')) ? 1 : 0;
    return (bHttps - aHttps) || (Boolean(b.poster) - Boolean(a.poster));
  });
  tvChannelsFetchedAt = Date.now();
  return tvChannelsCache;
}

/* =========================================================
   APIs STREAMING & ANIME
========================================================= */
const normT = (r, tp = 'movie') => {
  const o = r.movie || r.show || r, im = o.ids?.imdb || null, tm = o.ids?.tmdb || null;
  return { uid: im || (tm ? `tmdb-${tm}` : `tk-${o.ids?.trakt}`), imdbId: im, tmdbId: tm, type: r.show ? 'series' : tp, title: o.title || 'Sem Título', year: o.year || '', overview: o.overview || '', rating: o.rating ? Number(o.rating).toFixed(1) : '', genres: o.genres || [], certification: o.certification || '', poster: null, backdrop: null, logo: null };
};

const normC = (m, tp = 'movie') => {
  const t = m.type === 'series' ? 'series' : tp, im = m.imdb_id || (String(m.id).startsWith('tt') ? m.id : null);
  return { uid: im || m.id, imdbId: im, tmdbId: null, type: t, title: m.name || 'Sem Título', year: m.releaseInfo ? String(m.releaseInfo).split('–')[0] : '', overview: m.description || '', rating: m.imdbRating || '', genres: m.genres || [], certification: m.certification || '', poster: m.poster || null, backdrop: m.background || null, logo: m.logo || null, cast: m.cast || [], director: m.director || [], runtime: m.runtime || '', videos: m.videos || [] };
};

async function fTrakt(path) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 4500);
  try {
    const r = await fetch(TRAKT + path, { signal: c.signal, headers: { 'Content-Type': 'application/json', 'trakt-api-version': '2', 'trakt-api-key': TRAKT_ID } });
    clearTimeout(t); if (!r.ok) throw new Error(r.status); return r.json();
  } catch (e) { clearTimeout(t); throw e; }
}

async function fCineCat(tp, cat = 'top', q = null, genre = null) {
  let u = `${CINE}/catalog/${tp}/${cat}.json`;
  if (q) u = `${CINE}/catalog/${tp}/${cat}/search=${encodeURIComponent(q)}.json`;
  else if (genre) u = `${CINE}/catalog/${tp}/${cat}/genre=${encodeURIComponent(genre)}.json`;
  const d = await (await fetch(u)).json();
  return (d.metas || []).slice(0, 28).map((m) => normC(m, tp));
}

async function fMeta(im, tp = 'movie') {
  if (!im) return null; const k = `${tp}:${im}`;
  if (cache.has(k)) return cache.get(k);
  try {
    const d = await (await fetch(`${CINE}/meta/${tp}/${im}.json`)).json();
    if (d?.meta) { const n = normC(d.meta, tp); cache.set(k, n); return n; }
  } catch (_) {}
  return null;
}

async function smartCat(tpPath, tp, cTp, cCat, genreObj = null) {
  const kids = isKidsMode(), gTrakt = kids ? 'animation' : genreObj?.trakt, gCine = kids ? 'Animation' : genreObj?.cine;
  const params = ['extended=full']; if (gTrakt) params.push(`genres=${gTrakt}`); if (kids) params.push('certifications=g,pg,tv-y,tv-y7,tv-g');
  try {
    const r = await fTrakt(`${tpPath}${tpPath.includes('?') ? '&' : '?'}${params.join('&')}`);
    if (Array.isArray(r) && r.length) return r.slice(0, 28).map((x) => normT(x, tp)).filter(isAllowedItem);
  } catch (_) {}
  return (await fCineCat(cTp, cCat, null, gCine)).filter(isAllowedItem);
}

const ANI_Q = `query($sort:[MediaSort],$status:MediaStatus,$format:MediaFormat,$search:String,$genres:[String],$exclude:[String]){
  Page(page:1,perPage:24){
    media(type:ANIME,isAdult:false,sort:$sort,status:$status,format:$format,search:$search,genre_in:$genres,genre_not_in:$exclude){
      id idMal format episodes seasonYear averageScore bannerImage description(asHtml:false) genres
      title{romaji english} coverImage{extraLarge large}
      trailer{id site} nextAiringEpisode{episode} studios(isMain:true){nodes{name}}
      characters(sort:[ROLE,FAVOURITES_DESC],perPage:12){edges{role node{name{full} image{medium}}}}
    }
  }
}`;

function normAni(m) {
  const eps = m.episodes || (m.nextAiringEpisode ? Math.max(1, m.nextAiringEpisode.episode - 1) : m.format === 'MOVIE' ? 1 : 12), genres = m.genres || [];
  const cert = genres.some((g) => /Horror|Ecchi/i.test(g)) ? '16' : genres.some((g) => /Action|Thriller|Psychological/i.test(g)) ? '12' : 'L';
  return {
    uid: `ani-${m.id}`, anilistId: m.id, malId: m.idMal || null, type: 'anime', format: m.format || 'TV', episodes: eps,
    title: m.title?.english || m.title?.romaji || 'Sem Título', year: m.seasonYear || '',
    overview: (m.description || '').replace(/<[^>]+>/g, ''), rating: m.averageScore ? (m.averageScore / 10).toFixed(1) : '',
    genres, certification: cert, studio: m.studios?.nodes?.[0]?.name || '', logo: null,
    castList: (m.characters?.edges || []).map((ed) => ({ name: ed.node?.name?.full || 'Desconhecido', role: ed.role === 'MAIN' ? 'Principal' : 'Elenco', photo: ed.node?.image?.medium || null })),
    trailerUrl: m.trailer?.site === 'youtube' ? `https://www.youtube.com/watch?v=${m.trailer.id}` : null,
    poster: m.coverImage?.extraLarge || m.coverImage?.large || PH, backdrop: m.bannerImage || m.coverImage?.extraLarge || PH
  };
}

async function fetchAniList(vars = {}) {
  const finalVars = { ...vars };
  if (isKidsMode()) finalVars.exclude = ['Ecchi', 'Horror', 'Psychological', 'Thriller', 'Hentai', 'Drama'];
  try {
    const r = await fetch(ANILIST, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query: ANI_Q, variables: finalVars }) });
    if (!r.ok) throw new Error(r.status);
    return ((await r.json()).data?.Page?.media || []).map(normAni).filter(isAllowedItem);
  } catch (_) {
    const u = finalVars.search ? `${JIKAN}/anime?q=${encodeURIComponent(finalVars.search)}&sfw=true&limit=24` : `${JIKAN}/top/anime?sfw=true&limit=24`;
    const d = await (await fetch(u)).json();
    return (d.data || []).map((x) => ({
      uid: `mal-${x.mal_id}`, anilistId: null, malId: x.mal_id, type: 'anime', format: (x.type || 'TV').toUpperCase(), episodes: x.episodes || 12,
      title: x.title_english || x.title, year: x.year || '', overview: x.synopsis || '', rating: x.score ? String(x.score) : '',
      genres: (x.genres || []).map((g) => g.name), certification: '12', castList: [], logo: null,
      poster: x.images?.jpg?.large_image_url || PH, backdrop: x.images?.jpg?.large_image_url || PH
    })).filter(isAllowedItem);
  }
}

async function resolveAniMap(item) {
  if (!item.anilistId || (item.imdbId && item.tmdbId)) return item;
  if (aniMapCache.has(item.anilistId)) return { ...item, ...aniMapCache.get(item.anilistId) };
  try {
    const r = await fetch(`https://api.ani.zip/mappings?anilist_id=${item.anilistId}`);
    if (r.ok) {
      const m = (await r.json()).mappings || {}, mp = { imdbId: m.imdb_id || null, tmdbId: m.themoviedb_id || null, malId: item.malId || m.mal_id || null };
      aniMapCache.set(item.anilistId, mp); return { ...item, ...mp };
    }
  } catch (_) {}
  return item;
}

/* =========================================================
   HERO & CATÁLOGO (FILMES, ANIMES E TV AO VIVO)
========================================================= */
async function renderHero(items) {
  clearInterval(hTm); const sl = $('#hero-slot');
  if (!items?.length) { sl.innerHTML = ''; return; }
  currentCatalogPool = items;
  hItems = await Promise.all(items.slice(0, 5).map(async (i) => i.type !== 'anime' && i.imdbId && (!i.backdrop || !i.logo) ? { ...i, ...((await fMeta(i.imdbId, i.type)) || {}), tmdbId: i.tmdbId, certification: i.certification } : i));
  hIdx = 0; paintHero(hItems[0], 0);
  if (hItems.length > 1 && localStorage.getItem('flow_hero_auto') !== '0') hTm = setInterval(() => { hIdx = (hIdx + 1) % hItems.length; paintHero(hItems[hIdx], hIdx); }, 7500);
}

function paintHero(i, idx) {
  const sl = $('#hero-slot'), inL = curP() ? inList(curP().watchlist, i) : false;
  const typeLabel = i.type === 'anime' ? 'Anime' : i.type === 'series' ? 'Série' : 'Filme';
  const typeIcon = i.type === 'anime' ? 'fa-bolt' : i.type === 'series' ? 'fa-tv' : 'fa-film';
  const cert = parseCert(i.certification);

  sl.innerHTML = `
    <div class="hero">
      <img class="h-bg" src="${esc(i.backdrop || i.poster || PH)}" alt="">
      <div class="hero-scrim"></div>
      <div class="hero-in">
        ${i.logo
          ? `<img class="hero-logo-img" src="${esc(i.logo)}" alt="${esc(i.title)}" onerror="this.style.display='none';this.nextElementSibling.style.display='block';"><h1 class="h-title" style="display:none;">${esc(i.title)}</h1>`
          : `<h1 class="h-title">${esc(i.title)}</h1>`}
        <div class="hero-pills">
          ${i.year ? `<span class="h-pill"><i class="far fa-calendar"></i> ${esc(i.year)}</span>` : ''}
          <span class="h-pill"><i class="fas ${typeIcon}"></i> ${typeLabel}</span>
          ${i.rating ? `<span class="h-pill"><span class="imdb-tag">IMDb</span> ${esc(i.rating)}/10</span>` : ''}
          ${cert ? `<span class="cert-pill ${cert.cls}">${cert.code}</span>` : ''}
        </div>
        <div class="h-btns">
          <button class="btn-hp" id="hp"><i class="fas fa-play"></i> Assistir</button>
          <button class="btn-hs" id="hd"><i class="fas fa-info-circle"></i> Detalhes</button>
          <button class="btn-h-circle ${inL ? 'active' : ''}" id="hl" title="Minha Lista"><i class="fas ${inL ? 'fa-check' : 'fa-plus'}"></i></button>
        </div>
        <div class="h-dots">${hItems.map((_, n) => `<button class="${n === idx ? 'active' : ''}" data-i="${n}"></button>`).join('')}</div>
      </div>
    </div>`;
  sl.querySelector('#hp').onclick = () => openWatchView(i, true);
  sl.querySelector('#hd').onclick = () => openWatchView(i, false);
  sl.querySelector('#hl').onclick = (e) => {
    const a = togList('watchlist', i);
    e.currentTarget.classList.toggle('active', a);
    e.currentTarget.innerHTML = `<i class="fas ${a ? 'fa-check' : 'fa-plus'}"></i>`;
    toast(a ? 'Salvo na Minha Lista!' : 'Removido.');
  };
  sl.querySelectorAll('.h-dots button').forEach((b) => { b.onclick = () => { hIdx = +b.dataset.i; paintHero(hItems[hIdx], hIdx); }; });
}

function selectCatTab(ct) {
  if (ct === 'filter') {
    const bar = $('#funnel-bar');
    bar.style.display = bar.style.display === 'none' ? 'block' : 'none';
    renderFunnelPills();
    return;
  }
  curCatTab = ct;
  $$('#cat-tabs-strip .cat-tab').forEach((b) => b.classList.toggle('active', b.dataset.ct === ct));
  loadCatTab(ct);
}

function showCatalogLoading(el, label = 'Carregando títulos...') {
  if (catalogLoader === 'fade') el.innerHTML = `<div class="title-fade-loader"><div class="tfl-word">${esc(label)}</div><div class="tfl-sub">Preparando catálogo...</div></div>`;
  else el.innerHTML = `<div class="grid" style="margin-top:14px">${'<div class="skel"></div>'.repeat(8)}</div>`;
}

async function loadCatTab(ct) {
  const m = $('#main'), hs = $('#hero-slot');

  if (appMode === 'tv') {
    hs.innerHTML = ''; clearInterval(hTm);
    showCatalogLoading(m, 'Carregando Canais Ao Vivo');
    try {
      const allCh = (await fetchLiveTVChannels()).filter(isAllowedItem);
      currentCatalogPool = allCh;

      if (selectedGenre !== 'all') {
        const filtered = sortItems(allCh.filter((c) => c.category === selectedGenre));
        const lbl = TV_GENRES.find((x) => x.id === selectedGenre)?.label || 'Canais';
        renderTVGrid(filtered, m, `TV: ${lbl}`);
        return;
      }

      if (ct === 'all' && sortBy === 'default') {
        m.innerHTML = '';
        if (isKidsMode()) {
          const kidsCh = allCh.filter((c) => c.category === 'desenhos');
          renderTVGrid(kidsCh, m, 'Canais de Desenhos & Infantil');
          return;
        }
        const customCh = allCh.filter((c) => c.category === 'custom');
        if (customCh.length) addTVRow(m, 'Minha Lista M3U', customCh);
        addTVRow(m, 'Canais Abertos Brasil', allCh.filter((c) => c.category === 'abertos').slice(0, 24));
        addTVRow(m, 'Desenhos & Infantil', allCh.filter((c) => c.category === 'desenhos').slice(0, 24));
        addTVRow(m, 'Esportes Ao Vivo', allCh.filter((c) => c.category === 'esportes').slice(0, 24));
        addTVRow(m, 'Filmes & Séries 24h', allCh.filter((c) => c.category === 'filmes').slice(0, 24));
        addTVRow(m, 'Notícias & Jornalismo', allCh.filter((c) => c.category === 'noticias').slice(0, 20));
        addTVRow(m, 'Música & Variedades', allCh.filter((c) => c.category === 'musica').slice(0, 20));
      } else {
        const map = { movies: ['abertos', 'Canais Abertos Brasil'], shows: ['desenhos', 'Desenhos & Infantil'], popular: ['esportes', 'Esportes Ao Vivo'], liked: ['filmes', 'Filmes & Séries 24h'] }[ct];
        const filtered = sortItems(map ? allCh.filter((c) => c.category === map[0]) : allCh);
        renderTVGrid(filtered, m, map ? map[1] : 'Todos os Canais');
      }
    } catch (_) {
      m.innerHTML = '<div class="empty">Não foi possível carregar os canais ao vivo agora.</div>';
    }
    return;
  }

  if (ct === 'liked') {
    hs.innerHTML = ''; clearInterval(hTm); showCatalogLoading(m, 'Mais Curtidos');
    try {
      const liked = sortItems((window.FlowFB ? await window.FlowFB.getMostLiked(24) : []).filter(isAllowedItem));
      currentCatalogPool = liked; renderGrid(liked, m, 'Mais Curtidos pela Comunidade');
    } catch (_) { m.innerHTML = '<div class="empty">Nenhuma curtida registrada ainda.</div>'; }
    return;
  }

  const gList = appMode === 'anime' ? ANIME_GENRES : STREAM_GENRES;
  const gObj = selectedGenre !== 'all' ? gList.find((x) => x.id === selectedGenre) : null;
  showCatalogLoading(m, isKidsMode() ? 'Modo Infantil' : gObj ? gObj.label : 'Flow Movies');

  try {
    if (appMode === 'anime') {
      const gVars = gObj?.ani ? { genres: [gObj.ani] } : {};
      if (gObj || sortBy !== 'default') {
        const its = sortItems(await fetchAniList({ sort: ['POPULARITY_DESC'], ...gVars }));
        renderHero(its); renderGrid(its, m, gObj ? `Animes: ${gObj.label}` : 'Animes Ordenados'); return;
      }
      if (ct === 'all') {
        const [tr, air, pop, mov] = await Promise.all([fetchAniList({ sort: ['TRENDING_DESC'] }), fetchAniList({ sort: ['POPULARITY_DESC'], status: 'RELEASING' }), fetchAniList({ sort: ['SCORE_DESC'] }), fetchAniList({ sort: ['POPULARITY_DESC'], format: 'MOVIE' })]);
        renderHero(tr); m.innerHTML = '';
        const cw = (curP()?.continueWatching || []).filter((x) => x.type === 'anime' && isAllowedItem(x));
        if (cw.length) addCWRow(m, cw);
        addRow(m, 'Top 10 Animes', tr.slice(0, 10), true);
        addRow(m, 'Em Lançamento', air);
        addRow(m, 'Melhores Avaliados', pop);
        addRow(m, 'Filmes de Anime', mov);
      } else {
        const map = { movies: [{ sort: ['TRENDING_DESC'] }, 'Animes em Alta'], shows: [{ sort: ['TRENDING_DESC'], status: 'RELEASING' }, 'Animes em Exibição'], popular: [{ sort: ['POPULARITY_DESC'] }, 'Animes Populares'] }[ct] || [{ sort: ['POPULARITY_DESC'] }, 'Animes'];
        const its = sortItems(await fetchAniList(map[0])); renderHero(its); renderGrid(its, m, map[1]);
      }
      return;
    }

    if (isKidsMode()) {
      const [animMovies, animSeries, animPopular] = await Promise.all([
        smartCat('/movies/popular', 'movie', 'movie', 'top', { trakt: 'animation', cine: 'Animation' }),
        smartCat('/shows/popular', 'series', 'series', 'top', { trakt: 'animation', cine: 'Animation' }),
        smartCat('/movies/trending', 'movie', 'movie', 'imdbRating', { trakt: 'family', cine: 'Animation' })
      ]);
      const list = sortItems(ct === 'shows' ? animSeries : ct === 'popular' ? animPopular : animMovies);
      renderHero(list);
      if (ct === 'all' && sortBy === 'default') {
        m.innerHTML = '';
        const cw = (curP()?.continueWatching || []).filter(isAllowedItem);
        if (cw.length) addCWRow(m, cw);
        addRow(m, 'Top 10 Animações', animMovies.slice(0, 10), true);
        addRow(m, 'Filmes de Animação', animMovies);
        addRow(m, 'Desenhos e Séries', animSeries);
        addRow(m, 'Para Toda a Família', animPopular);
      } else renderGrid(list, m, ct === 'shows' ? 'Desenhos e Séries' : 'Animações Infantis');
      return;
    }

    if (gObj || sortBy !== 'default') {
      const isShowTab = ct === 'shows';
      const its = sortItems(await smartCat(isShowTab ? '/shows/popular' : '/movies/popular', isShowTab ? 'series' : 'movie', isShowTab ? 'series' : 'movie', 'top', gObj));
      renderHero(its); renderGrid(its, m, gObj ? `${isShowTab ? 'Séries' : 'Filmes'}: ${gObj.label}` : 'Catálogo Ordenado'); return;
    }

    if (ct === 'all') {
      const [mv, pop, rel, sh, mostLiked] = await Promise.all([
        smartCat('/movies/trending', 'movie', 'movie', 'top'), smartCat('/movies/watched/weekly', 'movie', 'movie', 'imdbRating'),
        smartCat('/movies/anticipated', 'movie', 'movie', 'year'), smartCat('/shows/trending', 'series', 'series', 'top'),
        window.FlowFB ? window.FlowFB.getMostLiked(12).catch(() => []) : Promise.resolve([])
      ]);
      const safeLiked = mostLiked.filter(isAllowedItem);
      renderHero(mv); m.innerHTML = '';
      const cw = (curP()?.continueWatching || []).filter((x) => x.type !== 'anime' && isAllowedItem(x));
      if (cw.length) addCWRow(m, cw);
      if (safeLiked.length) addRow(m, 'Mais Curtidos pela Comunidade', safeLiked);
      addRow(m, 'Top 10 Hoje', mv.slice(0, 10), true);
      addRow(m, 'Filmes em Alta', mv);
      addRow(m, 'Séries em Destaque', sh);
      addRow(m, 'Mais Aclamados', pop);
      addRow(m, 'Lançamentos', rel);
    } else {
      const cfg = {
        movies: ['/movies/trending', 'movie', 'movie', 'top', 'Filmes em Alta'],
        shows: ['/shows/trending', 'series', 'series', 'top', 'Séries em Alta'],
        popular: ['/movies/watched/weekly', 'movie', 'movie', 'imdbRating', 'Mais Populares']
      }[ct] || ['/movies/trending', 'movie', 'movie', 'top', 'Filmes'];
      const its = sortItems(await smartCat(cfg[0], cfg[1], cfg[2], cfg[3])); renderHero(its); renderGrid(its, m, cfg[4]);
    }
  } catch (_) { hs.innerHTML = ''; m.innerHTML = '<div class="empty">Erro ao carregar catálogo.</div>'; }
}

function addTVRow(c, tit, channels) {
  if (!channels.length) return;
  const s = document.createElement('section');
  s.innerHTML = `<div class="sec-head-bar"><div class="sec-title-wrap"><span class="sec-bar-accent"></span><h2>${esc(tit)}</h2></div></div><div class="tv-row"></div>`;
  const r = s.querySelector('.tv-row');
  channels.forEach((ch) => r.appendChild(mkTvCard(ch)));
  c.appendChild(s);
}

function renderTVGrid(channels, c, tit) {
  c.innerHTML = `<div class="sec-head-bar"><div class="sec-title-wrap"><span class="sec-bar-accent"></span><h2>${esc(tit)}</h2></div></div><div class="tv-grid fade-in"></div>`;
  const g = c.querySelector('.tv-grid');
  if (!channels.length) { g.innerHTML = '<div class="empty">Nenhum canal encontrado nesta categoria.</div>'; return; }
  channels.forEach((ch) => g.appendChild(mkTvCard(ch)));
}

function mkTvCard(ch) {
  const c = document.createElement('div'); c.className = 'tv-card'; c.tabIndex = 0;
  c.innerHTML = `
    <div class="tv-card-top">
      <span class="live-dot-badge"><i></i> AO VIVO</span>
      <span class="tv-cat-tag">${esc(ch.groupLabel || ch.category)}</span>
    </div>
    <div class="tv-logo-box">
      ${ch.poster ? `<img src="${esc(ch.poster)}" alt="${esc(ch.title)}" loading="lazy">` : '<i class="fas fa-tv tv-logo-fallback"></i>'}
    </div>
    <div class="tv-name">${esc(ch.title)}</div>`;
  const im = c.querySelector('img');
  if (im) im.onerror = () => { im.replaceWith(Object.assign(document.createElement('i'), { className: 'fas fa-tv tv-logo-fallback' })); };
  c.onclick = () => openWatchView(ch, true);
  c.onkeydown = (e) => { if (e.key === 'Enter') openWatchView(ch, true); };
  return c;
}

function addCWRow(c, items) {
  if (!items.length) return;
  const s = document.createElement('section');
  s.innerHTML = `<div class="sec-head-bar"><div class="sec-title-wrap"><span class="sec-bar-accent"></span><h2>Continuar Assistindo</h2></div><button class="sec-action-link" id="cw-clear-inline">Limpar</button></div><div class="cw-row"></div>`;
  const r = s.querySelector('.cw-row');
  items.forEach((it) => r.appendChild(mkCWCard(it)));
  s.querySelector('#cw-clear-inline').onclick = clearAllCW;
  c.appendChild(s);
}

function mkCWCard(i) {
  const c = document.createElement('div'); c.className = 'cw-card'; c.tabIndex = 0;
  const typeLabel = i.type === 'anime' ? 'Anime' : i.type === 'series' ? 'Série' : 'Filme';
  const typeIcon = i.type === 'anime' ? 'fa-bolt' : i.type === 'series' ? 'fa-tv' : 'fa-film';
  const resumeLabel = i.resumeTime ? `Parou em ${i.resumeTime}` : i.season && i.episode ? `T${i.season} • Ep ${i.episode}` : i.episode ? `Ep ${i.episode}` : '';

  c.innerHTML = `
    <div class="cw-thumb-wrap">
      <img src="${esc(i.backdrop || i.poster || PH_WIDE)}" alt="${esc(i.title)}" loading="lazy">
      <span class="cw-type-pill"><i class="fas ${typeIcon}"></i> ${typeLabel}</span>
      <button class="cw-del-b" title="Remover"><i class="fas fa-times"></i></button>
      ${resumeLabel ? `<span class="cw-resume-pill">${esc(resumeLabel)}</span>` : ''}
    </div>
    <div class="cw-title">${esc(i.title)}</div>`;

  const im = c.querySelector('img');
  im.onerror = () => { im.src = i.poster || PH_WIDE; };
  if (i.type !== 'anime' && i.imdbId && !i.backdrop) fMeta(i.imdbId, i.type).then((m) => { if (m?.backdrop) { im.src = m.backdrop; i.backdrop = m.backdrop; } });
  c.onclick = (e) => { if (!e.target.closest('.cw-del-b')) openWatchView(i, true); };
  c.onkeydown = (e) => { if (e.key === 'Enter') openWatchView(i, true); };
  c.querySelector('.cw-del-b').onclick = (e) => { e.stopPropagation(); removeCW(i); c.remove(); toast('Removido.'); };
  return c;
}

function addRow(c, tit, its, t10 = false) {
  if (!its.length) return;
  const s = document.createElement('section');
  s.innerHTML = `<div class="sec-head-bar"><div class="sec-title-wrap"><span class="sec-bar-accent"></span><h2>${esc(tit)}</h2></div></div><div class="c-wrap"><button class="c-arr prev"><i class="fas fa-chevron-left"></i></button><div class="c-row${catalogLoader === 'fade' ? ' fade-stagger' : ''}"></div><button class="c-arr next"><i class="fas fa-chevron-right"></i></button></div>`;
  const r = s.querySelector('.c-row');
  its.forEach((it, idx) => {
    const cd = mkCard(it);
    if (catalogLoader === 'fade') cd.style.animationDelay = `${Math.min(idx * 45, 420)}ms`;
    if (t10) { const w = document.createElement('div'); w.className = 't10'; w.innerHTML = `<span class="t10-n">${idx + 1}</span>`; w.appendChild(cd); r.appendChild(w); }
    else r.appendChild(cd);
  });
  s.querySelector('.prev').onclick = () => r.scrollBy({ left: -r.clientWidth * 0.8, behavior: 'smooth' });
  s.querySelector('.next').onclick = () => r.scrollBy({ left: r.clientWidth * 0.8, behavior: 'smooth' });
  c.appendChild(s);
}

function renderGrid(its, c, tit, isSubArea = false) {
  if (!isSubArea) currentCatalogPool = its;
  c.innerHTML = `<div class="sec-head-bar"><div class="sec-title-wrap"><span class="sec-bar-accent"></span><h2>${esc(tit)}</h2></div></div><div class="grid ${catalogLoader === 'fade' ? 'fade-stagger' : 'fade-in'}"></div>`;
  const g = c.querySelector('.grid');
  if (!its.length) { g.innerHTML = '<div class="empty">Nenhum título encontrado aqui.</div>'; return; }
  its.forEach((i, idx) => {
    const cd = mkCard(i);
    if (catalogLoader === 'fade') cd.style.animationDelay = `${Math.min(idx * 38, 450)}ms`;
    g.appendChild(cd);
  });
}

function mkCard(i) {
  if (i.type === 'tv') return mkTvCard(i);
  const c = document.createElement('div'); c.className = 'card'; c.tabIndex = 0;
  const fav = curP() ? inList(curP().favorites, i) : false;
  const cert = parseCert(i.certification);
  const badge = i.likesCount ? `${i.likesCount} curtidas` : i.type === 'anime' ? 'Anime' : i.type === 'series' ? 'Série' : '';

  c.innerHTML = `
    <img src="${esc(i.poster || PH)}" alt="${esc(i.title)}" loading="lazy">
    ${badge ? `<span class="c-badge ${i.type === 'anime' ? 'ani' : ''}">${esc(badge)}</span>` : ''}
    <button class="fav-b ${fav ? 'active' : ''}" title="Favoritar"><i class="fas fa-heart"></i></button>
    <div class="c-play"><span><i class="fas fa-play"></i></span></div>
    <div class="c-ov">
      <div class="c-tit">${esc(i.title)}</div>
      <div class="c-sub"><span>${esc(i.year)}</span><span style="display:inline-flex;align-items:center;gap:5px;">${cert ? `<span class="cert-badge ${cert.cls}">${cert.code}</span>` : ''}${i.rating ? `<span class="rating-mini" style="color:#fbbf24"><i class="fas fa-star"></i> ${esc(i.rating)}</span>` : ''}</span></div>
    </div>`;

  const im = c.querySelector('img'); im.onerror = () => { im.src = PH; };
  if (i.type !== 'anime' && i.imdbId && (!i.poster || !i.overview)) {
    fMeta(i.imdbId, i.type).then((m) => {
      if (!m) return;
      if (m.poster) { im.src = m.poster; i.poster = m.poster; }
      if (m.backdrop) i.backdrop = m.backdrop;
      if (m.logo) i.logo = m.logo;
      if (m.overview) i.overview = m.overview;
      if (m.rating && !i.rating) i.rating = m.rating;
    });
  }
  c.onclick = (e) => { if (!e.target.closest('.fav-b')) openWatchView(i, true); };
  c.onkeydown = (e) => { if (e.key === 'Enter') openWatchView(i, true); };
  c.querySelector('.fav-b').onclick = (e) => {
    e.stopPropagation();
    const a = togList('favorites', i);
    e.currentTarget.classList.toggle('active', a);
    toast(a ? 'Favoritado!' : 'Removido.');
    if (curDock === 'library') renderLibraryTab(curLibTab);
  };
  return c;
}

async function doSearch(q) {
  if (!q || q.length < 2) return;
  const area = $('#search-results-area');
  showCatalogLoading(area, `Buscando: "${q}"`);

  try {
    if (appMode === 'tv') {
      const chs = (await fetchLiveTVChannels()).filter((c) => isAllowedItem(c) && c.title.toLowerCase().includes(q.toLowerCase()));
      return renderTVGrid(chs, area, `Canais: "${q}"`);
    }
    if (appMode === 'anime') {
      const res = await fetchAniList({ search: q, sort: ['POPULARITY_DESC'] });
      return renderGrid(res.filter(isAllowedItem), area, `Animes: "${q}"`, true);
    }
    let res = [];
    const kidsParams = isKidsMode() ? '&genres=animation&certifications=g,pg,tv-y,tv-y7,tv-g' : '';
    try {
      const [a, b] = await Promise.all([fTrakt('/search/movie?extended=full&query=' + encodeURIComponent(q) + kidsParams), fTrakt('/search/show?extended=full&query=' + encodeURIComponent(q) + kidsParams)]);
      res = [...a.map((x) => normT(x, 'movie')), ...b.map((x) => normT(x, 'series'))];
    } catch (_) {
      const [a, b] = await Promise.all([fCineCat('movie', 'top', q).catch(() => []), fCineCat('series', 'top', q).catch(() => [])]);
      res = [...a, ...b];
    }
    renderGrid(res.filter(isAllowedItem), area, `Resultados: "${q}"`, true);
  } catch (_) { area.innerHTML = '<div class="empty">Erro na busca.</div>'; }
}