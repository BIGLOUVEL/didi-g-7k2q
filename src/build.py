# Builds didi-deck/index.html: one self-contained file (fonts, textures and scripts inlined).
import base64, pathlib, re

SRC = pathlib.Path(__file__).parent
OUT = SRC.parent / "index.html"
A = SRC / "assets"

def uri(p, mime):
    return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()

FONTS = {w: uri(A / "fonts" / f"satoshi-{w}.woff2", "font/woff2") for w in (400, 500, 700, 900)}
TEX = {t: uri(A / "img" / f"{t}.jpg", "image/jpeg") for t in ("t1", "t2", "t3", "t4", "t6")}

css = (SRC / "base.css").read_text()
for w, u in FONTS.items():
    css = css.replace(f"url('fonts/satoshi-{w}.woff2')", f"url('{u}')")
# textures are referenced many times in CSS: expose each once as a variable
css = re.sub(r"url\(img/(t\d)\.jpg\)", lambda m: f"var(--{m.group(1)})", css)
tex_vars = ":root{" + "".join(f"--{t}:url({u});" for t, u in TEX.items()) + "}"
css = tex_vars + "\n" + css + """
:root { color-scheme: dark; }
.rows.src > div { padding: 11px 0; }
.src .k { font-size: 19px; letter-spacing: -.005em; line-height: 1.3; }
.src .small { font-size: 14px; margin-top: 3px; }
.lab span { display: block; }
/* course links: a small violet pill, then one plain sentence */
.course { font-size: 26px; line-height: 1.45; font-weight: 500; color: #cfcec9; }
.light .course { color: #45443f; }
.part .logo img { height: 30px; }
/* slide 2: China, flag red */
.flag { background: #de2910; border-radius: 14px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,.35); z-index: 2; }
.flag svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.cnbig { right: -40px; bottom: -110px; font: 700 620px/1 "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif; color: rgba(110,0,0,.24); letter-spacing: -.05em; z-index: 1; }
.kick { font-size: 20px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #ffde00; z-index: 3; }
.obs { width: 520px; z-index: 3; color: #fff; border-top: 2px solid rgba(255,222,0,.75); padding-top: 26px; }
.obs svg { width: 72px; height: 72px; fill: none; stroke: #ffde00; stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
.obs svg .fill { fill: #ffde00; stroke: none; }
.obs .on { font-size: 18px; font-weight: 700; color: #ffde00; margin-top: 18px; letter-spacing: .06em; }
.obs h3 { font-size: 42px; font-weight: 700; letter-spacing: -.025em; margin: 6px 0 12px; line-height: 1.02; }
.obs p:not(.on) { font-size: 24px; line-height: 1.4; color: rgba(255,255,255,.9); }
/* slide 6: one ride on a map */
.chip { display: inline-block; font-size: 13px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; padding: 5px 10px; border-radius: 999px; vertical-align: 2px; line-height: 1; }
.chip.s { border: 1.5px solid rgba(255,255,255,.75); color: #fff; }
.chip.m { border: 1.5px solid var(--sky); color: var(--sky); }
.chip.u { background: var(--orange); border: 1.5px solid var(--orange); color: #fff; }
.ann { z-index: 3; font-size: 22px; line-height: 1.35; color: #cfcec9; }
.ann b { display: block; color: #fff; font-size: 26px; font-weight: 700; letter-spacing: -.01em; margin-bottom: 4px; }
.ann .chip { display: table; margin-top: 10px; }
.on .route { animation: routeflow 30s linear infinite; }
@keyframes routeflow { to { stroke-dashoffset: -630; } }
/* slide 12 and 19: dashcam viewfinder */
.cam { z-index: 3; border-radius: 14px; overflow: hidden; background: #111; box-shadow: 0 24px 60px rgba(0,0,0,.35); }
.cam canvas { filter: saturate(.35) brightness(.5); }
.br { position: absolute; width: 60px; height: 60px; border: 3px solid rgba(255,255,255,.9); z-index: 4; }
.br.tl { left: 28px; top: 28px; border-right: 0; border-bottom: 0; }
.br.tr { right: 28px; top: 28px; border-left: 0; border-bottom: 0; }
.br.bl { left: 28px; bottom: 28px; border-right: 0; border-top: 0; }
.br.bri { right: 28px; bottom: 28px; border-left: 0; border-top: 0; }
.br.big { width: 110px; height: 110px; }
.br.big.tl { left: 40px; top: 40px; } .br.big.tr { right: 40px; top: 40px; } .br.big.bl { left: 40px; bottom: 40px; } .br.big.bri { right: 40px; bottom: 40px; }
.rec { position: absolute; left: 110px; top: 52px; display: flex; gap: 10px; align-items: center; font-size: 20px; font-weight: 700; letter-spacing: .12em; color: #fff; z-index: 5; }
.rec span { width: 14px; height: 14px; border-radius: 50%; background: #ff3b30; animation: blink 1.2s steps(2) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.camid { position: absolute; right: 110px; top: 55px; font-size: 15px; font-weight: 700; letter-spacing: .1em; color: rgba(255,255,255,.75); z-index: 5; }
.share { position: absolute; left: 80px; right: 80px; bottom: 70px; z-index: 5; }
.share p { font-size: 17px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: #fff; margin-bottom: 10px; }
.share div { height: 10px; border-radius: 5px; background: rgba(255,255,255,.25); }
.share span { display: block; height: 100%; border-radius: 5px; background: var(--orange); }
/* slide 13: methods staircase */
.mx-col { top: 290px; width: 444px; height: 690px; border-radius: 16px; z-index: 1; }
.mx-col.halftone { background: radial-gradient(circle, rgba(143,43,250,.26) 30%, transparent 34%) 0 0/10px 10px; }
.mx-col.grad { background: linear-gradient(rgba(243,242,239,.5), rgba(243,242,239,.5)), var(--t2) center/cover; }
.mx-head { top: 306px; font-size: 30px; font-weight: 700; letter-spacing: -.02em; color: var(--ink); z-index: 3; }
.mx-head span { display: block; font-size: 17px; font-weight: 500; letter-spacing: 0; color: var(--g2); }
.mx-name { left: 96px; font-size: 26px; z-index: 3; }
.mx-chip { z-index: 3; background: var(--ink); color: #fff; border-radius: 12px; padding: 10px 16px; font-size: 20px; line-height: 1.2; }
.mx-chip span { color: #ff9a3d; font-weight: 700; font-size: 16px; }
.mx-chip em { display: block; font-style: normal; font-size: 15px; color: rgba(255,255,255,.7); margin-top: 3px; }
/* slide 15: timeline */
.tl-axis { left: 96px; right: 96px; top: 600px; height: 2px; background: rgba(255,255,255,.35); z-index: 2; }
.tl-dot { top: 592px; width: 18px; height: 18px; margin-left: -9px; border-radius: 50%; background: #fff; z-index: 3; }
.tl-dot.big { top: 584px; width: 34px; height: 34px; margin-left: -17px; background: var(--orange); box-shadow: 0 0 0 10px rgba(255,122,0,.2); }
.tl-dot.next { background: var(--char); border: 3px solid var(--orange); }
.tl-y { top: 630px; transform: translateX(-50%); font-size: 30px; font-weight: 700; letter-spacing: -.03em; z-index: 3; }
.tl-ev { z-index: 3; font-size: 22px; line-height: 1.4; color: #cfcec9; }
.tl-ev b { color: #fff; }
/* anti-slop pass: no caps, no pills, no badges */
.tag { text-transform: none; letter-spacing: 0; }
.chip, .chip.s, .chip.m, .chip.u { display: inline; background: none; border: 0; padding: 0; border-radius: 0; text-transform: none; letter-spacing: 0; font-size: inherit; font-weight: 700; line-height: inherit; vertical-align: baseline; }
.chip.s { color: #fff; } .chip.m { color: var(--sky); } .chip.u { color: var(--orange); }
.ann .chip { display: block; margin-top: 6px; font-size: 19px; }
.share p { text-transform: none; letter-spacing: 0; font-size: 20px; }
.mx-chip { background: none; color: var(--ink); padding: 0; border-radius: 0; font-size: 22px; }
.mx-chip em { color: var(--g2); font-size: 17px; }
.foot .n { font-size: 18px; }
/* readability pass: small texts that carry information */
.crisp { display: block; margin-top: 8px; font-size: 22px; font-weight: 600; color: #b9a6ff; }
.lab.barlab { font-size: 24px; font-weight: 600; color: #45443f; }
.lab.big { font-size: 26px; font-weight: 600; color: #e9e8e4; }
.mx-head { top: 298px; }
.mx-head span { font-size: 20px; }
.mx-chip em { font-size: 20px; color: #45443f; }
.course .ck { display: inline-block; font-size: 13px; line-height: 1; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; color: #fff; background: var(--violet); border-radius: 999px; padding: 6px 11px; margin-right: 12px; vertical-align: 3px; }
"""

paper = (SRC / "paper.js").read_text()
paper = paper.replace(
    "im.src = `img/${OTERA ? { t1: 't4', t2: 't2', t3: 't6' }[k] : k}.jpg`;",
    "im.src = window.__TEX[OTERA ? { t1: 't4', t2: 't2', t3: 't6' }[k] : k];",
)
assert "window.__TEX" in paper
fx = (SRC / "fx.js").read_text()

nav = (SRC / "nav.js").read_text()
nav = nav.replace("history.replaceState(null, '', location.search + '#' + (cur + 1));",
                  "try { history.replaceState(null, '', '#' + (cur + 1)); } catch (e) {}")
nav = "\n".join(l for l in nav.splitlines() if "a[download]" not in l and "getElementById('bo')" not in l)

slides = (SRC / "slides.html").read_text()

# official DiDi logo (white), from didiglobal.com
slides = slides.replace("{{LOGO}}", uri(A / "img" / "didi-logo.svg", "image/svg+xml"))

# the five stars of the Chinese flag, true geometry: canton of 15 x 10 units
import math
def star(cx, cy, r, ang):
    pts = []
    for k in range(10):
        rr = r if k % 2 == 0 else r * 0.382
        a = ang + k * math.pi / 5
        pts.append(f"{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="#ffde00"/>'
U = 22
flag = [star(5 * U, 5 * U, 3 * U, -math.pi / 2)]
for x, y in [(10, 2), (12, 4), (12, 7), (10, 9)]:
    flag.append(star(x * U, y * U, U, math.atan2(5 - y, 5 - x)))
slides = slides.replace("{{FLAG}}", "".join(flag))
tex_js = "window.__TEX = {" + ",".join(f"{t}:'{u}'" for t, u in TEX.items()) + "};"

html = f"""<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<title>DiDi Big Data</title>
<meta name="description" content="DiDi: how big data runs a ride-hailing marketplace. NEOMA Global BBA, Group G.">
<style>
{css}
</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="torn" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="4" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="rough" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
</svg>
<div class="prog" id="prog"></div>
<div class="stage" id="stage">
{slides}
</div>
<div class="notes" id="notes"></div>
<div class="ui">
  <span id="pos"></span>
  <div class="g">
    <button id="bn" title="Speaker notes (N)">Notes</button>
    <button id="bf" title="Full screen (F)">Full screen</button>
    <button id="bo2" title="All slides (O)">Overview</button>
  </div>
</div>
<script>{tex_js}</script>
<script>
{nav}
</script>
<script type="module">
{fx}
</script>
<script type="module">
{paper}
</script>
"""
OUT.write_text(html)
print(OUT, round(len(html) / 1024), "KB")
