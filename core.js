// Cube core: geometric sticker model (truth for rendering) + cubie model (for solving), verified against each other.
(function (root) {
  const Cu = {};
  // faces: U R F D L B  (Kociemba order)
  const FN = 'URFDLB';
  const DIRS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  Cu.FN = FN; Cu.DIRS = DIRS;
  const dirIndex = v => { for (let i = 0; i < 6; i++) if (DIRS[i][0] === v[0] && DIRS[i][1] === v[1] && DIRS[i][2] === v[2]) return i; return -1; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // rotation of integer vector: turns = 1 (clockwise viewed from outside axis a), 2, 3 (anticlockwise)
  function rot(v, a, turns) {
    const c = cross(a, v), d = dot(a, v);
    if (turns === 1) return [-c[0] + a[0] * d, -c[1] + a[1] * d, -c[2] + a[2] * d];
    if (turns === 3) return [c[0] + a[0] * d, c[1] + a[1] * d, c[2] + a[2] * d];
    return [2 * a[0] * d - v[0], 2 * a[1] * d - v[1], 2 * a[2] * d - v[2]];
  }
  Cu.rot = rot;
  // ----- geometric model -----
  // cubie: {p:[x,y,z], o:[3 columns? we store images of local axes]: o[i] = world direction of local axis i (i: 0..5 dirs)}
  // Simplest: each cubie holds `st` = array of {n:[world normal], c:colour}; moves rotate p and every n.
  Cu.geoSolved = function () {
    const cs = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      if (!x && !y && !z) continue;
      const st = [];
      for (let i = 0; i < 6; i++) { const d = DIRS[i]; if (dot(d, [x, y, z]) === 1) st.push({ n: d.slice(), c: i }); }
      cs.push({ p: [x, y, z], st, home: [x, y, z] });
    }
    return cs;
  };
  Cu.cloneGeo = g => g.map(c => ({ p: c.p.slice(), st: c.st.map(s => ({ n: s.n.slice(), c: s.c })), home: c.home }));
  // move m = face*3 + (turns-1)
  Cu.moveName = m => FN[(m / 3) | 0] + ['', '2', "'"][m % 3];
  Cu.parseMoves = function (s) {
    const out = []; const re = /([URFDLB])(2|'|’|2'|′)?/g; let m;
    const clean = s.replace(/[\[\]\(\)\s,]+/g, ' ');
    const toks = clean.trim().split(/\s+/).filter(Boolean);
    for (const t of toks) {
      const mm = /^([URFDLB])(2'?|'|’|′|3)?$/.exec(t);
      if (!mm) return null;
      const f = FN.indexOf(mm[1]); const q = mm[2] || '';
      out.push(f * 3 + (q === '2' || q === "2'" ? 1 : q === '' ? 0 : 2));
    }
    return out;
  };
  Cu.fmt = ms => ms.map(Cu.moveName).join(' ');
  Cu.layerOf = (g, face) => g.filter(c => dot(c.p, DIRS[face]) === 1);
  Cu.geoMove = function (g, m) {
    const f = (m / 3) | 0, t = (m % 3) + 1, a = DIRS[f];
    for (const c of g) if (dot(c.p, a) === 1) { c.p = rot(c.p, a, t); for (const s of c.st) s.n = rot(s.n, a, t); }
  };
  Cu.geoSeq = (g, ms) => { for (const m of ms) Cu.geoMove(g, m); return g; };
  Cu.inverse = ms => ms.slice().reverse().map(m => ((m / 3) | 0) * 3 + [2, 1, 0][m % 3]);
  // facelet colours 54 in Kociemba order U1-9,R1-9,F1-9,D1-9,L1-9,B1-9
  const FACELET = [];
  (function () {
    // for each face, 9 positions row-major as seen from outside
    const spec = [
      [[0, 1, 0], [1, 0, 0], [0, 0, 1]],   // U: right=+x, down=+z
      [[0, 1, 0], [0, 0, -1], [0, -1, 0]], // R: right=-z, down=-y
      [[0, 1, 0], [1, 0, 0], [0, -1, 0]],  // F: right=+x, down=-y
      [[0, -1, 0], [1, 0, 0], [0, 0, -1]], // D: right=+x, down=-z
      [[-1, 0, 0], [0, 0, 1], [0, -1, 0]], // L: right=+z, down=-y
      [[0, 0, -1], [-1, 0, 0], [0, -1, 0]] // B: right=-x, down=-y
    ];
    const R = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
    const right = [[1, 0, 0], [0, 0, -1], [1, 0, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
    const down = [[0, 0, 1], [0, -1, 0], [0, -1, 0], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
    for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const p = [0, 0, 0];
      for (let k = 0; k < 3; k++) p[k] = R[f][k] + (c - 1) * right[f][k] + (r - 1) * down[f][k];
      FACELET.push({ p, n: R[f] });
    }
  })();
  Cu.FACELET = FACELET;
  Cu.geoFacelets = function (g) {
    const out = [];
    for (const fl of FACELET) {
      const c = g.find(c => c.p[0] === fl.p[0] && c.p[1] === fl.p[1] && c.p[2] === fl.p[2]);
      const s = c.st.find(s => s.n[0] === fl.n[0] && s.n[1] === fl.n[1] && s.n[2] === fl.n[2]);
      out.push(s.c);
    }
    return out;
  };
  // ----- cubie model -----
  const [U, R, F, D, L, B] = [0, 1, 2, 3, 4, 5];
  // corners URF UFL ULB UBR DFR DLF DBL DRB ; edges UR UF UL UB DR DF DL DB FR FL BL BR
  const CORN = [[U, R, F], [U, F, L], [U, L, B], [U, B, R], [D, F, R], [D, L, F], [D, B, L], [D, R, B]];
  const EDGE = [[U, R], [U, F], [U, L], [U, B], [D, R], [D, F], [D, L], [D, B], [F, R], [F, L], [B, L], [B, R]];
  Cu.CORN = CORN; Cu.EDGE = EDGE;
  const slotPos = (faces) => { const p = [0, 0, 0]; for (const f of faces) for (let k = 0; k < 3; k++) p[k] += DIRS[f][k]; return p; };
  // read cubie state from geometric model
  Cu.readCubie = function (g) {
    const cp = [], co = [], ep = [], eo = [];
    const at = p => g.find(c => c.p[0] === p[0] && c.p[1] === p[1] && c.p[2] === p[2]);
    for (let i = 0; i < 8; i++) {
      const c = at(slotPos(CORN[i]));
      const cols = CORN[i].map(f => { const s = c.st.find(s => dirIndex(s.n) === f); return s.c; });
      // identify cubie by colour set
      let id = -1, o = -1;
      for (let j = 0; j < 8; j++) { const ref = CORN[j]; if (cols.slice().sort().join() === ref.slice().sort().join()) id = j; }
      for (let k = 0; k < 3; k++) if (cols[k] === U || cols[k] === D) o = k;
      cp.push(id); co.push(o);
    }
    for (let i = 0; i < 12; i++) {
      const c = at(slotPos(EDGE[i]));
      const cols = EDGE[i].map(f => { const s = c.st.find(s => dirIndex(s.n) === f); return s.c; });
      let id = -1;
      for (let j = 0; j < 12; j++) { const ref = EDGE[j]; if (cols.slice().sort().join() === ref.slice().sort().join()) id = j; }
      const ref = EDGE[id];
      // orientation: 0 if cubie's reference first colour sits on slot's first facelet
      ep.push(id); eo.push(cols[0] === ref[0] ? 0 : 1);
    }
    return { cp, co, ep, eo };
  };
  // cubie-level move tables (Kociemba)
  const cornerNames = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
  const edgeNames = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
  const ci = n => cornerNames.indexOf(n), ei = n => edgeNames.indexOf(n);
  const mv = (cpn, con, epn, eon) => ({ cp: cpn.map(ci), co: con, ep: epn.map(ei), eo: eon });
  const z8 = [0, 0, 0, 0, 0, 0, 0, 0], z12 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const BASE = [];
  BASE[U] = mv(['UBR', 'URF', 'UFL', 'ULB', 'DFR', 'DLF', 'DBL', 'DRB'], z8, ['UB', 'UR', 'UF', 'UL', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'], z12);
  BASE[R] = mv(['DFR', 'UFL', 'ULB', 'URF', 'DRB', 'DLF', 'DBL', 'UBR'], [2, 0, 0, 1, 1, 0, 0, 2], ['FR', 'UF', 'UL', 'UB', 'BR', 'DF', 'DL', 'DB', 'DR', 'FL', 'BL', 'UR'], z12);
  BASE[F] = mv(['UFL', 'DLF', 'ULB', 'UBR', 'URF', 'DFR', 'DBL', 'DRB'], [1, 2, 0, 0, 2, 1, 0, 0], ['UR', 'FL', 'UL', 'UB', 'DR', 'FR', 'DL', 'DB', 'UF', 'DF', 'BL', 'BR'], [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0]);
  BASE[D] = mv(['URF', 'UFL', 'ULB', 'UBR', 'DLF', 'DBL', 'DRB', 'DFR'], z8, ['UR', 'UF', 'UL', 'UB', 'DF', 'DL', 'DB', 'DR', 'FR', 'FL', 'BL', 'BR'], z12);
  BASE[L] = mv(['URF', 'ULB', 'DBL', 'UBR', 'DFR', 'UFL', 'DLF', 'DRB'], [0, 1, 2, 0, 0, 2, 1, 0], ['UR', 'UF', 'BL', 'UB', 'DR', 'DF', 'FL', 'DB', 'FR', 'UL', 'DL', 'BR'], z12);
  BASE[B] = mv(['URF', 'UFL', 'UBR', 'DRB', 'DFR', 'DLF', 'ULB', 'DBL'], [0, 0, 1, 2, 0, 0, 2, 1], ['UR', 'UF', 'UL', 'BR', 'DR', 'DF', 'DL', 'BL', 'FR', 'FL', 'UB', 'DB'], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1]);
  const SOLVED = () => ({ cp: [0, 1, 2, 3, 4, 5, 6, 7], co: z8.slice(), ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: z12.slice() });
  Cu.solvedCubie = SOLVED;
  Cu.cloneCubie = a => ({ cp: a.cp.slice(), co: a.co.slice(), ep: a.ep.slice(), eo: a.eo.slice() });
  // product a*b : apply a then b  (b's slot i takes a's content from slot b.cp[i])
  function mul(a, b) {
    const r = { cp: [], co: [], ep: [], eo: [] };
    for (let i = 0; i < 8; i++) { r.cp[i] = a.cp[b.cp[i]]; r.co[i] = (a.co[b.cp[i]] + b.co[i]) % 3; }
    for (let i = 0; i < 12; i++) { r.ep[i] = a.ep[b.ep[i]]; r.eo[i] = (a.eo[b.ep[i]] + b.eo[i]) % 2; }
    return r;
  }
  Cu.mul = mul;
  const MV = [];
  for (let f = 0; f < 6; f++) { let p = BASE[f]; MV[f * 3] = p; p = mul(p, BASE[f]); MV[f * 3 + 1] = p; p = mul(p, BASE[f]); MV[f * 3 + 2] = p; }
  Cu.MV = MV;
  Cu.applyMove = (c, m) => mul(c, MV[m]);
  Cu.applySeq = (c, ms) => { for (const m of ms) c = mul(c, MV[m]); return c; };
  Cu.isSolved = c => { for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i]) return false; for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i]) return false; return true; };
  Cu.cubieEq = (a, b) => a.cp.join() === b.cp.join() && a.co.join() === b.co.join() && a.ep.join() === b.ep.join() && a.eo.join() === b.eo.join();
  // order of an algorithm
  Cu.order = function (ms) {
    const a = Cu.applySeq(SOLVED(), ms); let c = Cu.cloneCubie(a), n = 1;
    while (!Cu.isSolved(c) && n < 2000) { c = mul(c, a); n++; }
    return n;
  };
  // cycle structure of a cubie state: list of corner/edge cycles with orientation sums
  Cu.cycles = function (c) {
    const out = { corners: [], edges: [] };
    const seen = new Array(8).fill(false);
    // slot i holds cubie cp[i]; cycle: follow slot -> where cubie in slot goes... use mapping cubie cp[i] -> slot i
    for (let s = 0; s < 8; s++) {
      if (seen[s]) continue;
      const cyc = []; let x = s, tw = 0;
      while (!seen[x]) { seen[x] = true; cyc.push(x); tw += c.co[x]; x = c.cp[x]; }
      if (cyc.length > 1 || tw % 3 || cyc.some(i => c.co[i])) out.corners.push({ names: cyc.map(i => cornerNames[i]), twist: tw % 3, tw: cyc.map(i => c.co[i]) });
    }
    const s2 = new Array(12).fill(false);
    for (let s = 0; s < 12; s++) {
      if (s2[s]) continue;
      const cyc = []; let x = s, fl = 0;
      while (!s2[x]) { s2[x] = true; cyc.push(x); fl += c.eo[x]; x = c.ep[x]; }
      if (cyc.length > 1 || fl % 2 || cyc.some(i => c.eo[i])) out.edges.push({ names: cyc.map(i => edgeNames[i]), flip: fl % 2, fl: cyc.map(i => c.eo[i]) });
    }
    return out;
  };
  Cu.cornerNames = cornerNames; Cu.edgeNames = edgeNames;
  // random state
  Cu.rand = function (rng) {
    rng = rng || Math.random;
    const perm = (n) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const par = a => { let p = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) p ^= 1; return p; };
    const c = SOLVED(); c.cp = perm(8); c.ep = perm(12);
    if (par(c.cp) !== par(c.ep)) { [c.ep[0], c.ep[1]] = [c.ep[1], c.ep[0]]; }
    let s = 0; for (let i = 0; i < 7; i++) { c.co[i] = Math.floor(rng() * 3); s += c.co[i]; } c.co[7] = (3 - s % 3) % 3;
    s = 0; for (let i = 0; i < 11; i++) { c.eo[i] = Math.floor(rng() * 2); s += c.eo[i]; } c.eo[11] = s % 2;
    return c;
  };
  Cu.scrambleMoves = function (n, rng) {
    rng = rng || Math.random; const out = []; let last = -1, last2 = -1;
    while (out.length < n) {
      const f = Math.floor(rng() * 6);
      if (f === last) continue;
      if (last2 >= 0 && f === last2 && (last === ((f + 3) % 6))) continue;
      if (f === (last + 3) % 6 && last >= 0 && f < last) continue; // canonical order for opposite faces
      out.push(f * 3 + Math.floor(rng() * 3)); last2 = last; last = f;
    }
    return out;
  };
  // geometric model from cubie state (for display): build by applying search? use constructive approach:
  // place each cubie by cubie state directly.
  Cu.cubieToGeo = function (c) {
    const g = Cu.geoSolved();
    const at = p => g.find(x => x.home[0] === p[0] && x.home[1] === p[1] && x.home[2] === p[2]);
    const out = [];
    for (let i = 0; i < 8; i++) {
      const cub = at(slotPos(CORN[c.cp[i]])); // the cubie that belongs at home position of cubie c.cp[i]
      const slot = CORN[i]; const o = c.co[i];
      // cubie's ref faces CORN[id] = [U/D, a, b] clockwise; place so that ref[0] sits on slot[o], ref[1] on slot[(o+1)%3], ref[2] on slot[(o+2)%3]
      const id = c.cp[i]; const st = [];
      for (let k = 0; k < 3; k++) st.push({ n: DIRS[slot[(o + k) % 3]].slice(), c: CORN[id][k] });
      out.push({ p: slotPos(slot), st, home: cub.home });
    }
    for (let i = 0; i < 12; i++) {
      const id = c.ep[i]; const cub = at(slotPos(EDGE[id])); const slot = EDGE[i]; const o = c.eo[i];
      const st = [];
      for (let k = 0; k < 2; k++) st.push({ n: DIRS[slot[(o + k) % 2]].slice(), c: EDGE[id][k] });
      out.push({ p: slotPos(slot), st, home: cub.home });
    }
    for (let f = 0; f < 6; f++) out.push({ p: DIRS[f].slice(), st: [{ n: DIRS[f].slice(), c: f }], home: DIRS[f].slice() });
    return out;
  };
  root.Cu = Cu;
  if (typeof module !== 'undefined') module.exports = Cu;
})(typeof window !== 'undefined' ? window : globalThis);
