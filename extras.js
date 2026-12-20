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

/* =========================================================
   5. SELETOR DE FOTO DE PERFIL — personagens de filmes, séries,
      animes, desenhos, Disney, Pokémon e avatares customizados
   Fontes (sem chave de API): Trakt (em alta), Cinemeta, TVMaze,
   AniList, Disney API, PokeAPI, Wikipedia e DiceBear.
========================================================= */
(() => {
  const RK = 'flow_recent_avs';
  const J = async (u, o = {}) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 10000);
    try { const r = await fetch(u, { ...o, signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
    finally { clearTimeout(t); }
  };
  const TK = (p) => J(TRAKT + p, { headers: { 'Content-Type': 'application/json', 'trakt-api-version': '2', 'trakt-api-key': TRAKT_ID } });
  const AL = async (query, variables) => (await J(ANILIST, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) })).data;
  const cache = {};
  const memo = (k, f) => cache[k] || (cache[k] = f().catch((e) => { delete cache[k]; throw e; }));
  const poster = (id) => `https://images.metahub.space/poster/small/${id}/img`;
  const enc = encodeURIComponent;

  /* ---------- fontes de dados ---------- */
  const wikiPhoto = async (name) => {
    try {
      const d = await J(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${enc(name + ' actor')}&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=300&format=json&origin=*`);
      return (Object.values(d.query?.pages || {})[0] || {}).thumbnail?.source || null;
    } catch (_) { return null; }
  };
  const castOf = (type, imdb) => memo(`cast${imdb}`, async () => {
    const m = (await J(`${CINE}/meta/${type}/${imdb}.json`)).meta || {};
    let c = (m.app_extras?.cast || []).filter((x) => x.photo).map((x) => ({ n: x.character || x.name, s: x.name, img: x.photo }));
    if (c.length < 6 && m.cast?.length) {
      const have = new Set(c.map((x) => x.s));
      const extra = await Promise.all(m.cast.filter((n) => !have.has(n)).slice(0, 12).map(async (n) => ({ n, s: 'Elenco', img: await wikiPhoto(n) })));
      c = c.concat(extra.filter((x) => x.img));
    }
    return c;
  });
  const tvmCast = (cast) => {
    const seen = new Set();
    return cast.filter((x) => x.character?.image && !seen.has(x.character.id) && seen.add(x.character.id))
      .map((x) => ({ n: x.character.name, s: x.person?.name || '', th: x.character.image.medium, img: x.character.image.original || x.character.image.medium }));
  };
  const showChars = (imdb) => memo(`show${imdb}`, async () => {
    try {
      const s = await J(`https://api.tvmaze.com/lookup/shows?imdb=${imdb}`);
      const c = tvmCast(await J(`https://api.tvmaze.com/shows/${s.id}/cast`));
      if (c.length) return c;
    } catch (_) {}
    return castOf('series', imdb);
  });
  const mkMovie = (t, s, imdb, img) => ({ t, s, img: img || poster(imdb), chars: () => castOf('movie', imdb) });
  const mkShow = (t, s, imdb, img) => ({ t, s, img: img || poster(imdb), chars: () => showChars(imdb) });
  const mkTvm = (s) => ({ t: s.name, s: (s.premiered || '').slice(0, 4), img: s.image?.medium, chars: () => memo(`tvm${s.id}`, async () => tvmCast(await J(`https://api.tvmaze.com/shows/${s.id}/cast`))) });
  const aniChars = (id) => memo(`ani${id}`, async () => {
    const d = await AL('query($id:Int){Media(id:$id){characters(sort:FAVOURITES_DESC,perPage:40){nodes{name{full} image{large medium}}}}}', { id });
    return (d.Media?.characters?.nodes || []).filter((x) => x.image?.large && !/default\.jpg/.test(x.image.large)).map((x) => ({ n: x.name.full, th: x.image.medium, img: x.image.large }));
  });
  const TOONS = ['Rick and Morty', 'The Simpsons', 'SpongeBob SquarePants', 'Adventure Time', 'Gravity Falls', 'Steven Universe', 'Avatar: The Last Airbender', 'South Park', 'Family Guy', 'Teen Titans Go', 'The Amazing World of Gumball', 'Regular Show', 'Phineas and Ferb', 'Futurama', 'Invincible', 'Arcane', 'Ben 10', 'The Fairly OddParents', 'Scooby-Doo', 'Batman: The Animated Series'];

  const src = {
    trendMovies: () => memo('tm', async () => (await TK('/movies/trending?limit=18')).map((r) => r.movie).filter((m) => m.ids?.imdb).map((m) => mkMovie(m.title, m.year, m.ids.imdb))),
    trendShows: () => memo('ts', async () => (await TK('/shows/trending?limit=18')).map((r) => r.show).filter((m) => m.ids?.imdb).map((m) => mkShow(m.title, m.year, m.ids.imdb))),
    movies: (q) => q.length < 2 ? src.trendMovies() : J(`${CINE}/catalog/movie/top/search=${enc(q)}.json`).then((d) => (d.metas || []).filter((m) => /^tt/.test(m.id)).slice(0, 24).map((m) => mkMovie(m.name, m.year || m.releaseInfo, m.id, m.poster))),
    shows: (q) => q.length < 2 ? src.trendShows() : J(`https://api.tvmaze.com/search/shows?q=${enc(q)}`).then((d) => d.slice(0, 24).map((x) => mkTvm(x.show))),
    anime: (q) => memo(`an${q}`, async () => {
      const d = await AL('query($s:String,$sort:[MediaSort]){Page(perPage:24){media(search:$s,type:ANIME,sort:$sort,isAdult:false){id title{romaji english} seasonYear coverImage{large}}}}', { s: q || null, sort: [q ? 'SEARCH_MATCH' : 'TRENDING_DESC'] });
      return d.Page.media.map((m) => ({ t: m.title.english || m.title.romaji, s: m.seasonYear || '', img: m.coverImage.large, chars: () => aniChars(m.id) }));
    }),
    toons: (q) => q.length < 2
      ? memo('toons', async () => (await Promise.all(TOONS.map((n) => J(`https://api.tvmaze.com/singlesearch/shows?q=${enc(n)}`).then(mkTvm).catch(() => null)))).filter(Boolean))
      : J(`https://api.tvmaze.com/search/shows?q=${enc(q)}`).then((d) => d.slice(0, 24).map((x) => mkTvm(x.show))),
    disney: async (q, page) => {
      const d = await J(`https://api.disneyapi.dev/character?pageSize=50&${q ? 'name=' + enc(q) : 'page=' + page}`);
      const arr = Array.isArray(d.data) ? d.data : d.data ? [d.data] : [];
      return arr.filter((x) => x.imageUrl).map((x) => ({ n: x.name, s: (x.films || [])[0] || (x.tvShows || [])[0] || '', img: x.imageUrl }));
    },
    poke: () => memo('poke', async () => (await J('https://pokeapi.co/api/v2/pokemon?limit=600')).results.map((p) => {
      const id = p.url.match(/\/(\d+)\/?$/)[1];
      return { n: p.name.charAt(0).toUpperCase() + p.name.slice(1), s: '#' + id, img: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png` };
    }))
  };

  /* ---------- estado e interface ---------- */
  const TABS = [
    { id: 'trend', l: 'Em alta', i: 'fa-fire', ph: '' },
    { id: 'movie', l: 'Filmes', i: 'fa-film', ph: 'Buscar filme (ex: Doomsday, Batman)...' },
    { id: 'series', l: 'Séries', i: 'fa-tv', ph: 'Buscar série (ex: Breaking Bad)...' },
    { id: 'anime', l: 'Animes', i: 'fa-dragon', ph: 'Buscar anime (ex: Naruto, One Piece)...' },
    { id: 'toon', l: 'Desenhos', i: 'fa-hat-wizard', ph: 'Buscar desenho (ex: Gumball)...' },
    { id: 'disney', l: 'Disney', i: 'fa-wand-magic-sparkles', ph: 'Buscar personagem Disney...' },
    { id: 'poke', l: 'Pokémon', i: 'fa-circle-dot', ph: 'Buscar Pokémon...' },
    { id: 'style', l: 'Estilos', i: 'fa-palette', ph: 'Digite um nome para gerar avatares...' }
  ];
  const STYLES = ['adventurer', 'avataaars', 'big-ears', 'bottts', 'fun-emoji', 'lorelei', 'micah', 'notionists', 'open-peeps', 'pixel-art', 'thumbs', 'croodles'];
  const BGS = ['b6e3f4', 'c0aede', 'ffd5dc', 'ffdfbf', 'd4af37', '10b981', '18181b', 'e50914'];
  const S = { tab: 'trend', q: '', item: null, sel: null, mode: {}, style: 'adventurer', bg: 'b6e3f4', seeds: [], dpage: 1 + Math.floor(Math.random() * 140) };
  let tok = 0, qTm = null;

  const root = document.createElement('div');
  root.className = 'avp'; root.id = 'avp';
  root.innerHTML = `<div class="avp-box">
    <div class="avp-head"><h3><i class="fas fa-user-astronaut"></i> Escolher foto de perfil</h3><button class="avp-x" id="avp-x" aria-label="Fechar">&times;</button></div>
    <div id="avp-recent" class="avp-recent"></div>
    <div id="avp-tabs" class="avp-tabs"></div>
    <div id="avp-sbar" class="avp-sbar"><i class="fas fa-search"></i><input id="avp-q" autocomplete="off"></div>
    <div id="avp-body" class="avp-body"></div>
    <div id="avp-foot" class="avp-foot"></div>
  </div>`;
  document.body.appendChild(root);
  const $a = (s) => root.querySelector(s);

  $a('#avp-tabs').innerHTML = TABS.map((t) => `<button type="button" data-t="${t.id}"><i class="fas ${t.i}"></i> ${t.l}</button>`).join('');
  $a('#avp-tabs').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S.tab = b.dataset.t; S.q = ''; S.item = null; S.sel = null; $a('#avp-q').value = ''; paintFoot(); render();
  };
  $a('#avp-q').oninput = (e) => { clearTimeout(qTm); qTm = setTimeout(() => { S.q = e.target.value; S.item = null; render(); }, 420); };
  $a('#avp-x').onclick = close;
  root.addEventListener('mousedown', (e) => { if (e.target === root) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('open')) close(); });

  const borderCol = () => S.mode.border ? S.mode.border() : (curP()?.borderColor || '#ffffff');
  const recents = () => { try { return JSON.parse(localStorage.getItem(RK) || '[]'); } catch (_) { return []; } };

  function paintRecent() {
    const r = recents(), w = $a('#avp-recent');
    w.style.display = r.length ? 'flex' : 'none';
    w.innerHTML = r.length ? '<span>Recentes</span>' : '';
    r.forEach((x) => {
      const b = document.createElement('button'); b.type = 'button'; b.title = x.n || '';
      b.innerHTML = `<img src="${esc(x.img)}" alt="" referrerpolicy="no-referrer">`;
      b.onclick = () => select(x, null);
      w.appendChild(b);
    });
  }

  function paintFoot() {
    const f = $a('#avp-foot'), c = S.sel;
    f.classList.toggle('show', Boolean(c));
    if (!c) { f.innerHTML = ''; return; }
    f.innerHTML = `<img class="avp-prev" style="border-color:${esc(borderCol())}" src="${esc(c.img)}" alt="" referrerpolicy="no-referrer">
      <div class="avp-fi"><b>${esc(c.n || 'Avatar')}</b><small>${esc(c.s || 'Pré-visualização do perfil')}</small></div>
      <button type="button" id="avp-use"><i class="fas fa-check"></i> Usar esta foto</button>`;
    $a('#avp-use').onclick = () => apply(c.img);
  }

  function select(c, el) {
    S.sel = c;
    root.querySelectorAll('.avp-c.sel').forEach((x) => x.classList.remove('sel'));
    if (el) el.classList.add('sel');
    paintFoot();
  }

  function apply(url) {
    try {
      const r = recents().filter((x) => x.img !== url);
      r.unshift({ img: url, n: S.sel?.n || '' });
      localStorage.setItem(RK, JSON.stringify(r.slice(0, 12)));
    } catch (_) {}
    const mode = S.mode; close();
    if (mode.cb) return mode.cb(url);
    const p = curP(); if (!p) return;
    p.photo = url; saveP(); renderP(); refreshProfileHub();
    const ca = $('#cur-av'); if (ca) ca.src = url;
    toast('Foto de perfil atualizada!');
  }

  function open(mode) {
    S.mode = mode || {}; S.item = null; S.sel = null; S.q = ''; $a('#avp-q').value = '';
    paintRecent(); paintFoot(); render();
    root.classList.add('open'); document.documentElement.classList.add('avp-lock');
  }
  function close() { root.classList.remove('open'); document.documentElement.classList.remove('avp-lock'); tok++; }

  const chip = (html, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'avp-chip ' + cls; b.innerHTML = html; return b; };
  const head = (t) => { const h = document.createElement('div'); h.className = 'avp-h'; h.textContent = t; return h; };

  function titleCard(it) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'avp-t';
    b.innerHTML = `<img loading="lazy" referrerpolicy="no-referrer" src="${esc(it.img || PH)}" alt=""><b>${esc(it.t)}</b><small>${esc(it.s || '')}</small>`;
    b.querySelector('img').onerror = (e) => { e.target.src = PH; };
    b.onclick = () => { S.item = it; S.sel = null; paintFoot(); render(); };
    return b;
  }
  const titleGrid = (items, row) => { const g = document.createElement('div'); g.className = row ? 'avp-row' : 'avp-grid'; items.forEach((i) => g.appendChild(titleCard(i))); return g; };

  function addChars(grid, list) {
    list.forEach((c) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'avp-c';
      b.innerHTML = `<img loading="lazy" referrerpolicy="no-referrer" src="${esc(c.th || c.img)}" alt="">${c.n ? `<b>${esc(c.n)}</b>` : ''}${c.s ? `<small>${esc(c.s)}</small>` : ''}`;
      b.querySelector('img').onerror = () => b.remove();
      b.onclick = () => select(c, b);
      grid.appendChild(b);
    });
  }
  function charsView(body, list, more) {
    const g = document.createElement('div'); g.className = 'avp-grid avp-chars';
    addChars(g, list); body.appendChild(g);
    if (more) {
      const m = chip('<i class="fas fa-plus"></i> Mostrar mais', 'avp-more');
      m.onclick = async () => {
        m.disabled = true;
        try { const n = await more(); if (!n || !n.length) m.remove(); else { addChars(g, n); m.disabled = false; } } catch (_) { m.disabled = false; }
      };
      body.appendChild(m);
    }
  }
  const empty = (body, msg) => { body.innerHTML = `<div class="avp-empty">${msg}</div>`; };

  async function render() {
    const run = ++tok, body = $a('#avp-body'), tab = S.tab, q = S.q.trim();
    $a('#avp-tabs').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    const tdef = TABS.find((t) => t.id === tab);
    $a('#avp-sbar').style.display = tab === 'trend' || S.item ? 'none' : 'flex';
    $a('#avp-q').placeholder = tdef.ph;
    body.innerHTML = '<div class="avp-load"><i class="fas fa-circle-notch fa-spin"></i></div>';
    try {
      if (S.item) {
        const list = await S.item.chars();
        if (run !== tok) return;
        body.innerHTML = '';
        const bar = document.createElement('div'); bar.className = 'avp-bar';
        const back = chip('<i class="fas fa-arrow-left"></i> Voltar');
        back.onclick = () => { S.item = null; S.sel = null; paintFoot(); render(); };
        bar.append(back); const sp = document.createElement('b'); sp.textContent = S.item.t; bar.append(sp);
        body.appendChild(bar);
        if (!list.length) return body.appendChild(Object.assign(document.createElement('div'), { className: 'avp-empty', textContent: 'Esse título não tem fotos de personagens disponíveis. Tente outro!' }));
        return charsView(body, list);
      }
      if (tab === 'trend') {
        const secs = [['🔥 Filmes em alta', src.trendMovies()], ['📺 Séries em alta', src.trendShows()], ['🐉 Animes em alta', src.anime('')]];
        const res = await Promise.allSettled(secs.map((s) => s[1]));
        if (run !== tok) return;
        body.innerHTML = ''; let any = false;
        res.forEach((r, i) => { if (r.status === 'fulfilled' && r.value.length) { any = true; body.append(head(secs[i][0]), titleGrid(r.value, true)); } });
        if (!any) empty(body, 'Não consegui carregar agora. Verifique a internet e tente de novo.');
        return;
      }
      if (tab === 'style') {
        if (!S.seeds.length) S.seeds = Array.from({ length: 18 }, () => Math.random().toString(36).slice(2, 8));
        body.innerHTML = '';
        const st = document.createElement('div'); st.className = 'avp-chips';
        STYLES.forEach((s) => { const c = chip(s, s === S.style ? 'on' : ''); c.onclick = () => { S.style = s; render(); }; st.appendChild(c); });
        const bg = document.createElement('div'); bg.className = 'avp-bgs';
        BGS.forEach((h) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = '#' + h; if (h === S.bg) b.className = 'on'; b.onclick = () => { S.bg = h; render(); }; bg.appendChild(b); });
        const sh = chip('<i class="fas fa-dice"></i> Embaralhar'); sh.onclick = () => { S.seeds = []; render(); };
        const row = document.createElement('div'); row.className = 'avp-bar'; row.append(sh, bg);
        body.append(st, row);
        const list = S.seeds.map((sd, i) => { const seed = q ? (i ? q + sd : q) : sd; const u = `https://api.dicebear.com/9.x/${S.style}/svg?seed=${enc(seed)}&backgroundColor=${S.bg}`; return { n: '', img: u }; });
        return charsView(body, list);
      }
      if (tab === 'disney') {
        let page = S.dpage;
        const list = await src.disney(q, page);
        if (run !== tok) return;
        body.innerHTML = '';
        if (!list.length) return empty(body, 'Nenhum personagem encontrado.');
        return charsView(body, list, q ? null : () => src.disney('', ++page));
      }
      if (tab === 'poke') {
        const all = await src.poke();
        if (run !== tok) return;
        const f = q ? all.filter((p) => p.n.toLowerCase().includes(q.toLowerCase())) : all;
        body.innerHTML = '';
        if (!f.length) return empty(body, 'Nenhum Pokémon encontrado.');
        let at = 48;
        return charsView(body, f.slice(0, at), f.length > at ? async () => { const n = f.slice(at, at + 48); at += 48; return n; } : null);
      }
      const fn = { movie: src.movies, series: src.shows, anime: src.anime, toon: src.toons }[tab];
      const items = await fn(q);
      if (run !== tok) return;
      body.innerHTML = '';
      if (!items.length) return empty(body, 'Nada encontrado. Tente outro nome!');
      if (!q) body.appendChild(head(tab === 'toon' ? 'Desenhos populares' : 'Em alta agora'));
      body.appendChild(titleGrid(items));
    } catch (_) {
      if (run === tok) empty(body, 'Não consegui carregar agora. Verifique a internet e tente de novo.');
    }
  }

  /* ---------- pontos de entrada ---------- */
  // Hub de perfil: avatar clicável + atalho
  const hubImg = $('#hub-avatar');
  if (hubImg && !hubImg.closest('.hub-av-wrap')) {
    const w = document.createElement('button'); w.type = 'button'; w.className = 'hub-av-wrap'; w.title = 'Trocar foto';
    hubImg.replaceWith(w);
    w.append(hubImg);
    w.insertAdjacentHTML('beforeend', '<span class="hub-av-cam"><i class="fas fa-camera"></i></span>');
    w.onclick = () => open();
  }
  const grid = document.querySelector('.hub-actions-grid');
  if (grid && !$('#hub-open-avatars')) {
    const t = document.createElement('button'); t.className = 'hub-tile'; t.id = 'hub-open-avatars';
    t.innerHTML = '<i class="fas fa-user-astronaut"></i><b>Foto do Perfil</b><span>Personagens, animes e mais</span>';
    t.onclick = () => open();
    grid.prepend(t);
  }

  // Editor de perfil (criar/editar): botão ao lado dos avatares
  const pre = $('#pre-avs');
  if (pre && !$('#pe-browse')) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'pe-browse'; b.className = 'pe-browse';
    b.innerHTML = '<i class="fas fa-wand-magic-sparkles"></i> Personagens de filmes, animes e desenhos';
    pre.before(b);
    b.onclick = () => open({
      border: () => $('#pe-border-swatches .sw.active')?.dataset.pcol || '#ffffff',
      cb: (url) => {
        $('#pe-url').value = url; $('#pe-file').value = '';
        $$('.pre-avs button').forEach((x) => x.classList.remove('sel'));
        const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'sel';
        nb.innerHTML = `<img src="${esc(url)}" alt="" referrerpolicy="no-referrer">`;
        nb.onclick = () => { $$('.pre-avs button').forEach((x) => x.classList.remove('sel')); nb.classList.add('sel'); $('#pe-url').value = url; };
        pre.prepend(nb);
        toast('Foto escolhida! Toque em Salvar.');
      }
    });
  }
})();
