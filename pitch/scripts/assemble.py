"""Assemble the deck's slides into one local HTML page (real fonts and assets) for a print/PDF render.

    python3 scripts/assemble.py && node scripts/render.cjs "$PWD/build/deck.html" "$PWD/the-usual-pitch-v6.pdf" "$PWD/build"

This is a local render for convenience. The deck itself lives on claude.ai (see README); its Export menu
gives the official PDF and PPTX.
"""
import json

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]           # pitch/
P = ROOT / 'deck/project'                             # the Slides deck's own files
A = ROOT / 'deck/assets'                              # logos and photos (uploaded to the deck as /_blob/…)
F = ROOT.parent / 'film/public/fonts'                 # the same brand fonts the film uses
OUT = ROOT / 'build/deck.html'
OUT.parent.mkdir(exist_ok=True)

blobs = {
    '6e7f5919f36ac085cedb671a9b09925a': 'logo-stacked-milk.svg',
    '5953abbb784e6e4f3960a1555fe634e8': 'logo-stacked-espresso.svg',
    '202a6960137af65d05b6d507d83f6e10': 'logo-oneline-milk.svg',
    'da9d24998d922e52c1d536b09a988236': 'logo-oneline-espresso.svg',
    'bccc4d27ee870769152f1ae992bc0cba': 'cover-makhani-dunk.jpg',
    '323a015e671b256275e1349eb31d2a2b': 'ghee-roast-roll.jpg',
    'a753fd6e6123604c0aaa453d79696e47': 'ghee-roast-bowl.jpg',
    '10b5d47fb2e976e99c4ff66143d0ec89': 'packaging.jpg',
}
fonts = [
    ('Bricolage Grotesque', 'Bricolage-500.ttf', 500, 'normal'),
    ('Bricolage Grotesque', 'Bricolage-700.ttf', 700, 'normal'),
    ('Bricolage Grotesque', 'Bricolage-800.ttf', 800, 'normal'),
    ('Instrument Serif', 'InstrumentSerif-Regular.ttf', 400, 'normal'),
    ('Instrument Serif', 'InstrumentSerif-Italic.ttf', 400, 'italic'),
    ('Inter', 'Inter-400.ttf', 400, 'normal'),
    ('Inter', 'Inter-500.ttf', 500, 'normal'),
    ('Inter', 'Inter-600.ttf', 600, 'normal'),
    ('Inter', 'Inter-700.ttf', 700, 'normal'),
]
faces = ''.join(
    f"@font-face{{font-family:'{fam}';src:url(file://{F}/{fn});font-weight:{w};font-style:{st}}}"
    for fam, fn, w, st in fonts
)
base = """
* { margin: 0 } body { font: 32px/1.2 sans-serif }
body > section { width: 1920px !important; height: 1080px !important; overflow: hidden !important;
  box-sizing: border-box !important; position: relative; isolation: isolate; break-after: page }
section[hidden], aside, noscript { display: none !important }
h1 { font-size: 96px; font-weight: 600 } h2 { font-size: 64px; font-weight: 600 } h3 { font-size: 44px; font-weight: 600 }
p, li, h1, h2, h3, td, th { overflow-wrap: break-word; text-wrap: pretty }
table { width: 100%; border-collapse: separate; border-spacing: 0; border: solid #0003; border-width: 2px 0 0 2px }
th, td { padding: .35em .6em; text-align: left; border: solid #0003; border-width: 0 2px 2px 0 }
.r { animation: none !important }
@page { size: 1920px 1080px; margin: 0 }
"""
deck = json.load(open(f'{P}/deck.json'))
css = open(f'{P}/deck.css').read()
slides = ''
for sid in deck['order']:
    html = open(f'{P}/slides/{sid}.html').read()
    for b, fn in blobs.items():
        html = html.replace(f'/_blob/{b}', f'file://{A}/{fn}')
    slides += html
open(OUT, 'w').write(
    f'<!doctype html><html><head><meta charset="utf-8"><style>{faces}{base}{css}</style></head><body>{slides}</body></html>'
)
print(len(deck['order']), 'slides ->', OUT)
