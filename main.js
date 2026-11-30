/* =========================================================
   FLOW MOVIES & ANIME — main.js
   Paletas Reais, Funil de Categorias, Perfis & Catálogo
========================================================= */

const TRAKT_ID = '-KuK7V0AKxGKrQga25LIor3r52njL40Voi5remeeFsI';
const TRAKT = 'https://api.trakt.tv';
const CINE = 'https://v3-cinemeta.strem.io';
const ANILIST = 'https://graphql.anilist.co';
const JIKAN = 'https://api.jikan.moe/v4';
const PH = 'https://placehold.co/300x450/08080a/888?text=Sem+Capa';

const AVS = [
  'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=FlowMono&backgroundColor=18181b',
  'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=FlowGold&backgroundColor=d4af37',
  'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=FlowPurp&backgroundColor=7c3aed',
  'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=FlowGreen&backgroundColor=10b981'
];

const STREAM_GENRES = [
  { id: 'all', label: 'Todos', trakt: null, cine: null },
  { id: 'Action', label: 'Ação', trakt: 'action', cine: 'Action' },
  { id: 'Adventure', label: 'Aventura', trakt: 'adventure', cine: 'Adventure' },
  { id: 'Animation', label: 'Animação', trakt: 'animation', cine: 'Animation' },
  { id: 'Comedy', label: 'Comédia', trakt: 'comedy', cine: 'Comedy' },
  { id: 'Crime', label: 'Crime', trakt: 'crime', cine: 'Crime' },
  { id: 'Drama', label: 'Drama', trakt: 'drama', cine: 'Drama' },
  { id: 'Fantasy', label: 'Fantasia', trakt: 'fantasy', cine: 'Fantasy' },
  { id: 'Sci-Fi', label: 'Ficção Científica', trakt: 'science-fiction', cine: 'Sci-Fi' },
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
  { id: 'Horror', label: 'Terror', ani: 'Horror' },
  { id: 'Mystery', label: 'Mistério', ani: 'Mystery' },
  { id: 'Romance', label: 'Romance', ani: 'Romance' },
  { id: 'Sci-Fi', label: 'Ficção', ani: 'Sci-Fi' },
  { id: 'Sports', label: 'Esportes', ani: 'Sports' },
  { id: 'Supernatural', label: 'Sobrenatural', ani: 'Supernatural' }
];

let profiles = [];
let curPid = null;
let editPid = null;
let curTab = 'movies';
let appMode = localStorage.getItem('flow_mode') || 'streaming';
let prefLang = localStorage.getItem('flow_lang') || 'dub';
let catalogLoader = localStorage.getItem('flow_cat_loader') || 'skeleton';
let selectedGenre = 'all';
let sTm = null;
let lastQ = '';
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
   TEMAS, PALETAS REAIS & PERSONALIZAÇÃO
========================================================= */
function setTheme(t, notify = true) {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('flow_th', t);
  $$('.t-opt').forEach((b) => b.classList.toggle('active', b.dataset.th === t));
  if (notify) toast('Tema base atualizado!');
}

function setPalette(pal, notify = true) {
  document.documentElement.setAttribute('data-palette', pal);
  localStorage.setItem('flow_pal', pal);
  $$('.pal-btn').forEach((b) => b.classList.toggle('active', b.dataset.pal === pal));
  if (notify) toast('Paleta aplicada em todo o app!');
}

function setCatalogLoader(mode, notify = true) {
  catalogLoader = mode;
  localStorage.setItem('flow_cat_loader', mode);
  if ($('#opt-catalog-loader')) $('#opt-catalog-loader').value = mode;
  if (notify) toast(mode === 'fade' ? 'Carregamento por Fade de Títulos ativado!' : 'Carregamento por Esqueleto ativado!');
}

function setDensity(d, notify = true) {
  document.documentElement.setAttribute('data-density', d);
  localStorage.setItem('flow_dens', d);
  if ($('#opt-card-size')) $('#opt-card-size').value = d;
  if (notify) toast('Tamanho dos cartões atualizado!');
}

function setRadius(r, notify = true) {
  document.documentElement.setAttribute('data-radius', r);
  localStorage.setItem('flow_rad', r);
  if ($('#opt-card-radius')) $('#opt-card-radius').value = r;
  if (notify) toast('Cantos das capas atualizados!');
}

function setBadgesVisible(on) {
  document.documentElement.classList.toggle('hide-badges', !on);
  localStorage.setItem('flow_badges', on ? '1' : '0');
}

function setAmbientVisible(on) {
  document.documentElement.classList.toggle('no-ambient', !on);
  localStorage.setItem('flow_ambient', on ? '1' : '0');
}

function applyMode(mode, reload = true) {
  appMode = mode;
  selectedGenre = 'all';
  localStorage.setItem('flow_mode', mode);
  document.body.dataset.mode = mode;
  $$('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));

  const isA = mode === 'anime';
  $('#nav-shows').textContent = isA ? 'Em Exibição' : 'Séries';
  $('#nav-rel').textContent = isA ? 'Filmes Anime' : 'Lançamentos';
  $('#bnav-shows span').textContent = isA ? 'Lançando' : 'Séries';
  $('#bnav-rel span').textContent = isA ? 'Filmes' : 'Lançamentos';
  $('#s-in').placeholder = isA ? 'Buscar animes (ex: Naruto, Solo Leveling)...' : 'Buscar filmes ou séries...';

  renderFunnelPills();
  if (reload && $('#app').classList.contains('active')) {
    if (typeof closeWatchView === 'function') closeWatchView();
    switchTab('movies');
  }
}

/* =========================================================
   FUNIL DE CATEGORIAS (GÊNEROS)
========================================================= */
function renderFunnelPills() {
  const wrap = $('#genre-pills');
  if (!wrap) return;
  const list = appMode === 'anime' ? ANIME_GENRES : STREAM_GENRES;
  wrap.innerHTML = '';

  list.forEach((g) => {
    const b = document.createElement('button');
    b.className = 'genre-pill' + (selectedGenre === g.id ? ' active' : '');
    b.textContent = g.label;
    b.onclick = () => selectGenre(g.id);
    wrap.appendChild(b);
  });
  $('#funnel-btn')?.classList.toggle('active', selectedGenre !== 'all');
}

function selectGenre(genreId) {
  selectedGenre = genreId;
  renderFunnelPills();
  if (typeof closeWatchView === 'function') closeWatchView();
  if (curTab === 'mylist') curTab = 'movies';
  loadTab(curTab);
}

/* =========================================================
   PERFIS, LISTAS & CHECKPOINT ("ONDE PAREI")
========================================================= */
function loadP() {
  profiles = JSON.parse(localStorage.getItem('flow_movies_profiles') || '[]');
  profiles.forEach((p) => {
    p.favorites = p.favorites || [];
    p.watchlist = p.watchlist || [];
    p.continueWatching = p.continueWatching || [];
  });
}

const saveP = () => localStorage.setItem('flow_movies_profiles', JSON.stringify(profiles));
const curP = () => profiles.find((p) => p.id === curPid) || null;

const inList = (list, item) =>
  list.some((e) =>
    typeof e === 'object' && e
      ? uid(e) === uid(item) ||
        (item.imdbId && e.imdbId === item.imdbId) ||
        (item.anilistId && e.anilistId === item.anilistId)
      : item.tmdbId && e === item.tmdbId
  );

function togList(key, item) {
  const p = curP();
  if (!p) return false;
  const exists = inList(p[key], item);
  if (exists) {
    p[key] = p[key].filter((e) =>
      typeof e === 'object' && e ? uid(e) !== uid(item) : e !== item.tmdbId
    );
  } else {
    p[key].unshift({
      uid: uid(item),
      imdbId: item.imdbId || null,
      tmdbId: item.tmdbId || null,
      anilistId: item.anilistId || null,
      malId: item.malId || null,
      type: item.type || 'movie',
      format: item.format || '',
      episodes: item.episodes || null,
      title: item.title,
      year: item.year || '',
      poster: item.poster || PH,
      backdrop: item.backdrop || '',
      rating: item.rating || '',
      overview: item.overview || ''
    });
  }
  saveP();
  return !exists;
}

function getCWEntry(item) {
  const p = curP();
  if (!p) return null;
  return p.continueWatching.find((e) => uid(e) === uid(item)) || null;
}

function addCW(item, extra = {}) {
  const p = curP();
  if (!p) return;
  const prev = getCWEntry(item) || {};
  p.continueWatching = p.continueWatching.filter((e) => uid(e) !== uid(item));
  p.continueWatching.unshift({
    uid: uid(item),
    imdbId: item.imdbId || null,
    tmdbId: item.tmdbId || null,
    anilistId: item.anilistId || null,
    malId: item.malId || null,
    type: item.type || 'movie',
    format: item.format || '',
    episodes: item.episodes || null,
    title: item.title,
    year: item.year || '',
    poster: item.poster || PH,
    backdrop: item.backdrop || '',
    rating: item.rating || '',
    overview: item.overview || '',
    resumeTime: prev.resumeTime || '',
    resumeNote: prev.resumeNote || '',
    ...extra
  });
  if (p.continueWatching.length > 18) p.continueWatching.pop();
  saveP();
}

function updateResumePoint(item, timeStr, noteStr, extra = {}) {
  addCW(item, {
    ...extra,
    resumeTime: timeStr,
    resumeNote: noteStr
  });
}

function renderP() {
  const g = $('#p-grid');
  g.innerHTML = '';
  if (!profiles.length) {
    profiles.push({
      id: 'p_' + Date.now(),
      name: 'Visitante',
      photo: AVS[0],
      favorites: [],
      watchlist: [],
      continueWatching: []
    });
    saveP();
  }
  profiles.forEach((p) => {
    const d = document.createElement('div');
    d.className = 'p-card';
    d.innerHTML = `
      <div class="p-av-w"><img src="${esc(p.photo || AVS[0])}" alt="${esc(p.name)}"></div>
      <div class="p-name">${esc(p.name)}</div>
      <button class="p-edit">Editar</button>
    `;
    const im = d.querySelector('img');
    im.onerror = () => { im.src = AVS[0]; };
    const enter = () => {
      curPid = p.id;
      $('#prof-scr').style.display = 'none';
      $('#app').classList.add('active');
      $('#cur-av').src = p.photo || AVS[0];
      $('#cur-av').onerror = () => { $('#cur-av').src = AVS[0]; };
      applyMode(appMode, false);
      switchTab('movies');
    };
    d.querySelector('.p-av-w').onclick = enter;
    d.querySelector('.p-name').onclick = enter;
    d.querySelector('.p-edit').onclick = (e) => {
      e.stopPropagation();
      openPE(p.id);
    };
    g.appendChild(d);
  });
}

function openPE(id) {
  editPid = id;
  $('#pe-file').value = '';
  const p = id ? profiles.find((x) => x.id === id) : null;
  $('#pe-tit').textContent = p ? 'Editar Perfil' : 'Novo Perfil';
  $('#pe-name').value = p ? p.name : '';
  $('#pe-url').value = p ? (p.photo && !p.photo.startsWith('data:') ? p.photo : '') : AVS[0];
  $('#pe-del').style.display = p && profiles.length > 1 ? 'block' : 'none';

  const w = $('#pre-avs');
  w.innerHTML = '';
  AVS.forEach((u) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<img src="${u}" alt="Avatar">`;
    if ($('#pe-url').value === u) b.classList.add('sel');
    b.onclick = () => {
      $$('.pre-avs button').forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      $('#pe-url').value = u;
    };
    w.appendChild(b);
  });
  $('#pe-mod').classList.add('open');
}

/* =========================================================
   APIs STREAMING (TRAKT + CINEMETA)
========================================================= */
const normT = (r, tp = 'movie') => {
  const o = r.movie || r.show || r;
  const im = o.ids?.imdb || null;
  const tm = o.ids?.tmdb || null;
  return {
    uid: im || (tm ? `tmdb-${tm}` : `tk-${o.ids?.trakt}`),
    imdbId: im,
    tmdbId: tm,
    type: r.show ? 'series' : tp,
    title: o.title || 'Sem Título',
    year: o.year || '',
    overview: o.overview || '',
    rating: o.rating ? Number(o.rating).toFixed(1) : '',
    genres: o.genres || [],
    poster: null,
    backdrop: null
  };
};

const normC = (m, tp = 'movie') => {
  const t = m.type === 'series' ? 'series' : tp;
  const im = m.imdb_id || (String(m.id).startsWith('tt') ? m.id : null);
  return {
    uid: im || m.id,
    imdbId: im,
    tmdbId: null,
    type: t,
    title: m.name || 'Sem Título',
    year: m.releaseInfo ? String(m.releaseInfo).split('–')[0] : '',
    overview: m.description || '',
    rating: m.imdbRating || '',
    genres: m.genres || [],
    poster: m.poster || null,
    backdrop: m.background || null,
    cast: m.cast || [],
    director: m.director || [],
    runtime: m.runtime || '',
    videos: m.videos || []
  };
};

async function fTrakt(path) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 4500);
  try {
    const r = await fetch(TRAKT + path, {
      signal: c.signal,
      headers: {
        'Content-Type': 'application/json',
        'trakt-api-version': '2',
        'trakt-api-key': TRAKT_ID
      }
    });
    clearTimeout(t);
    if (!r.ok) throw new Error(r.status);
    return r.json();
  } catch (e) {
    clearTimeout(t);
    throw e;
  }
}

async function fCineCat(tp, cat = 'top', q = null, genre = null) {
  let u = `${CINE}/catalog/${tp}/${cat}.json`;
  if (q) u = `${CINE}/catalog/${tp}/${cat}/search=${encodeURIComponent(q)}.json`;
  else if (genre) u = `${CINE}/catalog/${tp}/${cat}/genre=${encodeURIComponent(genre)}.json`;
  const r = await fetch(u);
  const d = await r.json();
  return (d.metas || []).slice(0, 24).map((m) => normC(m, tp));
}

async function fMeta(im, tp = 'movie') {
  if (!im) return null;
  const k = `${tp}:${im}`;
  if (cache.has(k)) return cache.get(k);
  try {
    const r = await fetch(`${CINE}/meta/${tp}/${im}.json`);
    const d = await r.json();
    if (d?.meta) {
      const n = normC(d.meta, tp);
      cache.set(k, n);
      return n;
    }
  } catch (_) {}
  return null;
}

async function smartCat(tpPath, tp, cTp, cCat, genreObj = null) {
  const gTrakt = genreObj?.trakt;
  const gCine = genreObj?.cine;
  const path = gTrakt ? `${tpPath}${tpPath.includes('?') ? '&' : '?'}genres=${gTrakt}` : tpPath;
  try {
    const r = await fTrakt(path);
    if (Array.isArray(r) && r.length) return r.slice(0, 24).map((x) => normT(x, tp));
  } catch (_) {}
  return fCineCat(cTp, cCat, null, gCine);
}

/* =========================================================
   APIs DE ANIME (ANILIST + PERSONAGENS + JIKAN + ANI.ZIP)
========================================================= */
const ANI_Q = `query($sort:[MediaSort],$status:MediaStatus,$format:MediaFormat,$search:String,$genres:[String]){
  Page(page:1,perPage:24){
    media(type:ANIME,isAdult:false,sort:$sort,status:$status,format:$format,search:$search,genre_in:$genres){
      id idMal format episodes seasonYear averageScore bannerImage description(asHtml:false) genres
      title{romaji english} coverImage{extraLarge large}
      nextAiringEpisode{episode} studios(isMain:true){nodes{name}}
      characters(sort:[ROLE,FAVOURITES_DESC],perPage:12){
        edges{role node{name{full} image{medium}}}
      }
    }
  }
}`;

function normAni(m) {
  const eps =
    m.episodes ||
    (m.nextAiringEpisode ? Math.max(1, m.nextAiringEpisode.episode - 1) : m.format === 'MOVIE' ? 1 : 12);
  const castList = (m.characters?.edges || []).map((ed) => ({
    name: ed.node?.name?.full || 'Desconhecido',
    role: ed.role === 'MAIN' ? 'Principal' : 'Elenco',
    photo: ed.node?.image?.medium || null
  }));
  return {
    uid: `ani-${m.id}`,
    anilistId: m.id,
    malId: m.idMal || null,
    type: 'anime',
    format: m.format || 'TV',
    episodes: eps,
    title: m.title?.english || m.title?.romaji || 'Sem Título',
    year: m.seasonYear || '',
    overview: (m.description || '').replace(/<[^>]+>/g, ''),
    rating: m.averageScore ? (m.averageScore / 10).toFixed(1) : '',
    genres: m.genres || [],
    studio: m.studios?.nodes?.[0]?.name || '',
    castList,
    poster: m.coverImage?.extraLarge || m.coverImage?.large || PH,
    backdrop: m.bannerImage || m.coverImage?.extraLarge || PH
  };
}

async function fetchAniList(vars = {}) {
  try {
    const r = await fetch(ANILIST, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: ANI_Q, variables: vars })
    });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    return (d.data?.Page?.media || []).map(normAni);
  } catch (_) {
    const u = vars.search
      ? `${JIKAN}/anime?q=${encodeURIComponent(vars.search)}&sfw=true&limit=24`
      : `${JIKAN}/top/anime?sfw=true&limit=24`;
    const r = await fetch(u);
    const d = await r.json();
    return (d.data || []).map((x) => ({
      uid: `mal-${x.mal_id}`,
      anilistId: null,
      malId: x.mal_id,
      type: 'anime',
      format: (x.type || 'TV').toUpperCase(),
      episodes: x.episodes || 12,
      title: x.title_english || x.title,
      year: x.year || '',
      overview: x.synopsis || '',
      rating: x.score ? String(x.score) : '',
      genres: (x.genres || []).map((g) => g.name),
      castList: [],
      poster: x.images?.jpg?.large_image_url || PH,
      backdrop: x.images?.jpg?.large_image_url || PH
    }));
  }
}

async function resolveAniMap(item) {
  if (!item.anilistId || (item.imdbId && item.tmdbId)) return item;
  if (aniMapCache.has(item.anilistId)) return { ...item, ...aniMapCache.get(item.anilistId) };
  try {
    const r = await fetch(`https://api.ani.zip/mappings?anilist_id=${item.anilistId}`);
    if (r.ok) {
      const d = await r.json();
      const m = d.mappings || {};
      const mp = {
        imdbId: m.imdb_id || null,
        tmdbId: m.themoviedb_id || null,
        malId: item.malId || m.mal_id || null
      };
      aniMapCache.set(item.anilistId, mp);
      return { ...item, ...mp };
    }
  } catch (_) {}
  return item;
}

/* =========================================================
   HERO BANNER
========================================================= */
async function renderHero(items) {
  clearInterval(hTm);
  const sl = $('#hero-slot');
  if (!items?.length) {
    sl.innerHTML = '';
    return;
  }
  hItems = await Promise.all(
    items.slice(0, 5).map(async (i) =>
      i.type !== 'anime' && i.imdbId && (!i.backdrop || !i.overview)
        ? { ...i, ...((await fMeta(i.imdbId, i.type)) || {}), tmdbId: i.tmdbId }
        : i
    )
  );
  hIdx = 0;
  paintHero(hItems[0], 0);

  if (hItems.length > 1 && localStorage.getItem('flow_hero_auto') !== '0') {
    hTm = setInterval(() => {
      hIdx = (hIdx + 1) % hItems.length;
      paintHero(hItems[hIdx], hIdx);
    }, 7500);
  }
}

function paintHero(i, idx) {
  const sl = $('#hero-slot');
  const inL = curP() ? inList(curP().watchlist, i) : false;
  const tag = i.type === 'anime' ? 'ANIME' : i.type === 'series' ? 'SÉRIE' : 'FILME';

  sl.innerHTML = `
    <div class="hero">
      <img class="h-bg" src="${esc(i.backdrop || i.poster || PH)}" alt="">
      <div class="hero-scrim"></div>
      <div class="hero-in">
        <div class="h-badge"><b>TOP ${idx + 1}</b><span>${tag} • 1080P</span></div>
        <h1 class="h-title">${esc(i.title)}</h1>
        <div class="h-meta">
          ${i.rating ? `<span style="color:#fbbf24"><i class="fas fa-star"></i> ${esc(i.rating)}</span>` : ''}
          <span>${esc(i.year)}</span>
          <span>${esc((i.genres || []).slice(0, 3).join(' • '))}</span>
        </div>
        <p class="h-ov">${esc(i.overview || 'Assista agora em alta definição no Flow Movies.')}</p>
        <div class="h-btns">
          <button class="btn-hp" id="hp"><i class="fas fa-play"></i> Assistir Agora</button>
          <button class="btn-hs" id="hl"><i class="fas ${inL ? 'fa-check' : 'fa-plus'}"></i> Minha Lista</button>
        </div>
      </div>
      <div class="h-dots">${hItems.map((_, n) => `<button class="${n === idx ? 'active' : ''}" data-i="${n}"></button>`).join('')}</div>
    </div>`;

  sl.querySelector('#hp').onclick = () => openWatchView(i, true);
  sl.querySelector('#hl').onclick = (e) => {
    const a = togList('watchlist', i);
    e.currentTarget.innerHTML = `<i class="fas ${a ? 'fa-check' : 'fa-plus'}"></i> Minha Lista`;
    toast(a ? 'Salvo na lista!' : 'Removido da lista.');
  };
  sl.querySelectorAll('.h-dots button').forEach((b) => {
    b.onclick = () => {
      hIdx = +b.dataset.i;
      paintHero(hItems[hIdx], hIdx);
    };
  });
}

/* =========================================================
   NAVEGAÇÃO, LOADERS DO CATÁLOGO, CARROSSÉIS & BUSCA
========================================================= */
function switchTab(t) {
  if (typeof closeWatchView === 'function') closeWatchView();
  curTab = t;
  $$('.b-nav button, .d-nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
  if ($('#s-in').value) {
    $('#s-in').value = '';
    $('#s-clr').classList.remove('show');
    lastQ = '';
  }
  loadTab(t);
  scrollTo({ top: 0, behavior: 'smooth' });
}

function showCatalogLoading(el, label = 'Carregando títulos...') {
  if (catalogLoader === 'fade') {
    el.innerHTML = `
      <div class="title-fade-loader">
        <div class="tfl-word">${esc(label)}</div>
        <div class="tfl-sub">Preparando catálogo em alta definição...</div>
      </div>`;
  } else {
    el.innerHTML = `<div class="grid" style="margin-top:20px">${'<div class="skel"></div>'.repeat(10)}</div>`;
  }
}

async function loadTab(t) {
  const m = $('#main');
  const hs = $('#hero-slot');
  if (t === 'mylist') {
    hs.innerHTML = '';
    clearInterval(hTm);
    return renderMyList();
  }

  const gList = appMode === 'anime' ? ANIME_GENRES : STREAM_GENRES;
  const gObj = selectedGenre !== 'all' ? gList.find((x) => x.id === selectedGenre) : null;
  showCatalogLoading(m, gObj ? `Filtrando: ${gObj.label}` : 'Flow Movies');

  try {
    if (appMode === 'anime') {
      const gVars = gObj?.ani ? { genres: [gObj.ani] } : {};
      if (gObj) {
        const its = await fetchAniList({ sort: ['POPULARITY_DESC'], ...gVars });
        renderHero(its);
        renderGrid(its, m, `Animes: ${gObj.label}`, 'fa-filter');
        return;
      }
      if (t === 'movies') {
        const [tr, air, pop, mov] = await Promise.all([
          fetchAniList({ sort: ['TRENDING_DESC'] }),
          fetchAniList({ sort: ['POPULARITY_DESC'], status: 'RELEASING' }),
          fetchAniList({ sort: ['SCORE_DESC'] }),
          fetchAniList({ sort: ['POPULARITY_DESC'], format: 'MOVIE' })
        ]);
        renderHero(tr);
        m.innerHTML = '';
        const cw = (curP()?.continueWatching || []).filter((x) => x.type === 'anime');
        if (cw.length) addRow(m, 'Continuar Assistindo', 'fa-history', cw);
        addRow(m, 'Top 10 Animes Agora', 'fa-trophy', tr.slice(0, 10), true);
        addRow(m, 'Animes em Lançamento', 'fa-bolt', air);
        addRow(m, 'Melhores Avaliados', 'fa-star', pop);
        addRow(m, 'Filmes de Anime', 'fa-film', mov);
      } else {
        const map = {
          shows: [{ sort: ['TRENDING_DESC'], status: 'RELEASING' }, 'Animes em Exibição', 'fa-bolt'],
          popular: [{ sort: ['POPULARITY_DESC'] }, 'Animes Mais Populares', 'fa-fire'],
          releases: [{ sort: ['TRENDING_DESC'], format: 'MOVIE' }, 'Filmes de Anime', 'fa-film']
        }[t];
        const its = await fetchAniList(map[0]);
        renderHero(its);
        renderGrid(its, m, map[1], map[2]);
      }
      return;
    }

    if (gObj) {
      const isShowTab = t === 'shows';
      const its = await smartCat(
        isShowTab ? '/shows/popular' : '/movies/popular',
        isShowTab ? 'series' : 'movie',
        isShowTab ? 'series' : 'movie',
        'top',
        gObj
      );
      renderHero(its);
      renderGrid(its, m, `${isShowTab ? 'Séries' : 'Filmes'}: ${gObj.label}`, 'fa-filter');
      return;
    }

    if (t === 'movies') {
      const [mv, pop, rel, sh] = await Promise.all([
        smartCat('/movies/trending', 'movie', 'movie', 'top'),
        smartCat('/movies/watched/weekly', 'movie', 'movie', 'imdbRating'),
        smartCat('/movies/anticipated', 'movie', 'movie', 'year'),
        smartCat('/shows/trending', 'series', 'series', 'top')
      ]);
      renderHero(mv);
      m.innerHTML = '';
      const cw = (curP()?.continueWatching || []).filter((x) => x.type !== 'anime');
      if (cw.length) addRow(m, 'Continuar Assistindo', 'fa-history', cw);
      addRow(m, 'Top 10 Hoje', 'fa-trophy', mv.slice(0, 10), true);
      addRow(m, 'Filmes em Alta', 'fa-film', mv);
      addRow(m, 'Séries em Destaque', 'fa-tv', sh);
      addRow(m, 'Mais Aclamados', 'fa-star', pop);
      addRow(m, 'Lançamentos', 'fa-rocket', rel);
    } else {
      const cfg = {
        shows: ['/shows/trending', 'series', 'series', 'top', 'Séries em Alta', 'fa-tv'],
        popular: ['/movies/watched/weekly', 'movie', 'movie', 'imdbRating', 'Mais Populares', 'fa-fire'],
        releases: ['/movies/anticipated', 'movie', 'movie', 'year', 'Lançamentos', 'fa-star']
      }[t];
      const its = await smartCat(cfg[0], cfg[1], cfg[2], cfg[3]);
      renderHero(its);
      renderGrid(its, m, cfg[4], cfg[5]);
    }
  } catch (_) {
    hs.innerHTML = '';
    m.innerHTML = '<div class="empty">Erro ao carregar catálogo. Tente novamente.</div>';
  }
}

function addRow(c, tit, ico, its, t10 = false) {
  if (!its.length) return;
  const s = document.createElement('section');
  s.innerHTML = `
    <h2 class="sec-t"><i class="fas ${ico}"></i> ${esc(tit)}</h2>
    <div class="c-wrap">
      <button class="c-arr prev"><i class="fas fa-chevron-left"></i></button>
      <div class="c-row${catalogLoader === 'fade' ? ' fade-stagger' : ''}"></div>
      <button class="c-arr next"><i class="fas fa-chevron-right"></i></button>
    </div>`;
  const r = s.querySelector('.c-row');
  its.forEach((it, idx) => {
    const cd = mkCard(it);
    if (catalogLoader === 'fade') cd.style.animationDelay = `${Math.min(idx * 45, 420)}ms`;
    if (t10) {
      const w = document.createElement('div');
      w.className = 't10';
      w.innerHTML = `<span class="t10-n">${idx + 1}</span>`;
      w.appendChild(cd);
      r.appendChild(w);
    } else {
      r.appendChild(cd);
    }
  });
  s.querySelector('.prev').onclick = () => r.scrollBy({ left: -r.clientWidth * 0.8, behavior: 'smooth' });
  s.querySelector('.next').onclick = () => r.scrollBy({ left: r.clientWidth * 0.8, behavior: 'smooth' });
  c.appendChild(s);
}

function renderGrid(its, c, tit, ico = 'fa-film') {
  c.innerHTML = `<h2 class="sec-t"><i class="fas ${ico}"></i> ${esc(tit)}</h2><div class="grid ${catalogLoader === 'fade' ? 'fade-stagger' : 'fade-in'}"></div>`;
  const g = c.querySelector('.grid');
  if (!its.length) {
    g.innerHTML = '<div class="empty">Nenhum título encontrado.</div>';
    return;
  }
  its.forEach((i, idx) => {
    const cd = mkCard(i);
    if (catalogLoader === 'fade') cd.style.animationDelay = `${Math.min(idx * 38, 450)}ms`;
    g.appendChild(cd);
  });
}

function renderMyList() {
  const m = $('#main');
  const p = curP();
  const wl = (p?.watchlist || []).filter((x) => typeof x === 'object');
  const fv = (p?.favorites || []).filter((x) => typeof x === 'object');
  m.innerHTML = '';
  if (!wl.length && !fv.length) {
    m.innerHTML =
      '<h2 class="sec-t"><i class="fas fa-bookmark"></i> Minha Lista</h2><div class="empty">Sua lista está vazia. Salve filmes, séries ou animes para assistir depois.</div>';
    return;
  }
  if (wl.length) {
    const d = document.createElement('div');
    renderGrid(wl, d, 'Salvos na Lista', 'fa-bookmark');
    m.appendChild(d);
  }
  if (fv.length) {
    const d = document.createElement('div');
    renderGrid(fv, d, 'Favoritos', 'fa-heart');
    m.appendChild(d);
  }
}

function mkCard(i) {
  const c = document.createElement('div');
  c.className = 'card';
  const fav = curP() ? inList(curP().favorites, i) : false;
  const badge = i.type === 'anime' ? 'Anime' : i.type === 'series' ? 'Série' : '1080p';
  const resumeLabel = i.resumeTime
    ? `Parou em ${i.resumeTime}`
    : i.season && i.episode
      ? `T${i.season} • Ep ${i.episode}`
      : i.episode
        ? `Ep ${i.episode}`
        : '';

  c.innerHTML = `
    <img src="${esc(i.poster || PH)}" alt="${esc(i.title)}" loading="lazy">
    <span class="c-badge ${i.type === 'anime' ? 'ani' : ''}">${badge}</span>
    <button class="fav-b ${fav ? 'active' : ''}" title="Favoritar"><i class="fas fa-heart"></i></button>
    ${resumeLabel ? `<div class="resume-chip">${esc(resumeLabel)}</div>` : ''}
    <div class="c-play"><span><i class="fas fa-play"></i></span></div>
    <div class="c-ov">
      <div class="c-tit">${esc(i.title)}</div>
      <div class="c-sub">
        <span>${esc(i.year)}</span>
        ${i.rating ? `<span class="rating-mini" style="color:#fbbf24"><i class="fas fa-star"></i> ${esc(i.rating)}</span>` : ''}
      </div>
    </div>`;

  const im = c.querySelector('img');
  im.onerror = () => { im.src = PH; };

  if (i.type !== 'anime' && i.imdbId && (!i.poster || !i.overview)) {
    fMeta(i.imdbId, i.type).then((m) => {
      if (!m) return;
      if (m.poster) { im.src = m.poster; i.poster = m.poster; }
      if (m.backdrop) i.backdrop = m.backdrop;
      if (m.overview) i.overview = m.overview;
      if (m.rating && !i.rating) i.rating = m.rating;
    });
  }

  c.onclick = (e) => {
    if (!e.target.closest('.fav-b')) openWatchView(i, true);
  };
  c.querySelector('.fav-b').onclick = (e) => {
    e.stopPropagation();
    const a = togList('favorites', i);
    e.currentTarget.classList.toggle('active', a);
    toast(a ? 'Favoritado!' : 'Removido.');
    if (curTab === 'mylist') renderMyList();
  };
  return c;
}

async function doSearch(q) {
  if (typeof closeWatchView === 'function') closeWatchView();
  lastQ = q;
  $('#hero-slot').innerHTML = '';
  clearInterval(hTm);
  const m = $('#main');
  showCatalogLoading(m, `Buscando: "${q}"`);

  try {
    if (appMode === 'anime') {
      const res = await fetchAniList({ search: q, sort: ['POPULARITY_DESC'] });
      return renderGrid(res, m, `Animes: "${q}"`, 'fa-search');
    }
    let res = [];
    try {
      const [a, b] = await Promise.all([
        fTrakt('/search/movie?query=' + encodeURIComponent(q)),
        fTrakt('/search/show?query=' + encodeURIComponent(q))
      ]);
      res = [...a.map((x) => normT(x, 'movie')), ...b.map((x) => normT(x, 'series'))];
    } catch (_) {
      const [a, b] = await Promise.all([
        fCineCat('movie', 'top', q).catch(() => []),
        fCineCat('series', 'top', q).catch(() => [])
      ]);
      res = [...a, ...b];
    }
    renderGrid(res, m, `Resultados: "${q}"`, 'fa-search');
  } catch (_) {
    m.innerHTML = '<div class="empty">Erro na busca.</div>';
  }
}