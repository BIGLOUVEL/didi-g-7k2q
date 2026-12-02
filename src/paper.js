// "One sheet, torn": every visual in the deck is the same grainy paper.
// A job is a sheet torn into pieces; colour means computed. Solid grain = proof,
// halftone dots = projection, blank outlined paper = hypothesis.
const printing = /[?&](print|notes)/.test(location.search);
const OTERA = /[?&]otera/.test(location.search);
const RES = printing ? 2 : Math.min(2, Math.max(1.25, devicePixelRatio || 1));
const PAPER = '#f4f3ef', LINE = '#cfccc4', CHAR = '#2b2b2a', INK = '#161616';
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(1 - k, 3);
const io = k => k <= 0 ? 0 : k >= 1 ? 1 : k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------- seeded noise ---------- */
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function noise1(seed) {
  const r = rng(seed), lat = Array.from({ length: 256 }, r);
  return x => { const i = Math.floor(x), f = x - i, a = lat[i & 255], b = lat[(i + 1) & 255], s = f * f * (3 - 2 * f); return a + (b - a) * s - .5; };
}
// a torn edge from a to b; endpoints pinned so neighbours share exact corners
function jag(ax, ay, bx, by, seed, amp = 4, step = 4) {
  const len = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.ceil(len / step));
  const nx = -(by - ay) / len, ny = (bx - ax) / len, nz = noise1(seed), r = rng(seed * 7 + 3), pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, pin = Math.min(1, t * len / 10, (1 - t) * len / 10);
    const o = amp * pin * (nz(t * len / 26) * 1.5 + nz(t * len / 7 + 50) * .6 + (r() - .5) * .55);
    pts.push([ax + (bx - ax) * t + nx * o, ay + (by - ay) * t + ny * o]);
  }
  return pts;
}

/* ---------- textures ---------- */
const TEX = {};
const texReady = Promise.all(['t1', 't2', 't3'].map(k => new Promise(res => {
  const im = new Image(); im.onload = () => {
    const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * im.height / im.width);
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    TEX[k] = { im, px: x.getImageData(0, 0, c.width, c.height), w: c.width, h: c.height }; res();
  }; im.onerror = res; im.src = `img/${OTERA ? { t1: 't4', t2: 't2', t3: 't6' }[k] : k}.jpg`;
})));
function texColor(k, u, v) {
  const t = TEX[k]; if (!t) return '#8f2bfa';
  const x = Math.floor(clamp(u, 0, .999) * t.w), y = Math.floor(clamp(v, 0, .999) * t.h), i = (y * t.w + x) * 4, d = t.px.data;
  return `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`;
}

/* ---------- grain ---------- */
const GRAIN = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); const r = rng(77);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = v; d.data[i + 1] = v; d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; })();
let GRAINPAT = null;
document.documentElement.style.setProperty('--grain', `url(${GRAIN.toDataURL()})`);
function grain(ctx, box, a = .5) { GRAINPAT = GRAINPAT || ctx.createPattern(GRAIN, 'repeat'); ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a; ctx.fillStyle = GRAINPAT; ctx.fillRect(box.x, box.y, box.w, box.h); ctx.restore(); }

/* ---------- drawing primitives ---------- */
function pathPts(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }
function fillMaterial(ctx, style, box, opt = {}) {
  const { x, y, w, h } = box, tex = opt.tex || 't3';
  if (style === 'grad') {
    const t = TEX[tex]; if (t) { const u = opt.u || [0, 0, 1, 1]; ctx.drawImage(t.im, u[0] * t.im.width, u[1] * t.im.height, (u[2] - u[0]) * t.im.width, (u[3] - u[1]) * t.im.height, x, y, w, h); grain(ctx, box, OTERA ? .6 : .22); }
  } else if (style === 'halftone' || style === 'halftone-grey') {
    ctx.fillStyle = opt.base || 'rgba(0,0,0,0)'; ctx.fillRect(x, y, w, h);
    const s = opt.cell || 9, u = opt.u || [0, 0, 1, 1];
    for (let yy = y + s / 2; yy < y + h; yy += s) for (let xx = x + s / 2; xx < x + w; xx += s) {
      const fu = lerp(u[0], u[2], (xx - x) / w), fv = lerp(u[1], u[3], (yy - y) / h);
      ctx.fillStyle = style === 'halftone' ? texColor(tex, fu, fv) : (opt.dot || '#8a8984');
      const m = OTERA ? .5 + .5 * (.5 + .5 * Math.sin(xx * .011 + yy * .007) * Math.cos(yy * .013 - xx * .004)) : 1;
      ctx.beginPath(); ctx.arc(xx, yy, s * .4 * m, 0, 7); ctx.fill();
    }
  } else if (style === 'paper') { ctx.fillStyle = PAPER; ctx.fillRect(x, y, w, h); }
  else { ctx.fillStyle = style; ctx.fillRect(x, y, w, h); }
}
// a white fibrous torn edge, plus a few loose fibres
function tornStroke(ctx, pts, color = 'rgba(255,255,255,.95)', w = 2.2) {
  ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w; pathPts(ctx, pts); ctx.stroke();
}
// thick rough white outline, like the cut-out shapes of the reference boards
function roughOutline(ctx, pts, w = 7, seed = 1, color = '#fff') {
  const r = rng(seed); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = color; ctx.lineWidth = w; pathPts(ctx, pts); ctx.stroke();
  ctx.lineWidth = 1.4; ctx.globalAlpha = .55;
  for (let k = 0; k < 3; k++) { ctx.beginPath(); pts.forEach((p, i) => { const o = (r() - .5) * w * 1.1; i ? ctx.lineTo(p[0] + o, p[1] + o) : ctx.moveTo(p[0] + o, p[1] + o); }); ctx.closePath(); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function shadowFill(ctx, pts, a = .32) { ctx.save(); ctx.shadowColor = `rgba(0,0,0,${a})`; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12; ctx.fillStyle = '#000'; pathPts(ctx, pts); ctx.fill(); ctx.restore(); }

/* ---------- a sheet torn into a grid of pieces ---------- */
function makeSheet(C, R, W, H, seed, amp = 3.6, outer = 5.5) {
  amp *= .38; outer = 0;
  const cw = W / C, ch = H / R, hE = [], vE = [];
  for (let r = 0; r <= R; r++) { hE[r] = []; for (let c = 0; c < C; c++) hE[r][c] = jag(c * cw, r * ch, (c + 1) * cw, r * ch, seed + r * 31 + c * 7 + 1, r === 0 || r === R ? outer : amp); }
  for (let c = 0; c <= C; c++) { vE[c] = []; for (let r = 0; r < R; r++) vE[c][r] = jag(c * cw, r * ch, c * cw, (r + 1) * ch, seed + c * 53 + r * 11 + 977, c === 0 || c === C ? outer : amp); }
  const pieces = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const poly = [...hE[r][c], ...vE[c + 1][r].slice(1), ...hE[r + 1][c].slice().reverse().slice(1), ...vE[c][r].slice().reverse().slice(1)];
    const cx = (c + .5) * cw, cy = (r + .5) * ch;
    pieces.push({ i: r * C + c, c, r, cw, ch, cx, cy, poly: poly.map(p => [p[0] - cx, p[1] - cy]), u: [c / C, r / R, (c + 1) / C, (r + 1) / R], lines: textLines(seed + r * C + c, cw, ch) });
  }
  return { C, R, W, H, cw, ch, pieces };
}
function textLines(seed, w, h) { const r = rng(seed * 13 + 5), out = []; for (let y = -h / 2 + 12; y < h / 2 - 8; y += 9) out.push([-w / 2 + 9, y, (w - 18) * (.45 + r() * .55)]); return out; }
// draw one piece at (x, y): paper with grey text lines, computed part in gradient from the left
function drawPiece(ctx, p, x, y, o = {}) {
  const rot = o.rot || 0, fill = o.fill ?? 1, alpha = o.alpha ?? 1;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(rot);
  if (o.shadow !== false) shadowFill(ctx, p.poly, o.shadowA ?? .28);
  ctx.save(); pathPts(ctx, p.poly); ctx.clip();
  ctx.fillStyle = o.paper || PAPER; ctx.fillRect(-p.cw, -p.ch, p.cw * 2, p.ch * 2);
  if (o.lines !== false) { ctx.fillStyle = LINE; p.lines.forEach(([lx, ly, lw]) => ctx.fillRect(lx, ly, lw, 2.4)); }
  if (fill > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(-p.cw / 2 - 8, -p.ch / 2 - 8, (p.cw + 16) * fill, p.ch + 16); ctx.clip();
    fillMaterial(ctx, o.material || 'grad', { x: -p.cw / 2 - 6, y: -p.ch / 2 - 6, w: p.cw + 12, h: p.ch + 12 }, { tex: o.tex || 't3', u: o.u || p.u, cell: o.cell });
    ctx.restore();
  }
  if (o.wash) { ctx.fillStyle = `rgba(60,60,58,${o.wash})`; ctx.fillRect(-p.cw, -p.ch, p.cw * 2, p.ch * 2); }
  ctx.restore();
  tornStroke(ctx, p.poly, o.edge || 'rgba(255,255,255,.55)', o.edge ? (o.edgeW || 2) : 1);
  if (o.dot) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(p.cw / 2 - 12, -p.ch / 2 + 12, 6, 0, 7); ctx.fill(); }
  ctx.restore();
}

/* ---------- a gaming GPU as a cut-out ---------- */
function gpuShape(w, h, seed) {
  const r = 18, pts = [], k = 9, add = (ax, ay, bx, by) => pts.push([bx, by]);
  pts.push([-w / 2 + r, -h / 2]);
  add(-w / 2 + r, -h / 2, w / 2 - r, -h / 2);
  for (let i = 1; i <= k; i++) { const a = -Math.PI / 2 + i / k * Math.PI / 2; pts.push([w / 2 - r + Math.cos(a) * r, -h / 2 + r + Math.sin(a) * r]); }
  add(w / 2, -h / 2 + r, w / 2, h / 2 - r);
  for (let i = 1; i <= k; i++) { const a = i / k * Math.PI / 2; pts.push([w / 2 - r + Math.cos(a) * r, h / 2 - r + Math.sin(a) * r]); }
  add(w / 2 - r, h / 2, -w / 2 + r, h / 2);
  for (let i = 1; i <= k; i++) { const a = Math.PI / 2 + i / k * Math.PI / 2; pts.push([-w / 2 + r + Math.cos(a) * r, h / 2 - r + Math.sin(a) * r]); }
  add(-w / 2, h / 2 - r, -w / 2, -h / 2 + r);
  for (let i = 1; i < k; i++) { const a = Math.PI + i / k * Math.PI / 2; pts.push([-w / 2 + r + Math.cos(a) * r, -h / 2 + r + Math.sin(a) * r]); }
  return pts;
}
function drawGPU(ctx, g, t) {
  const { x, y, w, h, lit, alive, seed } = g;
  ctx.save(); ctx.translate(x, y);
  // PCIe bracket on the left and gold contacts underneath, so it reads as a graphics card
  ctx.fillStyle = alive ? '#8d8c87' : '#5a5955'; ctx.fillRect(-w / 2 - w * .07, -h / 2 - h * .06, w * .045, h * 1.12);
  ctx.fillStyle = alive ? '#c9a24a' : '#7a6a45';
  for (let i = 0; i < 14; i++) ctx.fillRect(-w * .18 + i * w * .022, h / 2 - 2, w * .014, h * .09);
  shadowFill(ctx, g.shape, .35);
  ctx.save(); pathPts(ctx, g.shape); ctx.clip();
  ctx.fillStyle = alive ? '#1c1c1b' : '#242423'; ctx.fillRect(-w, -h, w * 2, h * 2); grain(ctx, { x: -w, y: -h, w: w * 2, h: h * 2 }, .15);
  if (lit > 0) { ctx.globalAlpha = lit; fillMaterial(ctx, 'grad', { x: -w / 2, y: -h / 2, w, h }, { tex: 't1', u: [(seed % 5) * .15, .2, (seed % 5) * .15 + .3, .6] }); ctx.globalAlpha = 1; }
  // two fans
  [-w * .24, w * .24].forEach((fx, n) => {
    const fr = h * .3; ctx.fillStyle = alive ? 'rgba(0,0,0,.42)' : 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(fx, 0, fr, 0, 7); ctx.fill();
    ctx.strokeStyle = alive ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const spin = alive ? g.spin + n * .4 : n * .4;
    for (let b = 0; b < 7; b++) { const a = spin + b / 7 * Math.PI * 2; ctx.beginPath(); ctx.arc(fx, 0, fr * .62, a, a + .55); ctx.stroke(); }
  });
  ctx.restore();
  ctx.lineJoin = 'round'; ctx.strokeStyle = alive ? 'rgba(255,255,255,.9)' : '#5c5b57'; ctx.lineWidth = 2.5; pathPts(ctx, g.shape); ctx.stroke();
  ctx.restore();
  // heartbeat: one soft ring every 2 s, only while alive
  if (alive && !printing && !g.noBeat) {
    const ph = ((t + seed * .37) % 2) / 2;
    ctx.fillStyle = ph < .15 ? '#7dffb0' : 'rgba(125,255,176,.35)'; ctx.beginPath(); ctx.arc(x + w / 2 - 14, y - h / 2 + 14, 4, 0, 7); ctx.fill();
  }
}

/* ---------- scene registry ---------- */
const SCENES = {};

// P1 hook / title: one gradient sheet, torn into 25, one piece goes grey and comes back
SCENES.sheet = (cv, cfg) => {
  const W = cfg.sw, H = cfg.sh, S = makeSheet(cfg.cols || 5, cfg.rows || 5, W, H, cfg.seed || 11, 3.4, 7);
  const ox = cfg.sx, oy = cfg.sy, hero = S.pieces[cfg.hero ?? 12], tex = cfg.tex || 't3';
  return t => {
    const ctx = cv.ctx;
    const open = io(clamp((t - .5) / 1.1)) * (cfg.gap ?? 10);
    const out = cfg.still ? 0 : clamp((t - 2.0) / .8), back = cfg.still ? 1 : clamp((t - 3.4) / .9), refill = cfg.still ? 1 : clamp((t - 4.3) / 1.1);
    [...S.pieces.filter(p => p !== hero), ...(hero ? [hero] : [])].forEach(p => {
      const sx = (p.c - (S.C - 1) / 2) * open, sy = (p.r - (S.R - 1) / 2) * open;
      if (p !== hero) { drawPiece(ctx, p, ox + p.cx + sx, oy + p.cy + sy, { fill: 1, tex, lines: false, shadowA: .07, edgeW: 3 }); return; }
      const dx = (io(out) - io(back)) * (cfg.dx ?? 0), dy = (io(out) - io(back)) * (cfg.dy ?? 260);
      const unplugged = out > 0 && refill < 1;
      drawPiece(ctx, p, ox + p.cx + sx + dx, oy + p.cy + sy + dy, { fill: unplugged ? Math.max(0, 1 - out * 1.2) * (1 - back) + refill : 1, tex, lines: true, rot: (io(out) - io(back)) * .05, shadowA: .3, edge: unplugged && back < 1 ? '#ff7a00' : undefined, edgeW: unplugged && back < 1 ? 4 : 3 });
    });
  };
};

// the mechanism: a blank sheet (the job) is torn; pieces ride to home GPUs, get computed, land in order in the finished sheet
SCENES.flow = (cv, cfg) => {
  const PW = cfg.pw || 280, S = makeSheet(5, 5, PW, PW, cfg.seed || 21, 3, 4.5);
  const Q = { x: cfg.qx, y: cfg.qy }, Rz = { x: cfg.rx, y: cfg.ry };
  const hosts = cfg.hosts.map((h, k) => ({ ...h, w: cfg.gw || 210, h: cfg.gh || 116, seed: 40 + k * 9, alive: true, lit: 0, spin: 0, busy: null, shape: gpuShape(cfg.gw || 210, cfg.gh || 116, 40 + k * 9) }));
  const checked = new Set([3, 13, 21]);
  let pcs, clock, unpluggedAt, onState = cfg.onState || (() => {});
  function reset() {
    clock = 0; unpluggedAt = null;
    pcs = S.pieces.map(p => ({ p, st: 'stack', x: Q.x - PW / 2 + p.cx, y: Q.y - PW / 2 + p.cy, fill: 0, k: 0, from: null, to: null, host: -1, dot: false }));
    hosts.forEach(h => { h.alive = true; h.lit = 0; h.busy = null; });
    onState('run');
  }
  reset();
  const TR = cfg.travel || .75, CP = cfg.compute || 1.4;
  function unplug() {
    if (unpluggedAt !== null) return; unpluggedAt = clock;
    const h = hosts[cfg.victim ?? hosts.length - 1]; h.alive = false;
    if (h.busy) { const q = h.busy; h.busy = null; q.st = 'wait'; q.k = 0; }
    onState('unplugged');
  }
  function step(dt) {
    clock += dt;
    if (cfg.autoUnplug && unpluggedAt === null && clock > cfg.autoUnplug) unplug();
    hosts.forEach((h, hi) => {
      h.lit = lerp(h.lit, h.busy && h.busy.st === 'run' ? 1 : 0, 1 - Math.exp(-dt * 6)); if (h.alive) h.spin += dt * (2 + h.lit * 6);
      if (!h.alive || h.busy) return;
      const q = pcs.filter(q => q.st === 'stack').pop(); if (!q) return;
      q.st = 'go'; q.k = 0; q.host = hi; q.from = [q.x, q.y]; q.to = [h.x, h.y - h.h / 2 - 54]; h.busy = q;
    });
    pcs.forEach(q => {
      if (q.st === 'go' || q.st === 'land' || q.st === 'back') {
        q.k += dt / (q.st === 'back' ? .9 : TR); const e = io(q.k);
        q.x = lerp(q.from[0], q.to[0], e); q.y = lerp(q.from[1], q.to[1], e) - Math.sin(e * Math.PI) * (q.st === 'back' ? 120 : 70);
        if (q.st === 'back') q.fill = lerp(q.fill0, 0, e);
        if (q.k >= 1) { q.st = q.st === 'go' ? 'run' : q.st === 'land' ? 'done' : 'stack'; q.k = 0; if (q.st === 'done' && checked.has(q.p.i)) q.dot = true; }
      } else if (q.st === 'run') {
        q.fill = Math.min(1, q.fill + dt / CP);
        if (q.fill >= 1) { const h = hosts[q.host]; h.busy = null; q.st = 'land'; q.k = 0; q.from = [q.x, q.y]; q.to = [Rz.x - PW / 2 + q.p.cx, Rz.y - PW / 2 + q.p.cy]; }
      } else if (q.st === 'wait') {
        q.k += dt; if (q.k > .6) { q.st = 'back'; q.k = 0; q.fill0 = q.fill; q.from = [q.x, q.y]; q.to = [Q.x - PW / 2 + q.p.cx, Q.y - PW / 2 + q.p.cy]; }
      }
    });
    if (pcs.every(q => q.st === 'done')) onState('done');
  }
  cv.api = { unplug, reset, get unplugged() { return unpluggedAt !== null; } };
  // guide lines: queue → each host → result
  const guides = ctx => {
    ctx.save(); ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.lineWidth = 2;
    if (cfg.guides !== false) hosts.forEach(h => {
      ctx.strokeStyle = h.alive ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.08)';
      ctx.beginPath(); ctx.moveTo(Q.x + PW / 2 + 16, Q.y); ctx.quadraticCurveTo((Q.x + h.x) / 2, h.y - h.h, h.x - h.w / 2 - 10, h.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(h.x + h.w / 2 + 10, h.y); ctx.quadraticCurveTo((Rz.x + h.x) / 2, h.y - h.h, Rz.x - PW / 2 - 16, Rz.y); ctx.stroke();
    });
    ctx.restore();
    // empty slots of the finished sheet
    ctx.save(); ctx.globalAlpha = .4; S.pieces.forEach(p => { ctx.save(); ctx.translate(Rz.x - PW / 2 + p.cx, Rz.y - PW / 2 + p.cy); ctx.setLineDash([3, 5]); tornStroke(ctx, p.poly, '#fff', 1.4); ctx.restore(); }); ctx.restore();
  };
  let last = 0, simT = 0;
  const draw = t => {
    let dt = Math.max(0, Math.min(.25, t - last)); last = t; while (dt > 1e-6) { const d = Math.min(1 / 60, dt); step(d); dt -= d; }
    const ctx = cv.ctx; guides(ctx);
    hosts.forEach(h => drawGPU(ctx, h, t));
    const order = { done: 0, stack: 1, wait: 3, run: 3, back: 4, go: 4, land: 4 };
    pcs.slice().sort((a, b) => order[a.st] - order[b.st]).forEach(q => {
      const dead = q.st === 'wait' || q.st === 'back';
      drawPiece(ctx, q.p, q.x, q.y, { fill: q.fill, tex: 't3', u: [q.p.u[0], q.p.u[1], q.p.u[2], q.p.u[3]], dot: q.dot, wash: dead ? .25 : 0, edge: dead ? '#ff7a00' : undefined, edgeW: dead ? 3 : 2, shadowA: q.st === 'done' || q.st === 'stack' ? .14 : .35 });
    });
  };
  draw.simulate = T => { reset(); for (let s = 0; s < T; s += 1 / 60) { if (cfg.printUnplug && s >= cfg.printUnplug && unpluggedAt === null) unplug(); step(1 / 60); } last = 0; };
  draw.reset = () => { reset(); last = 0; };
  return draw;
};

// 10,000 dots = Europe's usable gaming cards; a few light up
SCENES.dots = (cv, cfg) => {
  const C = cfg.cols || 125, R = cfg.rows || 80, s = cfg.step || 8.4, x0 = cfg.x || 0, y0 = cfg.y || 0;
  const lit = cfg.lit || [[70, 30], [82, 44], [64, 52], [91, 36]];
  const isLit = new Set(lit.map(([c, r]) => r * C + c));
  return t => {
    const ctx = cv.ctx, flood = cfg.flood ? io(clamp((t - .6) / 4)) : 0, show = io(clamp((t - .8) / 1.4));
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const u = c / C, v = r / R, i = r * C + c;
      if (cfg.skipBottom && r >= R - cfg.skipBottom) continue;
      const wave = .55 + .45 * Math.sin(u * 5.2 + v * 2.1 + (printing ? 0 : t * .25)) * Math.cos(v * 3.3 - u * 1.4);
      let rad = s * (OTERA ? Math.max(0, wave * wave * .62 - .04) : .16 + .26 * wave);
      const fl = cfg.flood && (u + (1 - v) * .35) < flood * 1.4;
      ctx.fillStyle = fl || cfg.tint ? texColor('t1', u, v) : cfg.light ? '#c9c7c0' : '#6a6a66';
      ctx.globalAlpha = cfg.tint && !fl ? .6 : 1;
      if (isLit.has(i)) { rad = s * .95 * (.3 + .7 * show); ctx.fillStyle = '#ff7a00'; }
      if (isLit.has(i)) ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(x0 + c * s + s / 2, y0 + r * s + s / 2, rad, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
};

// generic torn strips (bars): horizontal grow from left, vertical grow from bottom
function roundRect(w, h, r, dir) {
  r = Math.min(r, w / 2, h / 2); const pts = [], arc = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  const y0 = dir === 'v' ? -h : 0;
  arc(w - r, y0 + r, -Math.PI / 2); arc(w - r, y0 + h - r, 0); arc(r, y0 + h - r, Math.PI / 2); arc(r, y0 + r, Math.PI);
  return pts;
}
function stripShape(w, h, seed, dir, rag = 7) {
  return roundRect(w, h, 6, dir);
  if (dir === 'v') {
    const top = jag(0, -h, w, -h, seed, rag, 4), right = jag(w, -h, w, 0, seed + 3, 1.6, 6), left = jag(0, 0, 0, -h, seed + 5, 1.6, 6);
    return [...top, ...right.slice(1), [0, 0], ...left.slice(1)];
  }
  const right = jag(w, 0, w, h, seed, rag, 4), top = jag(0, 0, w, 0, seed + 3, 1.6, 6), bot = jag(w, h, 0, h, seed + 5, 1.6, 6);
  return [...top, ...right.slice(1), ...bot.slice(1)];
}
SCENES.strips = (cv, cfg) => {
  const items = cfg.items.map((it, k) => ({ ...it, seed: 300 + k * 17 }));
  return t => {
    const ctx = cv.ctx;
    items.forEach((it, k) => {
      const g = ease(clamp((t - .35 - k * (cfg.stagger ?? .08)) / 1.1));
      if (g <= 0) return;
      const v = it.dir === 'v', w = v ? it.w : Math.max(2, it.w * g), h = v ? Math.max(2, it.h * g) : it.h;
      const shape = stripShape(w, h, it.seed, it.dir, it.rag ?? (v ? 5 : 6));
      ctx.save(); ctx.translate(it.x, it.y);
      if (it.style !== 'outline' && !cfg.light) shadowFill(ctx, shape, .3);
      ctx.save(); pathPts(ctx, shape); ctx.clip();
      const box = v ? { x: -2, y: -it.h - 2, w: it.w + 4, h: it.h + 4 } : { x: -2, y: -2, w: it.w + 4, h: it.h + 4 };
      if (it.style === 'outline') { ctx.fillStyle = cfg.light ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.04)'; ctx.fillRect(box.x, box.y, box.w, box.h); }
      else fillMaterial(ctx, it.style, box, { tex: it.tex || 't3', u: it.u, cell: it.cell || 9, base: it.base, dot: it.dot });
      ctx.restore();
      if (it.style === 'outline') { ctx.setLineDash([5, 6]); tornStroke(ctx, shape, cfg.light ? 'rgba(22,22,22,.75)' : 'rgba(255,255,255,.7)', 2); ctx.setLineDash([]); }

      ctx.restore();
    });
  };
};

// one sheet torn into a row of pieces whose widths are the values (true proportion)
SCENES.row = (cv, cfg) => {
  const tot = cfg.items.reduce((a, b) => a + b.v, 0), W = cfg.w, H = cfg.h, gap = cfg.gap ?? 14, seed = cfg.seed || 70;
  let acc = 0; const cuts = [0];
  cfg.items.forEach(it => { acc += it.v; cuts.push(acc / tot * W); });
  const top = [], bot = [];
  for (let i = 0; i < cfg.items.length; i++) { top.push([[cuts[i], 0], [cuts[i + 1], 0]]); bot.push([[cuts[i + 1], H], [cuts[i], H]]); }
  const vert = cuts.map(x => [[x, 0], [x, H]]);
  return t => {
    const ctx = cv.ctx, open = io(clamp((t - .4) / 1)) * gap;
    cfg.items.forEach((it, i) => {
      const shape = [...top[i], ...vert[i + 1].slice(1), ...bot[i].slice(1), ...vert[i].slice().reverse().slice(1)];
      ctx.save(); ctx.translate(cfg.x + i * open, cfg.y);
      if (it.style !== 'outline') shadowFill(ctx, shape, cfg.light ? .12 : .3);
      ctx.save(); pathPts(ctx, shape); ctx.clip();
      if (it.style === 'outline') { ctx.fillStyle = cfg.light ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; ctx.fillRect(cuts[i] - 6, -6, cuts[i + 1] - cuts[i] + 12, H + 12); }
      else fillMaterial(ctx, it.style, { x: cuts[i] - 4, y: -4, w: cuts[i + 1] - cuts[i] + 8, h: H + 8 }, { tex: it.tex || 't3', u: it.u || [cuts[i] / W, 0, cuts[i + 1] / W, 1], cell: it.cell || 10, dot: it.dot });
      ctx.restore();
      if (it.style === 'outline') { ctx.setLineDash([5, 6]); tornStroke(ctx, shape, cfg.light ? 'rgba(22,22,22,.75)' : 'rgba(255,255,255,.7)', 2); ctx.setLineDash([]); }
      ctx.restore();
    });
  };
};

// a sheet of N pieces, each one a status: computed (proof) or blank (to do)
SCENES.status = (cv, cfg) => {
  const S = makeSheet(cfg.cols, cfg.rows, cfg.w, cfg.h, cfg.seed || 90, 4, 6);
  return t => {
    const ctx = cv.ctx, open = io(clamp((t - .3) / 1)) * (cfg.gap ?? 16);
    S.pieces.forEach((p, k) => {
      const f = cfg.fill[k], g = io(clamp((t - .9 - k * .12) / .9));
      const x = cfg.x + p.cx + (p.c - (S.C - 1) / 2) * open, y = cfg.y + p.cy + (p.r - (S.R - 1) / 2) * open;
      if (f) drawPiece(ctx, p, x, y, { fill: g, tex: 't3', lines: false, shadowA: .3 });
      else { drawPiece(ctx, p, x, y, { fill: 0, lines: false, paper: 'rgba(255,255,255,.05)', shadow: false, edge: 'rgba(255,255,255,.55)', edgeW: 1.6 }); }
    });
  };
};

// founders in organic cut-outs with the rough white outline
SCENES.faces = (cv, cfg) => {
  const ims = cfg.people.map(p => { const im = new Image(); im.src = p.src; return im; });
  const blob = (r, seed) => { const n = noise1(seed), pts = []; for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; const rr = r * (1 + n(Math.cos(a) * 1.6 + 9) * .07 + n(Math.sin(a) * 1.6 + 3) * .05); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return pts; };
  const shapes = cfg.people.map(() => blob(cfg.r, 500));
  return t => {
    const ctx = cv.ctx;
    cfg.people.forEach((p, k) => {
      const g = io(clamp((t - .3 - k * .12) / .9)), sh = shapes[k];
      ctx.save(); ctx.translate(p.x, p.y + (1 - g) * 30); ctx.globalAlpha = g;
      shadowFill(ctx, sh, .14);
      ctx.save(); pathPts(ctx, sh); ctx.clip();
      fillMaterial(ctx, 'grad', { x: -cfg.r * 1.3, y: -cfg.r * 1.3, w: cfg.r * 2.6, h: cfg.r * 2.6 }, { tex: 't1', u: [.1 + k * .1, .15, .5 + k * .1, .6] });
      const im = ims[k]; if (im.complete && im.naturalWidth) { const D = cfg.r * 2.55; ctx.filter = 'grayscale(1) contrast(1.08)'; ctx.drawImage(im, -D / 2, -D * .44, D, D); ctx.filter = 'none'; }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; pathPts(ctx, sh); ctx.stroke();
      ctx.restore();
    });
  };
};

// one big idle GPU (the gamer's card)
SCENES.gpu = (cv, cfg) => {
  const g = { x: cfg.x, y: cfg.y, w: cfg.w, h: cfg.h, seed: 7, alive: true, lit: OTERA ? .55 : .22, spin: 0, noBeat: true, shape: gpuShape(cfg.w, cfg.h, 7) };
  return t => { g.spin = printing ? 0 : t * .35; drawGPU(cv.ctx, g, t); };
};

/* ---------- canvases, loop, print ---------- */
const views = [];
function setup(cv) {
  const cfg = JSON.parse(cv.dataset.cfg || '{}'), W = cv.offsetWidth, H = cv.offsetHeight;
  cv.width = Math.round(W * RES); cv.height = Math.round(H * RES);
  cv.ctx = cv.getContext('2d');
  const draw = SCENES[cv.dataset.scene](cv, cfg);
  const v = { cv, W, H, draw, t0: performance.now(), cfg };
  views.push(v); return v;
}
function paint(v, t) { const x = v.cv.ctx; x.setTransform(RES, 0, 0, RES, 0, 0); x.clearRect(0, 0, v.W, v.H); v.draw(t); }

// torn-edge masks for screenshots and video windows
function tornMask(el, seed) {
  const W = el.offsetWidth, H = el.offsetHeight; if (!W || !H) return;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const m = 7, top = jag(m, m, W - m, m, seed, 3.5, 4), right = jag(W - m, m, W - m, H - m, seed + 1, 3.5, 4), bot = jag(W - m, H - m, m, H - m, seed + 2, 6, 4), left = jag(m, H - m, m, m, seed + 3, 3.5, 4);
  x.fillStyle = '#000'; pathPts(x, [...top, ...right.slice(1), ...bot.slice(1), ...left.slice(1)]); x.fill();
  const url = `url(${c.toDataURL()})`; el.style.webkitMaskImage = url; el.style.maskImage = url; el.style.webkitMaskSize = '100% 100%'; el.style.maskSize = '100% 100%';
}

async function boot() {
  await texReady; await document.fonts?.ready;
  
  document.querySelectorAll('canvas.paper').forEach(setup);
  if (printing) {
    views.forEach(v => { if (v.draw.simulate) v.draw.simulate(v.cfg.printT ?? 6); paint(v, v.cfg.printT ?? 9); });
    // faces need their images
    setTimeout(() => views.forEach(v => { if (v.cv.dataset.scene === 'faces') paint(v, 9); }), 600);
    document.body.dataset.paperReady = '1';
    return;
  }
  const AT = new URLSearchParams(location.search).get('at');
  if (AT !== null) { // frozen frame at a given time, for checking animations
    const s = document.querySelector('.slide.on');
    views.forEach(v => { if (s && s.contains(v.cv)) { if (v.draw.simulate) v.draw.simulate(+AT); paint(v, +AT); } });
    document.body.dataset.paperReady = '1'; return;
  }
  addEventListener('overview', () => views.forEach(v => { if (v.draw.simulate) v.draw.simulate(v.cfg.printT ?? 6); paint(v, v.cfg.printT ?? 9); }));
  const restart = () => { const s = document.querySelector('.slide.on'); views.forEach(v => { if (s && s.contains(v.cv)) { v.t0 = performance.now(); v.draw.reset?.(); } }); };
  addEventListener('slide', restart); restart();
  const loop = now => { const s = document.querySelector('.slide.on'); views.forEach(v => { if (s && s.contains(v.cv)) paint(v, (now - v.t0) / 1000); }); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
boot();
window.__paper = { views };
