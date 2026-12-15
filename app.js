/* =========================================================
   FLOW MOVIES & ANIME — app.js
   Tela Dedicada do Player, Áudio Dub/Leg, Trailer, Elenco,
   Compartilhamento, Curtidas Globais e Boot Geral
========================================================= */

let curItem = null;
let curS = 1;
let curE = 1;
let autoPlay = true;
let curSrv = 'embedder';
let curLang = 'dub';
let brDomain = localStorage.getItem('flow_br_domain') || 'embedder.net';
let adblockEnabled = localStorage.getItem('flow_adblock') === '1';
let apkNativePlayer = localStorage.getItem('flow_apk_mode') !== '0';
let watchHistoryPushed = false;
let resumeTicker = null;
let resumeSeconds = 0;

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
function parseTimeToSec(str) {
  if (!str) return 0;
  const p = String(str).split(':').map(Number);
  if (p.some(isNaN)) return 0;
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  if (p.length === 2) return p[0] * 60 + p[1];
  return 0;
}
function startResumeTicker() {
  stopResumeTicker();
  resumeTicker = setInterval(() => {
    if ($('#watch-view').style.display === 'none' || !curItem) return;
    resumeSeconds += 15;
    const tStr = fmtTime(resumeSeconds);
    const note = curItem.type === 'series' ? `T${curS}:E${curE} • ${tStr}` : curItem.type === 'anime' ? `Ep ${curE} • ${tStr}` : tStr;
    updateResumePoint(curItem, tStr, note, curItem.type === 'series' ? { season: curS, episode: curE } : curItem.type === 'anime' ? { episode: curE } : {});
    if ($('#resume-input')) $('#resume-input').value = tStr;
  }, 15000);
}
function stopResumeTicker() { clearInterval(resumeTicker); resumeTicker = null; }

const SERVERS = [
  { id: 'embedder', name: 'Embedder BR', tag: 'DUB / LEG' },
  { id: 'superflix', name: 'SuperFlix BR', tag: 'DUB / LEG' },
  { id: 'warezcdn', name: 'WarezCDN BR', tag: 'DUB / LEG' },
  { id: 'vidsrccc', name: 'VidSrc CC', tag: 'MULTI' },
  { id: 'vidsrcpro', name: 'VidSrc Pro', tag: 'HD' },
  { id: 'autoembed', name: 'AutoEmbed', tag: 'MULTI' }
];

function getCleanDomain() {
  const raw = (brDomain || 'embedder.net').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  return raw || 'embedder.net';
}
function setBrDomain(val, notify = true) {
  brDomain = (val || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  localStorage.setItem('flow_br_domain', brDomain);
  if ($('#opt-br-domain')) $('#opt-br-domain').value = brDomain;
  if (notify) { toast(brDomain ? `Domínio BR salvo: ${brDomain}` : 'Domínio BR padrão restaurado.'); scheduleCloudSave(); }
}
function setAdblock(on, notify = true) {
  adblockEnabled = on; localStorage.setItem('flow_adblock', on ? '1' : '0');
  if ($('#tgl-adblock')) $('#tgl-adblock').checked = on;
  applyIframeSandbox();
  if (notify) { toast(on ? 'Bloqueador ativado!' : 'Bloqueador desativado.'); scheduleCloudSave(); }
}
function applyIframeSandbox() {
  const f = $('#p-frame'); if (!f) return;
  if (adblockEnabled) f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation allow-fullscreen');
  else f.removeAttribute('sandbox');
}
function openExternalSafe(url) {
  if (!url || !/^https?:\/\//i.test(url)) return;
  if (apkNativePlayer) {
    try { const w = window.open(url, '_blank', 'noopener,noreferrer'); if (!w) location.href = url; } catch (_) { location.href = url; }
    return;
  }
  const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
  document.body.appendChild(a); a.click(); a.remove();
}

function showLoader(txt = 'Carregando player...') {
  const st = localStorage.getItem('flow_ldr') || 'rings';
  $('#p-ldr').className = 'p-ldr st-' + st; $('#p-ldr-txt').textContent = txt; $('#p-ldr').classList.remove('hide');
}
function hideLoader() { $('#p-ldr').classList.add('hide'); }
function setLoaderStyle(st, notify = true) {
  localStorage.setItem('flow_ldr', st);
  $$('#ldr-preview-grid .ldr-opt').forEach((b) => b.classList.toggle('active', b.dataset.ldr === st));
  if (notify) { toast('Animação atualizada!'); scheduleCloudSave(); }
}

/* =========================================================
   ÁUDIO (DUBLADO / LEGENDADO) & SERVIDORES
========================================================= */
function updateLangUI() {
  $$('#lang-switch-bar .lang-pill').forEach((b) => b.classList.toggle('active', b.dataset.lang === curLang));
}

function getStreamUrl(srv, item, s, e, lang = curLang) {
  const dom = getCleanDomain(), im = item.imdbId, tm = item.tmdbId, ani = item.anilistId, isDub = lang === 'dub';
  const dubQuery = isDub ? 'dublado' : 'legendado', audioTag = isDub ? 'dub' : 'leg';

  if (srv === 'embedder') {
    const base = dom.includes('.') ? dom : 'embedder.net';
    if (item.type === 'anime' && ani && !im && !tm) return `https://${base}/e/anime?anilist=${ani}&ep=${e}&audio=${audioTag}`;
    const id = im || tm;
    if (id) return item.type === 'series' || item.type === 'anime' ? `https://${base}/e/${id}/${s}/${e}?audio=${audioTag}` : `https://${base}/e/${id}?audio=${audioTag}`;
  }
  if (srv === 'superflix') {
    const id = im || tm;
    if (id) return item.type === 'series' || item.type === 'anime' ? `https://superflixapi.top/serie/${id}/${s}/${e}#${audioTag}` : `https://superflixapi.top/filme/${id}#${audioTag}`;
  }
  if (srv === 'warezcdn') {
    if (im) return item.type === 'series' || item.type === 'anime' ? `https://embed.warezcdn.link/serie/${im}/${s}/${e}` : `https://embed.warezcdn.link/filme/${im}`;
  }
  if (srv === 'vidsrccc') {
    if (item.type === 'anime' && ani) return `https://vidsrc.cc/v2/embed/anime/ani${ani}/${e}/${isDub ? 'dub' : 'sub'}`;
    const id = im || tm;
    if (id) return item.type === 'series' || item.type === 'anime' ? `https://vidsrc.cc/v2/embed/tv/${id}/${s}/${e}` : `https://vidsrc.cc/v2/embed/movie/${id}`;
  }
  if (srv === 'vidsrcpro') {
    const id = im || tm;
    if (id) return item.type === 'series' || item.type === 'anime' ? `https://vidsrc.pro/embed/tv/${id}/${s}/${e}` : `https://vidsrc.pro/embed/movie/${id}`;
  }
  if (srv === 'autoembed') {
    const id = im || tm;
    if (id) return item.type === 'series' || item.type === 'anime' ? `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}` : `https://player.autoembed.cc/embed/movie/${id}`;
  }
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${item.title} ${dubQuery} ${item.type !== 'movie' ? 'episodio ' + e : ''}`)}`;
}

function renderServers() {
  const w = $('#srv-row'); w.innerHTML = '';
  SERVERS.forEach((sv) => {
    const b = document.createElement('button'); b.className = 'srv-b' + (curSrv === sv.id ? ' active' : '');
    b.innerHTML = `${esc(sv.name)} <span class="srv-tag">${esc(sv.tag)}</span>`;
    b.onclick = () => { curSrv = sv.id; renderServers(); playCurrentStream(); };
    w.appendChild(b);
  });
}

function playCurrentStream() {
  if (!curItem) return;
  const f = $('#p-frame');
  applyIframeSandbox();
  showLoader(`Carregando (${curLang === 'dub' ? 'Dublado' : 'Legendado'})...`);
  const url = getStreamUrl(curSrv, curItem, curS, curE, curLang);
  f.onload = () => hideLoader();
  setTimeout(hideLoader, 2800);
  f.src = 'about:blank';
  setTimeout(() => { f.src = url; }, 45);

  const cwExtra = { season: curS, episode: curE, lang: curLang };
  if (curItem.type === 'series') {
    $('#now-playing-bar').textContent = `Reproduzindo: T${curS}:E${curE} • ${curLang === 'dub' ? 'Dublado' : 'Legendado'} (${SERVERS.find((x) => x.id === curSrv)?.name})`;
    $('#ctrl-prev-ep').style.display = 'inline-flex';
    $('#ctrl-next-ep').style.display = 'inline-flex';
    addCW(curItem, cwExtra);
  } else if (curItem.type === 'anime') {
    $('#now-playing-bar').textContent = `Reproduzindo: Episódio ${curE} • ${curLang === 'dub' ? 'Dublado' : 'Legendado'}`;
    $('#ctrl-prev-ep').style.display = (curItem.episodes || 1) > 1 ? 'inline-flex' : 'none';
    $('#ctrl-next-ep').style.display = (curItem.episodes || 1) > 1 ? 'inline-flex' : 'none';
    addCW(curItem, cwExtra);
  } else {
    $('#now-playing-bar').textContent = `Reproduzindo: ${curItem.title} • ${curLang === 'dub' ? 'Dublado' : 'Legendado'}`;
    $('#ctrl-prev-ep').style.display = 'none';
    $('#ctrl-next-ep').style.display = 'none';
    addCW(curItem, { lang: curLang });
  }
  startResumeTicker();
}

/* =========================================================
   TRAILER, ELENCO & FILMOGRAPHY DO ATOR
========================================================= */
async function openTrailerModal(item) {
  const box = $('#trailer-box'), meta = $('#trailer-meta'), title = $('#trailer-title');
  title.textContent = `Trailer: ${item.title}`; box.innerHTML = '<div class="empty">Buscando trailer oficial...</div>';
  meta.textContent = [item.year, item.runtime, (item.genres || []).slice(0, 3).join(' • ')].filter(Boolean).join('  |  ');
  $('#trailer-modal').classList.add('open');

  let ytId = null;
  if (item.trailerUrl && item.trailerUrl.includes('v=')) ytId = item.trailerUrl.split('v=')[1].split('&')[0];
  if (!ytId && item.type !== 'anime' && item.imdbId) {
    try {
      const r = await fTrakt(`/${item.type === 'series' ? 'shows' : 'movies'}/${item.imdbId}?extended=full`);
      if (r?.trailer && r.trailer.includes('v=')) ytId = r.trailer.split('v=')[1].split('&')[0];
    } catch (_) {}
  }

  if (ytId) {
    box.innerHTML = `<iframe src="https://www.youtube.com/embed/${esc(ytId)}?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
  } else {
    const q = encodeURIComponent(`${item.title} ${item.year || ''} trailer dublado`);
    box.innerHTML = `<div class="empty" style="padding:36px 20px;"><p style="margin-bottom:14px;">Trailer direto indisponível neste título.</p><button class="btn-hp" id="yt-ext-btn"><i class="fab fa-youtube"></i> Abrir Trailer no YouTube</button></div>`;
    box.querySelector('#yt-ext-btn').onclick = () => openExternalSafe(`https://www.youtube.com/results?search_query=${q}`);
  }
}

async function openActorFilmography(actorName) {
  $('#actor-modal-name').textContent = actorName;
  const grid = $('#actor-films-grid');
  grid.innerHTML = '<div class="empty">Buscando filmes e séries...</div>';
  $('#actor-modal').classList.add('open');

  try {
    const [mRes, sRes] = await Promise.all([
      fCineCat('movie', 'top', actorName).catch(() => []),
      fCineCat('series', 'top', actorName).catch(() => [])
    ]);
    const list = [...mRes, ...sRes].filter(isAllowedItem).slice(0, 18);
    if (!list.length) {
      grid.innerHTML = '<div class="empty">Nenhuma obra encontrada no catálogo para este artista.</div>';
      return;
    }
    grid.innerHTML = '';
    list.forEach((work) => {
      const card = document.createElement('div'); card.className = 'actor-film-card'; card.tabIndex = 0;
      card.innerHTML = `<img src="${esc(work.poster || PH)}" alt="${esc(work.title)}"><div><div class="af-t">${esc(work.title)}</div><div class="af-s">${esc(work.year)} • ${work.type === 'series' ? 'Série' : 'Filme'}</div></div>`;
      card.querySelector('img').onerror = (e) => { e.target.src = PH; };
      card.onclick = () => { $('#actor-modal').classList.remove('open'); openWatchView(work, true); };
      grid.appendChild(card);
    });
  } catch (_) {
    grid.innerHTML = '<div class="empty">Erro ao carregar filmografia.</div>';
  }
}

function renderCastSection(item) {
  const sec = $('#cast-section'), row = $('#cast-row');
  row.innerHTML = '';
  let list = [];
  if (item.castList?.length) list = item.castList;
  else if (Array.isArray(item.cast) && item.cast.length) {
    list = item.cast.slice(0, 14).map((name) => ({ name, role: 'Elenco', photo: null }));
  }

  if (!list.length) { sec.style.display = 'none'; return; }
  sec.style.display = 'block';
  list.forEach((person) => {
    const initials = String(person.name || '?').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    const d = document.createElement('div'); d.className = 'cast-item'; d.tabIndex = 0;
    d.innerHTML = `${person.photo ? `<img class="cast-av" src="${esc(person.photo)}" alt="${esc(person.name)}">` : `<div class="cast-av-ph">${esc(initials)}</div>`}<div class="cast-name">${esc(person.name)}</div><div class="cast-role">${esc(person.role || '')}</div>`;
    if (person.photo) d.querySelector('img').onerror = (e) => { e.target.outerHTML = `<div class="cast-av-ph">${esc(initials)}</div>`; };
    d.onclick = () => openActorFilmography(person.name);
    d.onkeydown = (e) => { if (e.key === 'Enter') openActorFilmography(person.name); };
    row.appendChild(d);
  });
}

/* =========================================================
   TELA DEDICADA DE REPRODUÇÃO (WATCH VIEW)
========================================================= */
async function openWatchView(item, autoStart = true) {
  if (!isAllowedItem(item)) return toast('Bloqueado pela classificação do perfil.');

  $('#browse-view').style.display = 'none';
  $('#search-overlay').style.display = 'none';
  $('#library-view').style.display = 'none';
  $('#profile-hub-view').style.display = 'none';
  $('#watch-view').style.display = 'flex';
  document.body.classList.add('in-watch');
  document.body.classList.remove('in-search');
  window.scrollTo({ top: 0, behavior: 'instant' });

  curItem = item;
  const cwSaved = getCWEntry(item);
  curS = item.season || cwSaved?.season || 1;
  curE = item.episode || cwSaved?.episode || 1;
  curLang = item.lang || cwSaved?.lang || prefLang || 'dub';
  resumeSeconds = parseTimeToSec(cwSaved?.resumeTime || '');
  if ($('#resume-input')) $('#resume-input').value = cwSaved?.resumeTime || '';

  if (!watchHistoryPushed) { history.pushState({ flowWatch: true }, ''); watchHistoryPushed = true; }

  const p = curP();
  const inWatchlist = p ? inList(p.watchlist, item) : false;
  const inFav = p ? inList(p.favorites, item) : false;

  $('#w-title').textContent = item.title;
  $('#w-poster').src = item.poster || PH;
  $('#w-poster').onerror = () => { $('#w-poster').src = PH; };
  $('#w-overview').textContent = item.overview || 'Sinopse indisponível.';
  $('#w-topbar-title').textContent = `${item.title}${item.year ? ` (${item.year})` : ''}`;
  updateWatchPills(item);
  updateLangUI();

  const btnList = $('#w-btn-list'), btnFav = $('#w-btn-fav'), btnLike = $('#w-btn-like');
  btnList.classList.toggle('active', inWatchlist);
  btnList.innerHTML = `<i class="fas ${inWatchlist ? 'fa-check' : 'fa-plus'}"></i> ${inWatchlist ? 'Na Lista' : 'Minha Lista'}`;
  btnFav.classList.toggle('active', inFav);
  btnFav.innerHTML = `<i class="fas fa-heart"></i> ${inFav ? 'Favoritado' : 'Favoritar'}`;

  btnList.onclick = () => {
    const a = togList('watchlist', curItem);
    btnList.classList.toggle('active', a);
    btnList.innerHTML = `<i class="fas ${a ? 'fa-check' : 'fa-plus'}"></i> ${a ? 'Na Lista' : 'Minha Lista'}`;
    toast(a ? 'Adicionado à Minha Lista!' : 'Removido da lista.');
  };
  btnFav.onclick = () => {
    const a = togList('favorites', curItem);
    btnFav.classList.toggle('active', a);
    btnFav.innerHTML = `<i class="fas fa-heart"></i> ${a ? 'Favoritado' : 'Favoritar'}`;
    toast(a ? 'Favoritado!' : 'Removido dos favoritos.');
  };

  $('#w-btn-trailer').onclick = () => openTrailerModal(curItem);
  $('#w-btn-share').onclick = () => shareCurrentTitle();

  if (window.FlowFB) {
    window.FlowFB.getLikeInfo(item).then(({ count, liked }) => {
      $('#w-like-count').textContent = count;
      btnLike.classList.toggle('liked', liked);
    });
    btnLike.onclick = async () => {
      const res = await window.FlowFB.toggleLike(curItem);
      $('#w-like-count').textContent = res.count;
      btnLike.classList.toggle('liked', res.liked);
      toast(res.liked ? 'Você curtiu este título!' : 'Curtida removida.');
    };
  }

  renderServers();
  renderCastSection(item);

  if (item.type === 'anime') {
    $('#s-wrap').style.display = 'block';
    const totalEps = item.episodes || 12;
    $('#s-sel').innerHTML = `<option value="1">Temporada 1 (${totalEps} eps)</option>`;
    buildAnimeEpisodes(totalEps);
    resolveAniMap(item).then((mapped) => { curItem = mapped; if (autoStart) playCurrentStream(); });
  } else if (item.type === 'series') {
    $('#s-wrap').style.display = 'block';
    $('#ep-grid').innerHTML = '<div class="empty">Carregando episódios...</div>';
    if (item.imdbId) {
      fMeta(item.imdbId, 'series').then((meta) => {
        if (meta) {
          curItem = { ...item, ...meta, tmdbId: item.tmdbId };
          $('#w-overview').textContent = curItem.overview || 'Sinopse indisponível.';
          updateWatchPills(curItem);
          renderCastSection(curItem);
        }
        buildSeriesSeasons(curItem.videos || []);
      });
    } else buildSeriesSeasons([]);
  } else {
    $('#s-wrap').style.display = 'none';
    if (item.imdbId && (!item.overview || !item.cast?.length)) {
      fMeta(item.imdbId, 'movie').then((meta) => {
        if (meta) {
          curItem = { ...item, ...meta, tmdbId: item.tmdbId };
          $('#w-overview').textContent = curItem.overview || 'Sinopse indisponível.';
          updateWatchPills(curItem);
          renderCastSection(curItem);
        }
      });
    }
  }

  if (autoStart) playCurrentStream();
}

function updateWatchPills(item) {
  const pills = [];
  const cert = parseCert(item.certification);
  if (cert) pills.push(`<span class="cert-badge ${cert.cls}">${cert.code}</span>`);
  if (item.rating) pills.push(`<span class="w-pill" style="color:#fbbf24"><i class="fas fa-star"></i> ${esc(item.rating)}</span>`);
  if (item.year) pills.push(`<span class="w-pill">${esc(item.year)}</span>`);
  if (item.runtime) pills.push(`<span class="w-pill">${esc(item.runtime)}</span>`);
  if (item.studio) pills.push(`<span class="w-pill">${esc(item.studio)}</span>`);
  (item.genres || []).slice(0, 3).forEach((g) => pills.push(`<span class="w-pill">${esc(g)}</span>`));
  $('#w-pills').innerHTML = pills.join('');
}

function closeWatchView() {
  if ($('#watch-view').style.display === 'none') return;
  stopResumeTicker();
  $('#p-frame').src = 'about:blank';
  $('#watch-view').style.display = 'none';
  document.body.classList.remove('in-watch');

  if (curDock === 'search') $('#search-overlay').style.display = 'block';
  else if (curDock === 'library') { $('#library-view').style.display = 'block'; renderLibraryTab(curLibTab); }
  else if (curDock === 'profile') { $('#profile-hub-view').style.display = 'block'; refreshProfileHub(); }
  else { $('#browse-view').style.display = 'block'; if (curCatTab === 'all') loadCatTab('all'); }
}

function shareCurrentTitle() {
  if (!curItem) return;
  const param = curItem.type === 'anime' && curItem.anilistId ? `anime:${curItem.anilistId}` : curItem.imdbId ? `${curItem.type}:${curItem.imdbId}` : '';
  const shareUrl = param ? `${location.origin}${location.pathname}?watch=${encodeURIComponent(param)}` : location.href;
  const text = `Assista "${curItem.title}" no Flow Movies!`;
  if (navigator.share) {
    navigator.share({ title: curItem.title, text, url: shareUrl }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(`${text} ${shareUrl}`);
    toast('Link copiado para compartilhar!');
  }
}

/* =========================================================
   TEMPORADAS & EPISÓDIOS
========================================================= */
function buildSeriesSeasons(videos) {
  const bySeason = new Map();
  videos.forEach((v) => {
    const sn = Number(v.season);
    if (sn > 0) { if (!bySeason.has(sn)) bySeason.set(sn, []); bySeason.get(sn).push(v); }
  });
  const sel = $('#s-sel'); sel.innerHTML = '';
  const seasons = bySeason.size ? [...bySeason.keys()].sort((a, b) => a - b) : [1];
  if (!seasons.includes(curS)) curS = seasons[0];
  seasons.forEach((sn) => {
    const opt = document.createElement('option'); opt.value = sn; opt.textContent = `Temporada ${sn}`;
    if (sn === curS) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.onchange = () => { curS = Number(sel.value); curE = 1; renderSeriesEpisodes(bySeason.get(curS) || []); playCurrentStream(); };
  renderSeriesEpisodes(bySeason.get(curS) || []);
}

function renderSeriesEpisodes(eps) {
  const g = $('#ep-grid'); g.innerHTML = '';
  const list = eps.length ? eps.sort((a, b) => (a.episode || a.number || 0) - (b.episode || b.number || 0)) : Array.from({ length: 12 }, (_, idx) => ({ episode: idx + 1, title: `Episódio ${idx + 1}` }));
  list.forEach((ep, idx) => {
    const num = Number(ep.episode || ep.number || idx + 1);
    const d = document.createElement('div'); d.className = 'ep' + (num === curE ? ' active' : ''); d.tabIndex = 0;
    d.innerHTML = `<strong>Episódio ${num}</strong><span>${esc(ep.title || ep.name || `Episódio ${num}`)}</span>`;
    d.onclick = () => { curE = num; $$('#ep-grid .ep').forEach((x) => x.classList.remove('active')); d.classList.add('active'); playCurrentStream(); };
    g.appendChild(d);
  });
}

function buildAnimeEpisodes(total) {
  const g = $('#ep-grid'); g.innerHTML = '';
  const count = Math.min(Math.max(1, total), 120);
  for (let n = 1; n <= count; n++) {
    const d = document.createElement('div'); d.className = 'ep' + (n === curE ? ' active' : ''); d.tabIndex = 0;
    d.innerHTML = `<strong>Episódio ${n}</strong><span>${curLang === 'dub' ? 'Dublado' : 'Legendado'}</span>`;
    d.onclick = () => { curE = n; $$('#ep-grid .ep').forEach((x) => x.classList.remove('active')); d.classList.add('active'); playCurrentStream(); };
    g.appendChild(d);
  }
}

/* =========================================================
   BOOT & EVENTOS GLOBAIS
========================================================= */
function initApp() {
  setXmasMode(xmasModeEnabled, false);
  setTheme(localStorage.getItem('flow_th') || 'bw', false);
  setPalette(localStorage.getItem('flow_pal') || 'mono', false);
  setFont(localStorage.getItem('flow_font') || 'jakarta', false);
  setGlassIntensity(localStorage.getItem('flow_glass') || 'max', false);
  setHeaderStyle(localStorage.getItem('flow_hdr_style') || 'glass', false);
  setNavStyle(localStorage.getItem('flow_nav_style') || 'island', false);
  setGridGap(localStorage.getItem('flow_grid_gap') || 'normal', false);
  setDensity(localStorage.getItem('flow_dens') || 'normal', false);
  setRadius(localStorage.getItem('flow_rad') || 'smooth', false);
  setLoaderStyle(localStorage.getItem('flow_ldr') || 'rings', false);
  setCatalogLoader(catalogLoader, false);
  setTvMode(tvModeEnabled, false);

  if ($('#opt-lang')) $('#opt-lang').value = prefLang;
  if ($('#opt-max-rating')) $('#opt-max-rating').value = maxRatingPref;
  if ($('#opt-br-domain')) $('#opt-br-domain').value = brDomain;
  if ($('#tgl-adblock')) $('#tgl-adblock').checked = adblockEnabled;
  if ($('#tgl-click-snd')) $('#tgl-click-snd').checked = clickSoundEnabled;
  if ($('#opt-click-vol')) $('#opt-click-vol').value = String(clickSoundVol);

  loadP();
  renderP();
  setupTVNavigation();

  if (window.FlowFB) window.FlowFB.initAuthListener();

  // Dock Inferior (4 Abas)
  $$('#bottom-dock button').forEach((b) => { b.onclick = () => switchDock(b.dataset.dock); });

  // Modo Filmes & Séries vs Animes
  $$('.mode-btn').forEach((b) => {
    b.onclick = () => {
      applyMode(b.dataset.mode, true);
      if (curDock === 'search' && !$('#s-in').value.trim()) renderSearchDefaultWithTop10();
    };
  });

  // Abas de Categoria
  $$('#cat-tabs-strip .cat-tab').forEach((b) => { b.onclick = () => selectCatTab(b.dataset.ct); });
  $('#sort-sel').onchange = (e) => { sortBy = e.target.value; loadCatTab(curCatTab); };
  $('#random-btn').onclick = pickRandomTitle;

  // Biblioteca
  $$('#lib-tabs .lib-pill').forEach((b) => { b.onclick = () => renderLibraryTab(b.dataset.ltab); });

  // Busca
  $('#so-back').onclick = closeSearchOverlay;
  $('#s-clr').onclick = () => {
    $('#s-in').value = '';
    $('#s-clr').classList.remove('show');
    renderSearchDefaultWithTop10();
    $('#s-in').focus();
  };
  $('#s-in').oninput = (e) => {
    const v = e.target.value;
    $('#s-clr').classList.toggle('show', v.length > 0);
    clearTimeout(sTm);
    if (v.trim().length >= 2) sTm = setTimeout(() => doSearch(v.trim()), 350);
    else renderSearchDefaultWithTop10();
  };
  $('#vk-toggle-btn').onclick = () => {
    const kb = $('#virtual-kb'), hidden = kb.classList.toggle('hidden');
    $('#vk-toggle-btn').classList.toggle('active', !hidden);
  };

  // Player & Controles
  $('#w-back-btn').onclick = closeWatchView;
  $$('#lang-switch-bar .lang-pill').forEach((b) => {
    b.onclick = () => {
      curLang = b.dataset.lang;
      updateLangUI();
      if (curItem?.type === 'anime') buildAnimeEpisodes(curItem.episodes || 12);
      playCurrentStream();
    };
  });
  $('#ctrl-reload').onclick = () => playCurrentStream();
  $('#ctrl-prev-ep').onclick = () => { if (curE > 1) { curE--; playCurrentStream(); } };
  $('#ctrl-next-ep').onclick = () => { curE++; playCurrentStream(); };
  $('#ctrl-ext').onclick = () => { if (curItem) openExternalSafe(getStreamUrl(curSrv, curItem, curS, curE, curLang)); };
  $('#ctrl-fs').onclick = () => { const el = $('#p-box'); if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); };
  $('#save-resume-btn').onclick = () => {
    if (!curItem) return;
    const val = ($('#resume-input').value || '').trim();
    resumeSeconds = parseTimeToSec(val);
    updateResumePoint(curItem, val || fmtTime(resumeSeconds), val, curItem.type === 'series' ? { season: curS, episode: curE } : curItem.type === 'anime' ? { episode: curE } : {});
    toast('Ponto de parada salvo!');
  };

  // Hub de Perfil & Modais
  $('#cur-av').onclick = () => switchDock('profile');
  $('#hub-switch-profile').onclick = () => {
    closeWatchView();
    $('#app').classList.remove('active');
    $('#prof-scr').style.display = 'flex';
    renderP();
  };
  $('#hub-edit-profile').onclick = () => { if (curP()) openPE(curP().id); };
  $('#hub-open-settings').onclick = () => $('#set-mod').classList.add('open');
  $('#hub-clear-cw').onclick = clearAllCW;
  $('#hub-google-btn').onclick = () => { if (window.FlowFB) window.FlowFB.signInWithGoogle(); };
  $('#prof-google-btn').onclick = () => { if (window.FlowFB) window.FlowFB.signInWithGoogle(); };
  $('#btn-cloud-sync').onclick = () => { if (window.FlowFB) { scheduleCloudSave(); toast('Sincronizado na nuvem!'); } };
  $('#btn-cloud-logout').onclick = () => { if (window.FlowFB) window.FlowFB.signOutGoogle(); };

  // Criação / Edição de Perfil
  $('#add-p').onclick = () => openPE(null);
  $$('.ptype-btn').forEach((b) => {
    b.onclick = () => {
      $$('.ptype-btn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      $('#pe-pin-wrap').style.display = b.dataset.ptype === 'kids' ? 'none' : 'block';
    };
  });
  $$('#pe-border-swatches .sw').forEach((s) => {
    s.onclick = () => { $$('#pe-border-swatches .sw').forEach((x) => x.classList.remove('active')); s.classList.add('active'); };
  });
  $('#pe-file').onchange = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const rd = new FileReader(); rd.onload = () => { $('#pe-url').value = rd.result; }; rd.readAsDataURL(f);
  };
  $('#pe-save').onclick = () => {
    const name = ($('#pe-name').value || '').trim(); if (!name) return toast('Digite um nome.');
    const isKids = $('.ptype-btn.active')?.dataset.ptype === 'kids';
    const pin = isKids ? '' : ($('#pe-pin').value || '').replace(/\D/g, '').slice(0, 4);
    const photo = ($('#pe-url').value || '').trim() || (isKids ? AVS[3] : AVS[0]);
    const borderColor = $('#pe-border-swatches .sw.active')?.dataset.pcol || '#ffffff';
    if (editPid) {
      const p = profiles.find((x) => x.id === editPid);
      if (p) Object.assign(p, { name, isKids, pin, photo, borderColor });
    } else {
      profiles.push({ id: 'p_' + Date.now(), name, isKids, pin, photo, borderColor, favorites: [], watchlist: [], continueWatching: [] });
    }
    saveP(); renderP(); $('#pe-mod').classList.remove('open');
    if (curPid && curP()) { $('#cur-av').src = curP().photo; $('#cur-av').style.borderColor = curP().borderColor; refreshProfileHub(); }
    toast('Perfil salvo!');
  };
  $('#pe-del').onclick = () => {
    if (!editPid || profiles.length <= 1) return;
    profiles = profiles.filter((x) => x.id !== editPid);
    saveP(); renderP(); $('#pe-mod').classList.remove('open');
    if (curPid === editPid) { $('#app').classList.remove('active'); $('#prof-scr').style.display = 'flex'; }
    toast('Perfil excluído.');
  };

  // PIN
  $('#pin-confirm').onclick = () => {
    if (!pendingPinProfile) return;
    if ($('#pin-input').value === pendingPinProfile.p.pin) {
      const fn = pendingPinProfile.onSuccess, p = pendingPinProfile.p;
      pendingPinProfile = null; $('#pin-modal').classList.remove('open'); fn(p);
    } else { toast('PIN incorreto.'); $('#pin-input').value = ''; }
  };

  // Configurações & Personalização
  $$('#set-tabs .stab').forEach((t) => {
    t.onclick = () => {
      $$('#set-tabs .stab').forEach((x) => x.classList.remove('active')); t.classList.add('active');
      $$('.set-pane').forEach((p) => p.classList.toggle('active', p.id === `pane-${t.dataset.stab}`));
    };
  });
  $$('.t-opt').forEach((b) => { b.onclick = () => setTheme(b.dataset.th); });
  $$('.pal-btn').forEach((b) => { b.onclick = () => setPalette(b.dataset.pal); });
  $$('#ldr-preview-grid .ldr-opt').forEach((b) => { b.onclick = () => setLoaderStyle(b.dataset.ldr); });
  $('#opt-font').onchange = (e) => setFont(e.target.value);
  $('#opt-glass-blur').onchange = (e) => setGlassIntensity(e.target.value);
  $('#opt-header-style').onchange = (e) => setHeaderStyle(e.target.value);
  $('#opt-nav-style').onchange = (e) => setNavStyle(e.target.value);
  $('#opt-card-size').onchange = (e) => setDensity(e.target.value);
  $('#opt-card-radius').onchange = (e) => setRadius(e.target.value);
  $('#opt-grid-gap').onchange = (e) => setGridGap(e.target.value);
  $('#opt-catalog-loader').onchange = (e) => setCatalogLoader(e.target.value);
  $('#tgl-xmas-mode').onchange = (e) => setXmasMode(e.target.checked);
  $('#tgl-tv-mode').onchange = (e) => setTvMode(e.target.checked);
  $('#tgl-card-glow').onchange = (e) => setCardGlow(e.target.checked);
  $('#tgl-badges').onchange = (e) => setBadgesVisible(e.target.checked);
  $('#tgl-certs').onchange = (e) => setCertsVisible(e.target.checked);
  $('#tgl-ambient').onchange = (e) => setAmbientVisible(e.target.checked);
  $('#opt-lang').onchange = (e) => { prefLang = e.target.value; localStorage.setItem('flow_lang', prefLang); scheduleCloudSave(); };
  $('#opt-max-rating').onchange = (e) => { maxRatingPref = e.target.value; localStorage.setItem('flow_max_rating', maxRatingPref); scheduleCloudSave(); loadCatTab(curCatTab); };
  $('#tgl-adblock').onchange = (e) => setAdblock(e.target.checked);
  $('#opt-br-domain').onchange = (e) => setBrDomain(e.target.value);
  $('#tgl-click-snd').onchange = (e) => { clickSoundEnabled = e.target.checked; localStorage.setItem('flow_click_snd', clickSoundEnabled ? '1' : '0'); };
  $('#opt-click-vol').onchange = (e) => { clickSoundVol = Number(e.target.value); localStorage.setItem('flow_click_vol', String(clickSoundVol)); playClickSound(); };

  // Fechar Modais
  $$('[data-close]').forEach((b) => {
    b.onclick = () => {
      const m = $('#' + b.dataset.close);
      if (m) m.classList.remove('open');
      if (b.dataset.close === 'trailer-modal') $('#trailer-box').innerHTML = '';
    };
  });

  window.addEventListener('popstate', () => {
    if ($('#watch-view').style.display !== 'none') { watchHistoryPushed = false; closeWatchView(); }
  });
}

document.addEventListener('DOMContentLoaded', initApp);