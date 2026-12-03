// effects-library.js — filtros, efeitos de canvas, bibliotecas e keyframes

export const FILTERS = {
  none: 'none', vintage: 'sepia(.45) contrast(1.1) saturate(.8) hue-rotate(-10deg)', cyberpunk: 'saturate(1.8) contrast(1.2) hue-rotate(290deg) brightness(1.05)',
  'p&b': 'grayscale(1) contrast(1.15)', sepia: 'sepia(1)', quente: 'saturate(1.3) hue-rotate(-15deg) brightness(1.05)', frio: 'saturate(1.1) hue-rotate(170deg) brightness(.95)',
  dramatico: 'contrast(1.4) saturate(.8) brightness(.9)', noir: 'grayscale(1) contrast(1.6) brightness(.85)', vivid: 'saturate(1.8) contrast(1.1)',
  fade: 'contrast(.85) brightness(1.1) saturate(.7)', matrix: 'hue-rotate(80deg) saturate(2) contrast(1.2) brightness(.9)', vhs: 'saturate(1.4) contrast(.9) blur(.6px) hue-rotate(-8deg)',
  neon: 'saturate(2.5) contrast(1.3) brightness(1.1)', invert: 'invert(1)', bleach: 'saturate(.4) contrast(1.5)', pastel: 'saturate(.7) brightness(1.2) contrast(.9)',
  tealorange: 'sepia(.3) hue-rotate(160deg) saturate(1.6) contrast(1.1)', night: 'grayscale(1) sepia(1) hue-rotate(60deg) saturate(3) brightness(1.2)',
  termico: 'hue-rotate(200deg) saturate(3) contrast(1.4)', suave: 'blur(1.5px) brightness(1.1)', dourado: 'sepia(.6) saturate(1.6) brightness(1.1)'
};
export const GRADIENTS = {
  none: null,
  sunset: ['#ff7a18', '#af002d'],
  neon: ['#00f0ff', '#b400ff'],
  noite: ['#0b1d4d', '#000000'], oceano: ['#00c6ff', '#0072ff'], fogo: ['#f12711', '#f5af19'], toxico: ['#11998e', '#38ef7d'], rosa: ['#ff6a95', '#7b2ff7']
};
export const EMOJIS = '😀😂🤣😍🥰😎🤩😭😱🥶🤯😡🤡💀👻👽🤖🔥💯✨💥⚡🌈⭐🌟💫🎉🎊🎬🎵🎧🎤📸👀👍👎👏🙌🙏💪❤️💔💜💙💚🧡🚀🛸🌙☀️🌊🍿🍕🍔🎮⚽🏆👑💎💰🎯🔔📢'.match(/\p{Extended_Pictographic}\uFE0F?/gu);

// Stickers PNG-like transparentes (SVG inline, funcionam offline)
const svg = b => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${b}</svg>`);
export const STICKERS = [
  svg('<polygon points="50,5 61,38 96,38 68,58 79,92 50,71 21,92 32,58 4,38 39,38" fill="#ffd23f" stroke="#fff" stroke-width="4"/>'),
  svg('<path d="M50 88 L12 48 A22 22 0 0 1 50 24 A22 22 0 0 1 88 48Z" fill="#ff3b6b" stroke="#fff" stroke-width="4"/>'),
  svg('<path d="M10 40h50V20l32 30-32 30V60H10z" fill="#3bd6ff" stroke="#fff" stroke-width="4"/>'),
  svg('<circle cx="50" cy="50" r="40" fill="none" stroke="#fff" stroke-width="8"/><circle cx="50" cy="50" r="24" fill="#ff3b5c"/>'),
  svg('<polygon points="50,2 60,30 90,15 72,42 98,60 66,62 70,95 50,72 30,95 34,62 2,60 28,42 10,15 40,30" fill="#7cff6b" stroke="#fff" stroke-width="3"/>'),
  svg('<rect x="10" y="30" width="80" height="40" rx="20" fill="#fff"/><text x="50" y="58" font-size="22" font-family="Arial" font-weight="900" text-anchor="middle" fill="#000">NEW</text>')
];
STICKERS.push(
  svg('<path d="M20 20h60v45H45l-15 15V65H20z" fill="#fff" stroke="#111" stroke-width="4"/><text x="50" y="52" font-size="20" font-family="Arial" font-weight="900" text-anchor="middle" fill="#111">WOW</text>'),
  svg('<circle cx="50" cy="50" r="42" fill="#ff7a18" stroke="#fff" stroke-width="5"/><path d="M30 55q20 25 40 0" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="36" cy="38" r="5" fill="#fff"/><circle cx="64" cy="38" r="5" fill="#fff"/>'),
  svg('<path d="M10 70 L50 20 L90 70Z" fill="none" stroke="#00f0ff" stroke-width="8" stroke-linejoin="round"/>'),
  svg('<rect x="8" y="35" width="84" height="30" rx="6" fill="#ff1744"/><text x="50" y="57" font-size="20" font-family="Arial" font-weight="900" text-anchor="middle" fill="#fff">LIVE</text>'));
// Sons sintetizados: ['o', onda, f0, f1, dur, ganho] ou ['n', hp, lp, dur, ganho]
export const SFX = {
  bass: ['o', 'sine', 140, 40, .3, .9], kick: ['o', 'sine', 160, 45, .18, 1], '808': ['o', 'sine', 90, 35, .8, .9], tom: ['o', 'sine', 200, 90, .3, .8],
  snare: ['n', 1500, 9000, .15, .5], hihat: ['n', 7000, 16000, .05, .4], clap: ['n', 900, 4000, .12, .6], cowbell: ['o', 'square', 800, 780, .2, .25],
  laser: ['o', 'sawtooth', 1800, 150, .25, .3], whoosh: ['n', 200, 3000, .6, .4], pop: ['o', 'sine', 600, 200, .08, .7], ding: ['o', 'triangle', 1200, 1190, .6, .5],
  coin: ['o', 'square', 988, 1319, .25, .2], riser: ['o', 'sawtooth', 100, 1200, 1.2, .25], impact: ['o', 'sine', 100, 25, .9, 1]
};
export const SOUNDS = Object.fromEntries(Object.keys(SFX).map(k => [k, k[0].toUpperCase() + k.slice(1)]));
export const ONESHOT = ['laser', 'whoosh', 'pop', 'ding', 'coin', 'riser', 'impact'];

// Interpolação linear de keyframes (t relativo ao início do objeto)
export function transformAt(o, rel) {
  const k = o.kfs;
  if (!k || !k.length) return { x: o.x, y: o.y, s: o.scale };
  if (rel <= k[0].t) return k[0];
  const last = k[k.length - 1];
  if (rel >= last.t) return last;
  for (let i = 0; i < k.length - 1; i++) {
    const a = k[i], b = k[i + 1];
    if (rel >= a.t && rel <= b.t) {
      const p = (rel - a.t) / (b.t - a.t || 1);
      return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, s: a.s + (b.s - a.s) * p };
    }
  }
  return last;
}

// Chroma key: torna transparentes pixels onde o verde domina
export function chromaKey(ctx, w, h, tol) {
  const d = ctx.getImageData(0, 0, w, h), p = d.data, t = tol * 100;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 1] - Math.max(p[i], p[i + 2]) > 100 - t * .8 && p[i + 1] > 90) p[i + 3] = 0;
  }
  ctx.putImageData(d, 0, 0);
}
// Remove BG (simulado): máscara elíptica suave sobre o sujeito central
export function removeBg(ctx, w, h) {
  ctx.save(); ctx.globalCompositeOperation = 'destination-in';
  ctx.translate(w / 2, h / 2); ctx.scale(.55, 1);
  const g = ctx.createRadialGradient(0, 0, h * .25, 0, 0, h * .55);
  g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-w, -h, w * 2, h * 2); ctx.restore();
}
// Auto Outline: contorno por drop-shadows sem blur seguindo o alpha do sujeito
export function outlineFilter(color) {
  return [[3, 0], [-3, 0], [0, 3], [0, -3]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${color})`).join(' ');
}
export function vignette(ctx, w, h, a) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, h * .95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
let noise;
export function grain(ctx, w, h, a) {
  if (!noise) {
    noise = document.createElement('canvas'); noise.width = noise.height = 160;
    const n = noise.getContext('2d'), d = n.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    n.putImageData(d, 0, 0);
  }
  ctx.save(); ctx.globalAlpha = a * .5; ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(noise, 'repeat');
  ctx.translate(Math.random() * 160, Math.random() * 160);
  ctx.fillRect(-160, -160, w + 320, h + 320); ctx.restore();
}
export function gradientOverlay(ctx, w, h, name) {
  const c = GRADIENTS[name]; if (!c) return;
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
  ctx.save(); ctx.globalAlpha = .35; ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}
// Animações de entrada/saída/loop (valores dx/dy em fração do canvas)
export const ANIMS = { none: 'Nenhuma', fade: 'Fade', zoom: 'Zoom', pop: 'Pop', slideleft: 'Slide da esquerda', slideright: 'Slide da direita', slideup: 'Slide de baixo', slidedown: 'Slide de cima', spin: 'Girar', blur: 'Desfoque', flip: 'Flip', bounce: 'Bounce', typewriter: 'Typewriter (só texto)' };
export const LOOPS = { none: 'Nenhum', pulse: 'Pulsar', float: 'Flutuar', shake: 'Tremer', wiggle: 'Balançar', spin: 'Girar sempre' };
const ease = p => 1 - Math.pow(1 - p, 3);
function one(n, p) {
  const q = ease(p), r = { a: 1, dx: 0, dy: 0, s: 1, sx: 1, rot: 0, blur: 0 };
  if (n === 'fade') r.a = q;
  if (n === 'zoom') { r.s = q; r.a = q; }
  if (n === 'pop') { r.s = p < 1 ? q * (1 + .3 * Math.sin(p * Math.PI)) : 1; r.a = Math.min(1, p * 3); }
  if (n === 'slideleft') r.dx = -(1 - q); if (n === 'slideright') r.dx = 1 - q;
  if (n === 'slideup') r.dy = 1 - q; if (n === 'slidedown') r.dy = -(1 - q);
  if (n === 'spin') { r.rot = (1 - q) * 360; r.a = q; r.s = .3 + .7 * q; }
  if (n === 'blur') { r.blur = (1 - q) * 20; r.a = q; }
  if (n === 'flip') r.sx = Math.max(.02, Math.abs(Math.cos((1 - q) * Math.PI / 2)));
  if (n === 'bounce') { r.dy = p < 1 ? -Math.abs(Math.sin(p * Math.PI * 3)) * (1 - p) * .25 : 0; r.a = Math.min(1, p * 4); }
  return r;
}
export function animState(o, rel, len) {
  const d = o.animDur || .6, A = one(o.animIn, Math.min(1, rel / d)), B = one(o.animOut, Math.min(1, (len - rel) / d));
  const r = { a: A.a * B.a, dx: A.dx + B.dx, dy: A.dy + B.dy, s: A.s * B.s, sx: A.sx * B.sx, rot: A.rot + B.rot, blur: A.blur + B.blur };
  const L = o.loop, t = rel;
  if (L === 'pulse') r.s *= 1 + .06 * Math.sin(t * 6);
  if (L === 'float') r.dy += .02 * Math.sin(t * 3);
  if (L === 'shake') { r.dx += (Math.random() - .5) * .012; r.dy += (Math.random() - .5) * .012; }
  if (L === 'wiggle') r.rot += 6 * Math.sin(t * 8);
  if (L === 'spin') r.rot += t * 90;
  r.type = o.animIn === 'typewriter' ? Math.min(1, rel / Math.max(.3, (o.text || '').length * .07)) : 1;
  return r;
}
