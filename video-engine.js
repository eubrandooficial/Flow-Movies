// video-engine.js — playback, draw loop e composição no canvas
import { FILTERS, transformAt, chromaKey, removeBg, outlineFilter, vignette, grain, gradientOverlay, animState, SFX } from './effects-library.js';

export const clipLen = c => c.dur / ((c.speed + (c.ramp ? c.speed2 : c.speed)) / 2);
export const itemEnd = o => o.start + (o.kind ? o.dur : clipLen(o));
export const layersOf = s => [...s.clips, ...s.items].sort((a, b) => b.z - a.z);
const speedAt = (c, lt) => c.ramp ? c.speed + (c.speed2 - c.speed) * Math.min(1, lt / clipLen(c)) : c.speed;
const srcTime = (c, lt) => c.inPt + (c.ramp ? c.speed * lt + (c.speed2 - c.speed) * lt * lt / (2 * clipLen(c)) : c.speed * lt);

export class VideoEngine {
  constructor(canvas, state, onTick) {
    this.cv = canvas; this.ctx = canvas.getContext('2d', { willReadFrequently: true });
    this.s = state; this.onTick = onTick; this.tmp = document.createElement('canvas');
    this.imgs = {}; this.last = 0; this.beatT = 0;
    this.s.playing = false;
    requestAnimationFrame(n => this.loop(n));
  }
  get duration() { return Math.max(0, ...this.s.clips.map(itemEnd), ...this.s.items.map(itemEnd)); }

  // Carrega arquivo local e devolve metadados
  load(file) {
    return new Promise((res, rej) => {
      const v = document.createElement('video');
      v.src = URL.createObjectURL(file); v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
      v.onloadedmetadata = () => res({ video: v, name: file.name, dur: v.duration });
      v.onerror = () => rej(new Error('Formato de vídeo não suportado.'));
      v.addEventListener('seeked', () => !this.s.playing && this.draw());
    });
  }
  play() { if (this.s.t >= this.duration) this.s.t = 0; this.s.playing = true; this.last = performance.now(); this.beatT = this.s.t; }
  pause() { this.s.playing = false; this.s.clips.forEach(c => c.video.pause()); }
  seek(t) { this.s.t = Math.max(0, Math.min(t, this.duration)); this.sync(); this.draw(); }

  loop(now) {
    const s = this.s;
    if (s.playing) {
      s.t += (now - this.last) / 1000; this.last = now;
      if (s.t >= this.duration) { s.t = this.duration; this.pause(); }
      this.beats();
    }
    this.sync(); this.draw(); this.onTick();
    requestAnimationFrame(n => this.loop(n));
  }
  // Mantém os <video> alinhados com o playhead
  sync() {
    const s = this.s;
    s.clips.forEach(c => {
      const lt = s.t - c.start, on = lt >= 0 && lt < clipLen(c), v = c.video;
      if (!on || c.hidden) { if (!v.paused) v.pause(); return; }
      const src = srcTime(c, lt); v.volume = Math.min(1, c.volume); v.playbackRate = Math.max(.0625, Math.min(16, speedAt(c, lt)));
      if (Math.abs(v.currentTime - src) > (s.playing ? .3 : .01)) v.currentTime = src;
      if (s.playing && v.paused) v.play().catch(() => {}); else if (!s.playing && !v.paused) v.pause();
    });
  }
  // Beats (WebAudio): bass, hi-hat, snare
  beats() {
    const s = this.s; this.ac ||= new AudioContext();
    s.items.filter(o => o.kind === 'beat' && !o.hidden).forEach(o => {
      const step = 60 / o.bpm / (o.sound === 'hihat' ? 2 : 1);
      for (let t = Math.ceil((this.beatT - o.start) / step) * step; o.start + t <= s.t && t < o.dur; t += step) if (o.start + t > this.beatT) this.hit(o.sound);
    });
    this.beatT = s.t;
  }
  audition(type) { this.ac ||= new AudioContext(); this.hit(type); }
  hit(type) {
    const ac = this.ac, now = ac.currentTime, [k, a, b, c, d, e] = SFX[type] || SFX.pop, g = ac.createGain(); g.connect(ac.destination);
    if (k === 'o') {
      const o = ac.createOscillator(); o.type = a; o.frequency.setValueAtTime(b, now); o.frequency.exponentialRampToValueAtTime(Math.max(1, c), now + d);
      g.gain.setValueAtTime(e, now); g.gain.exponentialRampToValueAtTime(.001, now + d); o.connect(g); o.start(now); o.stop(now + d);
    } else {
      const buf = ac.createBuffer(1, ac.sampleRate * c, ac.sampleRate), x = buf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
      const n = ac.createBufferSource(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = a; lp.type = 'lowpass'; lp.frequency.value = b;
      n.buffer = buf; g.gain.setValueAtTime(d, now); g.gain.exponentialRampToValueAtTime(.001, now + c); n.connect(hp); hp.connect(lp); lp.connect(g); n.start(now);
    }
  }

  draw() {
    const { ctx, cv, s } = this, W = cv.width, H = cv.height;
    ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    layersOf(s).reverse().forEach(o => { // de baixo para cima
      if (o.hidden || o.kind === 'beat') return;
      const rel = s.t - o.start, len = o.kind ? o.dur : clipLen(o); if (rel < 0 || rel >= len) return;
      o.kind ? this.drawItem(o, rel, W, H) : this.drawClip(o, rel, W, H);
    });
    if (s.clips.length) document.getElementById('empty').hidden = true;
  }
  // Posição/escala/rotação/opacidade + animações de entrada, saída e loop
  place(o, rel, len, W, H) {
    const { ctx } = this, tr = transformAt(o, rel), st = animState(o, rel, len);
    ctx.globalAlpha = Math.max(0, Math.min(1, st.a * o.opacity));
    ctx.translate(W / 2 + (tr.x + st.dx) * W, H / 2 + (tr.y + st.dy) * H);
    ctx.rotate((o.rot + st.rot) * Math.PI / 180);
    ctx.scale(tr.s * st.s * st.sx * (o.mirror ? -1 : 1), tr.s * st.s);
    return st;
  }
  drawClip(c, lt, W, H) {
    const { ctx } = this, v = c.video; if (v.readyState < 2) return;
    const tm = this.tmp; tm.width = W; tm.height = H; const t = tm.getContext('2d', { willReadFrequently: true });
    const f = FILTERS[c.filter] === 'none' ? '' : FILTERS[c.filter];
    t.filter = `${f} brightness(${c.bright}) contrast(${c.contrast}) saturate(${c.sat}) hue-rotate(${c.hue}deg) blur(${c.blur}px)`;
    const k = Math.min(W / v.videoWidth, H / v.videoHeight); t.drawImage(v, (W - v.videoWidth * k) / 2, (H - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k); t.filter = 'none';
    if (c.chroma) chromaKey(t, W, H, c.chromaTol);
    if (c.removeBg) removeBg(t, W, H);
    if (c.pixel) {
      const q = Math.max(.02, 1 - c.pixel * .97), sm = this.sm ||= document.createElement('canvas'); sm.width = W * q; sm.height = H * q;
      sm.getContext('2d').drawImage(tm, 0, 0, sm.width, sm.height); t.clearRect(0, 0, W, H); t.imageSmoothingEnabled = false; t.drawImage(sm, 0, 0, W, H);
    }
    gradientOverlay(t, W, H, c.gradient);
    if (c.vignette) vignette(t, W, H, c.vignette);
    if (c.grain) grain(t, W, H, c.grain);
    ctx.save(); const st = this.place(c, lt, clipLen(c), W, H); ctx.translate(-W / 2, -H / 2);
    ctx.filter = (c.outline ? outlineFilter(c.outlineColor) : '') + (st.blur ? ` blur(${st.blur}px)` : '') || 'none';
    ctx.drawImage(tm, 0, 0);
    if (c.glitch && Math.random() < .35) for (let i = 0; i < 5; i++) { const sy = Math.random() * H, sh = 20 + Math.random() * 80; ctx.drawImage(tm, 0, sy, W, sh, (Math.random() - .5) * 90, sy, W, sh); }
    ctx.restore();
  }
  drawItem(o, rel, W, H) {
    const { ctx } = this; ctx.save(); const st = this.place(o, rel, o.dur, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (st.blur) ctx.filter = `blur(${st.blur}px)`;
    if (o.kind === 'text') {
      const txt = o.text.slice(0, Math.ceil(o.text.length * st.type));
      ctx.font = `700 ${o.size}px "${o.font}"`; ctx.fillStyle = o.color; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 12;
      if (o.strokeW) { ctx.lineWidth = o.strokeW; ctx.strokeStyle = o.strokeColor; ctx.lineJoin = 'round'; ctx.strokeText(txt, 0, 0); }
      ctx.fillText(txt, 0, 0);
    } else if (o.kind === 'emoji') { ctx.font = '120px sans-serif'; ctx.fillText(o.src, 0, 0); }
    else if (o.kind === 'sticker') {
      let im = this.imgs[o.src]; if (!im) { im = this.imgs[o.src] = new Image(); im.src = o.src; }
      if (im.complete) ctx.drawImage(im, -100, -100, 200, 200);
    }
    ctx.restore();
  }

  // Exporta gravando o canvas em tempo real (WEBM nativo; MP4 se o browser suportar; GIF é simulado como WEBM)
  async export(fmt, resH, onProg) {
    const cv = this.cv, oldW = cv.width, oldH = cv.height; cv.height = resH; cv.width = Math.round(resH * 16 / 9);
    const mime = fmt === 'MP4' && MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm';
    const rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: resH >= 2160 ? 30e6 : resH >= 1080 ? 12e6 : 6e6 }), parts = [];
    rec.ondataavailable = e => parts.push(e.data);
    const done = new Promise(r => rec.onstop = r);
    this.seek(0); rec.start(); this.play();
    const iv = setInterval(() => onProg(this.s.t / this.duration), 200);
    await new Promise(r => { const w = setInterval(() => { if (!this.s.playing) { clearInterval(w); r(); } }, 100); });
    clearInterval(iv); rec.stop(); await done; cv.width = oldW; cv.height = oldH; this.draw();
    return { blob: new Blob(parts, { type: mime }), ext: mime === 'video/mp4' ? 'mp4' : 'webm' };
  }
}
