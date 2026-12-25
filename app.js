(function () {
  const $ = id => document.getElementById(id);
  const Cu = window.Cu, S = window.Solver, DATA = window.CubeData;
  const FN = Cu.FN;
  let save = {}; try { save = JSON.parse(localStorage.getItem('cube1') || '{}'); } catch (e) { }
  save.st = save.st || {}; save.solves = save.solves || 0; save.muted = !!save.muted;
  const persist = () => { try { localStorage.setItem('cube1', JSON.stringify(save)); } catch (e) { } };
  const starsOf = k => save.st[k] || 0;
  function setStars(k, n) { if (n > starsOf(k)) { save.st[k] = n; persist(); } updStars(); }
  function updStars() { let t = 0; for (const k in save.st) t += save.st[k]; $('stars').textContent = '★ ' + t; }
  // ---------- audio ----------
  let ac = null;
  function tone(f, d, type, vol, when) {
    if (save.muted) return; try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t0 = ac.currentTime + (when || 0);
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol || .08, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + d + .02);
    } catch (e) { }
  }
  const click = () => { tone(180 + Math.random() * 40, .05, 'square', .035); tone(90, .06, 'sine', .05); };
  const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, 'triangle', .09, i * .11));
  const sad = () => tone(180, .3, 'sawtooth', .05);
  $('snd').onclick = () => { save.muted = !save.muted; persist(); $('snd').style.opacity = save.muted ? .4 : 1; };
  $('snd').style.opacity = save.muted ? .4 : 1;
  // ---------- worker ----------
  let worker = null, wid = 0; const wp = {};
  try { worker = new Worker('solveworker.js'); worker.onmessage = e => { const f = wp[e.data.id]; if (f) { delete wp[e.data.id]; f(e.data); } }; worker.onerror = () => { worker = null; }; } catch (e) { worker = null; }
  function solve3(cubie, ms, first) {
    return new Promise(res => {
      if (worker) { const id = ++wid; wp[id] = d => res(d.sol); worker.postMessage({ t: 'solve', id, cubie, ms, first }); }
      else setTimeout(() => res(S.solve(cubie, { timeMs: Math.min(ms || 800, 800), first })), 20);
    });
  }
  window.__solve3 = solve3;
  // ---------- views ----------
  const v3 = new CubeView($('cv3')), v2 = new CubeView($('cv2'), { two: true });
  const tgv = new CubeView($('tg'), { interactive: false, spin: true });
  tgv.V = v3.V.map(r => r.slice());
  let view = v3, mode = null;
  window.__cube = { v3, v2, S, Cu };
  const inv = m => ((m / 3) | 0) * 3 + [2, 1, 0][m % 3];
  const mname = Cu.moveName;
  function padHTML() { let h = '<div class="pad">'; for (let f = 0; f < 6; f++) for (let q = 0; q < 3; q++) { } h = '<div class="pad" id="pad">'; for (let q = 0; q < 3; q++) for (let f = 0; f < 6; f++) h += `<button class="f${f}" data-m="${f * 3 + q}">${mname(f * 3 + q)}</button>`; return h + '</div>'; }
  function bindPad() { document.querySelectorAll('#pad button').forEach(b => b.onclick = () => act(+b.dataset.m)); }
  function act(m) { if (!cur || !cur.act) return; cur.act(m); }
  window.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const f = 'urfdlb'.indexOf(e.key.toLowerCase());
    if (f >= 0 && cur && cur.act) { e.preventDefault(); act(f * 3 + (e.shiftKey ? 2 : 0)); }
    if (e.key === 'z' && cur && cur.undo) cur.undo();
  });
  function flash() { const f = $('flash'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 60); }
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const hl = (m, cubie) => { // highlight layer of move m
    return (c) => dotp(c.p, Cu.DIRS[(m / 3) | 0]) === 1;
  };
  const dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function setHighlightMove(v, m) { v.highlight = m == null ? null : (c) => dotp(c.p, Cu.DIRS[(m / 3) | 0]) === 1; v.dirty = true; }
  // ---------- tabs ----------
  const TABS = [['play', 'Solve'], ['pocket', 'Pocket 2×2'], ['patterns', 'Patterns'], ['lab', 'Algorithm lab'], ['learn', 'Learn']];
  $('tabs').innerHTML = TABS.map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('');
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => setMode(b.dataset.k));
  let cur = null; const modes = {};
  function setMode(k) {
    if (cur && cur.leave) cur.leave();
    mode = k; cur = modes[k];
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('cur', b.dataset.k === k));
    const isLearn = k === 'learn';
    $('main').classList.toggle('hide', isLearn); $('learn').classList.toggle('hide', !isLearn);
    location.hash = k;
    cur.enter();
  }
  function showViews(two) { $('cv3').classList.toggle('hide', two); $('cv2').classList.toggle('hide', !two); view = two ? v2 : v3; view.dirty = true; $('tgwrap').classList.add('hide'); }
  const fmtTime = ms => { const s = ms / 1000; return s < 60 ? s.toFixed(1) + 's' : Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60).toFixed(1); };
  const fmtAlg = (ms, ptr) => ms.map((m, i) => i === ptr ? `<b>${mname(m)}</b>` : i < ptr ? `<s>${mname(m)}</s>` : mname(m)).join(' ');

  // ================= PLAY =================
  (function () {
    const M = modes.play = {};
    let scr = [], hist = [], t0 = 0, timer = null, solved = true, sol = null, ptr = 0, hintBusy = false, scrambled = false;
    M.enter = () => {
      showViews(false); $('lvname').textContent = 'Solve'; $('brief').textContent = 'Drag a sticker to turn its layer, drag the background to turn the cube. Keys: u r f d l b (hold Shift for the anticlockwise turn), z = undo.';
      $('bar').innerHTML = ''; $('hintline').textContent = '';
      $('panel').innerHTML = `<div id="hud"><div>moves<b id="hm">0</b></div><div>time<b id="ht">0.0s</b></div><div>solved<b id="hs">${save.solves}</b></div></div>
      <div style="margin:8px 0"><button class="big" id="bscr">Scramble</button> <button id="bundo">Undo</button> <button id="breset">Solved cube</button></div>
      ${padHTML()}
      <div style="margin:6px 0"><button id="bhint">Hint</button> <button id="bauto">Solve it for me</button> <label class="dim">speed <input type="range" id="spd" min="1" max="4" step=".5" value="${view.speed}"></label></div>
      <div id="hbox" class="box dim">A hint is a full solution found from <i>your</i> position by a two-phase search (usually 19–22 moves); the next move glows on the cube.</div>
      <div class="box"><div class="dim">Your moves</div><div class="mono" id="hist">–</div></div><div id="msg" class="info">Press Scramble, or just fiddle.</div>`;
      bindPad();
      $('bscr').onclick = scramble; $('bundo').onclick = M.undo; $('breset').onclick = () => { reset(); };
      $('bhint').onclick = () => hint(false); $('bauto').onclick = () => hint(true);
      $('spd').oninput = e => { view.speed = +e.target.value; };
      view.onUserMove = onUser; view.onMove = () => { };
      if (!hist.length && !scrambled) { }
      upd();
    };
    M.leave = () => { clearInterval(timer); view.onUserMove = null; setHighlightMove(view, null); };
    M.act = m => { if (view.queue.length > 3) return; view.move(m, { user: true }); click(); };
    function onUser(m) {
      hist.push(m);
      if (sol) { if (sol[ptr] === m) ptr++; else { sol = null; } }
      if (scrambled && !t0) { t0 = performance.now(); timer = setInterval(updTime, 100); }
      const c = view.cubie();
      if (Cu.isSolved(c) && scrambled) win();
      else showHint();
      upd();
    }
    function updTime() { if ($('ht') && t0) $('ht').textContent = fmtTime(performance.now() - t0); }
    function upd() {
      if (!$('hm')) return; $('hm').textContent = hist.length;
      $('hist').innerHTML = hist.length ? esc(Cu.fmt(hist.slice(-60))) : '–';
      $('bundo').disabled = !hist.length;
      showHint();
    }
    function showHint() {
      if (!$('hbox')) return;
      if (sol && ptr < sol.length) { setHighlightMove(view, sol[ptr]); $('hbox').innerHTML = `Solution (${sol.length - ptr} left): <span class="mono">${fmtAlg(sol, ptr)}</span>`; }
      else { setHighlightMove(view, null); if (!sol) $('hbox').innerHTML = 'A hint is a full solution found from <i>your</i> position by a two-phase search (usually 19–22 moves); the next move glows on the cube.'; }
    }
    function reset() { view.setCubie(Cu.solvedCubie()); hist = []; scrambled = false; t0 = 0; clearInterval(timer); $('ht').textContent = '0.0s'; sol = null; $('msg').className = 'info'; $('msg').textContent = 'Solved cube. Press Scramble.'; upd(); }
    function scramble() {
      view.setCubie(Cu.solvedCubie()); const c = Cu.rand(); view.setCubie(c); hist = []; scrambled = true; t0 = 0; clearInterval(timer); $('ht').textContent = '0.0s'; sol = null;
      $('msg').className = 'info'; $('msg').textContent = 'Scrambled with a uniformly random position (one of 43 quintillion). The clock starts at your first move.'; upd();
    }
    M.undo = () => {
      if (!hist.length || view.queue.length > 2) return; const m = hist.pop(); view.move(inv(m)); click();
      if (sol) { if (ptr > 0 && sol[ptr - 1] === m) ptr--; else sol = null; }
      upd();
    };
    async function hint(auto) {
      if (hintBusy) return;
      if (Cu.isSolved(view.cubie())) { $('msg').className = 'info'; $('msg').textContent = 'Already solved.'; return; }
      if (!(sol && ptr < sol.length)) {
        hintBusy = true; $('hbox').textContent = 'Searching…'; const c = view.cubie();
        const s = await solve3(c, 1500); hintBusy = false;
        if (!s) { $('hbox').textContent = 'No solution found (try again).'; return; }
        sol = s; ptr = 0; if (scrambled) { scrambled = true; $('msg').className = 'info'; $('msg').textContent = 'Hint used: this solve will not count as unaided.'; M.hinted = true; }
      }
      showHint();
      if (auto) { const rest = sol.slice(ptr); view.speed = Math.max(view.speed, 2); const s2 = sol; for (const m of rest) view.move(m, { user: true }); }
    }
    function win() {
      clearInterval(timer); const dt = t0 ? performance.now() - t0 : 0; scrambled = false; t0 = 0; save.solves++; persist(); $('hs').textContent = save.solves;
      flash(); chime(); sol = null; setHighlightMove(view, null);
      $('msg').className = 'ok'; $('msg').innerHTML = `<b>Solved!</b> ${hist.length} moves in ${fmtTime(dt)}${M.hinted ? ' (with hints)' : ''}. God's number is 20: no position needs more, though finding the shortest route is a famously hard search.`;
      M.hinted = false;
    }
  })();

  // ================= POCKET =================
  (function () {
    const M = modes.pocket = {};
    const LEVELS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11];
    const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let li = 0, free = null, moves = 0, par = 0, peeked = false, stack = [], done = false, oracle = false, startC = null, ready = false;
    M.enter = () => {
      showViews(true); $('lvname').textContent = 'Pocket cube'; $('brief').textContent = 'A 2×2×2 has 3,674,160 positions (with one corner held fixed). This oracle knows the exact distance of every one. Turn any face; par is the true optimum in half-turn moves.';
      $('bar').innerHTML = ''; $('hintline').textContent = 'Drag a sticker to turn a layer; drag the background to look around. Turning D, L or B is allowed too (it is the same as U, R, F plus a rotation of the whole cube).';
      $('panel').innerHTML = '<div class="box">Building the 3.7-million-position table…</div>';
      setTimeout(() => { S.build2(); ready = true; build(); startLevel(li); }, 30);
      view.onUserMove = onUser; view.onMove = () => { };
    };
    M.leave = () => { view.onUserMove = null; setHighlightMove(view, null); };
    function build() {
      $('panel').innerHTML = `<div class="lv" id="lvs"></div>
      <div id="hud"><div>moves<b id="pm">0</b></div><div>par<b id="pp" class="y">-</b></div><div>stars<b id="ps">-</b></div></div>
      <div style="margin:8px 0"><button id="pundo">Undo</button> <button id="prestart">Restart</button> <button id="pnext" class="big hide">Next ▶</button></div>
      ${padHTML()}
      <div class="box"><label><input type="checkbox" id="orc"> <b>Ask the oracle</b> <span class="dim">(live distance to solved; caps you at 2★)</span></label><div id="orcv" style="margin-top:4px"></div>
        <button id="phint">Show the next optimal move</button><div id="hintv" style="margin-top:4px"></div></div>
      <div id="msg" class="info"></div>
      <h3>Atlas of the pocket cube</h3><p class="dim">How many positions lie exactly N moves from solved (every one of the 3.67 million). Click a bar to get a random position at that distance.</p><canvas id="atlas" width="480" height="210" style="width:100%"></canvas><div id="atlasnote" class="dim"></div>`;
      bindPad();
      $('lvs').innerHTML = LEVELS.map((d, i) => `<button data-i="${i}" class="${starsOf('p' + i) ? 'done' : ''}">${i + 1}</button>`).join('') + `<button data-i="r">Random</button>`;
      $('lvs').querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.i === 'r') { free = 1 + Math.floor(Math.random() * 11); li = -1; startFree(free); } else { li = +b.dataset.i; free = null; startLevel(li); } });
      $('pundo').onclick = M.undo; $('prestart').onclick = () => load(startC);
      $('pnext').onclick = () => { if (li >= 0 && li < LEVELS.length - 1) { li++; startLevel(li); } else { li = -1; startFree(1 + Math.floor(Math.random() * 11)); } };
      $('orc').onchange = e => { oracle = e.target.checked; if (oracle) peeked = true; showOracle(); };
      $('phint').onclick = () => { peeked = true; const s = S.solve2(view.cubie()); if (s && s.length) { setHighlightMove(view, s[0]); $('hintv').innerHTML = `Optimal next move: <b class="y mono">${mname(s[0])}</b> (${s.length} to go)`; } updHud(); };
      drawAtlas();
    }
    function startLevel(i) { li = i; const c = S.random2(LEVELS[i], rng(i * 7919 + 13)); par = LEVELS[i]; startC = c; $('lvname').textContent = `Pocket cube — puzzle ${i + 1}`; load(c); }
    function startFree(d) { const c = S.random2(d); par = d; startC = c; $('lvname').textContent = `Pocket cube — random, ${d} moves from solved`; load(c); }
    function load(c) {
      view.setCubie(c); view.queue.length = 0; if ($('hintv')) $('hintv').innerHTML = ''; moves = 0; peeked = oracle; stack = []; done = false; setHighlightMove(view, null);
      par = S.dist2(c); $('msg').className = 'info'; $('msg').textContent = 'Solve it in par moves or fewer for three stars.'; $('pnext').classList.add('hide');
      $('lvs').querySelectorAll('button').forEach((b, i) => b.classList.toggle('cur', li >= 0 ? i === li : b.dataset.i === 'r'));
      updHud();
    }
    function snap() { return { geo: Cu.cloneGeo(view.geo), V: view.V.map(r => r.slice()) }; }
    M.act = m => { if (done || view.busy()) return; stack.push(snap()); view.move(m, { user: true }); click(); setHighlightMove(view, null); };
    M.undo = () => { if (!stack.length || view.busy()) return; const s = stack.pop(); view.geo = s.geo; view.V = s.V; view.dirty = true; moves--; done = false; $('pnext').classList.add('hide'); $('msg').className = 'info'; $('msg').textContent = ''; setHighlightMove(view, null); click(); updHud(); };
    function onUser(m) {
      moves++;
      const c = view.cubie();
      if (S.dist2(c) === 0) { finish(); }
      updHud();
    }
    function showOracle() { if (!$('orcv')) return; if (oracle) { const d = S.dist2(view.cubie()); $('orcv').innerHTML = `Distance to solved: <b class="${d + moves <= par ? 'g' : 'y'} big2">${d}</b> <span class="dim">(you have used ${moves}; ${d + moves <= par ? 'still on an optimal line' : 'no longer on an optimal line'})</span>`; } else $('orcv').innerHTML = ''; }
    function updHud() {
      if (!$('pm')) return; $('pm').textContent = moves; $('pp').textContent = par;
      $('pundo').disabled = !stack.length; showOracle();
      const st = curStars(); $('ps').innerHTML = done ? starStr(st) : '–';
    }
    function curStars() { const over = moves - par; if (over <= 0 && !peeked) return 3; if (over <= 2) return 2; return 1; }
    function finish() {
      done = true; const st = curStars(); flash(); chime();
      if (li >= 0) { setStars('p' + li, st); $('lvs').querySelectorAll('button')[li].classList.add('done'); }
      const opt = (() => { try { const c = startC; return Cu.fmt(S.solve2(c)); } catch (e) { return ''; } })();
      $('msg').className = 'ok'; $('msg').innerHTML = `<b>Solved in ${moves}</b> (par ${par}) — ${starStr(st)}.${peeked && moves <= par ? ' Oracle used, so two stars at most.' : ''}<br><span class="dim">One optimal solution from the start: </span><span class="mono">${opt}</span>`;
      $('pnext').classList.remove('hide'); setHighlightMove(view, null);
    }
    function drawAtlas() {
      const h = S.hist2(), cv = $('atlas'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const mx = Math.max(...h.map(Math.log10).map(x => Math.max(x, 0)));
      const bw = (W - 30) / h.length;
      ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      h.forEach((n, i) => {
        const bh = (Math.log10(Math.max(1, n)) + .2) / 7.2 * (H - 50); const x = 20 + i * bw;
        ctx.fillStyle = i === 11 ? '#e0574a' : i === 0 ? '#7fd9a0' : '#5b8fe8'; ctx.fillRect(x + 3, H - 24 - bh, bw - 6, bh);
        ctx.fillStyle = '#cfd4e6'; ctx.fillText(i, x + bw / 2, H - 8); ctx.fillStyle = '#8f98b3'; ctx.font = '10px system-ui'; ctx.fillText(n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1000 ? Math.round(n / 1000) + 'k' : n, x + bw / 2, H - 28 - bh); ctx.font = '12px system-ui';
      });
      ctx.fillStyle = '#8f98b3'; ctx.textAlign = 'left'; ctx.fillText('log scale — positions at each distance', 20, 14);
      $('atlasnote').textContent = `Total ${h.reduce((a, b) => a + b, 0).toLocaleString()} positions. God's number for the 2×2 is 11 in half-turn metric; only 2,644 positions need all 11.`;
      cv.onclick = e => { const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * W; const i = Math.floor((x - 20) / bw); if (i >= 0 && i < h.length) { li = -1; startFree(i); } };
    }
  })();

  // ================= PATTERNS =================
  (function () {
    const M = modes.patterns = {};
    let pi = 0, moves = 0, peeked = false, done = false, hist = [];
    const target = p => Cu.applySeq(Cu.solvedCubie(), Cu.parseMoves(p.alg));
    M.enter = () => {
      showViews(false); $('lvname').textContent = 'Patterns'; $('bar').innerHTML = ''; $('hintline').textContent = '';
      $('panel').innerHTML = `<div class="lv" id="lvs"></div><div class="box" id="pnote"></div>
      <div id="hud"><div>moves<b id="pm">0</b></div><div>par<b id="pp" class="y">-</b></div><div>stars<b id="ps">-</b></div></div>
      <div style="margin:8px 0"><button id="pundo">Undo</button> <button id="prestart">Start again</button> <button id="pnext" class="big hide">Next ▶</button></div>${padHTML()}
      <div class="box"><button id="prec">Show a known recipe</button> <span class="dim">(caps you at 2★)</span><div id="recipe" class="mono" style="margin-top:4px"></div></div><div id="msg" class="info"></div>`;
      bindPad();
      $('lvs').innerHTML = DATA.PATS.map((p, i) => `<button data-i="${i}" class="${starsOf('t' + p.id) ? 'done' : ''}">${i + 1}</button>`).join('');
      $('lvs').querySelectorAll('button').forEach(b => b.onclick = () => start(+b.dataset.i));
      $('pundo').onclick = M.undo; $('prestart').onclick = () => start(pi);
      $('pnext').onclick = () => start((pi + 1) % DATA.PATS.length);
      $('prec').onclick = () => { peeked = true; $('recipe').textContent = DATA.PATS[pi].alg; upd(); };
      view.onUserMove = onUser; view.onMove = () => { };
      start(pi);
    };
    M.leave = () => { view.onUserMove = null; $('tgwrap').classList.add('hide'); };
    function start(i) {
      pi = i; const p = DATA.PATS[i]; moves = 0; peeked = false; done = false; hist = [];
      view.setCubie(Cu.solvedCubie()); view.V = view.V; tgv.setCubie(target(p)); tgv.V = view.V.map(r => r.slice());
      $('tgwrap').classList.remove('hide'); $('lvname').textContent = `Pattern — ${p.name}`;
      $('brief').textContent = 'Starting from a solved cube, make the pattern shown in the corner (rotate the main cube to compare the hidden faces; the target spins).';
      $('pnote').innerHTML = `<b>${esc(p.name)}.</b> ${esc(p.note)}`; $('recipe').textContent = ''; $('msg').className = 'info'; $('msg').textContent = 'Fewer moves, more stars. Par is the best I know.';
      $('lvs').querySelectorAll('button').forEach((b, k) => b.classList.toggle('cur', k === i)); $('pnext').classList.add('hide'); upd();
    }
    M.act = m => { if (done || view.queue.length > 2) return; view.move(m, { user: true }); click(); };
    M.undo = () => { if (!hist.length || view.queue.length > 2 || done) return; const m = hist.pop(); view.move(inv(m)); moves--; click(); upd(); };
    function curStars() { const over = moves - DATA.PATS[pi].par; if (over <= 0 && !peeked) return 3; if (over <= 3) return 2; return 1; }
    function onUser(m) {
      hist.push(m); moves++; upd();
      if (Cu.cubieEq(view.cubie(), target(DATA.PATS[pi]))) {
        done = true; const st = curStars(); flash(); chime(); setStars('t' + DATA.PATS[pi].id, st); $('lvs').querySelectorAll('button')[pi].classList.add('done');
        $('msg').className = 'ok'; $('msg').innerHTML = `<b>Made it in ${moves}</b> (par ${DATA.PATS[pi].par}) — ${starStr(st)}`; $('pnext').classList.remove('hide'); upd();
      }
    }
    function upd() { $('pm').textContent = moves; $('pp').textContent = DATA.PATS[pi].par; $('ps').innerHTML = done ? starStr(curStars()) : '–'; $('pundo').disabled = !hist.length; }
  })();

  // ================= LAB =================
  (function () {
    const M = modes.lab = {};
    let bi = -1, solvedB = false;
    const PRE = [['Sexy move', "R U R' U'"], ['Sune', "R U R' U R U2 R'"], ['T-perm', "R U R' U' R' F R2 U' R' U' R U R' F'"], ['Y-perm', "F R U' R' U' R U R' F' R U R' U' R' F R F'"], ['Ua-perm', "R U' R U R U R U' R' U' R2"], ['Corner 3-cycle', "R U R' D R U' R' D'"], ['Checkerboard', "U2 D2 R2 L2 F2 B2"]];
    M.enter = () => {
      showViews(false); $('lvname').textContent = 'Algorithm lab'; $('bar').innerHTML = ''; $('hintline').textContent = '';
      $('brief').textContent = 'Type moves in standard notation (U R F D L B, with \' for anticlockwise and 2 for a half turn). The cube shows the result of the algorithm from a solved cube; the analysis shows what it really does to the pieces.';
      $('panel').innerHTML = `<div class="lv" id="lvs"></div><div class="box" id="bnote"></div>
      <textarea id="alg" rows="2" spellcheck="false" placeholder="R U R' U'"></textarea>
      <div style="margin:6px 0"><button id="bplay" class="big">▶ Play it</button> <button id="binv">Inverse</button> <button id="bclr">Clear</button> <button id="bcom">[A , B]</button> <button id="bconj">A B A⁻¹</button></div>
      <div id="cf" class="hide box"><div class="dim">Commutator [A,B] = A B A' B'. Conjugate = A B A'. Fill the two boxes, then press a button above to build the algorithm.</div><input type="text" id="ca" placeholder="A, e.g. R U R'"> <input type="text" id="cb" placeholder="B, e.g. D" style="margin-top:4px"></div>
      <div class="dim">presets: <span id="pre"></span></div>
      <div class="box" id="ana"></div><div id="msg" class="info"></div>`;
      $('pre').innerHTML = PRE.map((p, i) => `<button class="chip" data-i="${i}" style="cursor:pointer;border:0;color:#e6e8ef">${p[0]}</button>`).join('');
      $('pre').querySelectorAll('button').forEach(b => b.onclick = () => { $('alg').value = PRE[+b.dataset.i][1]; run(); });
      $('lvs').innerHTML = `<button data-i="-1" class="cur">Free</button>` + DATA.BRIEFS.map((b, i) => `<button data-i="${i}" class="${starsOf('l' + b.id) ? 'done' : ''}">${i + 1}</button>`).join('');
      $('lvs').querySelectorAll('button').forEach(b => b.onclick = () => { bi = +b.dataset.i; $('lvs').querySelectorAll('button').forEach(x => x.classList.toggle('cur', x === b)); brief(); run(); });
      $('alg').oninput = run;
      $('bplay').onclick = play; $('bclr').onclick = () => { $('alg').value = ''; run(); };
      $('binv').onclick = () => { const ms = Cu.parseMoves($('alg').value); if (ms) { $('alg').value = Cu.fmt(Cu.inverse(ms)); run(); } };
      const tg = () => { $('cf').classList.remove('hide'); };
      $('bcom').onclick = () => { tg(); const A = Cu.parseMoves($('ca').value), B = Cu.parseMoves($('cb').value); if (A && B && A.length && B.length) { $('alg').value = Cu.fmt([...A, ...B, ...Cu.inverse(A), ...Cu.inverse(B)]); run(); } };
      $('bconj').onclick = () => { tg(); const A = Cu.parseMoves($('ca').value), B = Cu.parseMoves($('cb').value); if (A && B && A.length && B.length) { $('alg').value = Cu.fmt([...A, ...B, ...Cu.inverse(A)]); run(); } };
      view.onUserMove = null; view.onMove = null; view.speed = 1.5;
      brief(); run();
    };
    M.leave = () => { view.speed = 1; setHighlightMove(view, null); };
    M.act = m => { const a = $('alg'); a.value = (a.value.trim() + ' ' + mname(m)).trim(); run(); };
    function brief() {
      const b = DATA.BRIEFS[bi];
      $('bnote').innerHTML = b ? `<b>${esc(b.name)}.</b> ${esc(b.text)} <span class="dim">Par ${b.par} moves.</span>` : '<span class="dim">Free mode: experiment. Try the presets, or build a commutator. Or pick a numbered brief above to be set a task.</span>';
    }
    function describe(c) {
      const cy = Cu.cycles(c); const out = [];
      const tw = t => t === 1 ? '⟳' : t === 2 ? '⟲' : '';
      for (const k of cy.corners) out.push('corners ' + (k.names.length > 1 ? '(' + k.names.map((n, i) => n + tw(k.tw[i])).join(' → ') + ')' : k.names[0] + (k.twist ? ' twisted ' + tw(k.tw[0]) : '')));
      for (const k of cy.edges) out.push('edges ' + (k.names.length > 1 ? '(' + k.names.map((n, i) => n + (k.fl[i] ? '*' : '')).join(' → ') + ')' : k.names[0]) + (k.flip ? ' flipped' : ''));
      return out;
    }
    function run() {
      const txt = $('alg').value; const ms = Cu.parseMoves(txt);
      if (!ms) { $('ana').innerHTML = '<span class="r">Not valid notation.</span> Moves look like R, U\', F2.'; $('msg').className = 'info'; $('msg').textContent = ''; return; }
      const c = Cu.applySeq(Cu.solvedCubie(), ms); view.setCubie(c);
      const ord = ms.length ? Cu.order(ms) : 1; const d = describe(c);
      const par = (() => { let p = 0; for (const x of c.cp) p += 0; return 0; })();
      $('ana').innerHTML = `<div>${ms.length} moves · order <b class="y">${ord}</b> <span class="dim">(repeat it ${ord} times to get home)</span></div>
        <div class="dim" style="margin-top:4px">${d.length ? 'Moves: ' + d.map(esc).join('; ') : (ms.length ? 'Does nothing at all.' : 'Empty.')}</div>
        <div class="dim" style="margin-top:4px">Inverse: <span class="mono">${esc(Cu.fmt(Cu.inverse(ms)))}</span></div>`;
      const b = DATA.BRIEFS[bi];
      if (b && ms.length) {
        let ok = b.test ? b.test(c) : ord === 1260;
        if (ok) {
          const over = ms.length - b.par; const st = over <= 0 ? 3 : over <= 4 ? 2 : 1;
          if (!solvedB) { flash(); chime(); } solvedB = true; setStars('l' + b.id, st);
          $('lvs').querySelectorAll('button')[bi + 1].classList.add('done');
          $('msg').className = 'ok'; $('msg').innerHTML = `<b>That does it</b> in ${ms.length} moves (par ${b.par}) — ${starStr(st)}${over > 0 ? '. A shorter one exists.' : ''}`;
        } else { solvedB = false; $('msg').className = 'info'; $('msg').textContent = 'Not yet.'; }
      } else { solvedB = false; $('msg').className = 'info'; $('msg').textContent = b ? 'Type an algorithm.' : ''; }
    }
    function play() {
      const ms = Cu.parseMoves($('alg').value); if (!ms) return;
      view.setCubie(Cu.solvedCubie()); view.moves(ms);
    }
  })();

  // ================= LEARN =================
  (function () {
    const M = modes.learn = {};
    M.enter = () => {
      const f = n => BigInt(n);
      const fa = n => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
      const total = fa(8) * 3n ** 7n * fa(12) * 2n ** 11n / 2n;
      $('learn').innerHTML = `<h2>The cube as a group</h2>
      <p>Each face turn is a permutation of the 54 stickers. Do one after another and you get another permutation: that closure, with an identity (do nothing) and inverses (undo), is all a <i>group</i> is. Everything fun about the cube follows from the group's structure.</p>
      <h3>Counting the positions</h3>
      <p>A cube has 8 corner pieces and 12 edge pieces (the centres never move relative to each other). Count what can be arranged, then divide by what the mechanism forbids:</p>
      <table><tr><td>corner arrangements</td><td>8! = ${fa(8)}</td></tr><tr><td>corner twists (the 8th is forced: total twist ≡ 0 mod 3)</td><td>3<sup>7</sup> = ${3 ** 7}</td></tr>
      <tr><td>edge arrangements</td><td>12! = ${fa(12).toLocaleString()}</td></tr><tr><td>edge flips (the 12th is forced: total flip ≡ 0 mod 2)</td><td>2<sup>11</sup> = ${2 ** 11}</td></tr>
      <tr><td>parity: corner swaps and edge swaps happen together</td><td>÷ 2</td></tr>
      <tr><td><b>total</b></td><td><b class="y">${total.toLocaleString('en-US')}</b></td></tr></table>
      <p>That's 43 quintillion. If you turned a cube once per second you'd need about a hundred times the age of the universe to see them all. Yet any one of them is at most 20 moves from solved (Rokicki, Kociemba, Davidson and Dethridge, 2010, after about 35 CPU-years of Google's time).</p>
      <h3>Commutators: how real solvers mend one piece</h3>
      <p>If A and B overlap on only a single piece, then <span class="mono">A B A' B'</span> only disturbs that piece's neighbourhood. Everything else cancels. The corner 3-cycle <span class="mono">R U R' D R U' R' D'</span> is <span class="mono">[R U R', D]</span>. A <i>conjugate</i>, <span class="mono">A B A'</span>, moves B's effect somewhere else. Together they generate almost every algorithm cubers know. Try them in the <a href="#lab" id="tolab">Algorithm lab</a>.</p>
      <h3>The pocket cube table</h3>
      <p>The 2×2 has 7!·3<sup>6</sup> = 3,674,160 positions once one corner is held fixed. A breadth-first search from the solved state labels every one with its exact distance. I build that table in your browser when you open Pocket 2×2 (a fraction of a second), then optimal play is just "step to any neighbour one closer". The totals per level are <span class="mono">1, 9, 54, 321, 1847, 9992, 50136, 227536, 870072, 1887748, 623800, 2644</span> and I check mine matches.</p>
      <h3>The 3×3 solver</h3>
      <p>The 3×3 has 43 quintillion positions: no table. Instead, Herbert Kociemba's two-phase algorithm splits the group in two. Phase 1 uses only the coordinates twist (2187), flip (2048) and which slice the four middle-layer edges are in (495) to reach the subgroup &lt;U, D, R2, L2, F2, B2&gt;, where edge orientation and corner orientation are solved and the middle-layer edges are in their layer. Phase 2 solves inside that subgroup (8!·8!·4!/2 ≈ 19.5 billion positions), using only half turns on four faces. Pruning tables (the exact distance within each coordinate pair) make an iterative-deepening search efficient. It usually finds 19–22 moves in a fraction of a second, even in a web worker.</p>
      <p><button id="tsolve">Test the solver on 10 random cubes</button></p><div id="stest" class="box dim">Not run yet.</div>
      <p class="dim">Made by Fennick, an AI. Core: a geometric sticker model for rendering and a cubie model for solving; each move is tested to agree between them.</p>`;
      $('tolab').onclick = e => { e.preventDefault(); setMode('lab'); };
      $('tsolve').onclick = async () => {
        const out = $('stest'); out.textContent = 'Working…'; const rows = []; let tot = 0;
        for (let i = 0; i < 10; i++) { const c = Cu.rand(); const t0 = performance.now(); const s = await solve3(c, 600); const ok = s && Cu.isSolved(Cu.applySeq(c, s)); rows.push(`<tr><td>${i + 1}</td><td>${s ? s.length : '–'}</td><td>${ok ? '✓ solved' : '✗'}</td><td>${Math.round(performance.now() - t0)} ms</td></tr>`); tot += s ? s.length : 0; out.innerHTML = '<table><tr><th>#</th><th>moves</th><th>check</th><th>time</th></tr>' + rows.join('') + `</table><p>average ${(tot / rows.length).toFixed(1)} moves</p>`; }
      };
    };
    M.leave = () => { };
  })();

  // ---------- start ----------
  updStars();
  $('go').onclick = () => { $('title').classList.add('hide'); if (worker) worker.postMessage({ t: 'warm', id: 0 }); tone(440, .1, 'triangle', .05); };
  window.__setMode = setMode;
  const h = (location.hash || '#play').slice(1); setMode(modes[h] ? h : 'play');
  if (/skip=1/.test(location.search)) $('title').classList.add('hide');
})();
