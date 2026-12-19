/* =========================================================
   FLOW MOVIES — extras.js (camada Netflix, carregada depois de app.js e mobile.js)
   - Preview expandido ao passar o mouse (desktop)
   - Toque no pôster abre a página do título no celular (mobile.js)
   - Fileira "Porque você assistiu ..." personalizada
   - Atalhos de teclado no player (F, N, P, C, M)
========================================================= */
(() => {
  const canHover = () => matchMedia('(hover:hover) and (pointer:fine)').matches && !document.documentElement.classList.contains('tv-mode');
  const onMobile = () => typeof isMobileUI === 'function' && isMobileUI() && typeof openTitle === 'function';

  /* ---------- 1. pôsteres: guardam o item e abrem a página do título no celular ---------- */
  const baseMkCard = mkCard;
  mkCard = function (item) {
    const c = baseMkCard(item);
    c._item = item;
    const baseClick = c.onclick;
    c.onclick = (e) => {
      if (onMobile() && !e.target.closest('.fav-b')) return openTitle(item);
      if (baseClick) baseClick.call(c, e);
    };
    return c;
  };

  const basePaintHero = paintHero;
  paintHero = function (item, idx) {
    basePaintHero(item, idx);
    const d = document.querySelector('#hero-slot #hd');
    if (d) d.onclick = () => (onMobile() ? openTitle(item) : openWatchView(item, false));
  };

  /* ---------- 2. preview ao passar o mouse ---------- */
  let hvTm = null, hvEl = null, hvCard = null;

  function hideHv() {
    clearTimeout(hvTm);
    if (hvEl) hvEl.remove();
    hvEl = null; hvCard = null;
  }

  function showHv(card) {
    const item = card._item;
    if (!item || !card.isConnected) return;
    hideHv();
    hvCard = card;
    const r = card.getBoundingClientRect();
    const w = Math.max(300, r.width * 1.55);
    const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
    const p = curP();
    const inW = p ? inList(p.watchlist, item) : false;
    const inF = p ? inList(p.favorites, item) : false;
    const cert = parseCert(item.certification);
    const kind = item.type === 'anime' ? 'Anime' : item.type === 'series' ? 'Série' : 'Filme';
    const meta = [
      cert ? `<span class="cert-badge ${cert.cls}">${cert.code}</span>` : '',
      item.rating ? `<span style="color:#fbbf24"><i class="fas fa-star"></i> ${esc(item.rating)}</span>` : '',
      item.year ? `<span>${esc(item.year)}</span>` : '',
      `<span>${kind}</span>`
    ].join('');

    const el = document.createElement('div');
    el.className = 'hv';
    el.style.width = w + 'px';
    el.style.left = left + 'px';
    el.innerHTML = `
      <div class="hv-img"><img src="${esc(item.backdrop || item.poster || PH_WIDE)}" alt=""><div class="hv-ttl">${esc(item.title)}</div></div>
      <div class="hv-body">
        <div class="hv-btns">
          <button class="hv-play" title="Assistir"><i class="fas fa-play"></i></button>
          <button class="hv-list ${inW ? 'on' : ''}" title="Minha Lista"><i class="fas ${inW ? 'fa-check' : 'fa-plus'}"></i></button>
          <button class="hv-fav ${inF ? 'on' : ''}" title="Favoritar"><i class="fas fa-heart"></i></button>
          <button class="hv-info" title="Detalhes"><i class="fas fa-chevron-down"></i></button>
        </div>
        <div class="hv-meta">${meta}</div>
        ${(item.genres || []).length ? `<div class="hv-gen">${item.genres.slice(0, 3).map(esc).join(' • ')}</div>` : ''}
        ${item.overview ? `<div class="hv-plot">${esc(item.overview)}</div>` : ''}
      </div>`;
    const im = el.querySelector('img');
    im.onerror = () => { im.src = item.poster || PH_WIDE; };

    el.querySelector('.hv-play').onclick = () => { hideHv(); openWatchView(item, true); };
    el.querySelector('.hv-info').onclick = () => { hideHv(); openWatchView(item, false); };
    el.querySelector('.hv-list').onclick = (e) => {
      const a = togList('watchlist', item);
      e.currentTarget.classList.toggle('on', a);
      e.currentTarget.innerHTML = `<i class="fas ${a ? 'fa-check' : 'fa-plus'}"></i>`;
      toast(a ? 'Salvo na Minha Lista!' : 'Removido da lista.');
    };
    el.querySelector('.hv-fav').onclick = (e) => {
      const a = togList('favorites', item);
      e.currentTarget.classList.toggle('on', a);
      toast(a ? 'Favoritado!' : 'Removido.');
    };
    el.onmouseleave = (e) => { if (!(e.relatedTarget && card.contains(e.relatedTarget))) hideHv(); };

    document.body.appendChild(el);
    const h = el.offsetHeight;
    const top = Math.min(Math.max(8, r.top + r.height / 2 - h / 2), innerHeight - h - 8);
    el.style.top = top + 'px';
  }

  document.addEventListener('mouseover', (e) => {
    if (!canHover()) return;
    const card = e.target.closest && e.target.closest('.card');
    if (!card || !card._item || card === hvCard) return;
    clearTimeout(hvTm);
    hvTm = setTimeout(() => showHv(card), 520);
  });
  document.addEventListener('mouseout', (e) => {
    const card = e.target.closest && e.target.closest('.card');
    if (!card || !card._item) return;
    const to = e.relatedTarget;
    if (to && (card.contains(to) || (hvEl && hvEl.contains(to)))) return;
    hideHv();
  });
  window.addEventListener('scroll', hideHv, { passive: true });
  window.addEventListener('blur', hideHv);

  /* ---------- 3. fileira personalizada "Porque você assistiu ..." ---------- */
  let becauseRun = 0;

  async function becauseRow(run) {
    const p = curP(), m = $('#main');
    if (!p || !m || m.querySelector('.skel') || m.querySelector('[data-because]')) return;
    const isAni = appMode === 'anime';
    const last = (p.continueWatching || []).find((x) => typeof x === 'object' && (x.type === 'anime') === isAni && x.genres && x.genres.length);
    if (!last) return;

    const seen = new Set([...(p.continueWatching || []), ...(p.watchlist || [])].filter((x) => typeof x === 'object').map(uid));
    let items = [];
    if (isAni) {
      items = await fetchAniList({ sort: ['POPULARITY_DESC'], genres: [last.genres[0]] });
    } else {
      const gl = last.genres.map((g) => String(g).toLowerCase());
      const gObj = STREAM_GENRES.find((g) => g.id !== 'all' && (gl.includes(String(g.trakt)) || gl.includes(g.id.toLowerCase()) || gl.includes(String(g.cine).toLowerCase())));
      if (!gObj) return;
      const series = last.type === 'series';
      items = await smartCat(series ? '/shows/popular' : '/movies/popular', series ? 'series' : 'movie', series ? 'series' : 'movie', 'top', gObj);
    }
    items = items.filter((x) => !seen.has(uid(x)) && uid(x) !== uid(last)).slice(0, 18);
    if (run !== becauseRun || items.length < 4 || m.querySelector('[data-because]') || m.querySelector('.skel')) return;

    addRow(m, `Porque você assistiu ${last.title}`, items);
    const sec = m.lastElementChild;
    if (!sec) return;
    sec.dataset.because = '1';
    const first = m.firstElementChild;
    const ref = first && first.querySelector('.cw-row') ? first.nextElementSibling : first;
    if (ref && ref !== sec) m.insertBefore(sec, ref);
  }

  const baseLoadCatTab = loadCatTab;
  loadCatTab = async function (ct) {
    const run = ++becauseRun;
    await baseLoadCatTab.apply(this, arguments);
    try {
      if (ct === 'all' && curDock === 'home' && curCatTab === 'all' && selectedGenre === 'all' && sortBy === 'default') await becauseRow(run);
    } catch (_) {}
  };

  /* ---------- 4. atalhos de teclado no player ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
    const wv = $('#watch-view');
    if (!wv || wv.style.display === 'none') return;
    const map = { f: '#ctrl-fs', n: '#ctrl-next-ep', p: '#ctrl-prev-ep', c: '#ctrl-cinema', m: '#watch-save-btn' };
    const sel = map[e.key.toLowerCase()];
    if (sel) { e.preventDefault(); const b = $(sel); if (b) b.click(); }
  });
})();
