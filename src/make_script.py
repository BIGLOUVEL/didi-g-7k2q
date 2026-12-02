# Builds the printable speaker script (HTML, printed to PDF with Chrome).
import base64, html, pathlib, re, sys
from script import SCRIPT, QA_OWNERS
SRC = pathlib.Path(__file__).parent
f = lambda w: base64.b64encode((SRC / "assets/fonts" / f"satoshi-{w}.woff2").read_bytes()).decode()
mmss = lambda t: f"{t // 60}:{t % 60:02d}"
slides = (SRC / "slides.html").read_text()
qa = dict(re.findall(r'<span class="k" style="font-size:25px;line-height:1.25">([^<]+)</span><p class="body" style="font-size:22px">([^<]+)</p>', slides))
order, tot = [], {}
for i, (sp, sec, _, _) in enumerate(SCRIPT, 1):
    if sp not in tot: order.append(sp); tot[sp] = [0, []]
    tot[sp][0] += sec; tot[sp][1].append(str(i))
total = sum(x[1] for x in SCRIPT)
rows = "".join(f"<tr><td><b>{sp}</b></td><td>slides {tot[sp][1][0]} to {tot[sp][1][-1]}</td><td>{mmss(tot[sp][0])}</td></tr>" for sp in order)
t, body = 0, ""
for i, (sp, sec, title, txt) in enumerate(SCRIPT, 1):
    body += f'<div class="sl"><div class="meta"><b>{i}. {html.escape(title)}</b><span>{sp}</span><span>{mmss(t)} to {mmss(t + sec)}</span></div><p>{html.escape(txt)}</p></div>'
    t += sec
qas = "".join(f'<div class="qa"><span>{who}</span><b>{html.escape(q)}</b><p>{qa[html.escape(q)] if html.escape(q) in qa else qa[q]}</p></div>' for q, who in QA_OWNERS)
out = f"""<!doctype html><html><head><meta charset="utf-8"><title>DiDi speaker script, Group G</title><style>
@font-face{{font-family:S;src:url(data:font/woff2;base64,{f(400)});font-weight:400}}@font-face{{font-family:S;src:url(data:font/woff2;base64,{f(500)});font-weight:500}}@font-face{{font-family:S;src:url(data:font/woff2;base64,{f(700)});font-weight:700}}
@page{{size:A4;margin:18mm 16mm}}body{{font-family:S,system-ui,sans-serif;color:#161616;font-size:11.5pt;line-height:1.5;margin:0}}
h1{{font-size:28pt;letter-spacing:-.03em;line-height:1.05;margin:0 0 6pt}}h2{{font-size:16pt;letter-spacing:-.02em;margin:22pt 0 8pt;padding-top:10pt;border-top:1px solid #ccc}}
.sub{{color:#6e6d69;margin-bottom:16pt}}table{{border-collapse:collapse;width:100%}}td{{padding:6pt 0;border-top:1px solid #e2e0da}}td:last-child{{text-align:right;font-variant-numeric:tabular-nums}}
.sl{{break-inside:avoid;padding:9pt 0;border-top:1px solid #e2e0da}}.meta{{display:flex;gap:12pt;align-items:baseline;font-size:9.5pt;color:#6e6d69}}.meta b{{color:#161616;font-size:11pt}}.meta span:last-child{{margin-left:auto;font-variant-numeric:tabular-nums}}.sl p{{margin:4pt 0 0}}
.qa{{break-inside:avoid;padding:8pt 0;border-top:1px solid #e2e0da}}.qa span{{float:right;color:#6e6d69;font-size:9.5pt}}.qa p{{margin:3pt 0 0;color:#45443f}}
</style></head><body>
<h1>DiDi speaker script, Group G</h1><div class="sub">The talk lasts about {mmss(total)}. The limit is 10 to 12 minutes.</div>
<table>{rows}<tr><td><b>Total</b></td><td></td><td><b>{mmss(total)}</b></td></tr></table>
<p>Learn the first and last sentence of your part by heart, and use the rest as a guide. Each speaker hands over to the next by name. The same text is in the deck's speaker notes (press N).</p>
<h2>Script, slide by slide</h2>{body}
<h2>Questions we expect in the debate, and who answers</h2>{qas}
</body></html>"""
pathlib.Path(sys.argv[1]).write_text(out); print(mmss(total), sum(len(x[3].split()) for x in SCRIPT), "words")
