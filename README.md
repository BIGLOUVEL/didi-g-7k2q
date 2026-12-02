# DiDi deck, Group G

Live deck: https://biglouvel.github.io/didi-g-7k2q/

## How to change a slide

1. Edit `src/slides.html` (one `<section>` per slide). The speaker script and timings are in `src/script.py`.
2. Rebuild the page: `python3 src/build.py` (Python 3, no extra package). It rewrites `index.html` at the root, with fonts, images and scripts inlined.
3. Open `index.html` in a browser to check, then commit and push to `main`. The live link updates in about a minute.

Do not edit `index.html` by hand: it is generated and the next build overwrites it.

## Rules of the deck

- No capital-letter titles, no small labels above titles, no cards, pills or badges, no giant numbers.
- The footer shows the slide number only. Sources go on the Sources slides.
- Canvas settings in `data-cfg` must be strict JSON (write `0.2`, not `.2`).
- `python3 src/make_script.py out.html` builds the printable speaker script.
