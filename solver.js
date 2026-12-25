// Solvers: 3x3 Kociemba two-phase; 2x2 exact (God's algorithm table over 3,674,160 states, half-turn metric).
(function (root) {
  const Cu = root.Cu || require('./core.js');
  const S = {};
  const MV = Cu.MV;
  const fact = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
  // ---------- coordinates ----------
  function permIndex(a, n) { // lehmer of first n entries (values < n+? use rank among remaining)
    let idx = 0;
    for (let i = 0; i < n - 1; i++) { let c = 0; for (let j = i + 1; j < n; j++) if (a[j] < a[i]) c++; idx = idx * (n - i) + c; }
    return idx;
  }
  function permFromIndex(idx, n) {
    const digits = []; for (let i = n - 2; i >= 0; i--) { const base = n - i; digits[i] = idx % base; idx = (idx / base) | 0; }
    digits[n - 1] = 0;
    const avail = [...Array(n).keys()], out = [];
    for (let i = 0; i < n; i++) out.push(avail.splice(digits[i], 1)[0]);
    return out;
  }
  const twistOf = c => { let t = 0; for (let i = 0; i < 7; i++) t = t * 3 + c.co[i]; return t; };
  const flipOf = c => { let t = 0; for (let i = 0; i < 11; i++) t = t * 2 + c.eo[i]; return t; };
  const C12_4 = []; // combination ranking
  (function () { for (let n = 0; n <= 12; n++) { C12_4[n] = []; for (let k = 0; k <= 4; k++) C12_4[n][k] = k === 0 ? 1 : n === 0 ? 0 : C12_4[n - 1][k - 1] + C12_4[n - 1][k]; } })();
  // slice position: which positions hold slice edges (>=8)
  function sliceOf(ep) { let k = 0, r = 0; for (let i = 0; i < 12; i++) { if (ep[i] >= 8) { k++; r += C12_4[i][k]; } } return r; }
  const sliceTab = []; // rank -> positions
  (function () { for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) for (let d = c + 1; d < 12; d++) { const ep = new Array(12).fill(0); ep[a] = ep[b] = ep[c] = ep[d] = 8; sliceTab[sliceOf(ep)] = [a, b, c, d]; } })();
  function stateFromTwist(t) { const c = Cu.solvedCubie(); let s = 0; for (let i = 6; i >= 0; i--) { c.co[i] = t % 3; s += c.co[i]; t = (t / 3) | 0; } c.co[7] = (3 - s % 3) % 3; return c; }
  function stateFromFlip(t) { const c = Cu.solvedCubie(); let s = 0; for (let i = 10; i >= 0; i--) { c.eo[i] = t % 2; s += c.eo[i]; t >>= 1; } c.eo[11] = s % 2; return c; }
  function stateFromSlice(r) { const c = Cu.solvedCubie(); const pos = sliceTab[r]; c.ep = new Array(12).fill(0); let o = 0, s = 8; for (let i = 0; i < 12; i++) { if (pos.includes(i)) c.ep[i] = 8 + (s++ - 8); else c.ep[i] = o++; } return c; }
  const udPermOf = c => permIndex(c.ep.slice(0, 8), 8);
  const slicePermOf = c => permIndex(c.ep.slice(8).map(x => x - 8), 4);
  const cpOf = c => permIndex(c.cp, 8);
  function stateFromCP(i) { const c = Cu.solvedCubie(); c.cp = permFromIndex(i, 8); return c; }
  function stateFromUD(i) { const c = Cu.solvedCubie(); const p = permFromIndex(i, 8); for (let k = 0; k < 8; k++) c.ep[k] = p[k]; return c; }
  function stateFromSP(i) { const c = Cu.solvedCubie(); const p = permFromIndex(i, 4); for (let k = 0; k < 4; k++) c.ep[8 + k] = 8 + p[k]; return c; }
  S._coords = { permIndex, permFromIndex };
  const P2MOVES = [0, 1, 2, 9, 10, 11, 4, 7, 13, 16]; // U U2 U' D D2 D' R2 L2 F2 B2  (face*3+q)
  // face order U R F D L B -> U=0..2 R=3..5 F=6..8 D=9..11 L=12..14 B=15..17
  P2MOVES.length = 0; P2MOVES.push(0, 1, 2, 9, 10, 11, 4, 13, 7, 16);
  let T = null;
  function buildTables(progress) {
    if (T) return T;
    const t0 = Date.now();
    const mk = (n, from, enc, moves) => {
      const tab = new Int32Array(n * moves.length);
      for (let i = 0; i < n; i++) { const st = from(i); for (let k = 0; k < moves.length; k++) tab[i * moves.length + k] = enc(Cu.mul(st, MV[moves[k]])); }
      return tab;
    };
    const ALL = [...Array(18).keys()];
    T = {};
    T.twist = mk(2187, stateFromTwist, twistOf, ALL);
    T.flip = mk(2048, stateFromFlip, flipOf, ALL);
    T.slice = mk(495, stateFromSlice, c => sliceOf(c.ep), ALL);
    T.cp = mk(40320, stateFromCP, cpOf, P2MOVES);
    T.ud = mk(40320, stateFromUD, udPermOf, P2MOVES);
    T.sp = mk(24, stateFromSP, slicePermOf, P2MOVES);
    if (progress) progress('moves');
    const solvedSlice = sliceOf(Cu.solvedCubie().ep);
    // phase 1 pruning
    const prune = (n1, n2, t1, t2, nm, mvList, goal1, goal2) => {
      const p = new Int8Array(n1 * n2).fill(-1); p[goal1 * n2 + goal2] = 0; let cnt = 1;
      for (let d = 0; cnt < n1 * n2; d++) {
        let any = false;
        for (let i = 0; i < n1 * n2; i++) if (p[i] === d) {
          const a = (i / n2) | 0, b = i % n2;
          for (let k = 0; k < nm; k++) { const j = t1[a * nm + k] * n2 + t2[b * nm + k]; if (p[j] < 0) { p[j] = d + 1; cnt++; any = true; } }
        }
        if (!any) break;
      }
      return p;
    };
    T.pTS = prune(2187, 495, T.twist, T.slice, 18, null, 0, solvedSlice);
    T.pFS = prune(2048, 495, T.flip, T.slice, 18, null, 0, solvedSlice);
    if (progress) progress('phase1');
    T.pCS = prune(40320, 24, T.cp, T.sp, 10, null, 0, 0);
    T.pUS = prune(40320, 24, T.ud, T.sp, 10, null, 0, 0);
    T.solvedSlice = solvedSlice;
    T.ms = Date.now() - t0;
    if (progress) progress('done');
    return T;
  }
  S.buildTables = buildTables;
  const AX = f => f % 3; // axis of face: U/D=0 R/L=1 F/B=2 given order U R F D L B -> f%3: U0 R1 F2 D0 L1 B2
  // allowed next faces: not same face, and not opposite when lower index just before
  function okFace(prev, f) { if (prev < 0) return true; if (f === prev) return false; if (AX(f) === AX(prev) && f < prev) return false; return true; }
  const P2IDX = {}; P2MOVES.forEach((m, i) => P2IDX[m] = i);
  // solve: returns array of moves. opts {maxLen, timeMs, first}
  S.solve = function (cubie, opts) {
    opts = opts || {};
    const t = buildTables();
    const maxLen = opts.maxLen || 30, deadline = Date.now() + (opts.timeMs || 1500);
    let best = null; const tw0 = twistOf(cubie), fl0 = flipOf(cubie), sl0 = sliceOf(cubie.ep);
    const path = [];
    let p2depth = 0;
    function phase2(c, d, maxd, prev) {
      // c = [cp, ud, sp]
      const h = Math.max(t.pCS[c[0] * 24 + c[2]], t.pUS[c[1] * 24 + c[2]]);
      if (h > d) return false;
      if (d === 0) return h === 0;
      for (let k = 0; k < 10; k++) {
        const m = P2MOVES[k], f = (m / 3) | 0;
        if (!okFace(prev, f)) continue;
        const n = [t.cp[c[0] * 10 + k], t.ud[c[1] * 10 + k], t.sp[c[2] * 10 + k]];
        path.push(m);
        if (phase2(n, d - 1, maxd, f)) return true;
        path.pop();
      }
      return false;
    }
    function phase1(tw, fl, sl, cub, d, prev, limit) {
      if (Date.now() > deadline && best) return true;
      const h = Math.max(t.pTS[tw * 495 + sl], t.pFS[fl * 495 + sl]);
      if (h > d) return false;
      if (d === 0) {
        if (h !== 0) return false;
        // must not end phase1 with a P2 move that makes it trivially redundant; accept anyway
        const len1 = path.length;
        const c2 = [cpOf(cub), udPermOf(cub), slicePermOf(cub)];
        const maxd2 = Math.min(maxLen - len1, 18);
        const lim = best ? best.length - 1 - len1 : maxd2;
        for (let d2 = 0; d2 <= Math.min(lim, maxd2); d2++) {
          const save = path.length;
          const lastF = len1 ? ((path[len1 - 1] / 3) | 0) : -1;
          if (phase2(c2, d2, d2, lastF)) { best = path.slice(); return !opts.all; }
          path.length = save;
          if (Date.now() > deadline && !best) { /* keep going until a solution */ }
        }
        return false;
      }
      for (let m = 0; m < 18; m++) {
        const f = (m / 3) | 0;
        if (!okFace(prev, f)) continue;
        path.push(m);
        const r = phase1(t.twist[tw * 18 + m], t.flip[fl * 18 + m], t.slice[sl * 18 + m], Cu.mul(cub, MV[m]), d - 1, f);
        if (r) return true;
        path.pop();
        if (best && Date.now() > deadline) return true;
      }
      return false;
    }
    if (Cu.isSolved(cubie)) return [];
    for (let d1 = 0; d1 <= 12; d1++) {
      path.length = 0;
      if (best && d1 >= best.length) break;
      phase1(tw0, fl0, sl0, cubie, d1, -1);
      if (best && (opts.first || Date.now() > deadline)) break;
      if (best && Date.now() > deadline) break;
    }
    // trim: if redundant
    return best;
  };
  // ---------- 2x2 ----------
  // state: cp over 7 corners (DBL fixed, index 7) + twist of first 6; moves U R F (9)
  const M2 = [0, 1, 2, 3, 4, 5, 6, 7, 8]; // U U2 U' R R2 R' F F2 F'
  const M2MOVES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const N2 = 5040 * 729;
  let D2 = null, M2T = null;
  const tw6 = c => { let t = 0; for (let i = 0; i < 6; i++) t = t * 3 + c.co[i]; return t; };
  const POS7 = [0, 1, 2, 3, 4, 5, 7];
  const cp7 = c => permIndex(POS7.map(p => c.cp[p] === 7 ? 6 : c.cp[p]), 7);
  const from7 = (i, c) => { const pp = permFromIndex(i, 7); for (let k = 0; k < 7; k++) c.cp[POS7[k]] = pp[k] === 6 ? 7 : pp[k]; };
  function build2(progress) {
    if (D2) return D2;
    const t0 = Date.now();
    const mp = new Int32Array(5040 * 9), mt = new Int32Array(729 * 9);
    for (let i = 0; i < 5040; i++) {
      const c = Cu.solvedCubie(); from7(i, c);
      for (let k = 0; k < 9; k++) mp[i * 9 + k] = cp7(Cu.mul(c, MV[M2MOVES[k]]));
    }
    for (let i = 0; i < 729; i++) {
      const c = Cu.solvedCubie(); let t = i, s = 0; for (let k = 5; k >= 0; k--) { c.co[k] = t % 3; s += c.co[k]; t = (t / 3) | 0; } c.co[7] = (3 - s % 3) % 3;
      // fix: sum over all 8 must be 0; 2x2 with DBL fixed has co[7]=0 and co[6] determined
      for (let k = 0; k < 9; k++) mt[i * 9 + k] = tw6(Cu.mul(c, MV[M2MOVES[k]]));
    }
    const D = new Uint8Array(N2).fill(255);
    D[0] = 0; let frontier = [0], d = 0; const hist = [1];
    // BFS with typed arrays
    let cur = new Int32Array(1); cur[0] = 0; let curN = 1;
    while (curN) {
      const nxt = new Int32Array(Math.min(N2, curN * 9)); let nn = 0;
      for (let q = 0; q < curN; q++) {
        const s = cur[q], p = (s / 729) | 0, t = s % 729;
        for (let k = 0; k < 9; k++) { const j = mp[p * 9 + k] * 729 + mt[t * 9 + k]; if (D[j] === 255) { D[j] = d + 1; nxt[nn++] = j; } }
      }
      d++; if (nn) hist.push(nn);
      cur = nxt; curN = nn;
    }
    D2 = D; M2T = { mp, mt, hist, ms: Date.now() - t0 };
    if (progress) progress('done2');
    return D2;
  }
  S.build2 = build2;
  S.hist2 = () => { build2(); return M2T.hist; };
  // state index for a cubie (corners only; assumes DRB in place -> normalise by whole-cube rotation not needed: we only use positions-fixed states)
  S.index2 = c => cp7(c) * 729 + tw6(c);
  S.dist2 = c => { const D = build2(); return D[S.index2(c)]; };
  S.solve2 = function (c) {
    const D = build2(); let s = S.index2(c); const out = [];
    while (D[s] > 0) {
      const p = (s / 729) | 0, t = s % 729;
      let found = false;
      for (let k = 0; k < 9; k++) { const j = M2T.mp[p * 9 + k] * 729 + M2T.mt[t * 9 + k]; if (D[j] === D[s] - 1) { out.push(M2MOVES[k]); s = j; found = true; break; } }
      if (!found) return null;
    }
    return out;
  };
  S.M2MOVES = M2MOVES;
  // random 2x2 state at exact distance d (rejection sampling)
  S.random2 = function (d, rng) {
    rng = rng || Math.random; const D = build2();
    for (let tries = 0; tries < 2e6; tries++) {
      const s = Math.floor(rng() * N2); if (D[s] !== d) continue;
      const p = (s / 729) | 0, t = s % 729; const c = Cu.solvedCubie(); from7(p, c);
      let tt = t, sum = 0; for (let k = 5; k >= 0; k--) { c.co[k] = tt % 3; sum += c.co[k]; tt = (tt / 3) | 0; } c.co[7] = (3 - sum % 3) % 3;
      return c;
    }
    return null;
  };
  root.Solver = S;
  if (typeof module !== 'undefined') module.exports = S;
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' && typeof importScripts !== 'undefined' ? self : globalThis));
