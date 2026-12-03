// timeline-ui.js — uma linha por camada, arrastar (segurar no toque), trim, snap, reordenar e zoom
import { clipLen, layersOf } from './video-engine.js';

export const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
export const nameOf = o => o.kind === 'text' ? o.text : o.kind === 'beat' ? 'Som: ' + o.sound : o.kind === 'emoji' ? 'Emoji ' + o.src : o.kind === 'sticker' ? 'Sticker' : o.name;
const len = o => o.kind ? o.dur : clipLen(o);

export class TimelineUI {
  constructor(el, state, engine, hooks) {
    this.el = el; this.s = state; this.eng = engine; this.hooks = hooks; this.pps = 60;
    this.render(); el.addEventListener('pointerdown', e => this.down(e));
  }
  zoom(f) { this.pps = Math.max(15, Math.min(300, this.pps * f)); this.render(); }
  render() {
    const s = this.s, pps = this.pps, dur = Math.max(this.eng.duration + 5, 15);
    let h = `<div class="tl-inner" style="width:${dur * pps + 80}px"><div class="ruler" data-ruler>`;
    for (let t = 0; t < dur; t += pps < 40 ? 5 : 1) h += `<div class="tick" style="left:${t * pps}px">${t}s</div>`;
    h += '</div>';
    const cls = o => !o.kind ? 'clip' : o.kind === 'text' ? 'txt' : o.kind === 'beat' ? 'beat' : 'ov';
    layersOf(s).forEach(o => h += `<div class="track"><div class="item ${cls(o)}${s.sel === o.id ? ' sel' : ''}${o.hidden ? ' off' : ''}" data-id="${o.id}" style="left:${o.start * pps}px;width:${Math.max(28, len(o) * pps)}px"><span class="h l" data-h="l"></span><span class="lb">${nameOf(o)}</span><span class="h r" data-h="r"></span></div></div>`);
    h += '<div class="head"></div></div>';
    const sl = this.el.scrollLeft, st = this.el.scrollTop; this.el.innerHTML = h; this.el.scrollLeft = sl; this.el.scrollTop = st; this.updateHead();
  }
  updateHead() { const hd = this.el.querySelector('.head'); if (hd) hd.style.left = this.s.t * this.pps + 'px'; }
  find(id) { return this.s.clips.find(c => c.id === id) || this.s.items.find(o => o.id === id); }
  snap(v, ex) { // gruda no playhead, no zero e nas bordas de outras camadas
    const c = [0, this.s.t, ...[...this.s.clips, ...this.s.items].filter(o => o !== ex).flatMap(o => [o.start, o.start + len(o)])];
    return c.find(x => Math.abs(x - v) * this.pps < 8) ?? v;
  }
  down(e) {
    const tl = this.el;
    if (e.target.closest('[data-ruler]')) {
      const seek = ev => this.hooks.seek((ev.clientX - tl.getBoundingClientRect().left + tl.scrollLeft) / this.pps);
      seek(e); const mv = ev => seek(ev), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); return;
    }
    const el = e.target.closest('.item'); if (!el) return;
    const o = this.find(el.dataset.id), mode = e.target.dataset.h || 'move', isClip = !o.kind;
    this.s.sel = o.id; this.hooks.select();
    const x0 = e.clientX, y0 = e.clientY, orig = { start: o.start, dur: o.dur, inPt: o.inPt }, touch = e.pointerType === 'touch';
    let on = !touch, rows = 0, timer;
    if (touch) timer = setTimeout(() => { on = true; navigator.vibrate?.(15); document.querySelector(`[data-id="${o.id}"]`)?.classList.add('grab'); }, 180); // segurar para arrastar
    const mv = ev => {
      if (!on) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) clearTimeout(timer); return; }
      const d = (ev.clientX - x0) / this.pps;
      if (mode === 'move') {
        let st = Math.max(0, orig.start + d); const sn = this.snap(st, o), en = this.snap(st + len(o), o);
        o.start = sn !== st ? sn : en !== st + len(o) ? Math.max(0, en - len(o)) : Math.round(st * 10) / 10;
        const r = Math.round((ev.clientY - y0) / 44); if (r !== rows) { this.hooks.reorder(o.id, r - rows); rows = r; }
      } else if (mode === 'l') {
        const dd = Math.max(-orig.start, Math.min(d, (isClip ? orig.dur / o.speed : orig.dur) - .3)); o.start = orig.start + dd;
        if (isClip) { o.dur = orig.dur - dd * o.speed; o.inPt = Math.max(0, orig.inPt + dd * o.speed); } else o.dur = orig.dur - dd;
      } else if (isClip) o.dur = Math.max(.3 * o.speed, Math.min(o.video.duration - o.inPt, orig.dur + d * o.speed));
      else o.dur = Math.max(.3, orig.dur + d);
      this.render(); this.hooks.change();
    };
    const up = () => { clearTimeout(timer); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }
}
