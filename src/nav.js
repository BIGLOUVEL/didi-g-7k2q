const V = new URLSearchParams(location.search).get('v') === 'b' ? 'b' : 'a';
document.querySelectorAll('.slide[data-v]').forEach(s => { if (s.dataset.v !== V) s.remove(); });
const PART = new URLSearchParams(location.search).get('part');
if (PART) document.querySelectorAll('.slide[data-part]').forEach(s => { if (s.dataset.part.toLowerCase() !== PART) s.remove(); });
const slides = [...document.querySelectorAll('.slide')];
const qs = new URLSearchParams(location.search);
const printing = qs.has('print') || qs.has('notes');
if (printing) document.body.classList.add('printing');
if (qs.has('otera')) document.body.classList.add('otera');
if (qs.has('notes')) document.body.classList.add('with-notes');
slides.forEach((s, i) => {
  const part = slides.filter(x => x.dataset.part === s.dataset.part), k = part.indexOf(s) + 1;
  const n = s.querySelector('.foot .n'); if (n) n.textContent = String(i + 1);
  const pn = document.createElement('div'); pn.className = 'pn'; pn.textContent = s.dataset.notes || ''; s.appendChild(pn);
});
function count(slide) {
  slide.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, dec = +(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    const fmt = v => pre + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    if (printing) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 1500;
    const tick = t => { const k = Math.min(1, Math.max(0, (t - t0 - 300) / dur)); const e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(tick); };
    el.textContent = fmt(0); requestAnimationFrame(tick);
  });
}
let cur = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1)) || 1) - 1));
let first = true;
const notes = document.getElementById('notes');
function fit() {
  if (document.body.classList.contains('overview')) {
    const cols = innerWidth > 1100 ? 5 : 3, g = 18, pad = 24, k = (innerWidth - pad * 2 - g * (cols - 1)) / cols / 1920;
    slides.forEach((s, i) => { const x = pad + (i % cols) * (1920 * k + g), y = pad + Math.floor(i / cols) * (1080 * k + g); s.style.transform = `translate(${x}px, ${y}px) scale(${k})`; });
    document.getElementById('stage').style.height = (pad * 2 + Math.ceil(slides.length / cols) * (1080 * k + g)) + 'px';
    return;
  }
  document.getElementById('stage').style.height = '';
  const k = Math.min(innerWidth / 1920, innerHeight / 1080); slides.forEach(s => s.style.transform = `scale(${k}) translate(-50%, -50%)`);
}
function overview(on) {
  document.body.classList.toggle('overview', on); fit();
  if (on) dispatchEvent(new CustomEvent('overview')); else { slides.forEach(s => s.scrollTop = 0); window.scrollTo(0, 0); }
}
slides.forEach((s, i) => { const n = document.createElement('div'); n.className = 'ovn'; n.textContent = i + 1; s.appendChild(n); });
function show(i) {
  const next = Math.max(0, Math.min(slides.length - 1, i));
  if (next === cur && !first) return;
  slides.forEach((s, k) => s.classList.toggle('on', k === next));
  count(slides[next]);
  cur = next; first = false;
  document.getElementById('pos').textContent = `${cur + 1} / ${slides.length}`;
  document.getElementById('prog').style.width = `${(cur + 1) / slides.length * 100}%`;
  notes.textContent = slides[cur].dataset.notes || '';
  history.replaceState(null, '', location.search + '#' + (cur + 1));
  document.querySelectorAll('video').forEach(v => { if (slides[cur].contains(v)) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); });
  window.__slide = cur; dispatchEvent(new CustomEvent('slide', { detail: cur }));
}
if (printing) slides.forEach(s => { s.classList.add('on'); count(s); });
addEventListener('resize', fit);
addEventListener('keydown', e => {
  if (['ArrowRight','PageDown',' ','Enter'].includes(e.key)) { e.preventDefault(); show(cur + 1); }
  else if (['ArrowLeft','PageUp','Backspace'].includes(e.key)) { e.preventDefault(); show(cur - 1); }
  else if (e.key === 'Home') show(0); else if (e.key === 'End') show(slides.length - 1);
  else if (e.key === 'n' || e.key === 'N') notes.classList.toggle('on');
  else if (e.key === 'f' || e.key === 'F') fs();
  else if (e.key === 'o' || e.key === 'O' || (e.key === 'Escape' && document.body.classList.contains('overview'))) overview(!document.body.classList.contains('overview'));
});
function fs() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
document.getElementById('bn').onclick = () => notes.classList.toggle('on');
document.getElementById('bf').onclick = fs;
document.getElementById('bo2').onclick = () => overview(!document.body.classList.contains('overview'));
document.querySelectorAll('.ui a[download]').forEach(a => { if (V === 'b') a.href = a.getAttribute('href').replace('.pdf', '-b.pdf'); });
let tx = null;
addEventListener('touchstart', e => tx = e.touches[0].clientX, {passive: true});
addEventListener('touchend', e => { if (tx === null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 40) show(cur + (d < 0 ? 1 : -1)); tx = null; });
document.getElementById('stage').addEventListener('click', e => { if (document.body.classList.contains('overview')) { const s = e.target.closest('.slide'); if (s) { overview(false); show(slides.indexOf(s)); } return; } if (e.target.closest('.live, .vid, .stack, .steps')) return; show(cur + (e.clientX > innerWidth / 2 ? 1 : -1)); });
let mt; addEventListener('mousemove', () => { document.body.classList.add('moving'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('moving'), 2200); });
if (qs.has('otera')) { const bo = document.getElementById('bo'); bo.href = '?'; bo.textContent = 'Clean'; }
fit(); if (!printing) show(cur);
