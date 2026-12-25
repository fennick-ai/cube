// CubeView: canvas renderer + interaction for a 3x3 or 2x2 cube built from the geometric sticker model.
(function (root) {
  const Cu = root.Cu;
  const COL = ['#f3f1ea', '#c9302a', '#1ea45c', '#f3cf1c', '#f28b1e', '#2562cc'];
  const DIRS = Cu.DIRS;
  const mmul = (A, B) => { const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) R[i][j] += A[i][k] * B[k][j]; return R; };
  const mvec = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]];
  const tr = A => [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]];
  const Rx = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
  const Ry = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function rodrigues(v, a, th) { const c = Math.cos(th), s = Math.sin(th), k = cross(a, v), d = dot(a, v); return [v[0] * c + k[0] * s + a[0] * d * (1 - c), v[1] * c + k[1] * s + a[1] * d * (1 - c), v[2] * c + k[2] * s + a[2] * d * (1 - c)]; }
  // 24 rotations as integer matrices
  const ROTS = (function () {
    const out = [], seen = new Set();
    const gens = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]]];
    let frontier = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]]];
    while (frontier.length) { const m = frontier.pop(); const k = m.flat().join(); if (seen.has(k)) continue; seen.add(k); out.push(m); for (const g of gens) frontier.push(mmul(g, m)); }
    return out;
  })();
  class CubeView {
    constructor(canvas, opts) {
      opts = opts || {};
      this.cv = canvas; this.ctx = canvas.getContext('2d'); this.two = !!opts.two; this.interactive = opts.interactive !== false;
      this.geo = Cu.geoSolved();
      this.V = mmul(Rx(0.52), Ry(-0.62));
      this.queue = []; this.anim = null; this.speed = 1; this.onMove = null; this.onUserMove = null; this.allowed = null; this.faces = []; this.hl = null; this.dirty = true;
      this.highlight = null;
      this.spin = !!opts.spin;
      if (this.interactive) this.bind();
      this.last = performance.now();
      const loop = t => { const dt = Math.min(50, t - this.last); this.last = t; this.tick(dt); if (this.dirty || this.anim || this.spin) this.draw(); if (!this.dead) requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    setGeo(g) { this.geo = g; this.queue.length = 0; this.anim = null; this.dirty = true; }
    setCubie(c) { this.setGeo(Cu.cubieToGeo(c)); }
    cubie() { return Cu.readCubie(this.geo); }
    busy() { return !!this.anim || this.queue.length > 0; }
    // queue a move; opts.user -> fire onUserMove
    move(m, opts) { this.queue.push({ m, user: opts && opts.user, instant: opts && opts.instant }); }
    moves(ms, opts) { for (const m of ms) this.move(m, opts); }
    tick(dt) {
      if (this.spin) { this.V = mmul(this.V, Ry(dt * 0.0006)); this.dirty = true; }
      if (!this.anim && this.queue.length) {
        const q = this.queue.shift();
        if (q.instant) { this.finish(q); }
        else { const n = this.queue.length; this.anim = { ...q, t: 0, dur: (q.m % 3 === 1 ? 260 : 190) / (this.speed * (1 + Math.min(n, 12) * 0.5)) }; }
      }
      if (this.anim) { this.anim.t += dt / this.anim.dur; this.dirty = true; if (this.anim.t >= 1) { const q = this.anim; this.anim = null; this.finish(q); } }
    }
    finish(q) {
      Cu.geoMove(this.geo, q.m);
      if (this.two) this.normalize2();
      this.dirty = true;
      if (this.onMove) this.onMove(q.m, q);
      if (q.user && this.onUserMove) this.onUserMove(q.m);
    }
    // 2x2: keep the DBL corner at (-1,-1,-1) with its D sticker down, by re-orienting the whole cube and compensating the view
    normalize2() {
      const c = this.geo.find(c => c.home[0] === -1 && c.home[1] === -1 && c.home[2] === -1);
      const sD = c.st.find(s => s.c === 3);
      for (const Q of ROTS) {
        const p = mvec(Q, c.p), n = mvec(Q, sD.n);
        if (p[0] === -1 && p[1] === -1 && p[2] === -1 && n[0] === 0 && n[1] === -1 && n[2] === 0) {
          if (Q[0][0] === 1 && Q[1][1] === 1 && Q[2][2] === 1) return;
          for (const x of this.geo) { x.p = mvec(Q, x.p); for (const s of x.st) s.n = mvec(Q, s.n); }
          this.V = mmul(this.V, tr(Q)); // tr = inverse for rotation
          return;
        }
      }
    }
    project(v, sc, cx, cy) { const D = 12; const k = sc * 1.0 / (D - v[2]) * D; return [cx + v[0] * k, cy - v[1] * k, v[2]]; }
    layout() {
      const dpr = Math.min(2, window.devicePixelRatio || 1); const r = this.cv.getBoundingClientRect();
      const w = Math.max(100, Math.round(r.width * dpr)), h = Math.max(100, Math.round(r.height * dpr));
      if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
      return { w, h, dpr };
    }
    draw() {
      this.dirty = false;
      const { w, h } = this.layout(); const ctx = this.ctx;
      ctx.clearRect(0, 0, w, h);
      const sc = Math.min(w, h) * (this.two ? 0.22 : 0.135) * 1.25 / 1.0;
      const cx = w / 2, cy = h / 2;
      const ps = this.two ? 0.5 : 1; const half = 0.5;
      const polys = [];
      const an = this.anim;
      let aAxis = null, aAng = 0;
      if (an) { const f = (an.m / 3) | 0, t = (an.m % 3) + 1; aAxis = DIRS[f]; const e = an.t < .5 ? 2 * an.t * an.t : 1 - 2 * (1 - an.t) * (1 - an.t); aAng = -(Math.PI / 2) * t * e; }
      const D = 12;
      for (let ci = 0; ci < this.geo.length; ci++) {
        const c = this.geo[ci];
        if (this.two && (c.home[0] === 0 || c.home[1] === 0 || c.home[2] === 0)) continue;
        const inL = an && dot(c.p, aAxis) === 1;
        let pos = [c.p[0] * ps, c.p[1] * ps, c.p[2] * ps];
        if (inL) pos = rodrigues(pos, aAxis, aAng);
        for (let k = 0; k < 6; k++) {
          let n = DIRS[k];
          if (inL) n = rodrigues(n, aAxis, aAng);
          const st = c.st.find(s => s.n[0] === DIRS[k][0] && s.n[1] === DIRS[k][1] && s.n[2] === DIRS[k][2]);
          const nv = mvec(this.V, n);
          const cen = [pos[0] + n[0] * half, pos[1] + n[1] * half, pos[2] + n[2] * half];
          const cv = mvec(this.V, cen);
          if (dot(nv, [-cv[0], -cv[1], D - cv[2]]) <= 0) continue;
          // axes
          const ax = [(k + 1) % 3, (k + 2) % 3];
          const u = DIRS[ax[0]], vv = DIRS[ax[1]];
          const ur = inL ? rodrigues(u, aAxis, aAng) : u, vr = inL ? rodrigues(vv, aAxis, aAng) : vv;
          const mk = f => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => this.project(mvec(this.V, [cen[0] + (a * ur[0] + b * vr[0]) * f, cen[1] + (a * ur[1] + b * vr[1]) * f, cen[2] + (a * ur[2] + b * vr[2]) * f]), sc, cx, cy));
          polys.push({ z: cv[2], body: mk(half), st: st ? mk(half * 0.84) : null, col: st ? st.c : -1, ci, d: DIRS[k] });
        }
      }
      polys.sort((a, b) => a.z - b.z);
      this.faces = polys;
      ctx.lineJoin = 'round';
      for (const p of polys) {
        ctx.beginPath(); p.body.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
        ctx.fillStyle = '#10131a'; ctx.fill(); ctx.strokeStyle = '#10131a'; ctx.lineWidth = 2; ctx.stroke();
        if (p.st) {
          ctx.beginPath(); p.st.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
          const hl = this.highlight && this.highlight(this.geo[p.ci], p);
          ctx.fillStyle = COL[p.col]; ctx.strokeStyle = COL[p.col]; ctx.lineWidth = sc * 0.06; ctx.fill(); ctx.stroke();
          if (hl) { ctx.strokeStyle = '#fff'; ctx.lineWidth = sc * 0.05; ctx.stroke(); }
          // subtle shine
          ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(p.st[0][0], p.st[0][1]); ctx.lineTo(p.st[1][0], p.st[1][1]); ctx.lineTo((p.st[1][0] + p.st[2][0]) / 2, (p.st[1][1] + p.st[2][1]) / 2); ctx.lineTo((p.st[0][0] + p.st[3][0]) / 2, (p.st[0][1] + p.st[3][1]) / 2); ctx.closePath(); ctx.fill(); ctx.restore();
        }
      }
    }
    pick(x, y) {
      for (let i = this.faces.length - 1; i >= 0; i--) {
        const p = this.faces[i]; if (!p.st) continue;
        if (inPoly(p.body, x, y)) return p;
      }
      return null;
    }
    bind() {
      const cv = this.cv; let st = null;
      const pos = e => { const r = cv.getBoundingClientRect(); const dpr = cv.width / r.width; return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr, dpr]; };
      cv.addEventListener('pointerdown', e => {
        cv.setPointerCapture(e.pointerId);
        const [x, y] = pos(e); const hit = this.pick(x, y);
        st = { x, y, lx: x, ly: y, hit, done: false };
      });
      cv.addEventListener('pointermove', e => {
        if (!st) return; const [x, y, dpr] = pos(e);
        const dx = x - st.x, dy = y - st.y;
        if (st.hit && !st.done) {
          if (Math.hypot(dx, dy) > 14 * dpr) {
            st.done = true;
            const m = this.dragMove(st.hit, dx, dy);
            if (m === null) st.hit = null; else { if (!this.busy() || this.queue.length < 3) { if (!this.allowed || this.allowed(m)) this.move(m, { user: true }); } return; }
          } else return;
        }
        if (!st.hit) { const ddx = x - st.lx, ddy = y - st.ly; st.lx = x; st.ly = y; this.V = mmul(Rx(ddy * 0.008 / dpr * 1.2), this.V); this.V = mmul(Ry(ddx * 0.008 / dpr * 1.2), this.V); this.dirty = true; }
      });
      const up = () => { st = null; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    // translate a drag on a sticker into a face move, or null for view rotation
    dragMove(hit, dx, dy) {
      const c = this.geo[hit.ci]; const d = hit.d;
      const ps = this.two ? 0.5 : 1;
      const proj = v => { const q = mvec(this.V, v); return [q[0], -q[1]]; };
      const base = proj([c.p[0] * ps, c.p[1] * ps, c.p[2] * ps]);
      let best = null, bs = 0;
      for (let k = 0; k < 6; k++) {
        const e = DIRS[k]; if (dot(e, d) !== 0) continue;
        const q = proj([c.p[0] * ps + e[0] * .5, c.p[1] * ps + e[1] * .5, c.p[2] * ps + e[2] * .5]);
        const sx = q[0] - base[0], sy = q[1] - base[1]; const len = Math.hypot(sx, sy) || 1;
        const s = (sx * dx + sy * dy) / len;
        if (s > bs) { bs = s; best = e; }
      }
      if (!best) return null;
      const r = cross(d, best); // right-hand rotation axis
      const l = dot(c.p, r);
      if (l === 0) return null;
      const axisFace = DIRS.findIndex(a => a[0] === r[0] * l && a[1] === r[1] * l && a[2] === r[2] * l);
      // l=+1: axis face = r, right-hand about r = anticlockwise (prime). l=-1: face = -r, clockwise.
      return axisFace * 3 + (l === 1 ? 2 : 0);
    }
  }
  function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  root.CubeView = CubeView; root.CUBE_COL = COL;
})(window);
