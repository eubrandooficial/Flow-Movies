/* =========================================================
   FLOW MOVIES & ANIME — app.js
   Fontes Limpas (1080p / 720p), Elenco Wikipedia (?), Cadeado
========================================================= */

/* FONTES STREAMING (APENAS ABERTAS & SEM TRAVA DE DOMÍNIO) */
const STREAM_CATEGORIES = [
  {
    id: 'dub',
    title: 'PT-BR Dublado — 1080p Full HD',
    icon: 'fa-closed-captioning',
    sources: [
      {
        n: 'MyEmbed PT-BR',
        q: '1080p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://myembed.biz/serie/${id}/${s}/${e}` : `https://myembed.biz/filme/${id}`;
        }
      },
      {
        n: 'FSHD Brasil',
        q: '1080p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://fshd.link/serie/${id}/${s}/${e}` : `https://fshd.link/filme/${id}`;
        }
      },
      {
        n: 'EmbedMaster',
        q: '1080p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://embedmaster.link/tv/${id}/${s}/${e}` : `https://embedmaster.link/movie/${id}`;
        }
      }
    ]
  },
  {
    id: 'dub-720',
    title: 'PT-BR Alternativos — 720p HD (Via TMDB)',
    icon: 'fa-bolt',
    sources: [
      {
        n: 'MyEmbed Espelho',
        q: '720p',
        u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://myembed.biz/serie/${i.tmdbId}/${s}/${e}` : `https://myembed.biz/filme/${i.tmdbId}`)
      },
      {
        n: 'FSHD Espelho',
        q: '720p',
        u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://fshd.link/serie/${i.tmdbId}/${s}/${e}` : `https://fshd.link/filme/${i.tmdbId}`)
      },
      {
        n: 'EmbedMaster Espelho',
        q: '720p',
        u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://embedmaster.link/tv/${i.tmdbId}/${s}/${e}` : `https://embedmaster.link/movie/${i.tmdbId}`)
      }
    ]
  },
  {
    id: 'leg',
    title: 'Legendado PT-BR — 1080p Full HD (Fontes Abertas)',
    icon: 'fa-language',
    sources: [
      {
        n: 'VidSrc CC',
        q: '1080p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://vidsrc.cc/v2/embed/tv/${id}/${s}/${e}?ds_lang=pt` : `https://vidsrc.cc/v2/embed/movie/${id}?ds_lang=pt`;
        }
      },
      {
        n: 'VidSrc TO',
        q: '1080p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://vidsrc.to/embed/tv/${id}/${s}/${e}?ds_lang=pt` : `https://vidsrc.to/embed/movie/${id}?ds_lang=pt`;
        }
      },
      {
        n: 'VidSrc XYZ',
        q: '1080p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://vidsrc.xyz/embed/tv?imdb=${i.imdbId || id}&season=${s}&episode=${e}&ds_lang=pt` : `https://vidsrc.xyz/embed/movie/${id}?ds_lang=pt`;
        }
      },
      {
        n: 'Embed.su',
        q: '1080p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://embed.su/embed/tv/${id}/${s}/${e}` : `https://embed.su/embed/movie/${id}`;
        }
      },
      {
        n: 'VidLink Pro',
        q: '1080p',
        u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://vidlink.pro/tv/${i.tmdbId}/${s}/${e}` : `https://vidlink.pro/movie/${i.tmdbId}`)
      }
    ]
  },
  {
    id: 'orig',
    title: 'Original / Global — 720p HD (Fontes Abertas)',
    icon: 'fa-film',
    sources: [
      {
        n: 'AutoEmbed',
        q: '720p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}` : `https://player.autoembed.cc/embed/movie/${id}`;
        }
      },
      {
        n: 'MultiEmbed',
        q: '720p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          const t = i.imdbId ? '' : '&tmdb=1';
          return i.type === 'series' ? `https://multiembed.mov/?video_id=${id}${t}&s=${s}&e=${e}` : `https://multiembed.mov/?video_id=${id}${t}`;
        }
      },
      {
        n: '2Embed',
        q: '720p',
        u: (i, s, e) => {
          const id = i.imdbId || i.tmdbId;
          if (!id) return null;
          return i.type === 'series' ? `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}` : `https://www.2embed.cc/embed/${id}`;
        }
      },
      {
        n: 'VidSrc PM',
        q: '720p',
        u: (i, s, e) => (!i.imdbId ? null : i.type === 'series' ? `https://vidsrc.pm/embed/tv?imdb=${i.imdbId}&season=${s}&episode=${e}` : `https://vidsrc.pm/embed/movie?imdb=${i.imdbId}`)
      }
    ]
  },
  {
    id: 'es',
    title: 'Espanhol / Latino',
    icon: 'fa-globe-americas',
    sources: [
      { n: 'TukiPlay', q: '1080p', u: (i, s, e) => (i.type === 'series' ? `https://tukiplay.com/embed/tv/${i.tmdbId || i.imdbId}/${s}/${e}` : `https://tukiplay.com/embed/movie/${i.tmdbId || i.imdbId}`) },
      { n: 'VidSrc CC (ES)', q: '1080p', u: (i, s, e) => (i.type === 'series' ? `https://vidsrc.cc/v2/embed/tv/${i.imdbId || i.tmdbId}/${s}/${e}?ds_lang=es` : `https://vidsrc.cc/v2/embed/movie/${i.imdbId || i.tmdbId}?ds_lang=es`) },
      { n: 'VidSrc TO (ES)', q: '1080p', u: (i, s, e) => (i.type === 'series' ? `https://vidsrc.to/embed/tv/${i.imdbId || i.tmdbId}/${s}/${e}?ds_lang=es` : `https://vidsrc.to/embed/movie/${i.imdbId || i.tmdbId}?ds_lang=es`) },
      { n: 'VidSrc XYZ (ES)', q: '720p', u: (i, s, e) => (i.type === 'series' ? `https://vidsrc.xyz/embed/tv?imdb=${i.imdbId || i.tmdbId}&season=${s}&episode=${e}&ds_lang=es` : `https://vidsrc.xyz/embed/movie/${i.imdbId || i.tmdbId}?ds_lang=es`) }
    ]
  }
];

/* FONTES MODO ANIME */
const ANIME_CATEGORIES = [
  {
    id: 'dub',
    title: 'PT-BR (Animes Mapeados 1080p)',
    icon: 'fa-closed-captioning',
    sources: [
      { n: 'MyEmbed PT-BR', q: '1080p', u: (i, ep) => { const id = i.imdbId || i.tmdbId; return id ? (i.format === 'MOVIE' ? `https://myembed.biz/filme/${id}` : `https://myembed.biz/serie/${id}/1/${ep}`) : null; } },
      { n: 'FSHD Brasil', q: '1080p', u: (i, ep) => { const id = i.imdbId || i.tmdbId; return id ? (i.format === 'MOVIE' ? `https://fshd.link/filme/${id}` : `https://fshd.link/serie/${id}/1/${ep}`) : null; } },
      { n: 'EmbedMaster', q: '1080p', u: (i, ep) => { const id = i.imdbId || i.tmdbId; return id ? (i.format === 'MOVIE' ? `https://embedmaster.link/movie/${id}` : `https://embedmaster.link/tv/${id}/1/${ep}`) : null; } }
    ]
  },
  {
    id: 'ani-dub',
    title: 'Anime Dublado (Multi / EN DUB)',
    icon: 'fa-headphones',
    sources: [
      { n: 'MegaPlay (AniList)', q: '1080p', u: (i, ep) => (i.anilistId ? `https://megaplay.buzz/ani/${i.anilistId}/${ep}/dub` : null) },
      { n: 'MegaPlay (MAL)', q: '1080p', u: (i, ep) => (i.malId ? `https://megaplay.buzz/stream/mal/${i.malId}/${ep}/dub` : null) },
      { n: 'JustPlay', q: '1080p', u: (i, ep) => (i.anilistId || i.malId ? `https://justplay.boo/embed/?${i.anilistId ? 'ani=' + i.anilistId : 'mal=' + i.malId}&ep=${ep}&lang=dub&accent=ffffff` : null) },
      { n: 'Animepapa', q: '720p', u: (i, ep) => (i.malId ? `https://www.animepapa.cyou/embed/mal/${i.malId}/${ep}/dub` : null) },
      { n: 'AniWixi', q: '720p', u: (i, ep) => (i.anilistId ? `https://aniwixi.xyz/${i.anilistId}/${ep}/dub` : null) }
    ]
  },
  {
    id: 'leg',
    title: 'Anime Legendado (SUB)',
    icon: 'fa-bolt',
    sources: [
      { n: 'MegaPlay (AniList)', q: '1080p', u: (i, ep) => (i.anilistId ? `https://megaplay.buzz/ani/${i.anilistId}/${ep}/sub` : null) },
      { n: 'MegaPlay (MAL)', q: '1080p', u: (i, ep) => (i.malId ? `https://megaplay.buzz/stream/mal/${i.malId}/${ep}/sub` : null) },
      { n: 'JustPlay', q: '1080p', u: (i, ep) => (i.anilistId || i.malId ? `https://justplay.boo/embed/?${i.anilistId ? 'ani=' + i.anilistId : 'mal=' + i.malId}&ep=${ep}&lang=sub&accent=ffffff` : null) },
      { n: 'Animepapa', q: '720p', u: (i, ep) => (i.malId ? `https://www.animepapa.cyou/embed/mal/${i.malId}/${ep}/sub` : null) },
      { n: 'AniWixi', q: '720p', u: (i, ep) => (i.anilistId ? `https://aniwixi.xyz/${i.anilistId}/${ep}/sub` : null) }
    ]
  },
  {
    id: 'es',
    title: 'Espanhol (Mapeado)',
    icon: 'fa-globe-americas',
    sources: [
      { n: 'TukiPlay (ES)', q: '1080p', u: (i, ep) => { const id = i.tmdbId || i.imdbId; return id ? (i.format === 'MOVIE' ? `https://tukiplay.com/embed/movie/${id}` : `https://tukiplay.com/embed/tv/${id}/1/${ep}`) : null; } }
    ]
  }
];

let pTm = null;
let lockHintTm = null;
const wikiPhotoCache = new Map();

let watchState = {
  item: null,
  season: 1,
  episode: 1,
  seasonsMap: new Map(),
  seasonNumbers: [],
  activeCatId: null,
  activeSrcName: null,
  currentUrl: '',
  isLocked: false
};

/* Enriquecimento de TMDB ID e Elenco via Trakt caso faltem no Cinemeta */
async function enrichFromTrakt(item) {
  if (!item.imdbId) return item;
  try {
    if (!item.tmdbId) {
      const res = await fTrakt(`/search/imdb/${item.imdbId}?type=${item.type === 'series' ? 'show' : 'movie'}`);
      if (Array.isArray(res) && res[0]) {
        const obj = res[0].movie || res[0].show;
        if (obj?.ids?.tmdb) item.tmdbId = obj.ids.tmdb;
      }
    }
    if (!item.cast || !item.cast.length) {
      const ep = item.type === 'series' ? `/shows/${item.imdbId}/people` : `/movies/${item.imdbId}/people`;
      const ppl = await fTrakt(ep);
      if (Array.isArray(ppl?.cast)) {
        item.cast = ppl.cast.slice(0, 12).map((c) => c.person?.name).filter(Boolean);
      }
    }
  } catch (_) {}
  return item;
}

/* =========================================================
   ELENCO COM FOTOS DA WIKIPEDIA (FALLBACK ?)
========================================================= */
async function queryWikiBatch(lang, names) {
  const result = {};
  if (!names.length) return result;
  try {
    const titles = names.join('|');
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=pageimages&piprop=thumbnail&pithumbsize=220&redirects=1&format=json&formatversion=2&origin=*`;
    const r = await fetch(url);
    if (!r.ok) return result;
    const d = await r.json();
    const q = d.query || {};

    const normMap = new Map();
    (q.normalized || []).forEach((n) => normMap.set(n.from, n.to));
    const redirMap = new Map();
    (q.redirects || []).forEach((rd) => redirMap.set(rd.from, rd.to));
    const pageMap = new Map();
    (q.pages || []).forEach((pg) => {
      if (!pg.missing && pg.thumbnail?.source) pageMap.set(pg.title, pg.thumbnail.source);
    });

    names.forEach((orig) => {
      let cur = normMap.get(orig) || orig;
      cur = redirMap.get(cur) || cur;
      if (pageMap.has(cur)) result[orig] = pageMap.get(cur);
    });
  } catch (_) {}
  return result;
}

async function fetchWikiCastPhotos(names) {
  const unique = [...new Set(names.filter(Boolean))].slice(0, 12);
  const toFetch = unique.filter((n) => !wikiPhotoCache.has(n));

  if (toFetch.length) {
    const enRes = await queryWikiBatch('en', toFetch);
    const missingForPt = toFetch.filter((n) => !enRes[n]);
    const ptRes = missingForPt.length ? await queryWikiBatch('pt', missingForPt) : {};

    toFetch.forEach((n) => {
      wikiPhotoCache.set(n, enRes[n] || ptRes[n] || null);
    });
  }

  return unique.map((n) => ({ name: n, role: '', photo: wikiPhotoCache.get(n) || null }));
}

function paintCastList(castItems) {
  const wrap = $('#watch-cast-wrap');
  const row = $('#watch-cast-row');
  if (!castItems || !castItems.length) {
    wrap.style.display = 'none';
    return;
  }

  wrap.style.display = 'block';
  row.innerHTML = '';

  castItems.forEach((person) => {
    const item = document.createElement('div');
    item.className = 'cast-item';

    const avatar = document.createElement('div');
    avatar.className = 'cast-avatar';

    if (person.photo) {
      const img = document.createElement('img');
      img.className = 'cast-img';
      img.src = person.photo;
      img.alt = person.name;
      img.loading = 'lazy';
      img.onerror = () => {
        avatar.innerHTML = '<span class="cast-fallback">?</span>';
      };
      avatar.appendChild(img);
    } else {
      avatar.innerHTML = '<span class="cast-fallback">?</span>';
    }

    const nameEl = document.createElement('div');
    nameEl.className = 'cast-name';
    nameEl.textContent = person.name;

    item.appendChild(avatar);
    item.appendChild(nameEl);

    if (person.role) {
      const roleEl = document.createElement('div');
      roleEl.className = 'cast-role';
      roleEl.textContent = person.role;
      item.appendChild(roleEl);
    }

    row.appendChild(item);
  });
}

async function loadCastSection(fi) {
  const wrap = $('#watch-cast-wrap');
  if (fi.type === 'anime') {
    paintCastList(fi.castList || []);
    return;
  }

  const names = Array.isArray(fi.cast) ? fi.cast.slice(0, 12) : [];
  if (!names.length) {
    wrap.style.display = 'none';
    return;
  }

  // Mostra logo as bolinhas com ? enquanto carrega da Wikipedia
  paintCastList(names.map((n) => ({ name: n, role: '', photo: wikiPhotoCache.get(n) || null })));
  const resolved = await fetchWikiCastPhotos(names);
  if (watchState.item && uid(watchState.item) === uid(fi)) {
    paintCastList(resolved);
  }
}

/* =========================================================
   CADEADO DE BLOQUEIO DE TELA
========================================================= */
function setScreenLocked(locked) {
  watchState.isLocked = locked;
  const shield = $('#touch-lock-shield');
  const btn = $('#screen-lock-btn');
  const icon = $('#screen-lock-icon');
  const txt = $('#screen-lock-txt');
  const mini = $('#ctrl-lock-mini');

  if (shield) shield.classList.toggle('locked', locked);
  if (btn) btn.classList.toggle('locked', locked);
  if (icon) icon.className = locked ? 'fas fa-lock' : 'fas fa-unlock';
  if (txt) txt.textContent = locked ? 'Bloqueado' : 'Bloquear';
  if (mini) {
    mini.classList.toggle('is-locked', locked);
    mini.innerHTML = locked
      ? '<i class="fas fa-unlock"></i><span>Desbloquear</span>'
      : '<i class="fas fa-lock"></i><span>Bloquear</span>';
  }
  if (!locked && $('#lock-hint-pill')) $('#lock-hint-pill').classList.remove('show-hint');
}

function flashLockHint() {
  const pill = $('#lock-hint-pill');
  if (!pill) return;
  pill.classList.add('show-hint');
  clearTimeout(lockHintTm);
  lockHintTm = setTimeout(() => pill.classList.remove('show-hint'), 2200);
}

/* =========================================================
   TELA DEDICADA DO PLAYER (#watch-view)
========================================================= */
async function openWatchView(item, autoPlay = true) {
  clearInterval(hTm);
  setScreenLocked(false);
  $('#screen-lock-btn').style.display = 'none';
  $('#browse-view').style.display = 'none';
  $('#watch-view').style.display = 'flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });

  $('#watch-crumb').textContent = `Carregando ${item.title}...`;
  $('#watch-quality-pill').textContent = item.type === 'anime' ? 'ANIME HD' : '1080P FULL HD';
  $('#watch-title').textContent = item.title || 'Carregando...';
  $('#watch-poster').src = item.poster || PH;
  $('#watch-plot').textContent = item.overview || 'Buscando detalhes completos...';
  $('#watch-meta').innerHTML = '';
  $('#watch-credits').innerHTML = '';
  $('#watch-cast-wrap').style.display = 'none';
  $('#watch-episodes-card').style.display = 'none';
  $('#source-categories').innerHTML = '<div style="color:var(--mut);padding:12px;">Carregando fontes...</div>';
  $('#player-loader').classList.remove('hide');
  $('#loader-status').textContent = 'Carregando detalhes e fontes...';
  $('#loader-sub').textContent = item.title;

  let fi = { ...item };
  if (fi.type === 'anime') {
    fi = await resolveAniMap(fi);
  } else {
    if (fi.imdbId) {
      const meta = await fMeta(fi.imdbId, fi.type);
      if (meta) fi = { ...fi, ...meta, tmdbId: fi.tmdbId || meta.tmdbId };
    }
    if (fi.imdbId && (!fi.tmdbId || !fi.cast?.length)) {
      fi = await enrichFromTrakt(fi);
    }
  }

  watchState.item = fi;
  watchState.season = item.season || 1;
  watchState.episode = item.episode || 1;
  watchState.seasonsMap = new Map();
  watchState.seasonNumbers = [];

  const isA = fi.type === 'anime';
  const isS = fi.type === 'series';

  if (isS && Array.isArray(fi.videos)) {
    fi.videos.forEach((ep) => {
      const sNum = ep.season ?? 1;
      if (sNum === 0) return;
      if (!watchState.seasonsMap.has(sNum)) watchState.seasonsMap.set(sNum, []);
      watchState.seasonsMap.get(sNum).push(ep);
    });
    watchState.seasonNumbers = [...watchState.seasonsMap.keys()].sort((a, b) => a - b);
    if (watchState.seasonNumbers.length && !watchState.seasonsMap.has(watchState.season)) {
      watchState.season = watchState.seasonNumbers[0];
    }
  } else if (isA) {
    const total = Math.min(fi.episodes || 12, 250);
    const list = [];
    for (let n = 1; n <= total; n++) {
      list.push({ episode: n, title: `${fi.title} — Episódio ${n}`, thumbnail: fi.poster });
    }
    if (total > 1) {
      watchState.seasonsMap.set(1, list);
      watchState.seasonNumbers = [1];
    }
  }

  $('#watch-poster').src = fi.poster || PH;
  $('#watch-poster').onerror = () => { $('#watch-poster').src = PH; };
  $('#watch-title').textContent = fi.title;
  $('#watch-plot').textContent = fi.overview || 'Sinopse indisponível para este título.';

  const metaBits = [];
  if (fi.year) metaBits.push(`<span>${esc(fi.year)}</span>`);
  if (fi.rating) metaBits.push(`<span style="color:#fbbf24;font-weight:700;"><i class="fas fa-star"></i> ${esc(fi.rating)}</span>`);
  if (fi.runtime) metaBits.push(`<span><i class="far fa-clock"></i> ${esc(fi.runtime)}</span>`);
  if (fi.studio) metaBits.push(`<span class="pill">${esc(fi.studio)}</span>`);
  (fi.genres || []).slice(0, 4).forEach((g) => metaBits.push(`<span class="pill">${esc(g)}</span>`));
  $('#watch-meta').innerHTML = metaBits.join('');

  $('#watch-credits').innerHTML =
    Array.isArray(fi.director) && fi.director.length
      ? `<strong>Direção:</strong> ${esc(fi.director.join(', '))}`
      : '';

  // Carrega fotos do elenco da Wikipedia (ou AniList no Modo Anime)
  loadCastSection(fi);

  const syncFavSave = () => {
    const p = curP();
    $('#watch-fav-btn').classList.toggle('active', p ? inList(p.favorites, fi) : false);
    $('#watch-save-btn').classList.toggle('active', p ? inList(p.watchlist, fi) : false);
  };
  syncFavSave();

  $('#watch-fav-btn').onclick = () => {
    const a = togList('favorites', fi);
    syncFavSave();
    toast(a ? 'Adicionado aos Favoritos!' : 'Removido dos Favoritos.');
  };
  $('#watch-save-btn').onclick = () => {
    const a = togList('watchlist', fi);
    syncFavSave();
    toast(a ? 'Salvo na Minha Lista!' : 'Removido da Minha Lista.');
  };

  setupSeasonAndEpisodes();

  const initialSrc = pickDefaultSource(fi, watchState.season, watchState.episode);
  if (autoPlay && initialSrc) {
    startSourcePlayback(initialSrc.catId, initialSrc.src);
  } else {
    renderSourceCategories();
    $('#player-loader').classList.add('hide');
  }
}

function closeWatchView() {
  const wv = $('#watch-view');
  if (!wv || wv.style.display === 'none') return;
  clearTimeout(pTm);
  setScreenLocked(false);
  $('#screen-lock-btn').style.display = 'none';
  const ifr = $('#player-iframe');
  if (ifr) ifr.src = 'about:blank';
  $('#player-shell').classList.remove('cinema-mode');
  wv.style.display = 'none';
  $('#browse-view').style.display = 'block';
  watchState.item = null;
}

/* =========================================================
   SELETOR DE TEMPORADAS & EPISÓDIOS
========================================================= */
function setupSeasonAndEpisodes() {
  const card = $('#watch-episodes-card');
  const { item, seasonNumbers } = watchState;
  const isEpisodic = seasonNumbers.length > 0;

  $('#ctrl-prev-ep').style.display = isEpisodic ? 'inline-flex' : 'none';
  $('#ctrl-next-ep').style.display = isEpisodic ? 'inline-flex' : 'none';

  if (!isEpisodic) {
    card.style.display = 'none';
    return;
  }

  card.style.display = 'block';
  const tabsWrap = $('#watch-season-tabs');
  const selectEl = $('#watch-season-select');
  tabsWrap.innerHTML = '';
  selectEl.innerHTML = '';

  seasonNumbers.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = item.type === 'anime' ? 'Lista de Episódios' : `Temporada ${s}`;
    selectEl.appendChild(opt);

    if (seasonNumbers.length <= 8 && item.type !== 'anime') {
      const tb = document.createElement('button');
      tb.className = 'season-tab-btn' + (s === watchState.season ? ' active' : '');
      tb.textContent = `T${s}`;
      tb.onclick = () => selectSeason(s);
      tabsWrap.appendChild(tb);
    }
  });

  selectEl.value = watchState.season;
  selectEl.style.display = item.type === 'anime' && seasonNumbers.length === 1 ? 'none' : 'inline-block';
  selectEl.onchange = () => selectSeason(Number(selectEl.value));

  renderEpisodeGrid();
}

function selectSeason(sNum) {
  watchState.season = sNum;
  $('#watch-season-select').value = sNum;
  $$('#watch-season-tabs .season-tab-btn').forEach((b) => {
    b.classList.toggle('active', b.textContent === `T${sNum}`);
  });
  renderEpisodeGrid();
}

function renderEpisodeGrid() {
  const grid = $('#watch-ep-grid');
  const { item, season, episode, seasonsMap } = watchState;
  const eps = [...(seasonsMap.get(season) || [])].sort(
    (a, b) => (a.episode || a.number || 0) - (b.episode || b.number || 0)
  );

  grid.innerHTML = '';
  eps.forEach((ep, idx) => {
    const epNum = ep.episode ?? ep.number ?? idx + 1;
    const d = document.createElement('div');
    d.className = 'ep' + (epNum === episode ? ' playing' : '');
    const thumb = ep.thumbnail || item.backdrop || item.poster || PH;
    const epTitle = ep.title || ep.name || `Episódio ${epNum}`;
    const label = item.type === 'anime' ? `Episódio ${epNum}` : `T${season} • Ep ${epNum}`;

    d.innerHTML = `
      <img src="${esc(thumb)}" alt="" onerror="this.src='${esc(item.poster || PH)}'">
      <div class="ep-i">
        <div class="ep-n">${label}</div>
        <div class="ep-t">${esc(epTitle)}</div>
      </div>
      <i class="fas fa-play-circle" style="color:var(--acc);font-size:1.15rem;"></i>`;

    d.onclick = () => {
      watchState.episode = epNum;
      renderEpisodeGrid();
      const active = findActiveSource() || pickDefaultSource(item, season, epNum);
      if (active) startSourcePlayback(active.catId, active.src);
    };
    grid.appendChild(d);
  });
}

function stepEpisode(delta) {
  const { item, season, episode, seasonsMap, seasonNumbers } = watchState;
  if (!seasonNumbers.length) return;
  const eps = [...(seasonsMap.get(season) || [])].sort(
    (a, b) => (a.episode || a.number || 0) - (b.episode || b.number || 0)
  );
  const idx = eps.findIndex((e, i) => (e.episode ?? e.number ?? i + 1) === episode);
  if (idx === -1) return;

  const nextIdx = idx + delta;
  if (nextIdx >= 0 && nextIdx < eps.length) {
    watchState.episode = eps[nextIdx].episode ?? eps[nextIdx].number ?? nextIdx + 1;
  } else {
    const sIdx = seasonNumbers.indexOf(season) + delta;
    if (sIdx < 0 || sIdx >= seasonNumbers.length) {
      return toast(delta > 0 ? 'Você já está no último episódio!' : 'Você está no primeiro episódio!');
    }
    const newS = seasonNumbers[sIdx];
    const newEps = [...(seasonsMap.get(newS) || [])].sort(
      (a, b) => (a.episode || a.number || 0) - (b.episode || b.number || 0)
    );
    if (!newEps.length) return;
    watchState.season = newS;
    const pick = delta > 0 ? newEps[0] : newEps[newEps.length - 1];
    watchState.episode = pick.episode ?? pick.number ?? 1;
    selectSeason(newS);
  }

  renderEpisodeGrid();
  const active = findActiveSource() || pickDefaultSource(item, watchState.season, watchState.episode);
  if (active) startSourcePlayback(active.catId, active.src);
}

/* =========================================================
   FONTES POR QUALIDADE (1080p / 720p) & IDIOMA
========================================================= */
function getCategoriesForItem(item) {
  return item.type === 'anime' ? ANIME_CATEGORIES : STREAM_CATEGORIES;
}

function pickDefaultSource(item, season, episode) {
  const cats = getCategoriesForItem(item);
  const targetCatId =
    item.type === 'anime'
      ? prefLang === 'dub' ? 'dub' : prefLang === 'es' ? 'es' : 'leg'
      : prefLang;

  const ordered = [
    ...cats.filter((c) => c.id === targetCatId),
    ...cats.filter((c) => c.id !== targetCatId)
  ];

  for (const cat of ordered) {
    for (const src of cat.sources) {
      const url = src.u(item, item.type === 'anime' ? episode : season, episode);
      if (url) return { catId: cat.id, src };
    }
  }
  return null;
}

function findActiveSource() {
  const { item, activeCatId, activeSrcName } = watchState;
  if (!item || !activeSrcName) return null;
  const cats = getCategoriesForItem(item);
  for (const cat of cats) {
    if (cat.id === activeCatId) {
      const found = cat.sources.find((s) => s.n === activeSrcName);
      if (found) return { catId: cat.id, src: found };
    }
  }
  return null;
}

function renderSourceCategories() {
  const container = $('#source-categories');
  const { item, season, episode, activeCatId, activeSrcName } = watchState;
  if (!item) return;

  const cats = getCategoriesForItem(item);
  container.innerHTML = '';

  cats.forEach((cat) => {
    const valid = cat.sources
      .map((src) => ({ src, url: src.u(item, item.type === 'anime' ? episode : season, episode) }))
      .filter((x) => x.url !== null);

    if (!valid.length) return;

    const block = document.createElement('div');
    block.className = 'src-cat-block';
    block.innerHTML = `
      <div class="src-cat-title"><i class="fas ${cat.icon}"></i> ${cat.title}</div>
      <div class="src-cat-grid"></div>`;
    const grid = block.querySelector('.src-cat-grid');

    valid.forEach(({ src }) => {
      const isAct = activeCatId === cat.id && activeSrcName === src.n;
      const btn = document.createElement('button');
      btn.className = `src-btn${isAct ? ' active' : ''}`;
      btn.innerHTML = `<i class="fas fa-play"></i><span>${esc(src.n)}</span><span class="q-pill">${esc(src.q || 'HD')}</span>`;
      btn.onclick = () => startSourcePlayback(cat.id, src);
      grid.appendChild(btn);
    });

    container.appendChild(block);
  });

  if (!container.children.length) {
    container.innerHTML = '<div class="empty">Nenhuma fonte compatível encontrada para este título.</div>';
  }
}

function startSourcePlayback(catId, src) {
  const { item, season, episode, seasonsMap } = watchState;
  if (!item) return;

  const url = src.u(item, item.type === 'anime' ? episode : season, episode);
  if (!url) {
    toast('Esta fonte não possui identificador compatível para este título.');
    return;
  }

  watchState.activeCatId = catId;
  watchState.activeSrcName = src.n;
  watchState.currentUrl = url;

  $('#screen-lock-btn').style.display = 'inline-flex';

  addCW(
    item,
    item.type === 'anime' ? { episode } : item.type === 'series' ? { season, episode } : {}
  );

  const epBadge =
    item.type === 'anime'
      ? ` • Episódio ${episode}`
      : item.type === 'series'
        ? ` • T${season} : E${episode}`
        : '';
  const qual = src.q || 'HD';
  $('#watch-crumb').textContent = `${item.title}${epBadge}`;
  $('#watch-quality-pill').textContent = qual === '1080p' ? '1080P FULL HD' : '720P HD';
  $('#ctrl-srv-badge').textContent = `${src.n} (${qual})${epBadge}`;

  const totalEps = (seasonsMap.get(season) || []).length;
  const fillPct = totalEps > 1 ? Math.round((episode / totalEps) * 100) : 100;
  $('#ctrl-track-fill').style.width = `${Math.max(12, fillPct)}%`;

  renderSourceCategories();

  const loader = $('#player-loader');
  const ifr = $('#player-iframe');
  loader.classList.remove('hide');
  $('#loader-status').textContent = `Conectando a ${src.n}...`;
  $('#loader-sub').textContent = `${item.title}${epBadge} • ${qual}`;

  clearTimeout(pTm);
  ifr.onload = () => {
    clearTimeout(pTm);
    setTimeout(() => loader.classList.add('hide'), 450);
  };
  pTm = setTimeout(() => loader.classList.add('hide'), 3800);

  ifr.src = url;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* =========================================================
   CONTROLES DO PLAYER, CADEADO & INICIALIZAÇÃO
========================================================= */
function setupWatchControls() {
  $('#watch-back-btn').onclick = closeWatchView;
  $('#ctrl-prev-ep').onclick = () => stepEpisode(-1);
  $('#ctrl-next-ep').onclick = () => stepEpisode(1);

  const toggleLock = () => {
    const next = !watchState.isLocked;
    setScreenLocked(next);
    toast(next ? 'Tela bloqueada para toques acidentais.' : 'Tela desbloqueada!');
  };

  $('#screen-lock-btn').onclick = (e) => {
    e.stopPropagation();
    toggleLock();
  };
  $('#ctrl-lock-mini').onclick = toggleLock;
  $('#touch-lock-shield').onclick = (e) => {
    e.stopPropagation();
    flashLockHint();
  };

  $('#ctrl-reload').onclick = () => {
    const active = findActiveSource();
    if (active) startSourcePlayback(active.catId, active.src);
  };

  $('#ctrl-cinema').onclick = () => {
    $('#player-shell').classList.toggle('cinema-mode');
  };

  $('#ctrl-ext').onclick = () => {
    if (watchState.currentUrl) {
      window.open(watchState.currentUrl, '_blank', 'noopener,noreferrer');
    } else {
      toast('Nenhuma fonte carregada ainda.');
    }
  };

  $('#ctrl-fs').onclick = () => {
    const box = $('#player-box');
    const ifr = $('#player-iframe');
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (box.requestFullscreen) {
      box.requestFullscreen().catch(() => toast('Tela cheia bloqueada pelo navegador.'));
    } else if (box.webkitRequestFullscreen) {
      box.webkitRequestFullscreen();
    } else if (ifr.requestFullscreen) {
      ifr.requestFullscreen();
    }
  };
}

function initApp() {
  setTheme(localStorage.getItem('flow_th') || 'oled', false);
  setAccent(localStorage.getItem('flow_ac') || '#ffffff', false);
  setDensity(localStorage.getItem('flow_dens') || 'normal', false);
  setRadius(localStorage.getItem('flow_rad') || 'smooth', false);

  const badgesOn = localStorage.getItem('flow_badges') !== '0';
  const ambientOn = localStorage.getItem('flow_ambient') !== '0';
  const heroAutoOn = localStorage.getItem('flow_hero_auto') !== '0';
  const showIn = localStorage.getItem('flow_in') !== '0';

  setBadgesVisible(badgesOn);
  setAmbientVisible(ambientOn);

  $('#def-lang').value = prefLang;
  $('#tgl-intro').checked = showIn;
  $('#tgl-hero-auto').checked = heroAutoOn;
  $('#tgl-badges').checked = badgesOn;
  $('#tgl-ambient').checked = ambientOn;

  loadP();
  renderP();
  applyMode(appMode, false);
  setupWatchControls();

  // Intro Tela Preta (logobg.png)
  const introEl = $('#intro');
  if (showIn) {
    const t = setTimeout(() => introEl.classList.add('hide'), 2650);
    $('#skip-intro').onclick = () => {
      clearTimeout(t);
      introEl.classList.add('hide');
    };
  } else {
    introEl.style.display = 'none';
  }

  // Toggle Streaming / Anime
  $$('.mode-btn').forEach((b) => {
    b.onclick = () => {
      if (appMode !== b.dataset.mode) {
        applyMode(b.dataset.mode, true);
        toast(b.dataset.mode === 'anime' ? 'Modo Anime ativado!' : 'Modo Streaming ativado!');
      }
    };
  });

  // Perfis
  $('#add-p').onclick = () => openPE(null);
  $('#x-pe').onclick = $('#pe-can').onclick = () => $('#pe-mod').classList.remove('open');
  $('#pe-save').onclick = async () => {
    const nm = $('#pe-name').value.trim() || 'Visitante';
    const f = $('#pe-file').files[0];
    let ph = $('#pe-url').value.trim() || AVS[0];
    if (f) {
      ph = await new Promise((r) => {
        const rd = new FileReader();
        rd.onload = () => r(rd.result);
        rd.readAsDataURL(f);
      });
    }
    if (editPid) {
      const p = profiles.find((x) => x.id === editPid);
      if (p) { p.name = nm; p.photo = ph; }
    } else {
      profiles.push({
        id: 'p_' + Date.now(),
        name: nm,
        photo: ph,
        favorites: [],
        watchlist: [],
        continueWatching: []
      });
    }
    saveP();
    renderP();
    $('#pe-mod').classList.remove('open');
    toast('Perfil salvo!');
  };

  $('#pe-del').onclick = () => {
    profiles = profiles.filter((x) => x.id !== editPid);
    saveP();
    renderP();
    $('#pe-mod').classList.remove('open');
    toast('Perfil excluído.');
  };

  $('#cur-av').onclick = () => {
    closeWatchView();
    clearInterval(hTm);
    $('#app').classList.remove('active');
    $('#prof-scr').style.display = 'flex';
    renderP();
  };

  // Navegação
  $$('.b-nav button, .d-nav button').forEach((b) => {
    b.onclick = () => switchTab(b.dataset.tab);
  });
  $('#logo-home').onclick = () => switchTab('movies');

  // Personalização no Modal
  $('#set-btn').onclick = $('#set-btn-p').onclick = () => $('#set-mod').classList.add('open');
  $('#x-set').onclick = () => $('#set-mod').classList.remove('open');
  $$('.t-opt').forEach((b) => { b.onclick = () => setTheme(b.dataset.th); });
  $$('.sw').forEach((b) => { b.onclick = () => setAccent(b.dataset.ac); });

  $('#opt-card-size').onchange = (e) => setDensity(e.target.value);
  $('#opt-card-radius').onchange = (e) => setRadius(e.target.value);
  $('#def-lang').onchange = (e) => {
    prefLang = e.target.value;
    localStorage.setItem('flow_lang', prefLang);
    toast('Idioma padrão atualizado!');
  };
  $('#tgl-intro').onchange = (e) => localStorage.setItem('flow_in', e.target.checked ? '1' : '0');
  $('#tgl-hero-auto').onchange = (e) => {
    localStorage.setItem('flow_hero_auto', e.target.checked ? '1' : '0');
    if (!e.target.checked) clearInterval(hTm);
    toast(e.target.checked ? 'Rotação do banner ativada.' : 'Rotação do banner pausada.');
  };
  $('#tgl-badges').onchange = (e) => setBadgesVisible(e.target.checked);
  $('#tgl-ambient').onchange = (e) => setAmbientVisible(e.target.checked);

  // Busca
  $('#s-in').oninput = (e) => {
    clearTimeout(sTm);
    const q = e.target.value.trim();
    $('#s-clr').classList.toggle('show', q.length > 0);
    if (q.length < 2) {
      if (lastQ) {
        lastQ = '';
        loadTab(curTab);
      }
      return;
    }
    sTm = setTimeout(() => doSearch(q), 420);
  };

  $('#s-clr').onclick = () => {
    $('#s-in').value = '';
    $('#s-clr').classList.remove('show');
    lastQ = '';
    loadTab(curTab);
  };

  ['set-mod', 'pe-mod'].forEach((id) => {
    $('#' + id).onclick = (e) => {
      if (e.target.id === id) e.target.classList.remove('open');
    };
  });
  document.onkeydown = (e) => {
    if (e.key === 'Escape') {
      $('#set-mod').classList.remove('open');
      $('#pe-mod').classList.remove('open');
    }
  };
}

initApp();