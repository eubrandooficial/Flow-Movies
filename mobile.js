/* Mobile: toque na capa -> logo em tela preta -> trailer + detalhes */
const isMobileUI = () => matchMedia('(max-width: 680px)').matches && !document.documentElement.classList.contains('tv-mode');
let titleRun = 0;

const ytId = (u) => (String(u || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1] || null;

async function titleExtras(item) {
  let i = { ...item };
  try {
    if (i.type === 'anime') i = await resolveAniMap(i);
    const kind = i.type === 'movie' || i.format === 'MOVIE' ? 'movie' : 'series';
    let m = {};
    if (i.imdbId) m = (await (await fetch(`${CINE}/meta/${kind}/${i.imdbId}.json`)).json())?.meta || {};
    const cineYt = m.trailers?.[0]?.source || m.trailerStreams?.[0]?.ytId;
    // anime usa o trailer do AniList; filmes e séries usam o do Cinemeta
    i.yt = i.type === 'anime' ? ytId(i.trailerUrl) || cineYt : cineYt || ytId(i.trailerUrl);
    if (!i.yt && i.type === 'anime' && i.anilistId) {
      const r = await fetch(ANILIST, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: `{Media(id:${Number(i.anilistId)}){trailer{id site}}}` }) });
      const t = (await r.json()).data?.Media?.trailer;
      if (t?.site === 'youtube') i.yt = t.id;
    }
    i.logo = i.logo || m.logo;
    i.backdrop = i.backdrop || m.background;
    i.overview = i.overview || m.description;
    i.runtime = i.runtime || m.runtime;
    i.genres = i.genres?.length ? i.genres : m.genres;
    i.cast = m.cast;
  } catch (_) {}
  return i;
}

function closeTitle() {
  titleRun++;
  document.getElementById('tt')?.remove();
  document.body.style.overflow = '';
}


async function openTitle(item) {
  if (!isMobileUI()) return openWatchView(item, true);
  closeTitle();
  const run = titleRun;
  const el = document.createElement('div');
  el.id = 'tt';
  const brand = (i) => (i.logo ? `<img src="${esc(i.logo)}" alt="${esc(i.title)}">` : `<b>${esc(i.title)}</b>`);
  el.innerHTML = `<div class="tt-intro">${brand(item)}</div>`;
  document.body.append(el);
  document.body.style.overflow = 'hidden';
  history.pushState({ tt: 1 }, '');

  const wait = new Promise((r) => setTimeout(r, 2000));
  const data = titleExtras(item).then((i) => {
    if (run === titleRun && i.logo) el.querySelector('.tt-intro').innerHTML = brand(i);
    return i;
  });
  const [i] = await Promise.all([Promise.race([data, new Promise((r) => setTimeout(r, 6000, item))]), wait]);
  if (run !== titleRun) return;

  const src = i.yt ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(i.yt)}?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1` : '';
  const kind = i.type === 'anime' ? 'Anime' : i.type === 'series' ? 'Série' : 'Filme';
  const act = (id, icon, label) => `<button data-a="${id}"><i class="fas fa-${icon}"></i><span>${label}</span></button>`;
  el.innerHTML = `
    <div class="tt-video">${src ? `<iframe src="${src}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
      : `<img src="${esc(i.backdrop || i.poster || PH)}" alt=""><p>Trailer não encontrado</p>`}</div>
    <button class="tt-back" data-a="back" aria-label="Voltar"><i class="fas fa-arrow-left"></i></button>
    <div class="tt-body">
      <div class="tt-logo">${brand(i)}</div>
      <p class="tt-meta">${[i.year, i.runtime, (i.genres || []).slice(0, 2).join(', ')].filter(Boolean).map(esc).join(' · ')}</p>
      <div class="tt-tags">${[kind, i.certification, i.rating && `IMDb ${i.rating}`].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      <button class="tt-play" data-a="play"><i class="fas fa-play"></i> Assistir</button>
      <div class="tt-acts">${act('watchlist', 'bookmark', 'Minha Lista')}${act('favorites', 'heart', 'Favoritar')}${src ? act('sound', 'volume-up', 'Som') : ''}</div>
      <p class="tt-plot">${esc(i.overview || 'Sinopse indisponível.')}</p>
      ${i.cast?.length ? `<h3 class="tt-h">Elenco</h3><p class="tt-meta">${i.cast.slice(0, 6).map(esc).join(' · ')}</p>` : ''}
      <h3 class="tt-h">Parecidos</h3><div class="tt-sim"></div>
    </div>`;
  const near = (currentCatalogPool || []).filter((x) => x.title !== i.title && x.type === i.type && isAllowedItem(x));
  const score = (x) => (x.genres || []).filter((g) => (i.genres || []).includes(g)).length;
  near.sort((a, b) => score(b) - score(a)).slice(0, 9).forEach((x) => {
    const b = document.createElement('button');
    b.innerHTML = `<img src="${esc(x.poster || PH)}" alt="${esc(x.title)}" loading="lazy">`;
    b.onclick = () => openTitle(x);
    el.querySelector('.tt-sim').append(b);
  });
  if (!near.length) el.querySelector('.tt-sim').previousElementSibling.remove();
  if (curP()) ['watchlist', 'favorites'].forEach((k) => el.querySelector(`[data-a="${k}"]`).classList.toggle('on', inList(curP()[k], i)));
  el.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return e.target.closest('.tt-plot')?.classList.toggle('open');
    const a = b.dataset.a;
    if (a === 'back') history.back();
    else if (a === 'play') { closeTitle(); openWatchView(i, true); }
    else if (a === 'sound') {
      const w = el.querySelector('iframe').contentWindow;
      ['unMute', 'playVideo'].forEach((func) => w.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*'));
    } else b.classList.toggle('on', togList(a, i));
  };
}

/* Busca: lista "Em alta" numerada */
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-dock="search"]') || !isMobileUI()) return;
  const area = document.getElementById('search-results-area');
  if (document.getElementById('s-in').value || !currentCatalogPool?.length) return;
  area.innerHTML = '<h3 class="tr-h">Em alta hoje</h3>';
  currentCatalogPool.slice(0, 10).forEach((i, n) => {
    const b = document.createElement('button');
    b.className = 'tr-row';
    b.innerHTML = `<em>${String(n + 1).padStart(2, '0')}</em><img src="${esc(i.poster || PH)}" alt=""><span><b>${esc(i.title)}</b><small>${i.type === 'anime' ? 'Anime' : i.type === 'series' ? 'Série' : 'Filme'} · ${esc(i.year || '')}</small></span>`;
    b.onclick = () => openTitle(i);
    area.append(b);
  });
});

/* Botão "voltar" do Android: fecha a tela atual em vez de sair do site */
const VIEWS = ['watch-view', 'search-overlay', 'library-view', 'profile-hub-view'];
const openView = () => VIEWS.find((id) => document.getElementById(id).style.display !== 'none');
window.addEventListener('popstate', () => {
  if (document.getElementById('tt')) return closeTitle();
  const v = openView();
  if (v) document.querySelector(v === 'watch-view' ? '#watch-back-btn' : '[data-dock="home"]').click();
});
const viewWatcher = new MutationObserver(() => {
  if (openView() && !history.state) history.pushState({ view: 1 }, '');
});
VIEWS.forEach((id) => viewWatcher.observe(document.getElementById(id), { attributes: true, attributeFilter: ['style'] }));

/* Deslizar o destaque para os lados */
let swipeX = null;
const hero = document.getElementById('hero-slot');
hero.addEventListener('touchstart', (e) => { swipeX = e.touches[0].clientX; }, { passive: true });
hero.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - swipeX;
  const dots = [...hero.querySelectorAll('.h-dots button')];
  if (Math.abs(dx) < 50 || !dots.length) return;
  const n = dots.findIndex((d) => d.classList.contains('active'));
  dots[(n + (dx < 0 ? 1 : -1) + dots.length) % dots.length].click();
}, { passive: true });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
