// Cali Coach core: pose geometry + rep counting. Pure functions, testable in Node.
(function (root) {
  const LM = { LS: 11, RS: 12, LE: 13, RE: 14, LW: 15, RW: 16, LH: 23, RH: 24, LK: 25, RK: 26, LA: 27, RA: 28 };

  function angle(a, b, c, aspect) {
    const ax = (a.x - b.x) * aspect, ay = a.y - b.y;
    const cx = (c.x - b.x) * aspect, cy = c.y - b.y;
    const dot = ax * cx + ay * cy;
    const m = Math.hypot(ax, ay) * Math.hypot(cx, cy);
    if (!m) return 180;
    return Math.acos(Math.max(-1, Math.min(1, dot / m))) * 180 / Math.PI;
  }
  // angle of segment a->b away from vertical (0 = upright)
  function fromVertical(a, b, aspect) {
    const dx = (b.x - a.x) * aspect, dy = b.y - a.y;
    return Math.abs(Math.atan2(Math.abs(dx), Math.abs(dy))) * 180 / Math.PI;
  }
  function vis(p) { return p ? (p.visibility === undefined ? 1 : p.visibility) : 0; }

  // pick the body side (left/right) that is better seen
  function pickSide(lm) {
    const l = [LM.LS, LM.LE, LM.LW, LM.LH, LM.LK, LM.LA].reduce((s, i) => s + vis(lm[i]), 0);
    const r = [LM.RS, LM.RE, LM.RW, LM.RH, LM.RK, LM.RA].reduce((s, i) => s + vis(lm[i]), 0);
    return l >= r ? { s: lm[LM.LS], e: lm[LM.LE], w: lm[LM.LW], h: lm[LM.LH], k: lm[LM.LK], a: lm[LM.LA], q: l / 6 }
                  : { s: lm[LM.RS], e: lm[LM.RE], w: lm[LM.RW], h: lm[LM.RH], k: lm[LM.RK], a: lm[LM.RA], q: r / 6 };
  }

  // signed deviation of hip from the shoulder-ankle line, in "body length" units. >0 = hip sagging (lower on screen)
  function hipDeviation(p, aspect) {
    const sx = p.s.x * aspect, sy = p.s.y, ax = p.a.x * aspect, ay = p.a.y, hx = p.h.x * aspect, hy = p.h.y;
    const dx = ax - sx, dy = ay - sy, len = Math.hypot(dx, dy) || 1;
    // line y at hx
    const t = dx ? (hx - sx) / dx : 0.5;
    const ly = sy + t * dy;
    return (hy - ly) / len;
  }

  const CFG = {
    squat: { down: 112, up: 160, goodDepth: 100 },
    pushup: { down: 105, up: 155, goodDepth: 95, lineMin: 158 },
    plank: { lineMin: 163 }
  };

  class Tracker {
    constructor(type) {
      this.type = type; this.reset();
    }
    reset() {
      this.good = 0; this.bad = 0; this.state = 'up'; this.minAng = 180; this.flags = {};
      this.ema = null; this.hold = 0; this.lastT = null; this.angle = null; this.lineAng = null;
      this.formOK = true; this.lastTenth = 0; this.visibleFrames = 0;
    }
    smooth(v) { this.ema = this.ema === null ? v : this.ema * 0.5 + v * 0.5; return this.ema; }
    // returns {cues:[codes], event:'good'|'bad'|null, ok:bool, angle, ...}
    update(lm, aspect, t) {
      const out = { cues: [], event: null, ok: true, angle: this.angle, line: this.lineAng, hold: this.hold, state: this.state, tracked: false };
      const dt = this.lastT === null ? 0 : Math.min(0.2, t - this.lastT); this.lastT = t;
      if (!lm) return out;
      const p = pickSide(lm);
      const need = this.type === 'squat' ? [p.h, p.k, p.a] : [p.s, p.e, p.w, p.h, p.a];
      if (need.some(x => vis(x) < 0.5)) { out.cues.push('showbody'); out.ok = false; return out; }
      out.tracked = true;
      if (this.type === 'squat') this._squat(p, aspect, out);
      else if (this.type === 'pushup') this._pushup(p, aspect, out);
      else this._plank(p, aspect, out, dt);
      out.state = this.state; out.angle = this.angle; out.line = this.lineAng; out.hold = this.hold;
      return out;
    }
    _squat(p, aspect, out) {
      const c = CFG.squat;
      const a = this.smooth(angle(p.h, p.k, p.a, aspect)); this.angle = a;
      const lean = fromVertical(p.h, p.s, aspect);
      if (this.state === 'up') {
        if (a < c.up - 8) { this.state = 'down'; this.minAng = a; this.flags = {}; }
      } else {
        this.minAng = Math.min(this.minAng, a);
        if (lean > 55 && a < 140) { this.flags.lean = true; out.cues.push('lean'); out.ok = false; }
        if (this.minAng <= c.goodDepth && !this.flags.said) { this.flags.said = true; out.cues.push('bottom'); }
        if (a >= c.up) {
          this.state = 'up';
          if (this.minAng <= c.goodDepth && !this.flags.lean) { this.good++; out.event = 'good'; }
          else if (this.minAng > c.down) { /* tiny dip, ignore */ }
          else { this.bad++; out.event = 'bad'; out.cues.push(this.flags.lean ? 'lean' : 'depth'); }
        }
      }
    }
    _pushup(p, aspect, out) {
      const c = CFG.pushup;
      const a = this.smooth(angle(p.s, p.e, p.w, aspect)); this.angle = a;
      const line = angle(p.s, p.h, p.a, aspect); this.lineAng = line;
      const dev = hipDeviation(p, aspect);
      // body must be roughly horizontal: otherwise user is standing / not in position
      const horizontal = Math.abs(p.s.y - p.a.y) < Math.abs(p.s.x - p.a.x) * aspect * 1.0;
      if (!horizontal) { out.cues.push('position'); out.ok = false; return; }
      const badLine = line < c.lineMin;
      if (this.state === 'up') {
        if (a < c.up - 8) { this.state = 'down'; this.minAng = a; this.flags = {}; }
      } else {
        this.minAng = Math.min(this.minAng, a);
        if (badLine) { this.flags[dev > 0 ? 'sag' : 'pike'] = true; out.cues.push(dev > 0 ? 'hips_low' : 'hips_high'); out.ok = false; }
        if (this.minAng <= c.goodDepth && !this.flags.said) { this.flags.said = true; out.cues.push('bottom'); }
        if (a >= c.up) {
          this.state = 'up';
          if (this.minAng <= c.goodDepth && !this.flags.sag && !this.flags.pike) { this.good++; out.event = 'good'; }
          else if (this.minAng > c.down + 15) { /* tiny dip */ }
          else {
            this.bad++; out.event = 'bad';
            out.cues.push(this.flags.sag ? 'hips_low' : this.flags.pike ? 'hips_high' : 'depth_push');
          }
        }
      }
    }
    _plank(p, aspect, out, dt) {
      const c = CFG.plank;
      const line = this.smooth(angle(p.s, p.h, p.a, aspect)); this.lineAng = line; this.angle = line;
      const dev = hipDeviation(p, aspect);
      const horizontal = Math.abs(p.s.y - p.a.y) < Math.abs(p.s.x - p.a.x) * aspect;
      if (!horizontal) { out.cues.push('position'); out.ok = false; return; }
      if (line >= c.lineMin) {
        this.hold += dt; this.state = 'hold';
        const tenth = Math.floor(this.hold / 10);
        if (tenth > this.lastTenth) { this.lastTenth = tenth; out.cues.push('hold10'); out.holdMark = tenth * 10; }
      } else {
        this.state = 'broken'; out.ok = false; out.cues.push(dev > 0 ? 'hips_low' : 'hips_high');
      }
    }
  }

  // ---- personal plan -----
  function bmi(w, h) { return w / Math.pow(h / 100, 2); }
  function buildPlan(pf) {
    // pf: age, weight, height, level(0 beginner,1 intermediate,2 advanced), goal, limits{knee,back,shoulder,heart,wrist}
    const b = bmi(pf.weight, pf.height);
    let lv = pf.level;
    const notes = [];
    if (pf.age >= 55) { lv = Math.min(lv, 0); notes.push('age'); }
    if (b >= 32) { lv = Math.min(lv, 0); notes.push('bmi'); }
    if (pf.limits && pf.limits.heart) notes.push('heart');
    if (pf.limits && pf.limits.knee) notes.push('knee');
    if (pf.limits && pf.limits.back) notes.push('back');
    if (pf.limits && pf.limits.shoulder) notes.push('shoulder');
    if (pf.limits && pf.limits.wrist) notes.push('wrist');
    const base = [
      { squat: [2, 8], pushup: [2, 5], plank: [2, 15] },
      { squat: [3, 15], pushup: [3, 10], plank: [3, 30] },
      { squat: [4, 25], pushup: [4, 20], plank: [3, 60] }
    ][lv];
    const weeks = [];
    for (let w = 0; w < 4; w++) {
      const f = 1 + w * 0.15;
      const row = {};
      for (const k of Object.keys(base)) {
        const x = Object.assign([], base[k]);
        x[1] = Math.round(x[1] * f);
        if (pf.limits && ((k === 'squat' && pf.limits.knee) || (k === 'pushup' && (pf.limits.shoulder || pf.limits.wrist)))) {
          x[0] = Math.max(1, x[0] - 1); x[1] = Math.max(4, Math.round(x[1] * 0.6));
        }
        row[k] = x;
      }
      weeks.push(row);
    }
    const days = lv === 0 ? 3 : lv === 1 ? 4 : 5;
    return { level: lv, bmi: Math.round(b * 10) / 10, notes, weeks, days, rest: lv === 0 ? 60 : lv === 1 ? 45 : 30 };
  }

  const api = { angle, fromVertical, pickSide, hipDeviation, Tracker, buildPlan, bmi, CFG, LM };
  if (typeof module !== 'undefined') module.exports = api; else root.CaliCore = api;
})(typeof self !== 'undefined' ? self : this);
