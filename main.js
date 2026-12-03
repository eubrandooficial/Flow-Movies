// main.js — estado global, UI, painéis e eventos
import { VideoEngine, clipLen, layersOf } from './video-engine.js';
import { TimelineUI, fmt } from './timeline-ui.js';
import { FILTERS, GRADIENTS, EMOJIS, STICKERS, SOUNDS, ONESHOT, FONTS, ANIMS, LOOPS } from './effects-library.js';

// Ícones SVG brancos (estilo Feather) — nenhum emoji na interface
const P = {
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  play: '<polygon points="6 3 20 12 6 21"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  skipback: '<polygon points="19 20 9 12 19 4"/><path d="M5 19V5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  star: '<polygon points="12 2 15 9 22 9.3 16.5 14 18.2 21 12 17 5.8 21 7.5 14 2 9.3 9 9"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>'
};
Object.assign(P, {
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M17.9 17.9A10.9 10.9 0 0 1 12 20C5 20 1 12 1 12a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2M1 1l22 22"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  grip: '<path d="M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01"/>'
});
const ic = n => `<svg viewBox="0 0 24 24">${P[n]}</svg>`;
const icons = (root = document) => root.querySelectorAll('i[data-i]').forEach(i => i.outerHTML = `<svg viewBox="0 0 24 24">${P[i.dataset.i]}</svg>`);
icons();

const $ = s => document.querySelector(s);
const state = { clips: [], items: [], sel: null, t: 0, playing: false };
let n = 0; const uid = () => 'n' + ++n;
const getSel = () => state.clips.find(c => c.id === state.sel) || state.items.find(o => o.id === state.sel);

const eng = new VideoEngine($('#preview'), state, () => {
  $('#time').textContent = `${fmt(state.t)} / ${fmt(eng.duration)}`; tl.updateHead();
  $('#btnPlay').innerHTML = `<svg viewBox="0 0 24 24">${P[state.playing ? 'pause' : 'play']}</svg>`;
});
const tl = new TimelineUI($('#tl-scroll'), state, eng, {
  seek: t => eng.seek(t), select: () => { renderProps(); renderLayers(); tl.render(); }, reorder: (id, d) => moveLayer(id, d), change: () => eng.draw()
});

// ---------- Criação de objetos ----------
let zTop = 0;
const base = () => ({ x: 0, y: 0, scale: 1, rot: 0, opacity: 1, kfs: [], hidden: false, animIn: 'none', animOut: 'none', animDur: .6, loop: 'none' });
const refresh = () => { tl.render(); renderLayers(); renderProps(); eng.draw(); };
const select = id => { state.sel = id; refresh(); };
async function addClip(file) {
  try {
    const m = await eng.load(file), end = Math.max(0, ...state.clips.map(c => c.start + clipLen(c)));
    const c = { id: uid(), z: ++zTop, ...base(), ...m, start: end, inPt: 0, speed: 1, speed2: 1, ramp: false, volume: 1, filter: 'none', bright: 1, contrast: 1, sat: 1, hue: 0, blur: 0,
      chroma: false, chromaTol: .5, removeBg: false, outline: false, outlineColor: '#ffffff', vignette: 0, grain: 0, gradient: 'none', mirror: false, glitch: false, pixel: 0 };
    state.clips.push(c); eng.seek(c.start); select(c.id);
  } catch (e) { alert(e.message); }
}
function addItem(o) { const it = { id: uid(), z: ++zTop, ...base(), start: state.t, dur: 3, ...o }; state.items.push(it); select(it.id); }
function addText(font) {
  document.fonts.load(`700 40px "${font}"`);
  addItem({ kind: 'text', text: 'Seu texto', font, color: '#ffffff', size: 90, strokeW: 0, strokeColor: '#000000', animIn: 'pop', animOut: 'fade' });
}
function split() {
  const c = getSel(); if (!c || c.kind) return alert('Selecione um clipe de vídeo.');
  const lt = state.t - c.start; if (lt <= .1 || lt >= clipLen(c) - .1) return alert('Posicione o playhead dentro do clipe.');
  const b = { ...c, video: c.video.cloneNode(true), kfs: [], id: uid(), z: ++zTop, start: state.t, inPt: c.inPt + lt * c.speed, dur: c.dur - lt * c.speed, ramp: false, animIn: 'none' };
  c.dur = lt * c.speed; c.ramp = false; c.animOut = 'none'; state.clips.push(b); refresh();
}
function dup(o = getSel()) {
  if (!o) return;
  const c = { ...o, id: uid(), z: ++zTop, kfs: o.kfs.map(k => ({ ...k })) };
  if (o.kind) { c.start = o.start + .5; state.items.push(c); } else { c.video = o.video.cloneNode(true); c.start = o.start + clipLen(o); state.clips.push(c); }
  select(c.id);
}
function del(o = getSel()) { if (!o) return; state.clips = state.clips.filter(c => c !== o); state.items = state.items.filter(c => c !== o); if (state.sel === o.id) state.sel = null; refresh(); }
function moveLayer(id, d) {
  const L = layersOf(state), i = L.findIndex(o => o.id === id), j = Math.max(0, Math.min(L.length - 1, i + d)); if (i < 0 || i === j) return;
  [L[i].z, L[j].z] = [L[j].z, L[i].z]; tl.render(); renderLayers(); eng.draw();
}

// ---------- Painel de camadas (ver, ocultar, duplicar, apagar, reordenar) ----------
const nameOf = o => o.kind === 'text' ? o.text : o.kind === 'beat' ? 'Som: ' + o.sound : o.kind === 'emoji' ? 'Emoji ' + o.src : o.kind === 'sticker' ? 'Sticker' : o.name;
function renderLayers() {
  const L = layersOf(state);
  $('#layers').innerHTML = L.length ? L.map(o => `<div class="lay${o.id === state.sel ? ' on' : ''}${o.hidden ? ' off' : ''}" data-id="${o.id}">
    <button class="grip" data-a="grip" title="Arrastar para reordenar">${ic('grip')}</button><span class="nm">${nameOf(o)}</span>
    <button data-a="eye" title="Mostrar/ocultar">${ic(o.hidden ? 'eyeoff' : 'eye')}</button><button data-a="dup" title="Duplicar">${ic('copy')}</button><button data-a="del" title="Excluir">${ic('trash')}</button></div>`).join('')
    : '<p class="hint">Nenhuma camada ainda.</p>';
}
$('#layers').addEventListener('click', e => {
  const row = e.target.closest('.lay'); if (!row) return;
  const o = state.clips.find(c => c.id === row.dataset.id) || state.items.find(c => c.id === row.dataset.id), a = e.target.closest('button')?.dataset.a;
  if (a === 'eye') { o.hidden = !o.hidden; refresh(); } else if (a === 'dup') dup(o); else if (a === 'del') del(o); else if (a !== 'grip') select(o.id);
});
$('#layers').addEventListener('pointerdown', e => {
  const g = e.target.closest('.grip'); if (!g) return; e.preventDefault();
  const id = g.closest('.lay').dataset.id, y0 = e.clientY; let done = 0;
  const mv = ev => { const r = Math.round((ev.clientY - y0) / 38); if (r !== done) { moveLayer(id, r - done); done = r; } };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
});

// ---------- Painel de propriedades ----------
const fld = (l, k, type, o = {}) => {
  const ob = getSel(), v = ob[k];
  if (type === 'select') return `<label class="f">${l}<select data-k="${k}">${Object.entries(o.opts).map(([a, b]) => `<option value="${a}"${a == v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;
  if (type === 'checkbox') return `<label class="f chk"><input type="checkbox" data-k="${k}"${v ? ' checked' : ''}>${l}</label>`;
  return `<label class="f">${l}<input data-k="${k}" type="${type}" value="${v}" ${o.min !== undefined ? `min="${o.min}" max="${o.max}" step="${o.step || .01}"` : ''}></label>`;
};
function renderProps() {
  const o = getSel(), el = $('#props'); if (!o) { el.innerHTML = '<p class="hint">Selecione uma camada.</p>'; return; }
  const m = (a, b, s) => ({ min: a, max: b, step: s }), obj = k => Object.fromEntries(k.map(x => [x, x]));
  const { typewriter, ...anims } = ANIMS; let h = '';
  if (!o.kind) h += `<h4>Vídeo</h4>` + fld('Velocidade', 'speed', 'range', m(.25, 4)) + fld('Speed ramp (acelera até)', 'ramp', 'checkbox') + (o.ramp ? fld('Velocidade final', 'speed2', 'range', m(.25, 4)) : '') + fld('Volume', 'volume', 'range', m(0, 1))
    + `<h4>Cor e efeitos</h4>` + fld('Filtro', 'filter', 'select', { opts: obj(Object.keys(FILTERS)) }) + fld('Brilho', 'bright', 'range', m(0, 2)) + fld('Contraste', 'contrast', 'range', m(0, 2)) + fld('Saturação', 'sat', 'range', m(0, 3)) + fld('Matiz', 'hue', 'range', m(0, 360, 1)) + fld('Desfoque', 'blur', 'range', m(0, 20, .5))
    + fld('Chroma key (verde)', 'chroma', 'checkbox') + (o.chroma ? fld('Tolerância', 'chromaTol', 'range', m(0, 1)) : '') + fld('Remove BG (simulado)', 'removeBg', 'checkbox') + fld('Auto outline', 'outline', 'checkbox') + (o.outline ? fld('Cor do contorno', 'outlineColor', 'color') : '')
    + fld('Espelhar', 'mirror', 'checkbox') + fld('Glitch', 'glitch', 'checkbox') + fld('Pixelar', 'pixel', 'range', m(0, 1)) + fld('Gradiente', 'gradient', 'select', { opts: obj(Object.keys(GRADIENTS)) }) + fld('Vinheta', 'vignette', 'range', m(0, 1)) + fld('Grain', 'grain', 'range', m(0, 1));
  if (o.kind === 'text') h += `<h4>Texto</h4>` + fld('Texto', 'text', 'text') + fld('Fonte', 'font', 'select', { opts: obj(FONTS) }) + fld('Cor', 'color', 'color') + fld('Tamanho', 'size', 'range', m(24, 300, 1)) + fld('Contorno (px)', 'strokeW', 'range', m(0, 20, 1)) + fld('Cor do contorno', 'strokeColor', 'color');
  if (o.kind === 'beat') h += `<h4>Som</h4>` + fld('Som', 'sound', 'select', { opts: SOUNDS }) + fld('BPM (repetição)', 'bpm', 'range', m(20, 200, 1)) + fld('Duração (s)', 'dur', 'range', m(.5, 30, .1));
  else {
    if (o.kind) h += fld('Duração (s)', 'dur', 'range', m(.5, 30, .1));
    h += `<h4>Animação</h4>` + fld('Entrada', 'animIn', 'select', { opts: o.kind === 'text' ? ANIMS : anims }) + fld('Saída', 'animOut', 'select', { opts: anims }) + fld('Duração da animação (s)', 'animDur', 'range', m(.1, 2)) + fld('Loop contínuo', 'loop', 'select', { opts: LOOPS })
      + `<h4>Transformar</h4>` + fld('Posição X', 'x', 'range', m(-.8, .8)) + fld('Posição Y', 'y', 'range', m(-.8, .8)) + fld('Escala', 'scale', 'range', m(.1, 4)) + fld('Rotação', 'rot', 'range', m(-180, 180, 1)) + fld('Opacidade', 'opacity', 'range', m(0, 1))
      + `<div class="row"><button class="btn" data-act="kf">Keyframe (${o.kfs.length})</button><button class="btn" data-act="kfc">Limpar</button></div><br>`;
  }
  el.innerHTML = h + `<div class="row">${!o.kind ? '<button class="btn" data-act="split">Dividir</button>' : ''}<button class="btn" data-act="dup">Duplicar</button><button class="btn" data-act="del">Excluir</button></div>`;
}
$('#props').addEventListener('input', e => {
  const o = getSel(), k = e.target.dataset.k; if (!o || !k) return;
  const t = e.target; o[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
  if (k === 'font') document.fonts.load(`700 40px "${o.font}"`);
  if (['ramp', 'chroma', 'outline'].includes(k)) renderProps();
  if (['text', 'sound', 'speed', 'speed2', 'ramp', 'dur'].includes(k)) { tl.render(); renderLayers(); } eng.draw();
});
$('#props').addEventListener('click', e => {
  const a = e.target.dataset.act, o = getSel(); if (!a || !o) return;
  if (a === 'split') split(); if (a === 'dup') dup(o); if (a === 'del') del(o);
  if (a === 'kf') { const rel = Math.max(0, state.t - o.start); o.kfs = o.kfs.filter(k => Math.abs(k.t - rel) > .05).concat({ t: rel, x: o.x, y: o.y, s: o.scale }).sort((a, b) => a.t - b.t); renderProps(); }
  if (a === 'kfc') { o.kfs = []; renderProps(); eng.draw(); }
});

// ---------- Bibliotecas (gaveta inferior) ----------
const lib = $('#lib'), cells = (arr, f) => `<div class="grid">${arr.map(f).join('')}</div>`;
const libs = {
  filters: () => cells(Object.keys(FILTERS), f => `<button class="cell w" data-f="${f}">${f}</button>`),
  text: () => cells(FONTS, f => `<button class="cell w" data-font="${f}" style="font-family:'${f}';font-size:15px">${f}</button>`),
  emoji: () => cells(EMOJIS, e => `<button class="cell" data-emoji="${e}">${e}</button>`),
  stickers: () => cells(STICKERS, (s, i) => `<button class="cell" data-st="${i}"><img src="${s}" alt="Sticker ${i + 1}"></button>`),
  audio: () => '<h4>Batidas (repetem)</h4>' + cells(Object.keys(SOUNDS).filter(k => !ONESHOT.includes(k)), k => `<button class="cell w" data-snd="${k}">${SOUNDS[k]}</button>`) + '<h4>Efeitos sonoros</h4>' + cells(ONESHOT, k => `<button class="cell w" data-snd="${k}">${SOUNDS[k]}</button>`)
};
document.querySelectorAll('[data-lib]').forEach(b => b.onclick = () => {
  const k = b.dataset.lib, same = lib.dataset.k === k && !lib.hidden; lib.hidden = same; lib.dataset.k = k; lib.innerHTML = libs[k]();
});
lib.addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.f) { const c = getSel(); if (c && !c.kind) { c.filter = d.f; renderProps(); eng.draw(); } else alert('Selecione um clipe de vídeo.'); }
  if (d.font) addText(d.font);
  if (d.emoji) addItem({ kind: 'emoji', src: d.emoji, dur: 2, animIn: 'pop' });
  if (d.st) addItem({ kind: 'sticker', src: STICKERS[d.st], animIn: 'pop' });
  if (d.snd) { eng.audition(d.snd); const one = ONESHOT.includes(d.snd); addItem({ kind: 'beat', sound: d.snd, bpm: one ? 20 : 120, dur: one ? 1 : 8 }); }
});

// ---------- Eventos globais ----------
$('#btnImport').onclick = () => $('#file').click();
$('#file').onchange = e => { [...e.target.files].forEach(addClip); e.target.value = ''; };
$('#btnPlay').onclick = () => state.playing ? eng.pause() : eng.play();
$('#btnStart').onclick = () => eng.seek(0);
$('#btnZoomIn').onclick = () => tl.zoom(1.3); $('#btnZoomOut').onclick = () => tl.zoom(1 / 1.3);
$('#btnSplit').onclick = split;
$('#btnProps').onclick = () => $('#panel').classList.toggle('open');
addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); $('#btnPlay').click(); }
  if (e.key === 's') split();
  if (e.key === 'Delete') document.querySelector('[data-act=del]')?.click();
});
document.body.addEventListener('dragover', e => e.preventDefault());
document.body.addEventListener('drop', e => { e.preventDefault(); [...e.dataTransfer.files].filter(f => f.type.startsWith('video/')).forEach(addClip); });

// Tema
const setTheme = t => document.documentElement.dataset.theme = t;
$('#btnTheme').onclick = () => $('#mTheme').hidden = false;
document.querySelectorAll('[name=th]').forEach(r => r.onchange = () => setTheme(r.value));
$('#accent').oninput = e => { document.documentElement.style.setProperty('--acc', e.target.value); };
// Exportação
$('#btnExport').onclick = () => { $('#mExport').hidden = false; };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.modal').hidden = true);
$('#xGo').onclick = async () => {
  if (!state.clips.length) return $('#xMsg').textContent = 'Adicione um clipe antes de exportar.';
  const f = $('#xFmt').value; $('#xMsg').textContent = f === 'GIF' ? 'GIF é simulado: o arquivo sai em WEBM.' : 'Gravando...';
  const r = await eng.export(f, +$('#xRes').value, p => $('#xBar').style.width = p * 100 + '%');
  $('#xBar').style.width = '100%'; $('#xMsg').textContent = 'Pronto. Download iniciado.';
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(r.blob), download: `nullcut.${r.ext}` }); a.click();
};

$('#btnDup').onclick = () => dup(); $('#btnDel').onclick = () => del();
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if ((e.ctrlKey || e.metaKey) && e.key === 'd') { e.preventDefault(); dup(); } if (e.key === 'Backspace') del(); });
renderLayers(); icons();
