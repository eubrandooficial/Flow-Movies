/* =========================================================
   FLOW MOVIES & ANIME — app.js
   Fontes 4K/1080p, Injeção de Controles Embed, Player HLS,
   Cinema Compartilhado, Custom M3U & Sleep Timer
========================================================= */

const getCustomBr = () => (localStorage.getItem('flow_br_domain') || '').trim().replace(/\/+$/, '');

const STREAM_CATEGORIES = [
  {
    id: 'dub',
    title: 'PT-BR Dublado — 1080p / 4K',
    icon: 'fa-closed-captioning',
    sources: [
      { n: 'MyEmbed PT-BR (IMDb)', q: '4K', cf: false, u: (i, s, e) => (!i.imdbId ? null : i.type === 'series' ? `https://myembed.biz/serie/${i.imdbId}/${s}/${e}` : `https://myembed.biz/filme/${i.imdbId}`) },
      { n: 'MyEmbed PT-BR (TMDB)', q: '4K', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://myembed.biz/serie/${i.tmdbId}/${s}/${e}` : `https://myembed.biz/filme/${i.tmdbId}`) },
      { n: 'EmbedWave PT-BR', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://embedwave.cc/tv/${i.tmdbId}/${s}/${e}?lang=pt` : `https://embedwave.cc/movie/${i.tmdbId}?lang=pt`) },
      { n: 'SuperEmbed PT-BR', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://multiembed.mov/?video_id=${i.tmdbId}&tmdb=1&s=${s}&e=${e}` : `https://multiembed.mov/?video_id=${i.tmdbId}&tmdb=1`) },
      { n: 'MegaEmbed (IMDb)', q: '1080p', cf: false, u: (i, s, e) => (!i.imdbId ? null : i.type === 'series' ? `https://megaembedapi.site/embed/series?imdb=${i.imdbId}&sea=${s}&epi=${e}` : `https://megaembedapi.site/embed/movie?imdb=${i.imdbId}`) },
      { n: 'MegaEmbed (TMDB)', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://megaembedapi.site/embed/series?tmdb=${i.tmdbId}&sea=${s}&epi=${e}` : `https://megaembedapi.site/embed/movie?tmdb=${i.tmdbId}`) },
      { n: 'SuperFlix (.monster)', q: '1080p', cf: true, u: (i, s, e) => { const base = getCustomBr() || 'https://superflixapi.monster'; const id = i.imdbId || i.tmdbId; return !id ? null : i.type === 'series' ? `${base}/serie/${id}/${s}/${e}` : `${base}/filme/${id}`; } },
      { n: 'SuperFlix (.best)', q: '1080p', cf: true, u: (i, s, e) => { const id = i.imdbId || i.tmdbId; return !id ? null : i.type === 'series' ? `https://superflixapi.best/serie/${id}/${s}/${e}` : `https://superflixapi.best/filme/${id}`; } },
      { n: 'SuperFlix (.online)', q: '1080p', cf: true, u: (i, s, e) => { const id = i.imdbId || i.tmdbId; return !id ? null : i.type === 'series' ? `https://superflixapi.online/serie/${id}/${s}/${e}` : `https://superflixapi.online/filme/${id}`; } }
    ]
  },
  {
    id: 'leg',
    title: '4K & 1080p Sem Anúncios (Legendado PT-BR / Multi)',
    icon: 'fa-language',
    sources: [
      { n: 'BingeAPI 4K (12 Srvs)', q: '4K', cf: false, u: (i, s, e) => { const id = i.tmdbId || i.imdbId; return !id ? null : i.type === 'series' ? `https://bingeapi.st/embed/tv/${id}/${s}/${e}?sub_lang=por&autoplay=1` : `https://bingeapi.st/embed/movie/${id}?sub_lang=por&autoplay=1`; } },
      { n: 'VidCore 4K', q: '4K', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://vidcore.org/embed/tv/${i.tmdbId}/${s}/${e}?autoplay=true&theme=ffffff` : `https://vidcore.org/embed/movie/${i.tmdbId}?autoplay=true&theme=ffffff`) },
      { n: 'EmbedWave 4K', q: '4K', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://embedwave.cc/tv/${i.tmdbId}/${s}/${e}` : `https://embedwave.cc/movie/${i.tmdbId}`) },
      { n: 'VixSrc 1080p', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://vixsrc.to/tv/${i.tmdbId}/${s}/${e}?lang=pt` : `https://vixsrc.to/movie/${i.tmdbId}?lang=pt`) },
      { n: 'VidLink Pro', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://vidlink.pro/tv/${i.tmdbId}/${s}/${e}` : `https://vidlink.pro/movie/${i.tmdbId}`) },
      { n: 'VidFast Pro', q: '1080p', cf: false, u: (i, s, e) => { const id = i.tmdbId || i.imdbId; return !id ? null : i.type === 'series' ? `https://vidfast.pro/tv/${id}/${s}/${e}?autoPlay=true` : `https://vidfast.pro/movie/${id}?autoPlay=true`; } },
      { n: 'VidSrcMe (.ru)', q: '1080p', cf: false, u: (i, s, e) => { const id = i.imdbId || i.tmdbId; return !id ? null : i.type === 'series' ? `https://vidsrcme.ru/embed/tv/${id}/${s}/${e}?ds_lang=pt` : `https://vidsrcme.ru/embed/movie/${id}?ds_lang=pt`; } },
      { n: 'VidRock 1080p', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://vidrock.net/tv/${i.tmdbId}/${s}/${e}` : `https://vidrock.net/movie/${i.tmdbId}`) },
      { n: 'Vidora (.su)', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://vidora.su/tv/${i.tmdbId}/${s}/${e}` : `https://vidora.su/movie/${i.tmdbId}`) },
      { n: 'RiveStream 4K', q: '4K', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://rivestream.org/embed?type=tv&id=${i.tmdbId}&season=${s}&episode=${e}` : `https://rivestream.org/embed?type=movie&id=${i.tmdbId}`) }
    ]
  },
  {
    id: 'orig',
    title: 'Multi / Alternativos — 4K & 720p',
    icon: 'fa-film',
    sources: [
      { n: 'EmbedMaster 4K', q: '4K', cf: false, u: (i, s, e) => { const id = i.imdbId || i.tmdbId; return !id ? null : i.type === 'series' ? `https://embedmaster.link/tv/${id}/${s}/${e}` : `https://embedmaster.link/movie/${id}`; } },
      { n: 'MoviesAPI', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://moviesapi.club/tv/${i.tmdbId}-${s}-${e}` : `https://moviesapi.club/movie/${i.tmdbId}`) },
      { n: '2Embed', q: '720p', cf: false, u: (i, s, e) => { const id = i.imdbId || i.tmdbId; return !id ? null : i.type === 'series' ? `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}` : `https://www.2embed.cc/embed/${id}`; } },
      { n: 'AutoEmbed', q: '720p', cf: false, u: (i, s, e) => { const id = i.imdbId || i.tmdbId; return !id ? null : i.type === 'series' ? `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}` : `https://player.autoembed.cc/embed/movie/${id}`; } },
      { n: 'MultiEmbed', q: '720p', cf: false, u: (i, s, e) => { const id = i.imdbId || i.tmdbId; if (!id) return null; const t = i.imdbId ? '' : '&tmdb=1'; return i.type === 'series' ? `https://multiembed.mov/?video_id=${id}${t}&s=${s}&e=${e}` : `https://multiembed.mov/?video_id=${id}${t}`; } }
    ]
  },
  {
    id: 'es',
    title: 'Espanhol / Latino',
    icon: 'fa-globe-americas',
    sources: [
      { n: 'TukiPlay', q: '1080p', cf: false, u: (i, s, e) => (i.type === 'series' ? `https://tukiplay.com/embed/tv/${i.tmdbId || i.imdbId}/${s}/${e}` : `https://tukiplay.com/embed/movie/${i.tmdbId || i.imdbId}`) },
      { n: 'BingeAPI 4K (ES)', q: '4K', cf: false, u: (i, s, e) => { const id = i.tmdbId || i.imdbId; return !id ? null : i.type === 'series' ? `https://bingeapi.st/embed/tv/${id}/${s}/${e}?sub_lang=spa&autoplay=1` : `https://bingeapi.st/embed/movie/${id}?sub_lang=spa&autoplay=1`; } },
      { n: 'VixSrc (ES)', q: '1080p', cf: false, u: (i, s, e) => (!i.tmdbId ? null : i.type === 'series' ? `https://vixsrc.to/tv/${i.tmdbId}/${s}/${e}?lang=es` : `https://vixsrc.to/movie/${i.tmdbId}?lang=es`) },
      { n: 'VidSrcMe (ES)', q: '1080p', cf: false, u: (i, s, e) => { const id = i.imdbId || i.tmdbId; return !id ? null : i.type === 'series' ? `https://vidsrcme.ru/embed/tv/${id}/${s}/${e}?ds_lang=es` : `https://vidsrcme.ru/embed/movie/${id}?ds_lang=es`; } }
    ]
  }
];

const ANIME_CATEGORIES = [
  {
    id: 'dub',
    title: 'PT-BR (Animes Mapeados 1080p / 4K)',
    icon: 'fa-closed-captioning',
    sources: [
      { n: 'MyEmbed PT-BR', q: '4K', cf: false, u: (i, ep) => { const id = i.imdbId || i.tmdbId; return id ? (i.format === 'MOVIE' ? `https://myembed.biz/filme/${id}` : `https://myembed.biz/serie/${id}/1/${ep}`) : null; } },
      { n: 'EmbedWave PT-BR', q: '1080p', cf: false, u: (i, ep) => (!i.tmdbId ? null : i.format === 'MOVIE' ? `https://embedwave.cc/movie/${i.tmdbId}?lang=pt` : `https://embedwave.cc/tv/${i.tmdbId}/1/${ep}?lang=pt`) },
      { n: 'MegaEmbed PT-BR', q: '1080p', cf: false, u: (i, ep) => { const p = i.imdbId ? `imdb=${i.imdbId}` : i.tmdbId ? `tmdb=${i.tmdbId}` : null; return !p ? null : i.format === 'MOVIE' ? `https://megaembedapi.site/embed/movie?${p}` : `https://megaembedapi.site/embed/series?${p}&sea=1&epi=${ep}`; } },
      { n: 'SuperFlix (.monster)', q: '1080p', cf: true, u: (i, ep) => { const base = getCustomBr() || 'https://superflixapi.monster'; const id = i.imdbId || i.tmdbId; return id ? (i.format === 'MOVIE' ? `${base}/filme/${id}` : `${base}/serie/${id}/1/${ep}`) : null; } }
    ]
  },
  {
    id: 'ani-dub',
    title: 'Anime Dublado (Multi / EN DUB)',
    icon: 'fa-headphones',
    sources: [
      { n: 'MegaPlay (AniList)', q: '1080p', cf: false, u: (i, ep) => (i.anilistId ? `https://megaplay.buzz/ani/${i.anilistId}/${ep}/dub` : null) },
      { n: 'MegaPlay (MAL)', q: '1080p', cf: false, u: (i, ep) => (i.malId ? `https://megaplay.buzz/stream/mal/${i.malId}/${ep}/dub` : null) },
      { n: 'JustPlay', q: '1080p', cf: false, u: (i, ep) => (i.anilistId || i.malId ? `https://justplay.boo/embed/?${i.anilistId ? 'ani=' + i.anilistId : 'mal=' + i.malId}&ep=${ep}&lang=dub&accent=ffffff` : null) },
      { n: 'Animepapa', q: '720p', cf: false, u: (i, ep) => (i.malId ? `https://www.animepapa.cyou/embed/mal/${i.malId}/${ep}/dub` : null) },
      { n: 'AniWixi', q: '720p', cf: false, u: (i, ep) => (i.anilistId ? `https://aniwixi.xyz/${i.anilistId}/${ep}/dub` : null) }
    ]
  },
  {
    id: 'leg',
    title: 'Anime Legendado (SUB)',
    icon: 'fa-bolt',
    sources: [
      { n: 'MegaPlay (AniList)', q: '1080p', cf: false, u: (i, ep) => (i.anilistId ? `https://megaplay.buzz/ani/${i.anilistId}/${ep}/sub` : null) },
      { n: 'MegaPlay (MAL)', q: '1080p', cf: false, u: (i, ep) => (i.malId ? `https://megaplay.buzz/stream/mal/${i.malId}/${ep}/sub` : null) },
      { n: 'JustPlay', q: '1080p', cf: false, u: (i, ep) => (i.anilistId || i.malId ? `https://justplay.boo/embed/?${i.anilistId ? 'ani=' + i.anilistId : 'mal=' + i.malId}&ep=${ep}&lang=sub&accent=ffffff` : null) },
      { n: 'Animepapa', q: '720p', cf: false, u: (i, ep) => (i.malId ? `https://www.animepapa.cyou/embed/mal/${i.malId}/${ep}/sub` : null) },
      { n: 'AniWixi', q: '720p', cf: false, u: (i, ep) => (i.anilistId ? `https://aniwixi.xyz/${i.anilistId}/${ep}/sub` : null) }
    ]
  },
  {
    id: 'es',
    title: 'Espanhol (Mapeado)',
    icon: 'fa-globe-americas',
    sources: [
      { n: 'TukiPlay (ES)', q: '1080p', cf: false, u: (i, ep) => { const id = i.tmdbId || i.imdbId; return id ? (i.format === 'MOVIE' ? `https://tukiplay.com/embed/movie/${id}` : `https://tukiplay.com/embed/tv/${id}/1/${ep}`) : null; } }
    ]
  }
];

let pTm = null, lockHintTm = null, hudTm = null, sleepInterval = null, sleepRemaining = 0;
let playerLoaderStyle = localStorage.getItem('flow_ldr') || 'rings';
let adblockEnabled = localStorage.getItem('flow_adblock') === '1';
let apkModeEnabled = localStorage.getItem('flow_apk_mode') !== '0';
let autoplayEnabled = localStorage.getItem('flow_autoplay') !== '0';
let antiSpoilerEnabled = localStorage.getItem('flow_antispoiler') === '1';
let videoFit = localStorage.getItem('flow_video_fit') || '16:9';
let colorFixEnabled = localStorage.getItem('flow_color_fix') === '1';
let embedSat = Number(localStorage.getItem('flow_embed_sat') || 125);
let embedCon = Number(localStorage.getItem('flow_embed_con') || 106);
let embedBri = Number(localStorage.getItem('flow_embed_bri') || 103);

let coopRole = 'none', unsubLikes = null, unsubComments = null, selectedCommentStars = 5, coopSyncSeq = 1;
let currentHlsInstance = null;
let embedIsPlaying = true;
const wikiActorCache = new Map();

let watchState = {
  item: null, season: 1, episode: 1, seasonsMap: new Map(), seasonNumbers: [],
  activeCatId: null, activeSrcName: null, currentUrl: '', isLocked: false
};

/* =========================================================
   SISTEMA DE INJEÇÃO E CONTROLE SOBRE O EMBED
========================================================= */
function showHudFeedback(iconClass, text) {
  const hud = $('#hud-feedback');
  if (!hud) return;
  const ic = $('#hud-feedback-icon');
  const tx = $('#hud-feedback-text');
  if (ic) ic.className = iconClass;
  if (tx) tx.textContent = text;
  hud.style.display = 'flex';
  clearTimeout(hudTm);
  hudTm = setTimeout(() => { hud.style.display = 'none'; }, 750);
}

function sendCommandToEmbed(action, value = 0) {
  const ifr = $('#player-iframe');
  const video = $('#tv-video-player');

  // 1. Se for player HLS nativo (<video>)
  if (video && video.style.display !== 'none') {
    if (action === 'togglePlay') {
      if (video.paused) { video.play().catch(() => {}); showHudFeedback('fas fa-play', 'Play'); }
      else { video.pause(); showHudFeedback('fas fa-pause', 'Pause'); }
    } else if (action === 'seek') {
      video.currentTime = Math.max(0, video.currentTime + value);
      showHudFeedback(value > 0 ? 'fas fa-forward' : 'fas fa-backward', `${value > 0 ? '+' : ''}${value}s`);
    }
    return;
  }

  // 2. Se for iframe (Embed externo de terceiros)
  if (!ifr || ifr.style.display === 'none') return;

  try {
    // Protocolo postMessage universal aceito por players Video.js, Plyr e JWPlayer
    const payloads = [
      { event: 'command', func: action === 'togglePlay' ? 'togglePlay' : action === 'seek' ? 'seek' : action, args: [value] },
      { type: action, value: value },
      { context: 'player.js', version: '0.0.11', event: action }
    ];
    payloads.forEach((p) => ifr.contentWindow?.postMessage(JSON.stringify(p), '*'));
  } catch (_) {}

  // 3. Foca no iframe para permitir atalhos universais
  try { ifr.focus(); } catch (_) {}

  if (action === 'togglePlay') {
    embedIsPlaying = !embedIsPlaying;
    const btn = $('#ctrl-embed-toggle-play');
    if (btn) btn.innerHTML = embedIsPlaying ? '<i class="fas fa-pause"></i><span>Pausar</span>' : '<i class="fas fa-play"></i><span>Play</span>';
    showHudFeedback(embedIsPlaying ? 'fas fa-play' : 'fas fa-pause', embedIsPlaying ? 'Play' : 'Pause');
  } else if (action === 'seek') {
    showHudFeedback(value > 0 ? 'fas fa-forward' : 'fas fa-backward', `${value > 0 ? '+' : ''}${value}s`);
  }
}

/* =========================================================
   COLOR CORRECTION, ANTI-ADS, MODO APK, VÍDEO FIT & LOADERS
========================================================= */
function applyEmbedColorFilter() {
  const filter = colorFixEnabled ? `saturate(${embedSat}%) contrast(${embedCon}%) brightness(${embedBri}%)` : 'none';
  document.documentElement.style.setProperty('--embed-filter', filter);
  if ($('#lbl-sat')) $('#lbl-sat').textContent = `${embedSat}%`;
  if ($('#lbl-con')) $('#lbl-con').textContent = `${embedCon}%`;
  if ($('#lbl-bri')) $('#lbl-bri').textContent = `${embedBri}%`;
  if ($('#tgl-color-fix')) $('#tgl-color-fix').checked = colorFixEnabled;
  const btn = $('#ctrl-color');
  if (btn) {
    btn.classList.toggle('is-on', colorFixEnabled);
    btn.innerHTML = colorFixEnabled ? '<i class="fas fa-adjust"></i><span>Cor ON</span>' : '<i class="fas fa-adjust"></i><span>Cor</span>';
  }
}

function syncAdblockUI() {
  if ($('#tgl-adblock')) $('#tgl-adblock').checked = adblockEnabled;
  const btn = $('#ctrl-adblock');
  if (btn) {
    btn.classList.toggle('is-on', adblockEnabled);
    btn.innerHTML = adblockEnabled ? '<i class="fas fa-shield-alt"></i><span>Anti-Ads ON</span>' : '<i class="fas fa-shield-alt"></i><span>Anti-Ads</span>';
  }
}

function applyIframeSandbox(ifr, src) {
  if (!ifr) return;
  if (adblockEnabled) {
    ifr.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation allow-encrypted-media');
    if (src?.cf) toast('Aviso: esta fonte usa Cloudflare e pode exigir desligar o Anti-Ads.');
  } else ifr.removeAttribute('sandbox');
}

function sortSourcesByTargetResAndApk(sources) {
  let list = [...sources];
  if (apkModeEnabled) {
    list = [...list.filter((s) => !s.cf), ...list.filter((s) => s.cf)];
  }
  const target = targetResPref || '1080p';
  if (target === '4K') {
    list.sort((a, b) => (b.q === '4K' ? 1 : 0) - (a.q === '4K' ? 1 : 0));
  } else if (target === '720p') {
    list.sort((a, b) => (b.q === '720p' ? 1 : 0) - (a.q === '720p' ? 1 : 0));
  } else {
    list.sort((a, b) => (b.q === '1080p' ? 1 : 0) - (a.q === '1080p' ? 1 : 0));
  }
  return list;
}

function setVideoFit(fit, notify = true) {
  videoFit = fit; localStorage.setItem('flow_video_fit', fit);
  if ($('#player-box')) $('#player-box').setAttribute('data-fit', fit);
  if ($('#opt-video-fit')) $('#opt-video-fit').value = fit;
  if (notify) { toast(`Proporção: ${fit}`); scheduleCloudSave(); }
}

function getLoaderMarkup(style) {
  if (style === 'pulse') return '<div class="radar-wrap"><div class="radar-wave"></div><div class="radar-wave w2"></div><div class="radar-core"></div></div>';
  if (style === 'bars') return '<div class="eq-lg"><span></span><span></span><span></span><span></span><span></span></div>';
  if (style === 'orbit') return '<div class="orbit-wrap"><div class="orbit-dot d1"></div><div class="orbit-dot d2"></div><div class="orbit-dot d3"></div></div>';
  if (style === 'bar') return '<div class="prog-bar-wrap"><div class="prog-bar-track"><div class="prog-bar-sweep"></div></div></div>';
  return '<div class="rings"><div class="r1"></div><div class="r2"></div><div class="r-f">F</div></div>';
}

function setPlayerLoaderStyle(style, notify = true) {
  playerLoaderStyle = style; localStorage.setItem('flow_ldr', style);
  if ($('#loader-anim-stage')) $('#loader-anim-stage').innerHTML = getLoaderMarkup(style);
  if ($('#loader-preview-box')) $('#loader-preview-box').innerHTML = getLoaderMarkup(style);
  $$('.l-choice').forEach((b) => b.classList.toggle('active', b.dataset.ldr === style));
  if (notify) { toast('Animação atualizada!'); scheduleCloudSave(); }
}

function setSleepTimer(mins) {
  clearInterval(sleepInterval);
  const badge = $('#ctrl-sleep-badge'), btn = $('#ctrl-sleep');
  if (!mins || mins <= 0) { sleepRemaining = 0; if (badge) badge.style.display = 'none'; btn?.classList.remove('is-on'); toast('Temporizador desligado.'); return; }
  sleepRemaining = mins * 60; btn?.classList.add('is-on');
  const draw = () => {
    const mm = String(Math.floor(sleepRemaining / 60)).padStart(2, '0'), ss = String(sleepRemaining % 60).padStart(2, '0');
    if (badge) { badge.style.display = 'inline-flex'; badge.textContent = `Timer: ${mm}:${ss}`; }
  };
  draw(); toast(`Player pausará em ${mins} minutos.`);
  sleepInterval = setInterval(() => {
    sleepRemaining--;
    if (sleepRemaining <= 0) {
      clearInterval(sleepInterval); if (badge) badge.style.display = 'none'; btn?.classList.remove('is-on');
      destroyCurrentVideo();
      setScreenLocked(false); toast('Temporizador concluído!');
    } else draw();
  }, 1000);
}

/* =========================================================
   TRAKT & WIKIPEDIA PRECISA
========================================================= */
async function enrichFromTrakt(item) {
  if (!item.imdbId) return item;
  try {
    const epType = item.type === 'series' ? 'shows' : 'movies';
    if (!item.tmdbId || !item.certification) {
      const full = await fTrakt(`/${epType}/${item.imdbId}?extended=full`);
      if (full) { if (full.ids?.tmdb) item.tmdbId = full.ids.tmdb; if (full.certification) item.certification = full.certification; }
    }
    if (!item.cast || !item.cast.length) {
      const ppl = await fTrakt(`/${epType}/${item.imdbId}/people`);
      if (Array.isArray(ppl?.cast)) item.cast = ppl.cast.slice(0, 12).map((c) => c.person?.name).filter(Boolean);
    }
  } catch (_) {}
  return item;
}

const ACTOR_GOOD_RE = /\b(actor|actress|ator|atriz|filmmaker|director|producer|screenwriter|comedian|voice|cinema|film|television|televisão|stunt|cantor|cantora|singer|rapper|artista|dublador)\b/i;
const ACTOR_BAD_RE = /\b(disambiguation|desambiguação|footballer|soccer|basketball|baseball|cricketer|politician|bishop|boxer|cyclist|golfer|swimmer|rugby|futebolista|político|bispo)\b/i;

function isLikelyActorPage(pg) {
  if (!pg || pg.missing) return false;
  const txt = `${pg.description || ''} ${pg.extract || ''}`;
  if (ACTOR_BAD_RE.test(txt) && !ACTOR_GOOD_RE.test(txt)) return false;
  if (/disambiguation|desambiguação/i.test(pg.description || '')) return false;
  return true;
}

async function queryWikiBatch(lang, names) {
  const out = {}; if (!names.length) return out;
  try {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(names.join('|'))}&prop=pageimages|description|extracts&exintro=1&explaintext=1&exsentences=3&piprop=thumbnail&pithumbsize=240&redirects=1&format=json&formatversion=2&origin=*`;
    const r = await fetch(url); if (!r.ok) return out;
    const q = (await r.json()).query || {};
    const normMap = new Map((q.normalized || []).map((n) => [n.from, n.to]));
    const redirMap = new Map((q.redirects || []).map((rd) => [rd.from, rd.to]));
    const pageMap = new Map((q.pages || []).map((pg) => [pg.title, pg]));
    names.forEach((orig) => {
      let cur = normMap.get(orig) || orig; cur = redirMap.get(cur) || cur;
      const pg = pageMap.get(cur);
      if (isLikelyActorPage(pg) && (pg.thumbnail?.source || pg.extract)) out[orig] = { photo: pg.thumbnail?.source || null, bio: pg.extract || '', desc: pg.description || '' };
    });
  } catch (_) {}
  return out;
}

async function searchWikiExactActor(lang, fullName) {
  try {
    const kw = lang === 'pt' ? 'ator OR atriz' : 'actor OR actress';
    const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`"${fullName}" (${kw})`)}&srlimit=3&format=json&origin=*`);
    const d = await r.json();
    for (const h of d.query?.search || []) {
      if (!h.title.toLowerCase().includes(fullName.split(' ')[0].toLowerCase())) continue;
      const res = await queryWikiBatch(lang, [h.title]);
      if (res[h.title]) return res[h.title];
    }
  } catch (_) {}
  return null;
}

async function fetchWikiCastPhotos(names) {
  const unique = [...new Set(names.filter(Boolean))].slice(0, 12), toFetch = unique.filter((n) => !wikiActorCache.has(n));
  if (toFetch.length) {
    const [enDirect, ptDirect] = await Promise.all([queryWikiBatch('en', toFetch), queryWikiBatch('pt', toFetch)]);
    await Promise.all(
      toFetch.map(async (name) => {
        let info = ptDirect[name] || enDirect[name] || null;
        if (!info || !info.photo) {
          const best = (await searchWikiExactActor('pt', name)) || (await searchWikiExactActor('en', name));
          if (best) info = { photo: best.photo || info?.photo || null, bio: ptDirect[name]?.bio || best.bio || info?.bio || '', desc: ptDirect[name]?.desc || best.desc || info?.desc || '' };
        }
        wikiActorCache.set(name, info || { photo: null, bio: '', desc: '' });
      })
    );
  }
  return unique.map((n) => { const c = wikiActorCache.get(n) || {}; return { name: n, role: '', photo: c.photo || null, bio: c.bio || '', desc: c.desc || '' }; });
}

function paintCastList(castItems) {
  const wrap = $('#watch-cast-wrap'), row = $('#watch-cast-row');
  if (!castItems?.length) { wrap.style.display = 'none'; return; }
  wrap.style.display = 'block'; row.innerHTML = '';
  castItems.forEach((person) => {
    const item = document.createElement('div'); item.className = 'cast-item'; item.tabIndex = 0;
    const av = document.createElement('div'); av.className = 'cast-avatar';
    if (person.photo) {
      const img = document.createElement('img'); img.className = 'cast-img'; img.src = person.photo; img.alt = person.name; img.loading = 'lazy';
      img.onerror = () => { av.innerHTML = '<span class="cast-fallback">?</span>'; };
      av.appendChild(img);
    } else av.innerHTML = '<span class="cast-fallback">?</span>';
    const nm = document.createElement('div'); nm.className = 'cast-name'; nm.textContent = person.name;
    item.appendChild(av); item.appendChild(nm);
    if (person.role) { const rl = document.createElement('div'); rl.className = 'cast-role'; rl.textContent = person.role; item.appendChild(rl); }
    item.onclick = () => openActorModal(person);
    row.appendChild(item);
  });
}

async function loadCastSection(fi) {
  if (fi.type === 'tv') { $('#watch-cast-wrap').style.display = 'none'; return; }
  if (fi.type === 'anime') { paintCastList(fi.castList || []); return; }
  const names = Array.isArray(fi.cast) ? fi.cast.slice(0, 12) : [];
  if (!names.length) { $('#watch-cast-wrap').style.display = 'none'; return; }
  paintCastList(names.map((n) => ({ name: n, role: '', photo: wikiActorCache.get(n)?.photo || null })));
  const resolved = await fetchWikiCastPhotos(names);
  if (watchState.item && uid(watchState.item) === uid(fi)) paintCastList(resolved);
}

async function fetchPersonFilmography(fullName, isAnime) {
  if (isAnime) {
    try {
      const q = `query($s:String){Character(search:$s){description(asHtml:false) image{large} media(sort:POPULARITY_DESC,perPage:12){nodes{id idMal format episodes seasonYear averageScore bannerImage description(asHtml:false) genres title{romaji english} coverImage{extraLarge large}}}}}`;
      const ch = (await (await fetch(ANILIST, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, variables: { s: fullName } }) })).json()).data?.Character;
      if (ch) return { aniBio: (ch.description || '').replace(/<[^>]+>/g, ''), aniPhoto: ch.image?.large || null, credits: (ch.media?.nodes || []).map(normAni) };
    } catch (_) {}
    return { credits: [] };
  }
  const credits = [], seen = new Set();
  try {
    const sr = await fTrakt(`/search/person?query=${encodeURIComponent(fullName)}`);
    const slug = Array.isArray(sr) && sr[0]?.person?.ids?.slug;
    if (slug) {
      const [mRes, sRes] = await Promise.all([fTrakt(`/people/${slug}/movies?extended=full`).catch(() => ({})), fTrakt(`/people/${slug}/shows?extended=full`).catch(() => ({}))]);
      (mRes.cast || []).forEach((c) => { if (c.movie) { const it = normT({ movie: c.movie }, 'movie'); if (!seen.has(it.uid)) { seen.add(it.uid); credits.push(it); } } });
      (sRes.cast || []).forEach((c) => { if (c.show) { const it = normT({ show: c.show }, 'series'); if (!seen.has(it.uid)) { seen.add(it.uid); credits.push(it); } } });
    }
  } catch (_) {}
  if (!credits.length) {
    try {
      const pid = (await (await fetch(`https://api.tvmaze.com/search/people?q=${encodeURIComponent(fullName)}`)).json())?.[0]?.person?.id;
      if (pid) {
        const cd = await (await fetch(`https://api.tvmaze.com/people/${pid}/castcredits?embed=show`)).json();
        (cd || []).forEach((e) => {
          const sh = e._embedded?.show, im = sh?.externals?.imdb;
          if (sh && im && !seen.has(im)) { seen.add(im); credits.push({ uid: im, imdbId: im, type: 'series', title: sh.name, year: sh.premiered?.slice(0, 4) || '', poster: sh.image?.medium || null, rating: sh.rating?.average ? String(sh.rating.average) : '', genres: sh.genres || [], overview: (sh.summary || '').replace(/<[^>]+>/g, '') }); }
        });
      }
    } catch (_) {}
  }
  return { credits: credits.filter(isAllowedItem).slice(0, 16) };
}

async function openActorModal(person) {
  const mod = $('#actor-modal'), avBox = $('#actor-avatar-box'), filmsGrid = $('#actor-films-grid'), isAni = watchState.item?.type === 'anime';
  mod.classList.add('open');
  $('#actor-name').textContent = person.name;
  $('#actor-sub').textContent = person.desc || (isAni ? 'Personagem' : 'Buscando na Wikipedia...');
  $('#actor-bio').textContent = person.bio || 'Carregando biografia...';
  filmsGrid.innerHTML = '<div style="color:var(--mut);font-size:0.84rem;grid-column:1/-1;">Buscando filmografia...</div>';

  const setLg = (url) => {
    if (url) { avBox.innerHTML = `<img src="${esc(url)}">`; avBox.querySelector('img').onerror = () => { avBox.innerHTML = '<span class="cast-fallback">?</span>'; }; }
    else avBox.innerHTML = '<span class="cast-fallback">?</span>';
  };
  setLg(person.photo);

  const [wikiInfo, filmo] = await Promise.all([
    isAni ? Promise.resolve({}) : (async () => {
      const pt = (await queryWikiBatch('pt', [person.name]))[person.name] || (await searchWikiExactActor('pt', person.name));
      const en = (!pt?.bio || !pt?.photo) ? ((await queryWikiBatch('en', [person.name]))[person.name] || (await searchWikiExactActor('en', person.name))) : null;
      return { bio: pt?.bio || en?.bio || '', desc: pt?.desc || en?.desc || '', photo: pt?.photo || en?.photo || person.photo };
    })(),
    fetchPersonFilmography(person.name, isAni)
  ]);

  setLg(wikiInfo.photo || filmo.aniPhoto || person.photo);
  $('#actor-sub').textContent = wikiInfo.desc || (isAni ? (person.role || 'Personagem') : 'Ator / Atriz');
  $('#actor-bio').textContent = (isAni ? filmo.aniBio : wikiInfo.bio) || 'Biografia não encontrada na Wikipedia.';

  filmsGrid.innerHTML = '';
  if (!filmo.credits.length) { filmsGrid.innerHTML = '<div style="color:var(--mut);font-size:0.84rem;grid-column:1/-1;">Nenhuma participação liberada encontrada.</div>'; return; }
  filmo.credits.forEach((w) => {
    const c = document.createElement('div'); c.className = 'actor-film-card'; c.tabIndex = 0;
    c.innerHTML = `<img src="${esc(w.poster || PH)}" loading="lazy"><div class="actor-film-meta"><div class="actor-film-title">${esc(w.title)}</div><div class="actor-film-year">${esc(w.year || '')}</div></div>`;
    const im = c.querySelector('img'); im.onerror = () => { im.src = PH; };
    if (!w.poster && w.imdbId && w.type !== 'anime') fMeta(w.imdbId, w.type).then((m) => { if (m?.poster) { im.src = m.poster; w.poster = m.poster; } });
    c.onclick = () => { mod.classList.remove('open'); openWatchView(w, true); };
    filmsGrid.appendChild(c);
  });
}

/* =========================================================
   CADEADO & ONDE PAREI
========================================================= */
function setScreenLocked(locked) {
  watchState.isLocked = locked;
  $('#touch-lock-shield')?.classList.toggle('locked', locked);
  $('#screen-lock-btn')?.classList.toggle('locked', locked);
  if ($('#screen-lock-icon')) $('#screen-lock-icon').className = locked ? 'fas fa-lock' : 'fas fa-unlock';
  if ($('#screen-lock-txt')) $('#screen-lock-txt').textContent = locked ? 'Bloqueado' : 'Bloquear';
  const mini = $('#ctrl-lock-mini');
  if (mini) { mini.classList.toggle('is-locked', locked); mini.innerHTML = locked ? '<i class="fas fa-unlock"></i><span>Desbloquear</span>' : '<i class="fas fa-lock"></i><span>Bloquear</span>'; }
  if (!locked) $('#lock-hint-pill')?.classList.remove('show-hint');
}

function flashLockHint() {
  const p = $('#lock-hint-pill'); if (!p) return;
  p.classList.add('show-hint'); clearTimeout(lockHintTm);
  lockHintTm = setTimeout(() => p.classList.remove('show-hint'), 2200);
}

function syncResumeBadge() {
  const badge = $('#ctrl-resume-badge'); if (!badge || !watchState.item) return;
  const entry = getCWEntry(watchState.item);
  if (entry?.resumeTime) { badge.style.display = 'inline-flex'; badge.textContent = `Parou em: ${entry.resumeTime}${entry.resumeNote ? ' • ' + entry.resumeNote : ''}`; }
  else badge.style.display = 'none';
}

/* =========================================================
   WATCH VIEW + PLAYERS (HLS NATIVO & IFRAME EMBED)
========================================================= */
function updateCoopRoleUI() {
  const wv = $('#watch-view'), banner = $('#coop-guest-banner'), pill = $('#coop-role-pill'), bcast = $('#coop-broadcast-btn');
  const isGuest = coopRole === 'guest', isHost = coopRole === 'host';
  wv?.classList.toggle('is-spectator', isGuest);
  if (banner) banner.style.display = isGuest ? 'flex' : 'none';
  if (pill) pill.textContent = isGuest ? 'ESPECTADOR' : 'ANFITRIÃO';
  if (bcast) bcast.style.display = isHost ? 'inline-flex' : 'none';
}

function destroyCurrentVideo() {
  if (currentHlsInstance) {
    try { currentHlsInstance.destroy(); } catch (_) {}
    currentHlsInstance = null;
  }
  const v = $('#tv-video-player');
  if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.style.display = 'none'; }
  const ifr = $('#player-iframe');
  if (ifr) { ifr.src = 'about:blank'; ifr.style.display = 'none'; }
}

async function openWatchView(item, autoPlay = true, skipCoopClear = false) {
  closeSearchOverlay();
  clearInterval(hTm);
  setScreenLocked(false);
  destroyCurrentVideo();

  if (!skipCoopClear && window.FlowFB?.activeRoom) {
    window.FlowFB.leaveCoopRoom(); coopRole = 'none'; $('#coop-room-card').style.display = 'none';
  }
  updateCoopRoleUI();
  document.body.classList.add('in-watch');

  $('#screen-lock-btn').style.display = 'none';
  $('#browse-view').style.display = 'none';
  $('#search-overlay').style.display = 'none';
  $('#library-view').style.display = 'none';
  $('#profile-hub-view').style.display = 'none';
  $('#watch-view').style.display = 'flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const isLiveTV = item.type === 'tv';
  $('#watch-crumb').textContent = `Carregando ${item.title}...`;
  $('#watch-cert-pill').style.display = 'none';
  $('#watch-quality-pill').textContent = isLiveTV ? 'AO VIVO' : item.type === 'anime' ? 'ANIME HD' : '4K / 1080P';
  $('#watch-title').textContent = item.title || 'Carregando...';
  $('#watch-poster').src = item.poster || PH;
  $('#watch-plot').textContent = item.overview || 'Buscando detalhes completos...';
  $('#watch-plot').className = 'watch-plot' + (antiSpoilerEnabled ? ' anti-spoiler' : '');
  $('#watch-meta').innerHTML = ''; $('#watch-credits').innerHTML = '';
  $('#watch-cast-wrap').style.display = 'none'; $('#watch-episodes-card').style.display = 'none';
  $('#watch-trailer-btn').style.display = isLiveTV ? 'none' : 'inline-flex';
  $('#ctrl-bookmark-time').style.display = isLiveTV ? 'none' : 'inline-flex';
  $('#source-categories').innerHTML = '<div style="color:var(--mut);padding:12px;">Carregando fontes 4K / 1080p...</div>';
  $('#loader-anim-stage').innerHTML = getLoaderMarkup(playerLoaderStyle);
  $('#player-loader').classList.remove('hide');
  $('#loader-status').textContent = coopRole === 'guest' ? 'Aguardando transmissão do Anfitrião...' : isLiveTV ? 'Sintonizando canal ao vivo...' : 'Carregando detalhes e fontes...';
  $('#loader-sub').textContent = item.title;

  let fi = { ...item };
  if (!isLiveTV) {
    if (fi.type === 'anime') fi = await resolveAniMap(fi);
    else {
      if (fi.imdbId) {
        const meta = await fMeta(fi.imdbId, fi.type);
        if (meta) fi = { ...fi, ...meta, tmdbId: fi.tmdbId || meta.tmdbId, certification: fi.certification || meta.certification };
      }
      if (fi.imdbId && (!fi.tmdbId || !fi.cast?.length || !fi.certification)) fi = await enrichFromTrakt(fi);
    }
  }

  if (!isAllowedItem(fi) && coopRole !== 'guest') { toast('Bloqueado pela Classificação Indicativa.'); closeWatchView(); return; }

  watchState.item = fi;
  watchState.season = item.season || 1;
  watchState.episode = item.episode || 1;
  watchState.seasonsMap = new Map();
  watchState.seasonNumbers = [];

  const isA = fi.type === 'anime', isS = fi.type === 'series';
  if (isS && Array.isArray(fi.videos)) {
    fi.videos.forEach((ep) => { const s = ep.season ?? 1; if (s === 0) return; if (!watchState.seasonsMap.has(s)) watchState.seasonsMap.set(s, []); watchState.seasonsMap.get(s).push(ep); });
    watchState.seasonNumbers = [...watchState.seasonsMap.keys()].sort((a, b) => a - b);
    if (watchState.seasonNumbers.length && !watchState.seasonsMap.has(watchState.season)) watchState.season = watchState.seasonNumbers[0];
  } else if (isA) {
    const total = Math.min(fi.episodes || 12, 250), list = [];
    for (let n = 1; n <= total; n++) list.push({ episode: n, title: `${fi.title} — Episódio ${n}`, thumbnail: fi.poster });
    if (total > 1) { watchState.seasonsMap.set(1, list); watchState.seasonNumbers = [1]; }
  }

  $('#watch-poster').src = fi.poster || (isLiveTV ? PH_WIDE : PH);
  $('#watch-poster').onerror = () => { $('#watch-poster').src = isLiveTV ? PH_WIDE : PH; };
  $('#watch-title').textContent = fi.title;
  $('#watch-plot').textContent = fi.overview || (isLiveTV ? 'Sintonize para assistir ao vivo.' : 'Sinopse indisponível.');

  const cert = parseCert(fi.certification);
  if (cert) { const cp = $('#watch-cert-pill'); cp.className = `cert-pill ${cert.cls}`; cp.textContent = cert.code; cp.style.display = 'inline-flex'; }

  const metaBits = [];
  if (isLiveTV) {
    metaBits.push('<span class="h-pill" style="color:#ef4444;"><i class="fas fa-circle" style="font-size:0.55rem;"></i> AO VIVO</span>');
    if (fi.groupLabel) metaBits.push(`<span class="pill">${esc(fi.groupLabel)}</span>`);
  } else {
    if (fi.year) metaBits.push(`<span>${esc(fi.year)}</span>`);
    if (fi.rating) metaBits.push(`<span style="color:#fbbf24;font-weight:700;"><i class="fas fa-star"></i> ${esc(fi.rating)}</span>`);
    if (fi.runtime) metaBits.push(`<span><i class="far fa-clock"></i> ${esc(fi.runtime)}</span>`);
    if (fi.studio) metaBits.push(`<span class="pill">${esc(fi.studio)}</span>`);
    (fi.genres || []).slice(0, 4).forEach((g) => metaBits.push(`<span class="pill">${esc(g)}</span>`));
  }
  $('#watch-meta').innerHTML = metaBits.join('');
  $('#watch-credits').innerHTML = Array.isArray(fi.director) && fi.director.length ? `<strong>Direção:</strong> ${esc(fi.director.join(', '))}` : '';

  $('#watch-play-now-btn').onclick = () => {
    const def = findActiveSource() || pickDefaultSource(fi, watchState.season, watchState.episode);
    if (def) startSourcePlayback(def.catId, def.src);
  };
  $('#watch-trailer-btn').onclick = () => {
    const url = fi.trailerUrl || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${fi.title} ${fi.year || ''} trailer dublado`)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  $('#watch-share-btn').onclick = async () => {
    const idParam = isLiveTV ? fi.uid : fi.type === 'anime' ? fi.anilistId : (fi.imdbId || fi.tmdbId);
    const shareUrl = idParam ? `${location.origin}${location.pathname}?watch=${fi.type}:${idParam}` : location.href;
    if (navigator.share) { try { await navigator.share({ title: fi.title, text: `Assista ${fi.title} no Flow Movies!`, url: shareUrl }); return; } catch (_) {} }
    navigator.clipboard?.writeText(shareUrl).then(() => toast('Link copiado!'), () => toast(shareUrl));
  };

  loadCastSection(fi);
  syncResumeBadge();
  bindWatchFirebase(fi);

  const syncFavSave = () => {
    const p = curP();
    $('#watch-fav-btn').classList.toggle('active', p ? inList(p.favorites, fi) : false);
    $('#watch-save-btn').classList.toggle('active', p ? inList(p.watchlist, fi) : false);
  };
  syncFavSave();
  $('#watch-fav-btn').onclick = () => { const a = togList('favorites', fi); syncFavSave(); toast(a ? 'Favoritado!' : 'Removido.'); };
  $('#watch-save-btn').onclick = () => { const a = togList('watchlist', fi); syncFavSave(); toast(a ? 'Salvo na Minha Lista!' : 'Removido.'); };

  setupSeasonAndEpisodes();

  if (coopRole === 'guest') { renderSourceCategories(); return; }
  const initialSrc = pickDefaultSource(fi, watchState.season, watchState.episode);
  if (autoPlay && autoplayEnabled && initialSrc) startSourcePlayback(initialSrc.catId, initialSrc.src);
  else { renderSourceCategories(); $('#player-loader').classList.add('hide'); $('#watch-crumb').textContent = fi.title; }
}

function bindWatchFirebase(fi) {
  unsubLikes?.(); unsubComments?.();
  const id = uid(fi), likeBtn = $('#watch-like-btn'), likeCountEl = $('#watch-like-count'), avgPill = $('#comments-avg-pill'), cList = $('#comments-list');
  if (!window.FlowFB) { likeCountEl.textContent = '0'; avgPill.textContent = 'Conectando...'; return; }

  unsubLikes = window.FlowFB.subscribeLikes(id, ({ count, liked }) => {
    likeCountEl.textContent = String(count || 0); likeBtn.classList.toggle('liked', Boolean(liked));
  });
  likeBtn.onclick = async () => {
    try { const res = await window.FlowFB.toggleLike(fi); toast(res ? 'Curtida adicionada!' : 'Curtida removida.'); }
    catch (e) { toast(e?.message || 'Erro ao curtir.'); }
  };

  unsubComments = window.FlowFB.subscribeComments(id, ({ list, avg, total }) => {
    avgPill.textContent = avg ? `${avg} / 5.0 (${total})` : 'Sem avaliações';
    cList.innerHTML = '';
    if (!list.length) { cList.innerHTML = '<div style="color:var(--mut);font-size:0.84rem;">Seja o primeiro a avaliar este título.</div>'; return; }
    list.forEach((c) => {
      const d = document.createElement('div'); d.className = 'comment-item';
      d.innerHTML = `<div class="comment-top"><b>${esc(c.author || 'Visitante')}</b><span class="comment-stars">${'<i class="fas fa-star"></i>'.repeat(c.stars || 5)}</span></div><div class="comment-text">${esc(c.text)}</div>`;
      cList.appendChild(d);
    });
  });
}

function closeWatchView() {
  const wv = $('#watch-view');
  if (!wv || wv.style.display === 'none') return;
  clearTimeout(pTm);
  destroyCurrentVideo();
  unsubLikes?.(); unsubComments?.();
  window.FlowFB?.leaveCoopRoom();
  coopRole = 'none'; updateCoopRoleUI();
  $('#coop-room-card').style.display = 'none';
  setScreenLocked(false);
  $('#screen-lock-btn').style.display = 'none';
  $('#player-shell').classList.remove('cinema-mode');
  wv.style.display = 'none';
  document.body.classList.remove('in-watch');
  watchState.item = null;
  if (curDock === 'home') $('#browse-view').style.display = 'block';
  else if (curDock === 'library') { $('#library-view').style.display = 'block'; renderLibraryTab(curLibTab); }
  else if (curDock === 'profile') { $('#profile-hub-view').style.display = 'block'; refreshProfileHub(); }
  else $('#browse-view').style.display = 'block';
}

/* =========================================================
   TEMPORADAS, EPISÓDIOS & FONTES
========================================================= */
function setupSeasonAndEpisodes() {
  const card = $('#watch-episodes-card'), { item, seasonNumbers } = watchState, isEp = seasonNumbers.length > 0;
  $('#ctrl-prev-ep').style.display = isEp ? 'inline-flex' : 'none';
  $('#ctrl-next-ep').style.display = isEp ? 'inline-flex' : 'none';
  if (!isEp || item.type === 'tv') { card.style.display = 'none'; return; }
  card.style.display = 'block';
  const tabsWrap = $('#watch-season-tabs'), sel = $('#watch-season-select');
  tabsWrap.innerHTML = ''; sel.innerHTML = '';
  seasonNumbers.forEach((s) => {
    const o = document.createElement('option'); o.value = s; o.textContent = item.type === 'anime' ? 'Lista de Episódios' : `Temporada ${s}`; sel.appendChild(o);
    if (seasonNumbers.length <= 8 && item.type !== 'anime') {
      const tb = document.createElement('button'); tb.className = 'season-tab-btn' + (s === watchState.season ? ' active' : '');
      tb.textContent = `T${s}`; tb.onclick = () => { if (coopRole !== 'guest') selectSeason(s); }; tabsWrap.appendChild(tb);
    }
  });
  sel.value = watchState.season;
  sel.style.display = item.type === 'anime' && seasonNumbers.length === 1 ? 'none' : 'inline-block';
  sel.onchange = () => { if (coopRole !== 'guest') selectSeason(Number(sel.value)); };
  renderEpisodeGrid();
}

function selectSeason(sNum) {
  watchState.season = sNum; $('#watch-season-select').value = sNum;
  $$('#watch-season-tabs .season-tab-btn').forEach((b) => b.classList.toggle('active', b.textContent === `T${sNum}`));
  renderEpisodeGrid();
}

function renderEpisodeGrid() {
  const grid = $('#watch-ep-grid'), { item, season, episode, seasonsMap } = watchState;
  const eps = [...(seasonsMap.get(season) || [])].sort((a, b) => (a.episode || a.number || 0) - (b.episode || b.number || 0));
  grid.innerHTML = '';
  eps.forEach((ep, idx) => {
    const epNum = ep.episode ?? ep.number ?? idx + 1, d = document.createElement('div');
    d.className = 'ep' + (epNum === episode ? ' playing' : ''); d.tabIndex = 0;
    d.innerHTML = `<img src="${esc(ep.thumbnail || item.backdrop || item.poster || PH)}" onerror="this.src='${esc(item.poster || PH)}'"><div class="ep-i"><div class="ep-n">${item.type === 'anime' ? `Episódio ${epNum}` : `T${season} • Ep ${epNum}`}</div><div class="ep-t">${esc(ep.title || ep.name || `Episódio ${epNum}`)}</div></div><i class="fas fa-play-circle" style="color:var(--acc)"></i>`;
    d.onclick = () => {
      if (coopRole === 'guest') return toast('Apenas o Anfitrião controla os episódios.');
      watchState.episode = epNum; renderEpisodeGrid();
      const active = findActiveSource() || pickDefaultSource(item, season, epNum);
      if (active) startSourcePlayback(active.catId, active.src);
    };
    grid.appendChild(d);
  });
}

function stepEpisode(delta) {
  if (coopRole === 'guest') return toast('Apenas o Anfitrião controla os episódios.');
  const { item, season, episode, seasonsMap, seasonNumbers } = watchState;
  if (!seasonNumbers.length) return;
  const eps = [...(seasonsMap.get(season) || [])].sort((a, b) => (a.episode || a.number || 0) - (b.episode || b.number || 0));
  const idx = eps.findIndex((e, i) => (e.episode ?? e.number ?? i + 1) === episode);
  if (idx === -1) return;
  const nIdx = idx + delta;
  if (nIdx >= 0 && nIdx < eps.length) watchState.episode = eps[nIdx].episode ?? eps[nIdx].number ?? nIdx + 1;
  else {
    const sIdx = seasonNumbers.indexOf(season) + delta;
    if (sIdx < 0 || sIdx >= seasonNumbers.length) return toast(delta > 0 ? 'Último episódio!' : 'Primeiro episódio!');
    const newS = seasonNumbers[sIdx], newEps = [...(seasonsMap.get(newS) || [])].sort((a, b) => (a.episode || a.number || 0) - (b.episode || b.number || 0));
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

function getCategoriesForItem(item) {
  if (item.type === 'tv') {
    const srcs = (item.streams || []).map((s, idx) => ({
      n: s.n || `Sinal ${idx + 1}`,
      q: 'HD',
      cf: false,
      kind: s.kind || (s.url.includes('.m3u8') ? 'hls' : 'iframe'),
      u: () => s.url
    }));
    return [{ id: 'live', title: 'Sinais de Transmissão Ao Vivo', icon: 'fa-broadcast-tower', sources: srcs }];
  }
  return item.type === 'anime' ? ANIME_CATEGORIES : STREAM_CATEGORIES;
}

function pickDefaultSource(item, season, episode) {
  const cats = getCategoriesForItem(item);
  if (item.type === 'tv') {
    const first = cats[0]?.sources?.[0];
    return first ? { catId: 'live', src: first } : null;
  }
  const targetCatId = item.type === 'anime' ? (prefLang === 'dub' ? 'dub' : prefLang === 'es' ? 'es' : 'leg') : prefLang;
  const ordered = [...cats.filter((c) => c.id === targetCatId), ...cats.filter((c) => c.id !== targetCatId)];
  for (const cat of ordered) {
    for (const src of sortSourcesByTargetResAndApk(cat.sources)) {
      if (src.u(item, item.type === 'anime' ? episode : season, episode)) return { catId: cat.id, src };
    }
  }
  return null;
}

function findSourceByName(item, catId, srcName) {
  for (const cat of getCategoriesForItem(item)) {
    if (!catId || cat.id === catId) { const f = cat.sources.find((s) => s.n === srcName); if (f) return { catId: cat.id, src: f }; }
  }
  return null;
}

const findActiveSource = () => watchState.item && watchState.activeSrcName ? findSourceByName(watchState.item, watchState.activeCatId, watchState.activeSrcName) : null;

function renderSourceCategories() {
  const container = $('#source-categories'), { item, season, episode, activeCatId, activeSrcName } = watchState;
  if (!item) return;
  container.innerHTML = '';
  getCategoriesForItem(item).forEach((cat) => {
    const sorted = sortSourcesByTargetResAndApk(cat.sources);
    const valid = sorted.map((src) => ({ src, url: src.u(item, item.type === 'anime' ? episode : season, episode) })).filter((x) => x.url !== null);
    if (!valid.length) return;
    const block = document.createElement('div'); block.className = 'src-cat-block';
    block.innerHTML = `<div class="src-cat-title"><i class="fas ${cat.icon}"></i> ${cat.title}</div><div class="src-cat-grid"></div>`;
    const grid = block.querySelector('.src-cat-grid');
    valid.forEach(({ src }) => {
      const btn = document.createElement('button');
      btn.className = `src-btn${activeCatId === cat.id && activeSrcName === src.n ? ' active' : ''}`;
      const is4k = src.q === '4K';
      btn.innerHTML = `<i class="fas fa-play"></i><span>${esc(src.n)}</span><span class="q-pill ${is4k ? 'q-4k' : ''}">${esc(src.q || 'HD')}</span>${src.cf ? '<span class="cf-pill">CF</span>' : ''}`;
      btn.onclick = () => {
        if (coopRole === 'guest') return toast('No Cinema - Compartilhado apenas o Anfitrião altera o sinal.');
        startSourcePlayback(cat.id, src);
      };
      grid.appendChild(btn);
    });
    container.appendChild(block);
  });
  if (!container.children.length) container.innerHTML = '<div class="empty">Nenhuma transmissão disponível.</div>';
}

function loadEmbedIntoPlayer(url, srcObj) {
  const { item, season, episode, seasonsMap } = watchState;
  watchState.currentUrl = url;
  $('#screen-lock-btn').style.display = 'inline-flex';

  const isLiveTV = item.type === 'tv';
  const epBadge = isLiveTV ? ' • AO VIVO' : item.type === 'anime' ? ` • Episódio ${episode}` : item.type === 'series' ? ` • T${season} : E${episode}` : '';
  const qual = srcObj?.q || (isLiveTV ? 'AO VIVO' : '1080p');
  $('#watch-crumb').textContent = `${item.title}${epBadge}`;
  $('#watch-quality-pill').textContent = isLiveTV ? 'AO VIVO' : qual === '4K' ? '4K ULTRA HD' : qual === '1080p' ? '1080P' : '720P';
  $('#ctrl-srv-badge').textContent = `${srcObj?.n || 'Sinal Transmitido'}${epBadge}`;

  const totalEps = (seasonsMap.get(season) || []).length;
  $('#ctrl-track-fill').style.width = isLiveTV ? '100%' : `${Math.max(12, totalEps > 1 ? Math.round((episode / totalEps) * 100) : 100)}%`;

  renderSourceCategories();

  const loader = $('#player-loader'), ifr = $('#player-iframe'), video = $('#tv-video-player');
  $('#loader-anim-stage').innerHTML = getLoaderMarkup(playerLoaderStyle);
  loader.classList.remove('hide');
  $('#loader-status').textContent = coopRole === 'guest' ? `Assistindo sinal do Anfitrião (${srcObj?.n || 'Compartilhado'})...` : isLiveTV ? `Sintonizando ${srcObj?.n || 'Canal'}...` : `Conectando a ${srcObj?.n || 'Servidor'}...`;
  $('#loader-sub').textContent = `${item.title}${epBadge}`;

  clearTimeout(pTm);
  const hideLoader = () => { clearTimeout(pTm); setTimeout(() => loader.classList.add('hide'), 400); };
  pTm = setTimeout(() => loader.classList.add('hide'), 3800);

  const isHls = srcObj?.kind === 'hls' || url.includes('.m3u8');

  if (isHls && video) {
    ifr.style.display = 'none';
    ifr.src = 'about:blank';
    video.style.display = 'block';

    if (currentHlsInstance) { currentHlsInstance.destroy(); currentHlsInstance = null; }

    if (window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls({ enableWorker: true, lowLatencyMode: true });
      currentHlsInstance = hls;
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
        hideLoader();
      });
      hls.on(window.Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          loader.classList.remove('hide');
          $('#loader-status').textContent = 'Sinal offline ou bloqueado por CORS. Tente outro canal/fonte.';
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      video.addEventListener('loadedmetadata', () => { video.play().catch(() => {}); hideLoader(); }, { once: true });
    } else {
      video.style.display = 'none';
      ifr.style.display = 'block';
      applyIframeSandbox(ifr, srcObj);
      ifr.src = url;
      ifr.onload = hideLoader;
    }
  } else {
    if (currentHlsInstance) { currentHlsInstance.destroy(); currentHlsInstance = null; }
    if (video) { video.pause(); video.style.display = 'none'; }
    ifr.style.display = 'block';
    ifr.onload = hideLoader;
    applyIframeSandbox(ifr, srcObj);
    ifr.src = url;
  }
}

function startSourcePlayback(catId, src) {
  const { item, season, episode } = watchState;
  if (!item) return;
  const url = src.u(item, item.type === 'anime' ? episode : season, episode);
  if (!url) return toast('Sinal indisponível.');

  watchState.activeCatId = catId; watchState.activeSrcName = src.n;
  addCW(item, item.type === 'anime' ? { episode } : item.type === 'series' ? { season, episode } : {});
  syncResumeBadge();
  loadEmbedIntoPlayer(url, src);

  if (coopRole === 'host' && window.FlowFB?.activeRoom) {
    coopSyncSeq++;
    window.FlowFB.sendCoopSync(window.FlowFB.activeRoom, {
      seq: coopSyncSeq, action: 'play', season, episode, catId, srcName: src.n, url, kind: src.kind || (url.includes('.m3u8') ? 'hls' : 'iframe'), by: curP()?.name || 'Anfitrião'
    });
  }
}

/* =========================================================
   CINEMA - COMPARTILHADO
========================================================= */
function loadHostSharedEmbed(sync) {
  if (!watchState.item || !sync) return;
  if (!sync.url) { $('#player-loader').classList.remove('hide'); $('#loader-status').textContent = 'Aguardando o Anfitrião transmitir a tela...'; return; }
  watchState.season = sync.season || 1; watchState.episode = sync.episode || 1;
  watchState.activeCatId = sync.catId || null; watchState.activeSrcName = sync.srcName || 'Sinal Transmitido';
  if (watchState.seasonNumbers.length) {
    if (watchState.item.type === 'series') selectSeason(watchState.season); else renderEpisodeGrid();
  }
  loadEmbedIntoPlayer(sync.url, { n: sync.srcName || 'Sinal Transmitido', q: '1080p', kind: sync.kind || (sync.url.includes('.m3u8') ? 'hls' : 'iframe'), cf: false });
}

function attachCoopRoom(code) {
  updateCoopRoleUI();
  $('#coop-room-card').style.display = 'flex';
  $('#coop-room-code-lbl').textContent = code;
  $('#coop-voice-btn').innerHTML = '<i class="fas fa-phone"></i><span>Call de Voz</span>';
  $('#coop-mute-btn').style.display = 'none';

  window.FlowFB.subscribeCoopRoom(code, {
    onPeers: (peers) => { $('#coop-peers-lbl').innerHTML = `<i class="fas fa-users"></i> ${peers.length} assistindo`; },
    onSync: (sync) => {
      if (coopRole !== 'guest' || !watchState.item) return;
      loadHostSharedEmbed(sync); toast(`${sync.by || 'Anfitrião'} transmitiu o sinal!`);
    },
    onChat: (msgs) => {
      const box = $('#coop-chat-msgs'); box.innerHTML = '';
      if (!msgs.length) { box.innerHTML = '<div style="color:var(--mut);font-size:0.78rem;">Nenhuma mensagem recente. Tudo se apaga após 10 min.</div>'; return; }
      msgs.forEach((m) => {
        const tm = new Date(m.ts || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const d = document.createElement('div'); d.className = 'coop-msg' + (m.isMe ? ' me' : '');
        d.innerHTML = `<div class="coop-msg-meta">${esc(m.author)} • ${tm}</div><div>${esc(m.text)}</div>`;
        box.appendChild(d);
      });
      box.scrollTop = box.scrollHeight;
    }
  });
}

function setupCoopHandlers() {
  const openCoop = (defaultTab = 'create') => {
    $$('#coop-tabs .set-tab').forEach((b) => b.classList.toggle('active', b.dataset.ctab === defaultTab));
    $('#coop-pane-create').classList.toggle('active', defaultTab === 'create');
    $('#coop-pane-join').classList.toggle('active', defaultTab === 'join');
    $('#coop-create-desc').textContent = watchState.item
      ? `Transmitir "${watchState.item.title}" para seus amigos assistirem exatamente a mesma tela.`
      : 'Abra qualquer filme, série, anime ou canal primeiro para transmitir, ou vá em ENTRAR com o código do seu amigo.';
    $('#coop-modal').classList.add('open');
  };

  $('#coop-header-btn').onclick = () => openCoop(watchState.item ? 'create' : 'join');
  $('#watch-coop-btn').onclick = () => openCoop('create');
  $('#coop-close').onclick = () => $('#coop-modal').classList.remove('open');

  $$('#coop-tabs .set-tab').forEach((tb) => {
    tb.onclick = () => {
      $$('#coop-tabs .set-tab').forEach((x) => x.classList.remove('active')); tb.classList.add('active');
      $('#coop-pane-create').classList.toggle('active', tb.dataset.ctab === 'create');
      $('#coop-pane-join').classList.toggle('active', tb.dataset.ctab === 'join');
    };
  });

  $('#coop-create-btn').onclick = async () => {
    if (!watchState.item) return toast('Abra um título primeiro!');
    if (!window.FlowFB) return toast('Firebase ainda conectando...');
    if (!watchState.currentUrl) { const def = pickDefaultSource(watchState.item, watchState.season, watchState.episode); if (def) startSourcePlayback(def.catId, def.src); }
    try {
      const code = await window.FlowFB.createCoopRoom(
        watchState.item, { season: watchState.season, episode: watchState.episode, catId: watchState.activeCatId, srcName: watchState.activeSrcName, url: watchState.currentUrl },
        curP()?.name || 'Anfitrião'
      );
      coopRole = 'host'; $('#coop-modal').classList.remove('open'); attachCoopRoom(code); toast(`Transmitindo! Código: ${code}`);
    } catch (e) { toast(e?.message || 'Erro ao criar sala.'); }
  };

  $('#coop-broadcast-btn').onclick = async () => {
    if (coopRole !== 'host' || !window.FlowFB?.activeRoom || !watchState.item) return;
    if (!watchState.currentUrl) return toast('Selecione uma transmissão primeiro.');
    await window.FlowFB.sendCoopSync(window.FlowFB.activeRoom, {
      seq: ++coopSyncSeq, action: 'broadcast', season: watchState.season, episode: watchState.episode,
      catId: watchState.activeCatId, srcName: watchState.activeSrcName, url: watchState.currentUrl, by: curP()?.name || 'Anfitrião'
    });
    toast('Sinal transmitido para todos na sala!');
  };

  $('#coop-join-btn').onclick = async () => {
    const code = $('#coop-join-input').value.trim().toUpperCase();
    if (!code) return toast('Digite o código da sala.');
    if (!window.FlowFB) return toast('Firebase ainda conectando...');
    try {
      const { code: roomCode, data } = await window.FlowFB.joinCoopRoom(code, curP()?.name || 'Amigo');
      coopRole = 'guest'; $('#coop-modal').classList.remove('open');
      await openWatchView(data.item, false, true);
      if (data.sync) loadHostSharedEmbed(data.sync);
      attachCoopRoom(roomCode); toast(`Conectado à transmissão ${roomCode}!`);
    } catch (e) { toast(e?.message || 'Sala não encontrada.'); }
  };

  $('#coop-copy-code').onclick = () => navigator.clipboard?.writeText($('#coop-room-code-lbl').textContent).then(() => toast('Código copiado!'));

  $('#coop-chat-form').onsubmit = async (e) => {
    e.preventDefault();
    const inp = $('#coop-chat-input'), txt = inp.value.trim();
    if (!txt || !window.FlowFB?.activeRoom) return;
    inp.value = '';
    try { await window.FlowFB.sendCoopChat(window.FlowFB.activeRoom, curP()?.name || 'Amigo', txt); }
    catch (err) { toast(err?.message || 'Erro no chat.'); }
  };

  $('#coop-voice-btn').onclick = async () => {
    if (!window.FlowFB?.activeRoom) return;
    try {
      await window.FlowFB.startVoiceCall(window.FlowFB.activeRoom, $('#coop-remote-audio'), (st) => {
        if (st === 'idle') { $('#coop-voice-btn').innerHTML = '<i class="fas fa-phone"></i><span>Call de Voz</span>'; $('#coop-mute-btn').style.display = 'none'; toast('Call encerrada.'); }
        else if (st === 'calling') { $('#coop-voice-btn').innerHTML = '<i class="fas fa-phone-slash"></i><span>Encerrar</span>'; $('#coop-mute-btn').style.display = 'inline-flex'; toast('Chamando amigo...'); }
        else if (st === 'connected') { $('#coop-voice-btn').innerHTML = '<i class="fas fa-phone-slash"></i><span>Em Call</span>'; $('#coop-mute-btn').style.display = 'inline-flex'; toast('Call conectada!'); }
      });
    } catch (e) { toast(e?.message || 'Permita o microfone para usar a call.'); }
  };

  $('#coop-mute-btn').onclick = () => {
    const muted = window.FlowFB?.toggleMuteVoice();
    $('#coop-mute-btn').innerHTML = muted ? '<i class="fas fa-microphone-slash"></i><span>Mutado</span>' : '<i class="fas fa-microphone"></i><span>Mutar</span>';
  };

  $('#coop-leave-btn').onclick = () => {
    window.FlowFB?.leaveCoopRoom(); coopRole = 'none'; updateCoopRoleUI(); $('#coop-room-card').style.display = 'none'; toast('Você saiu da transmissão.');
  };
}

/* =========================================================
   CHANGELOG, PIX & GOOGLE AUTH
========================================================= */
function openCoffeeModal(directPix = false) {
  $('#coffee-ask-pane').style.display = directPix ? 'none' : 'block';
  $('#coffee-pix-pane').style.display = directPix ? 'block' : 'none';
  $('#coffee-modal').classList.add('open');
}

function checkCoffee24h() {
  const last = Number(localStorage.getItem('flow_coffee_last') || 0);
  if (!last || Date.now() - last >= 86400000) openCoffeeModal(false);
}

function checkStartupModals() {
  if (localStorage.getItem('flow_changelog_ver') !== APP_VERSION) $('#changelog-modal').classList.add('open');
  else checkCoffee24h();
}

function refreshAuthUI(user) {
  const isLog = Boolean(user);
  $('#prof-google-txt').textContent = isLog ? (user.displayName?.split(' ')[0] || 'Conta') : 'Entrar';
  $('#acc-google-name').textContent = isLog ? (user.displayName || 'Usuário Google') : 'Visitante Local';
  $('#acc-google-email').textContent = isLog ? user.email : 'Entre com o Google para salvar perfis, listas e preferências.';
  if (isLog && user.photoURL) { $('#acc-google-avatar').src = user.photoURL; $('#acc-google-avatar').style.display = 'block'; }
  else $('#acc-google-avatar').style.display = 'none';
  $('#btn-google-login').style.display = isLog ? 'none' : 'inline-flex';
  $('#btn-google-sync').style.display = isLog ? 'inline-flex' : 'none';
  $('#btn-google-logout').style.display = isLog ? 'inline-flex' : 'none';
  if (curDock === 'profile') refreshProfileHub();
}

window.onFlowAuthChanged = (user) => { refreshAuthUI(user); if (watchState.item) bindWatchFirebase(watchState.item); };
window.onFlowFBReady = () => { if (window.FlowFB?.user) refreshAuthUI(window.FlowFB.user); };

/* =========================================================
   CONTROLES, BUSCA, COMENTÁRIOS, CONTATO & INIT
========================================================= */
function setupWatchControls() {
  $('#watch-back-btn').onclick = closeWatchView;
  $('#ctrl-prev-ep').onclick = () => stepEpisode(-1);
  $('#ctrl-next-ep').onclick = () => stepEpisode(1);

  // Botões de injeção direta de controles no Embed
  $('#ctrl-embed-toggle-play').onclick = () => sendCommandToEmbed('togglePlay');
  $('#ctrl-embed-seek-back').onclick = () => sendCommandToEmbed('seek', -10);
  $('#ctrl-embed-seek-fwd').onclick = () => sendCommandToEmbed('seek', 10);

  const toggleLock = () => { const next = !watchState.isLocked; setScreenLocked(next); toast(next ? 'Tela bloqueada!' : 'Tela desbloqueada!'); };
  $('#screen-lock-btn').onclick = (e) => { e.stopPropagation(); toggleLock(); };
  $('#ctrl-lock-mini').onclick = toggleLock;
  $('#touch-lock-shield').onclick = (e) => { e.stopPropagation(); flashLockHint(); };
  $('#watch-plot').onclick = () => { if (antiSpoilerEnabled) $('#watch-plot').classList.toggle('revealed'); };

  $('#ctrl-color').onclick = () => {
    colorFixEnabled = !colorFixEnabled; localStorage.setItem('flow_color_fix', colorFixEnabled ? '1' : '0');
    applyEmbedColorFilter(); scheduleCloudSave(); toast(colorFixEnabled ? 'Color Correction ativada!' : 'Color Correction desativada.');
  };

  $('#ctrl-adblock').onclick = () => {
    adblockEnabled = !adblockEnabled; localStorage.setItem('flow_adblock', adblockEnabled ? '1' : '0');
    syncAdblockUI(); scheduleCloudSave(); toast(adblockEnabled ? 'Anti-Ads ativado!' : 'Anti-Ads desativado!');
    if (coopRole === 'guest' && watchState.currentUrl) loadEmbedIntoPlayer(watchState.currentUrl, { n: watchState.activeSrcName, q: '1080p' });
    else { const active = findActiveSource(); if (active) startSourcePlayback(active.catId, active.src); }
  };

  $('#ctrl-sleep').onclick = () => $('#sleep-modal').classList.add('open');
  $('#sleep-close').onclick = () => $('#sleep-modal').classList.remove('open');
  $$('.sleep-opt').forEach((b) => { b.onclick = () => { setSleepTimer(Number(b.dataset.min)); $('#sleep-modal').classList.remove('open'); }; });

  $('#ctrl-bookmark-time').onclick = () => {
    if (!watchState.item || watchState.item.type === 'tv') return;
    const entry = getCWEntry(watchState.item);
    $('#resume-time-input').value = entry?.resumeTime || ''; $('#resume-note-input').value = entry?.resumeNote || '';
    $('#resume-modal').classList.add('open');
  };
  $('#resume-close').onclick = () => $('#resume-modal').classList.remove('open');
  $$('.time-preset').forEach((b) => { b.onclick = () => { $('#resume-time-input').value = b.dataset.time; }; });
  $('#resume-save-btn').onclick = () => {
    if (!watchState.item || watchState.item.type === 'tv') return;
    const tm = $('#resume-time-input').value.trim(), nt = $('#resume-note-input').value.trim();
    if (!tm) return toast('Digite ou escolha um minuto!');
    const extra = watchState.item.type === 'anime' ? { episode: watchState.episode } : watchState.item.type === 'series' ? { season: watchState.season, episode: watchState.episode } : {};
    updateResumePoint(watchState.item, tm, nt, extra); syncResumeBadge(); $('#resume-modal').classList.remove('open'); toast(`Ponto salvo em ${tm}!`);
  };
  $('#resume-clear-btn').onclick = () => { if (!watchState.item) return; updateResumePoint(watchState.item, '', ''); syncResumeBadge(); $('#resume-modal').classList.remove('open'); toast('Marcador removido.'); };

  $('#ctrl-reload').onclick = () => {
    if (coopRole === 'guest') return toast('Apenas o Anfitrião recarrega a transmissão.');
    const active = findActiveSource(); if (active) startSourcePlayback(active.catId, active.src);
  };
  $('#ctrl-cinema').onclick = () => $('#player-shell').classList.toggle('cinema-mode');
  $('#ctrl-ext').onclick = () => { if (watchState.currentUrl) window.open(watchState.currentUrl, '_blank', 'noopener,noreferrer'); };
  $('#ctrl-fs').onclick = () => {
    const box = $('#player-box'), ifr = $('#player-iframe'), video = $('#tv-video-player');
    const target = (video && video.style.display !== 'none') ? video : box;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else (target.requestFullscreen || target.webkitRequestFullscreen || ifr.requestFullscreen).call(target);
  };

  $$('#comment-stars button').forEach((b) => {
    b.onclick = () => { selectedCommentStars = Number(b.dataset.star); $$('#comment-stars button').forEach((x) => x.classList.toggle('active', Number(x.dataset.star) <= selectedCommentStars)); };
  });
  $('#comment-form').onsubmit = async (e) => {
    e.preventDefault();
    if (!watchState.item || !window.FlowFB) return;
    const txt = $('#comment-input').value.trim();
    if (!txt) return toast('Escreva um comentário primeiro.');
    try {
      await window.FlowFB.addComment(uid(watchState.item), { author: curP()?.name || window.FlowFB.user?.displayName || 'Visitante', stars: selectedCommentStars, text: txt });
      $('#comment-input').value = ''; toast('Avaliação publicada!');
    } catch (err) { toast(err?.message || 'Erro ao enviar comentário.'); }
  };
}

function setupContactLinks() {
  const email = 'eubrandooficial@gmail.com';
  const updateLinks = () => {
    const su = encodeURIComponent($('#contact-subject').value.trim() || 'Contato via Flow Movies');
    const body = encodeURIComponent($('#contact-message').value.trim() || '');
    $('#contact-gmail-btn').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${su}&body=${body}`;
    $('#contact-mailto-btn').href = `mailto:${email}?subject=${su}&body=${body}`;
  };
  $('#contact-subject').oninput = updateLinks; $('#contact-message').oninput = updateLinks; updateLinks();
  $('#contact-copy-btn').onclick = () => navigator.clipboard?.writeText(email).then(() => toast('E-mail copiado!'));
}

function initApp() {
  setXmasMode(xmasModeEnabled, false);
  setTheme(localStorage.getItem('flow_th') || 'bw', false);
  setPalette(localStorage.getItem('flow_pal') || 'mono', false);
  setFont(localStorage.getItem('flow_font') || 'jakarta', false);
  setGlassIntensity(localStorage.getItem('flow_glass') || 'max', false);
  setHeaderStyle(localStorage.getItem('flow_hdr_style') || 'glass', false);
  setNavStyle(localStorage.getItem('flow_nav_style') || 'island', false);
  setGridGap(localStorage.getItem('flow_grid_gap') || 'normal', false);
  setCatalogLoader(localStorage.getItem('flow_cat_loader') || 'skeleton', false);
  setPlayerLoaderStyle(playerLoaderStyle, false);
  setDensity(localStorage.getItem('flow_dens') || 'normal', false);
  setRadius(localStorage.getItem('flow_rad') || 'smooth', false);
  setTargetRes(targetResPref, false);
  setVideoFit(videoFit, false);
  setTvMode(tvModeEnabled, false);
  applyEmbedColorFilter();

  const badgesOn = localStorage.getItem('flow_badges') !== '0';
  const certsOn = localStorage.getItem('flow_certs') !== '0';
  const ambientOn = localStorage.getItem('flow_ambient') !== '0';
  const cardGlowOn = localStorage.getItem('flow_card_glow') !== '0';
  const heroAutoOn = localStorage.getItem('flow_hero_auto') !== '0';
  const showIn = localStorage.getItem('flow_in') !== '0';

  setBadgesVisible(badgesOn); setCertsVisible(certsOn); setAmbientVisible(ambientOn); setCardGlow(cardGlowOn); syncAdblockUI();

  $('#opt-max-rating').value = maxRatingPref;
  $('#opt-target-res').value = targetResPref;
  $('#def-lang').value = prefLang;
  $('#custom-br-domain').value = localStorage.getItem('flow_br_domain') || '';
  $('#custom-m3u-url').value = localStorage.getItem('flow_custom_m3u') || '';
  $('#tgl-intro').checked = showIn;
  $('#tgl-hero-auto').checked = heroAutoOn;
  $('#tgl-badges').checked = badgesOn;
  $('#tgl-cert-badge').checked = certsOn;
  $('#tgl-ambient').checked = ambientOn;
  $('#tgl-card-glow').checked = cardGlowOn;
  $('#tgl-autoplay').checked = autoplayEnabled;
  $('#tgl-anti-spoiler').checked = antiSpoilerEnabled;
  $('#tgl-apk-mode').checked = apkModeEnabled;
  $('#tgl-click-sound').checked = clickSoundEnabled;
  $('#opt-sound-vol').value = String(clickSoundVol);
  $('#opt-embed-sat').value = String(embedSat);
  $('#opt-embed-con').value = String(embedCon);
  $('#opt-embed-bri').value = String(embedBri);

  loadP(); renderP(); applyMode(appMode, false);
  setupWatchControls(); setupCoopHandlers(); setupContactLinks(); setupTVNavigation();

  const introEl = $('#intro');
  if (showIn) {
    const t = setTimeout(() => { introEl.classList.add('hide'); checkStartupModals(); }, 2650);
    $('#skip-intro').onclick = () => { clearTimeout(t); introEl.classList.add('hide'); checkStartupModals(); };
  } else {
    introEl.style.display = 'none'; setTimeout(checkStartupModals, 550);
  }

  const closeChangelog = () => {
    const firstTime = localStorage.getItem('flow_changelog_ver') !== APP_VERSION;
    localStorage.setItem('flow_changelog_ver', APP_VERSION);
    $('#changelog-modal').classList.remove('open');
    if (firstTime) setTimeout(checkCoffee24h, 350);
  };
  $('#changelog-ok-btn').onclick = closeChangelog;
  $('#changelog-close').onclick = closeChangelog;
  $('#open-changelog-btn').onclick = () => { $('#set-mod').classList.remove('open'); $('#changelog-modal').classList.add('open'); };

  const dismissCoffee = () => { localStorage.setItem('flow_coffee_last', String(Date.now())); $('#coffee-modal').classList.remove('open'); };
  $('#coffee-yes-btn').onclick = () => { localStorage.setItem('flow_coffee_last', String(Date.now())); $('#coffee-ask-pane').style.display = 'none'; $('#coffee-pix-pane').style.display = 'block'; };
  $('#coffee-no-btn').onclick = dismissCoffee; $('#coffee-close').onclick = dismissCoffee;
  $('#pix-copy-btn').onclick = () => navigator.clipboard?.writeText('sampteken@gmail.com').then(() => toast('Chave Pix copiada!'));
  $('#settings-coffee-btn').onclick = () => openCoffeeModal(true);
  $('#floating-coffee-btn').onclick = () => openCoffeeModal(true);

  window.addEventListener('scroll', () => {
    $('#main-header')?.classList.toggle('scrolled', window.scrollY > 40);
    const btn = $('#scroll-top-btn');
    if (btn) btn.style.display = window.scrollY > 420 ? 'flex' : 'none';
  }, { passive: true });
  $('#scroll-top-btn').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const doGoogleLogin = async () => {
    if (!window.FlowFB) return toast('Aguarde o Firebase carregar...');
    try {
      const user = await window.FlowFB.signInGoogle(); if (!user) return;
      toast(`Bem-vindo, ${user.displayName || 'usuário'}!`);
      const cloud = await window.FlowFB.loadUserCloud();
      if (cloud?.profiles?.length) { profiles = cloud.profiles; saveP(); renderP(); toast('Dados restaurados da nuvem!'); }
      else scheduleCloudSave();
      if (cloud?.prefs) {
        if (typeof cloud.prefs.xmas === 'boolean') setXmasMode(cloud.prefs.xmas, false);
        if (cloud.prefs.th) setTheme(cloud.prefs.th, false);
        if (cloud.prefs.pal) setPalette(cloud.prefs.pal, false);
        if (cloud.prefs.font) setFont(cloud.prefs.font, false);
        if (cloud.prefs.glass) setGlassIntensity(cloud.prefs.glass, false);
        if (cloud.prefs.hdr) setHeaderStyle(cloud.prefs.hdr, false);
        if (cloud.prefs.nav) setNavStyle(cloud.prefs.nav, false);
        if (cloud.prefs.gap) setGridGap(cloud.prefs.gap, false);
        if (cloud.prefs.targetRes) setTargetRes(cloud.prefs.targetRes, false);
        if (typeof cloud.prefs.tvMode === 'boolean') setTvMode(cloud.prefs.tvMode, false);
        if (cloud.prefs.customM3u) { localStorage.setItem('flow_custom_m3u', cloud.prefs.customM3u); $('#custom-m3u-url').value = cloud.prefs.customM3u; }
        if (cloud.prefs.lang) { prefLang = cloud.prefs.lang; $('#def-lang').value = prefLang; localStorage.setItem('flow_lang', prefLang); }
      }
    } catch (e) { toast(e?.message || 'Erro no login Google.'); }
  };
  $('#btn-google-login').onclick = doGoogleLogin;
  $('#prof-google-btn').onclick = () => {
    if (window.FlowFB?.user) { $('#set-mod').classList.add('open'); $$('#set-tabs .set-tab').forEach((x) => x.classList.toggle('active', x.dataset.stab === 'account')); $$('.set-pane').forEach((p) => p.classList.toggle('active', p.id === 'set-tab-account')); }
    else doGoogleLogin();
  };
  $('#btn-google-sync').onclick = () => { scheduleCloudSave(); toast('Sincronizado!'); };
  $('#btn-google-logout').onclick = async () => { await window.FlowFB?.signOutGoogle(); toast('Conta desconectada.'); };

  const submitPin = () => {
    if (!pendingPinProfile) return;
    if ($('#pin-input').value === pendingPinProfile.p.pin) {
      const { p, onSuccess } = pendingPinProfile; pendingPinProfile = null; $('#pin-modal').classList.remove('open'); onSuccess(p);
    } else toast('Senha incorreta!');
  };
  $('#pin-submit-btn').onclick = submitPin;
  $('#pin-input').onkeydown = (e) => { if (e.key === 'Enter') submitPin(); };
  $('#pin-close').onclick = () => { pendingPinProfile = null; $('#pin-modal').classList.remove('open'); };

  $$('.mode-btn').forEach((b) => {
    b.onclick = () => { if (appMode !== b.dataset.mode) { applyMode(b.dataset.mode, true); toast(b.dataset.mode === 'tv' ? 'TV Ao Vivo ativada!' : b.dataset.mode === 'anime' ? 'Modo Anime ativado!' : 'Modo Streaming ativado!'); } };
  });

  $$('#bottom-dock button').forEach((b) => { b.onclick = () => switchDock(b.dataset.dock); });
  $$('#cat-tabs-strip .cat-tab').forEach((b) => { b.onclick = () => selectCatTab(b.dataset.ct); });
  $$('#lib-tabs .lib-pill').forEach((b) => { b.onclick = () => renderLibraryTab(b.dataset.ltab); });
  $('#logo-home').onclick = () => switchDock('home');

  const openSetTab = (tabName) => {
    $('#set-mod').classList.add('open');
    $$('#set-tabs .set-tab').forEach((x) => x.classList.toggle('active', x.dataset.stab === tabName));
    $$('.set-pane').forEach((p) => p.classList.toggle('active', p.id === `set-tab-${tabName}`));
  };
  $('#hub-switch-prof').onclick = () => { closeWatchView(); clearInterval(hTm); $('#app').classList.remove('active'); $('#prof-scr').style.display = 'flex'; renderP(); };
  $('#hub-open-settings').onclick = () => openSetTab('appearance');
  $('#hub-open-coop').onclick = () => { $('#coop-header-btn').click(); };
  $('#hub-open-changelog').onclick = () => $('#changelog-modal').classList.add('open');
  $('#hub-open-coffee').onclick = () => openCoffeeModal(true);
  $('#hub-open-contact').onclick = () => openSetTab('contact');

  $('#search-open-btn').onclick = openSearchOverlay;
  $('#search-close-btn').onclick = closeSearchOverlay;
  $('#vk-toggle-btn').onclick = () => {
    const kb = $('#virtual-kb'), hid = kb.classList.toggle('hidden');
    $('#vk-toggle-btn').classList.toggle('active', !hid);
  };
  $('#s-in').oninput = (e) => {
    clearTimeout(sTm);
    const q = e.target.value.trim();
    $('#s-clr').classList.toggle('show', q.length > 0);
    if (q.length < 2) { $('#search-results-area').innerHTML = '<div class="so-hint">Digite ou toque nas letras para buscar.</div>'; return; }
    sTm = setTimeout(() => doSearch(q), 380);
  };
  $('#s-clr').onclick = () => { $('#s-in').value = ''; $('#s-clr').classList.remove('show'); $('#search-results-area').innerHTML = '<div class="so-hint">Digite ou toque nas letras para buscar.</div>'; };

  $('#random-pick-btn').onclick = pickRandomTitle;
  $('#funnel-clear').onclick = () => { sortBy = 'default'; $('#sort-select').value = 'default'; selectGenre('all'); };
  $('#sort-select').onchange = (e) => { sortBy = e.target.value; renderFunnelPills(); loadCatTab(curCatTab); };

  $('#add-p').onclick = () => openPE(null);
  $('#x-pe').onclick = $('#pe-can').onclick = () => $('#pe-mod').classList.remove('open');
  $$('.ptype-btn').forEach((b) => { b.onclick = () => { $$('.ptype-btn').forEach((x) => x.classList.remove('active')); b.classList.add('active'); $('#pe-pin-wrap').style.display = b.dataset.ptype === 'kids' ? 'none' : 'block'; }; });
  $$('#pe-border-swatches .sw').forEach((s) => { s.onclick = () => { $$('#pe-border-swatches .sw').forEach((x) => x.classList.remove('active')); s.classList.add('active'); }; });

  $('#pe-save').onclick = async () => {
    const nm = $('#pe-name').value.trim() || 'Visitante';
    const isKids = $('.ptype-btn.active')?.dataset.ptype === 'kids';
    const pin = isKids ? '' : $('#pe-pin').value.trim();
    const borderColor = $('#pe-border-swatches .sw.active')?.dataset.pcol || '#ffffff';
    const f = $('#pe-file').files[0]; let ph = $('#pe-url').value.trim() || AVS[0];
    if (f) ph = await new Promise((r) => { const rd = new FileReader(); rd.onload = () => r(rd.result); rd.readAsDataURL(f); });
    if (editPid) { const p = profiles.find((x) => x.id === editPid); if (p) { p.name = nm; p.photo = ph; p.isKids = isKids; p.pin = pin; p.borderColor = borderColor; } }
    else profiles.push({ id: 'p_' + Date.now(), name: nm, photo: ph, isKids, pin, borderColor, favorites: [], watchlist: [], continueWatching: [] });
    saveP(); renderP(); $('#pe-mod').classList.remove('open'); toast('Perfil salvo!');
    if (curDock === 'profile') refreshProfileHub();
  };
  $('#pe-del').onclick = () => { profiles = profiles.filter((x) => x.id !== editPid); saveP(); renderP(); $('#pe-mod').classList.remove('open'); toast('Perfil excluído.'); };
  $('#cur-av').onclick = () => switchDock('profile');

  $$('#set-tabs .set-tab').forEach((tb) => {
    tb.onclick = () => { $$('#set-tabs .set-tab').forEach((x) => x.classList.remove('active')); $$('.set-pane').forEach((p) => p.classList.remove('active')); tb.classList.add('active'); $(`#set-tab-${tb.dataset.stab}`).classList.add('active'); };
  });

  $('#set-btn').onclick = $('#set-btn-p').onclick = () => $('#set-mod').classList.add('open');
  $('#x-set').onclick = () => $('#set-mod').classList.remove('open');
  $('#tgl-xmas-mode').onchange = (e) => setXmasMode(e.target.checked);
  $$('.t-opt').forEach((b) => { b.onclick = () => setTheme(b.dataset.th); });
  $$('.pal-btn').forEach((b) => { b.onclick = () => setPalette(b.dataset.pal); });
  $$('.l-choice').forEach((b) => { b.onclick = () => setPlayerLoaderStyle(b.dataset.ldr); });

  $('#opt-target-res').onchange = (e) => setTargetRes(e.target.value);
  $('#opt-font').onchange = (e) => setFont(e.target.value);
  $('#opt-header-style').onchange = (e) => setHeaderStyle(e.target.value);
  $('#opt-nav-style').onchange = (e) => setNavStyle(e.target.value);
  $('#opt-grid-gap').onchange = (e) => setGridGap(e.target.value);
  $('#opt-glass-blur').onchange = (e) => setGlassIntensity(e.target.value);
  $('#opt-catalog-loader').onchange = (e) => setCatalogLoader(e.target.value);
  $('#opt-card-size').onchange = (e) => setDensity(e.target.value);
  $('#opt-card-radius').onchange = (e) => setRadius(e.target.value);
  $('#tgl-card-glow').onchange = (e) => setCardGlow(e.target.checked);
  $('#tgl-badges').onchange = (e) => setBadgesVisible(e.target.checked);
  $('#tgl-ambient').onchange = (e) => setAmbientVisible(e.target.checked);

  $('#btn-save-m3u').onclick = () => {
    const val = $('#custom-m3u-url').value.trim();
    localStorage.setItem('flow_custom_m3u', val);
    tvChannelsCache = null;
    toast('Lista M3U salva!');
    scheduleCloudSave();
    if (appMode === 'tv') loadCatTab(curCatTab);
  };

  $('#tgl-tv-mode').onchange = (e) => setTvMode(e.target.checked);
  $('#tgl-color-fix').onchange = (e) => { colorFixEnabled = e.target.checked; localStorage.setItem('flow_color_fix', colorFixEnabled ? '1' : '0'); applyEmbedColorFilter(); scheduleCloudSave(); };
  $('#opt-embed-sat').oninput = (e) => { embedSat = Number(e.target.value); localStorage.setItem('flow_embed_sat', String(embedSat)); colorFixEnabled = true; localStorage.setItem('flow_color_fix', '1'); applyEmbedColorFilter(); };
  $('#opt-embed-con').oninput = (e) => { embedCon = Number(e.target.value); localStorage.setItem('flow_embed_con', String(embedCon)); colorFixEnabled = true; localStorage.setItem('flow_color_fix', '1'); applyEmbedColorFilter(); };
  $('#opt-embed-bri').oninput = (e) => { embedBri = Number(e.target.value); localStorage.setItem('flow_embed_bri', String(embedBri)); colorFixEnabled = true; localStorage.setItem('flow_color_fix', '1'); applyEmbedColorFilter(); };

  $('#opt-max-rating').onchange = (e) => {
    maxRatingPref = e.target.value; localStorage.setItem('flow_max_rating', maxRatingPref); scheduleCloudSave();
    toast(`Classificação máxima: ${maxRatingPref}`);
    if ($('#app').classList.contains('active') && curDock === 'home') loadCatTab(curCatTab);
  };
  $('#opt-video-fit').onchange = (e) => setVideoFit(e.target.value);
  $('#tgl-autoplay').onchange = (e) => { autoplayEnabled = e.target.checked; localStorage.setItem('flow_autoplay', autoplayEnabled ? '1' : '0'); };
  $('#tgl-anti-spoiler').onchange = (e) => {
    antiSpoilerEnabled = e.target.checked; localStorage.setItem('flow_antispoiler', antiSpoilerEnabled ? '1' : '0');
    if ($('#watch-plot')) $('#watch-plot').className = 'watch-plot' + (antiSpoilerEnabled ? ' anti-spoiler' : '');
  };
  $('#tgl-cert-badge').onchange = (e) => setCertsVisible(e.target.checked);
  $('#btn-clear-cw').onclick = clearAllCW;

  $('#tgl-adblock').onchange = (e) => {
    adblockEnabled = e.target.checked; localStorage.setItem('flow_adblock', adblockEnabled ? '1' : '0');
    syncAdblockUI(); scheduleCloudSave();
    toast(adblockEnabled ? 'Embed Adblocker ativado!' : 'Embed Adblocker desativado.');
    if (coopRole === 'guest' && watchState.currentUrl) loadEmbedIntoPlayer(watchState.currentUrl, { n: watchState.activeSrcName, q: '1080p' });
    else { const active = findActiveSource(); if (active) startSourcePlayback(active.catId, active.src); }
  };
  $('#tgl-apk-mode').onchange = (e) => {
    apkModeEnabled = e.target.checked; localStorage.setItem('flow_apk_mode', apkModeEnabled ? '1' : '0');
    scheduleCloudSave(); renderSourceCategories();
    toast(apkModeEnabled ? 'Modo APK (Sem Cloudflare) priorizado!' : 'Ordem padrão restaurada.');
  };
  $('#tgl-click-sound').onchange = (e) => { clickSoundEnabled = e.target.checked; localStorage.setItem('flow_click_snd', clickSoundEnabled ? '1' : '0'); };
  $('#opt-sound-vol').oninput = (e) => { clickSoundVol = Number(e.target.value); localStorage.setItem('flow_click_vol', String(clickSoundVol)); };

  $('#def-lang').onchange = (e) => { prefLang = e.target.value; localStorage.setItem('flow_lang', prefLang); toast('Idioma atualizado!'); scheduleCloudSave(); };
  $('#custom-br-domain').onchange = (e) => { localStorage.setItem('flow_br_domain', e.target.value.trim()); toast('Espelho PT-BR atualizado!'); scheduleCloudSave(); };
  $('#tgl-intro').onchange = (e) => localStorage.setItem('flow_in', e.target.checked ? '1' : '0');
  $('#tgl-hero-auto').onchange = (e) => { localStorage.setItem('flow_hero_auto', e.target.checked ? '1' : '0'); if (!e.target.checked) clearInterval(hTm); };

  $('#actor-close').onclick = () => $('#actor-modal').classList.remove('open');
  ['set-mod', 'pe-mod', 'actor-modal', 'resume-modal', 'coop-modal', 'pin-modal', 'sleep-modal', 'changelog-modal'].forEach((id) => {
    $('#' + id).onclick = (e) => { if (e.target.id === id) (id === 'changelog-modal' ? closeChangelog() : e.target.classList.remove('open')); };
  });
}

initApp();