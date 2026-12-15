#!/usr/bin/env python3
"""Build the Projects page (map + list) and one full page per project.

Reads the project data from home/index.html (the const D=... object), adds the
side builds below, and writes:
  home/projects.html, home/p/<id>.html, home/_home/lib/* (map code)
and the same files into site/ with the security meta tags.
Run from the repo root:  python3 tools/build_projects.py
"""
import html, json, os, re, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME, SITE = os.path.join(ROOT, 'home'), os.path.join(ROOT, 'site')
E = lambda v: html.escape(str(v if v is not None else ''), quote=True)

src = open(os.path.join(HOME, 'index.html'), encoding='utf-8').read()
i = src.index('const D=') + 8
D = json.JSONDecoder().raw_decode(src[i:])[0]

# ---------- places (only where the project text names one) ----------
PL = {
 'sfo': ("San Francisco International Airport", 37.6213, -122.3790),
 'nyc': ("New York City", 40.7128, -74.0060),
 'chi': ("Chicago", 41.8781, -87.6298),
 'ord': ("O'Hare International Airport, Chicago", 41.9742, -87.9073),
 'sat': ("San Antonio, Texas", 29.4241, -98.4936),
 'aus': ("Austin, Texas", 30.2672, -97.7431),
 'naus': ("North Austin, Texas", 30.4000, -97.7200),
 'wlh': ("West Lake Hills, Austin", 30.2969, -97.8020),
 'mia': ("Miami, Florida", 25.7617, -80.1918),
 'lea': ("Leander, Texas", 30.5788, -97.8531),
 'rr': ("Round Rock, Texas", 30.5083, -97.6789),
 'dal': ("Dallas, Texas", 32.7767, -96.7970),
 'bry': ("Bryan, Texas", 30.6744, -96.3700),
 'wood': ("The Woodlands, Houston", 30.1658, -95.4613),
 'tamu': ("Texas A&M, College Station", 30.6187, -96.3365),
 'uh': ("University of Houston", 29.7199, -95.3422),
 'bur': ("Burlington, Massachusetts", 42.5048, -71.1956),
 'dan': ("Danvers, Massachusetts", 42.5751, -70.9300),
 'wfd': ("Westfield, Massachusetts", 42.1251, -72.7495),
 'den': ("Denton, Texas", 33.2148, -97.1331),
 'hur': ("Hurst, Texas", 32.8235, -97.1706),
 'lew': ("Lewisville, Texas", 33.0462, -96.9942),
 'mck': ("McKinney, Texas", 33.1972, -96.6398),
 'wfw': ("West Fort Worth, Texas", 32.7596, -97.4581),
 'apo': ("Orlando North (Apopka), Florida", 28.6934, -81.5322),
 'nap': ("Naples, Florida", 26.1420, -81.7948),
 'bos': ("Boston, Massachusetts", 42.3601, -71.0589),
 'hou': ("Houston, Texas", 29.7604, -95.3698),
 'cstx': ("College Station, Texas", 30.6280, -96.3344),
 'cf': ("Castiglion Fiorentino, Italy", 43.3436, 11.9216),
 'nye': ("Nyeri County, Kenya", -0.4201, 36.9476),
}
WHERE = {
 'joe-juice': ['sfo'], 'toast': ['nyc', 'chi'], 'sa-pickleball': ['sat'],
 'pickleball-courts': ['aus', 'sat', 'mia'], 'olympic-park': ['wlh'],
 'vet-ground-up': ['aus'], 'vet-addition': ['aus'], 'private-school': ['aus'],
 'jp-dental': ['lea'], 'hope': ['dal'], 'office-suites': ['rr'], 'fontaine': ['bry'],
 'home-addition': ['naus'], 'tea-house': ['wlh'], 'kitchen-reno': ['wood'], 'woodlands-flip': ['wood'],
 'early-castiglion': ['tamu'], 'early-la-posta': ['tamu'], 'early-nyeri': ['tamu'],  # his ask Dec 14: tag as College Station
 'picklr': ['bur', 'dan', 'wfd', 'aus', 'rr', 'sat', 'den', 'hur', 'lew', 'mck', 'wfw', 'apo', 'nap'],  # his word Dec 14: the Boston-area and Texas clubs; list from a Picklr locations directory
 'qr-city': ['chi'], 'field-set': ['chi'], 'grippy': ['chi'],  # his ask Dec 14: made in Chicago
 'glowbar': ['nyc', 'bos'], 'great-many': ['chi', 'nyc'], 'custom-millwork': ['aus'], 'early-apartments': ['cstx'], 'hydralamp': ['hou'],  # his words Dec 15
 'little-ord': ['ord'], 'apron-wall': ['chi'], 'studio2': ['chi'],
 'bloom': ['tamu'], 'smoke': ['uh'],
}
for p in D['arch']:
    if p['group'].startswith('Early') and p['id'] not in WHERE and p['id'] != 'early-apartments':
        WHERE[p['id']] = ['tamu']

# ---------- no awards (his ask): drop sentences that claim one ----------
AW = re.compile(r'\b(won|wins|best in show|best safety design|award)', re.I)
def no_awards(t):
    if not t: return t
    parts = re.split(r'(?<=[.!?])\s+', t)
    keep = [x for x in parts if not AW.search(x)]
    out = ' '.join(keep).strip()
    out = re.sub(r',\s*which won[^.]*\.', '.', out)
    return out or None

# ---------- the list ----------
B = [
 dict(id='little-ord', title='Little ORD', group='Side builds', chip='LIVE', img='_home/img/little-ord.jpg',
      short="An illustrated live model of O'Hare, with real flights moving on it.",
      desc="O'Hare as a little illustrated model, seen through a gap in the clouds. Planes come from volunteer flight-tracking networks, and the airfield is drawn from OpenStreetMap and public aerial imagery. Inspired by Tiny SFO. A personal project, not an official airport product.",
      facts=[('Data', 'Public flight tracking and OpenStreetMap'), ('Runs in', 'Any browser, phone or desktop')],
      href='https://huggingface.co/spaces/Alexkarshis/little-ord', embed='https://alexkarshis-little-ord.static.hf.space/'),
 dict(id='apron-wall', title='Apron Wall', group='Side builds', chip='3D PRINTED', img='_home/img/m/apron-wall-view.jpg',
      gal=['_home/img/m/apron-wall-view.jpg', '_home/img/m/apron-wall.jpg', '_home/img/m/apron-gse.jpg', '_home/img/m/apron-tile.jpg', '_home/img/m/apron-777.jpg', '_home/img/m/apron-bridges.jpg', '_home/img/m/apron-glazing.jpg'],
      short='A 1:200 airport apron for our studio wall, with magnetic planes, jet bridges and ground vehicles.',
      desc="A model I designed and 3D printed for the SCB aviation studio: aircraft stands at true 1:200 scale on a 5 ft wall, plus a third gate base built from a coworker's Rhino model. The floor prints in 12 numbered pieces that split along the stand lines, so the joints read as linework. Every plane, jet bridge and ground vehicle snaps onto hidden magnets, so the stands can be set up for different aircraft. Shown here with the vehicle set and print previews.",
      facts=[('Scale', '1:200'), ('Printed', '22 plates, about 328 printer hours, 3.6 kg of PLA'), ('Parts', 'Magnetic planes, jet bridges and 16 kinds of ground vehicles'), ('Built for', 'SCB Studio 2')]),
 dict(id='qr-city', title='QR City', group='Side builds', chip='LIVE', img='_home/img/m/qr-city.png',
      live='x/qr-city.html?embed=1&auto=1&link=https%3A%2F%2Fqrcity.netlify.app%2F',
      short='A QR code that rises into a 3D city, with a Chicago L train on a loop.',
      desc='A QR code that builds itself into a little city you can spin. Tap the city to flip it back into a code you can scan. Anyone can save their own or embed it.',
      facts=[('Try it', 'Scan the code or open the link')],
      href='https://qrcity.netlify.app/', embed='https://qrcity.netlify.app/'),
 dict(id='field-set', title='Field Set', group='Side builds', chip='IPAD APP', img='_home/img/m/field-set.jpg',
      gal=['_home/img/m/field-set.jpg', '_home/img/m/fs-plan.jpg', '_home/img/m/fs-sheet-3.jpg', '_home/img/m/fs-sheet-4.jpg'],
      short='An iPad app for marking up drawing sets on site visits.',
      desc='Built for my own site walks. Load a drawing set, mark it up on tag layers with a color each, drop numbered pins with notes and photos, then export a PDF by layer. Shown here with a sample set.',
      facts=[('Tools', 'Pen, marker, highlighter, tags, photos'), ('Search', 'Grid lines and words'), ('Status', 'App Store version in the works')]),
 dict(id='studio2', title='Studio 2 Aviation', group='Side builds', chip='BOARD GAME', img='_home/img/m/studio2.jpg', gal=['_home/img/m/studio2-board.gif', '_home/img/m/studio2-board-full.jpg', '_home/img/m/studio2-board-detail.jpg', '_home/img/m/studio2-trivia.jpg', '_home/img/m/studio2-howto.jpg', '_home/img/m/studio2.jpg'],
      short="A never-ending board game for our studio's Thursday game day.",
      desc='A three-ring loop track made for the big studio table. Everyone scans a code and rolls from their phone, with no app and no sign-in. Squares hold sketch prompts, aviation and architecture trivia, and coffee chats with someone from another team.',
      facts=[('Played at', 'SCB Studio 2, Chicago'), ('Players', 'Roll from any phone')]),
]
CARD = {'vet-ground-up': 's/slide-vet.jpg', 'private-school': 's/slide-school.jpg'}
NAME = {'vet-ground-up': 'Veterinary Hospital', 'office-suites': 'Office and Warehouse, Round Rock'}
L = list(B)
early = []
for p in D['arch']:
    shots = ['_home/img/s/' + f for f in D['shots'].get(p['id'], [])] or ['_home/img/a/%s.jpg' % p['id']]
    if p['id'] == 'early-hand-drawings':
        shots = ['_home/img/a/early-hand-drawings.jpg'] + ['_home/img/d/' + x['f'] for x in D['draw']]
    card = '_home/img/' + CARD[p['id']] if p['id'] in CARD else shots[0]
    e = dict(id=p['id'], title=NAME.get(p['id'], p['title']), group=p['group'], img=card, gal=shots,
             short=no_awards(p['short']) or no_awards(p['desc']).split('. ')[0] + '.',
             desc=no_awards(p['desc'] or p['short']), tag=p.get('tag'),
             facts=[('Role', p.get('role')), ('Year', p.get('year')), ('Status', p.get('status')), ('Tools', p.get('tools'))])
    (early if p['group'].startswith('Early') else L).append(e)
BUY = {'hydralamp': ('See it on Amazon', 'https://www.amazon.com/s?k=HydraLamp'), 'grippy': ('See it at QMM', 'https://www.queermixedmedia.com/')}
for w in D['prod']:
    e = dict(id=w['id'], title=w['w'], group='Products', img='_home/img/%s.jpg' % w['id'],
             short=no_awards(w['d']), desc=no_awards(w['d']), tag=w['t'],
             facts=[('Role', w['r']), ('Type', w['t'])])
    if w['id'] in BUY: e['buy'] = BUY[w['id']]
    L.append(e)
L += early
for e in L:
    e['places'] = [dict(k=k, name=PL[k][0], lat=PL[k][1], lon=PL[k][2]) for k in WHERE.get(e['id'], [])]
    e['where'] = ' · '.join(x['name'] for x in e['places'])
    if len(e['places']) > 3:
        st = []
        for x in e['places']:
            t = x['name'].split(', ')[-1]
            if t not in st: st.append(t)
        e['where_short'] = '%d places in %s' % (len(e['places']), st[0] if len(st) == 1 else ', '.join(st[:-1]) + ' and ' + st[-1])
    else:
        e['where_short'] = e['where']
    e['facts'] = [f for f in e['facts'] if f[1]] + ([('Where', e['where'])] if e['where'] else [])
GROUPS = []
for e in L:
    if e['group'] not in GROUPS: GROUPS.append(e['group'])

# ---------- shared bits ----------
CSS = """
@font-face{font-family:Clash;src:url(%(r)s_home/fonts/clash-600.ttf) format("truetype");font-weight:600;font-display:swap}
@font-face{font-family:Clash;src:url(%(r)s_home/fonts/clash-500.ttf) format("truetype");font-weight:500;font-display:swap}
:root{--disp:Clash,Inter,system-ui,sans-serif;--mono:"JetBrains Mono",ui-monospace,monospace;--bg:#f6f5f0;--card:#fff;--ink:#0b1033;--mute:#4b5072;--acc:#0115a8;--line:#dddcd3;--chip:#fbfd54;color-scheme:light}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;scroll-padding-top:72px}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 Inter,system-ui,sans-serif;overflow-x:clip;-webkit-font-smoothing:antialiased}
a{color:inherit}button{font:inherit;color:inherit;cursor:pointer}
:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
img{display:block;max-width:100%%}
.wrap{max-width:1200px;margin:0 auto;padding:0 20px}
header{position:sticky;top:0;z-index:1000;background:color-mix(in srgb,var(--bg) 90%%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
header .wrap{display:flex;align-items:center;gap:16px;height:64px}
.mark{font:600 20px/1 var(--disp);text-decoration:none;margin-right:auto;white-space:nowrap}
.mark small{display:block;font:500 10px/1.4 var(--mono);letter-spacing:.14em;color:var(--mute);margin-top:3px}
nav{display:flex;gap:2px}
nav a{text-decoration:none;padding:10px 12px;font-size:15px;color:var(--mute)}
nav a:hover,nav a.k{color:var(--ink)}
@media(max-width:600px){nav a:not(.k){display:none}}
.kick{font:500 11px/1.4 var(--mono);letter-spacing:.14em;color:var(--mute);text-transform:uppercase}
h1{font:600 clamp(36px,6vw,64px)/1.02 var(--disp);letter-spacing:-.02em;margin:8px 0 12px;text-wrap:balance}
h2{font:600 clamp(26px,3.6vw,38px)/1.08 var(--disp);letter-spacing:-.01em;margin:0}
.lede{color:var(--mute);margin:0;max-width:36em}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 18px;border-radius:2px;text-decoration:none;font-weight:500;border:1px solid var(--line);background:none}
.btn.p{background:var(--acc);color:#fff;border-color:var(--acc)}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.chip{background:var(--chip);color:var(--ink);font:500 11px/1 var(--mono);letter-spacing:.08em;padding:7px 10px;border-radius:2px;display:inline-block}
.chip.d{background:#0b1033;color:#fff}
footer{border-top:1px solid var(--line);margin-top:72px;padding:28px 0 40px;color:var(--mute);font-size:15px}
footer .wrap{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center}
footer b{color:var(--ink);font:600 18px/1 var(--disp);margin-right:auto}
.leaflet-container{background:#dfe5ef;font:inherit}
.leaflet-container .leaflet-control-attribution{font:11px Inter,system-ui,sans-serif;background:rgba(246,245,240,.85)}
.pin{fill:var(--acc);stroke:#fff}
.leaflet-tooltip{font:500 13px/1.3 Inter,system-ui,sans-serif;border-radius:2px;border:1px solid var(--line);box-shadow:none}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}html{scroll-behavior:auto}}
"""
HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(title)s</title>
<meta name="description" content="%(desc)s">
<meta property="og:title" content="%(title)s">
<meta property="og:description" content="%(desc)s">
<meta property="og:type" content="website">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap">
<link rel="stylesheet" href="%(r)s_home/lib/leaflet.css">
<style>%(css)s%(extra)s</style>
</head>
<body>
<header><div class="wrap">
<a class="mark" href="%(r)sindex.html">Alexander Karshis<small>KARSHIS DESIGNS · CHICAGO</small></a>
<nav aria-label="Site"><a href="%(r)sprojects.html" class="k">Projects</a><a href="%(r)sindex.html">Home</a><a href="%(r)sindex.html#contact">Contact</a></nav>
</div></header>
"""
FOOT = """<footer><div class="wrap"><b>Alexander Karshis</b><span>Chicago, IL</span><a href="%(r)sindex.html">karshisdesigns.com</a><a href="mailto:karshisdesigns@gmail.com">karshisdesigns@gmail.com</a></div></footer>
<script src="%(r)s_home/lib/leaflet.js"></script>
<script src="%(r)s_home/lib/basemap.js"></script>
<script>
function kdMap(el,opt){
  const m=L.map(el,Object.assign({zoomControl:true,scrollWheelZoom:false,dragging:!L.Browser.mobile,tap:false,attributionControl:true,worldCopyJump:true,minZoom:2,maxZoom:11},opt||{}));
  m.attributionControl.setPrefix(false);m.attributionControl.addAttribution('Natural Earth');
  L.geoJSON(KD_BASE.land,{style:{stroke:false,fillColor:'#fff',fillOpacity:1},interactive:false}).addTo(m);
  L.geoJSON(KD_BASE.countries,{style:{color:'#c9c8bf',weight:1,fill:false},interactive:false}).addTo(m);
  L.geoJSON(KD_BASE.states,{style:{color:'#dddcd3',weight:1,fill:false},interactive:false}).addTo(m);
  return m;
}
</script>
"""
def r(depth): return '../' * depth

def fix(s, depth):
    """Point _home/ and smallchicago/ paths at the right folder for this page."""
    return s.replace('="_home/', '="' + r(depth) + '_home/').replace('="smallchicago/', '="' + r(depth) + 'smallchicago/')

# ---------- projects.html ----------
def chip(e):
    if e.get('chip'): return '<span class="chip%s">%s</span>' % ('' if e['chip'] in ('LIVE', 'ON THIS SITE') else ' d', E(e['chip']))
    return ''
cards = []
for g in GROUPS:
    items = [e for e in L if e['group'] == g]
    cards.append('<section class="grp" id="g-%s"><h2>%s</h2><div class="cards">' % (E(re.sub(r'\W+', '-', g.lower()).strip('-')), E('Early work' if g.startswith('Early') else g)))
    for e in items:
        cards.append('<a class="card" id="%(id)s" href="p/%(id)s.html" data-id="%(id)s"><div class="ph"><img src="%(img)s" alt="" loading="lazy">%(chip)s</div><div class="bd"><h3>%(t)s</h3><p>%(s)s</p><span class="pl">%(w)s</span></div></a>' % dict(
            id=E(e['id']), img=E(e['img']), chip=chip(e), t=E(e['title']), s=E(e['short']), w=E(e['where_short'] or 'Not on the map')))
    cards.append('</div></section>')
pins = {e['id']: [[x['lat'], x['lon']] for x in e['places']] for e in L}
places = {}
for e in L:
    for x in e['places']:
        places.setdefault(x['k'], dict(name=x['name'], lat=x['lat'], lon=x['lon'], ids=[]))['ids'].append(e['id'])
TITLES = {e['id']: e['title'] for e in L}
PEXTRA = """
.top{padding-block:28px 18px}
.mapbox{position:sticky;top:64px;z-index:5;background:var(--bg);border-bottom:1px solid var(--line)}
#map{height:min(42vh,420px);min-height:240px}
@media(max-width:700px){#map{height:34vh;min-height:200px}}
.leaflet-tooltip.lbl{background:#fbfd54;color:#0b1033;border:1.5px solid #0b1033;border-radius:2px;box-shadow:none;font:600 12px/1.2 var(--mono);letter-spacing:.04em;padding:3px 6px}.leaflet-tooltip.lbl:before{display:none}
.now{position:absolute;left:12px;bottom:12px;z-index:500;pointer-events:none;background:#0b1033;color:#fff;font:500 11px/1.3 var(--mono);letter-spacing:.1em;padding:8px 10px;border-radius:2px;max-width:calc(100% - 24px)}
.grp{padding-top:40px}
.cards{display:grid;gap:18px;margin-top:18px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:4px;overflow:hidden;display:flex;flex-direction:column;text-decoration:none;transition:border-color .2s,box-shadow .2s}
.card .ph{position:relative;aspect-ratio:16/10;overflow:hidden;background:var(--line)}
.card .ph img{width:100%;height:100%;object-fit:cover;transition:transform .6s}
.card:hover .ph img{transform:scale(1.04)}
.card .chip{position:absolute;left:12px;top:12px}
.card .bd{padding:14px 16px 16px;display:grid;gap:4px}
.card h3{font:600 21px/1.15 var(--disp);margin:0}
.card p{margin:0;color:var(--mute);font-size:15px;line-height:1.5}
.card .pl{font:500 11px/1.4 var(--mono);letter-spacing:.08em;color:var(--acc);text-transform:uppercase;margin-top:4px}
.card.on{border-color:var(--acc);box-shadow:0 0 0 2px var(--acc)}
.jump{display:flex;gap:6px;flex-wrap:wrap;margin-top:16px}
.jump a{font:500 12px/1 var(--mono);letter-spacing:.06em;text-decoration:none;border:1px solid var(--line);padding:9px 10px;border-radius:2px;background:var(--card)}
"""
page = HEAD % dict(title='Projects · Alexander Karshis', desc='Projects by Alexander Karshis: architecture, products and side builds, on a map of where they are.', r='', css=CSS % dict(r=''), extra=PEXTRA)
page += """<main>
<div class="wrap top"><div class="kick">Alexander Karshis · %d projects</div><h1>Projects</h1>
<p class="lede">Buildings, products and side builds. The map shows where they are. The pins light up as you scroll, or tap a pin to jump to its project.</p>
<div class="jump">%s</div></div>
<div class="mapbox"><div id="map" role="region" aria-label="Map of project locations"></div><div class="now" id="now" aria-live="polite">ALL PROJECTS</div></div>
<div class="wrap">%s</div>
</main>
""" % (len(L), ''.join('<a href="#g-%s">%s</a>' % (re.sub(r'\W+', '-', g.lower()).strip('-'), E('Early work' if g.startswith('Early') else g)) for g in GROUPS), ''.join(cards))
page += FOOT % dict(r='')
page += """<script>
const PINS=%s,PLACES=%s,T=%s,WS=%s;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const map=kdMap('map');
const all=Object.values(PLACES).map(p=>[p.lat,p.lon]);const allB=L.latLngBounds(all);
map.fitBounds(allB,{padding:[28,28]});addEventListener('resize',()=>map.fitBounds(allB,{padding:[28,28],animate:false}));
const mk={};
for(const [k,p] of Object.entries(PLACES)){
  mk[k]=L.circleMarker([p.lat,p.lon],{radius:7,color:'#fff',weight:2,fillColor:'#0115a8',fillOpacity:1}).addTo(map)
   .bindTooltip(p.name+' · '+p.ids.length+(p.ids.length>1?' projects':' project'))
   .on('click',()=>{const el=document.getElementById(p.ids[0]);el&&el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})});
}
const now=document.getElementById('now');let cur=null;const labels=L.layerGroup().addTo(map);
function show(id){if(id===cur)return;cur=id;
  document.querySelectorAll('.card.on').forEach(c=>c.classList.remove('on'));
  const c=id&&document.getElementById(id);c&&c.classList.add('on');
  labels.clearLayers();
  for(const [k,p] of Object.entries(PLACES)){const on=id&&p.ids.includes(id);mk[k].setStyle({radius:on?11:7,fillColor:on?'#fbfd54':'#0115a8',color:on?'#0b1033':'#fff'});
    if(on){mk[k].bringToFront();L.tooltip({permanent:true,direction:'right',offset:[12,0],className:'lbl',interactive:false}).setLatLng([p.lat,p.lon]).setContent(p.name).addTo(labels)}}
  now.textContent=id?(T[id]+' · '+(WS[id]||'not on the map')).toUpperCase():'ALL PROJECTS';
}
const cards=[...document.querySelectorAll('.card')];
const io=new IntersectionObserver(es=>{const v=es.filter(e=>e.isIntersecting);if(v.length)show(v[0].target.dataset.id)},{rootMargin:'-62%% 0px -30%% 0px'});
cards.forEach(c=>io.observe(c));
addEventListener('scroll',()=>{if(scrollY<120&&cur)show(null)},{passive:true});
</script>
</body></html>
""" % (json.dumps(pins), json.dumps(places), json.dumps(TITLES), json.dumps({e['id']: e['where_short'] for e in L}))
out = {'projects.html': page}

# ---------- one page per project ----------
DEXTRA = """
.top{padding-block:24px 20px}
.back{font:500 12px/1 var(--mono);letter-spacing:.08em;text-decoration:none;color:var(--mute)}
.hero{border-radius:4px;overflow:hidden;background:var(--line)}
.hero img{width:100%;max-height:78vh;object-fit:cover}
.hero.anim{background:#FFD21F}.hero.anim img{object-fit:contain;max-width:760px;margin:0 auto}
.hero.live{position:relative;aspect-ratio:16/10;background:#efeae2}.hero.live img{height:100%;max-height:none}.hero.live iframe{position:absolute;inset:0;width:100%;height:100%;border:0;opacity:0;transition:opacity .7s}.hero.live iframe.on{opacity:1}
.more{display:grid;gap:14px;margin-top:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr))}
.more img{width:100%;border-radius:4px;background:var(--line)}
.body{display:grid;gap:32px;margin-top:36px}
@media(min-width:900px){.body{grid-template-columns:7fr 5fr;gap:56px}}
.body p{margin:0 0 18px;font-size:18px}
.kv{margin:0;border-top:1px solid var(--line)}
.kv div{display:grid;grid-template-columns:96px minmax(0,1fr);gap:12px;padding:10px 0;border-bottom:1px solid var(--line);font-size:15px}
.kv dt{color:var(--mute)}.kv dd{margin:0}
#mini{height:220px;border-radius:4px;margin-top:18px;border:1px solid var(--line)}
.try{width:100%;height:min(75vh,680px);border:1px solid var(--line);border-radius:4px;background:#fff;margin-top:18px}
.pn{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:56px}
.pn a{display:block;text-decoration:none;border:1px solid var(--line);border-radius:4px;padding:14px 16px;background:var(--card)}
.pn a span{display:block;font:500 11px/1.4 var(--mono);letter-spacing:.1em;color:var(--mute)}
.pn a b{font:600 19px/1.2 var(--disp)}
.pn a:last-child{text-align:right}
"""
for n, e in enumerate(L):
    prv, nxt = L[n - 1], L[(n + 1) % len(L)]
    gal = e.get('gal') or [e['img']]
    acts = []
    if e.get('href'):
        acts.append('<a class="btn p" href="%s"%s>Open %s</a>' % (E(e['href']), '' if e.get('local') else ' target="_blank" rel="noopener"', E(e['title'])))
    if e.get('embed'):
        acts.append('<button class="btn" id="trybtn" data-src="%s">Try it here</button>' % E(e['embed']))
    if e.get('buy'):
        acts.append('<a class="btn p" href="%s" target="_blank" rel="noopener">%s</a>' % (E(e['buy'][1]), E(e['buy'][0])))
    kick = ' · '.join(x for x in [('Early work' if e['group'].startswith('Early') else e['group']), dict(e['facts']).get('Year')] if x)
    body = """<main>
<div class="wrap top"><a class="back" href="../projects.html#%(id)s">← ALL PROJECTS</a>
<div class="kick" style="margin-top:18px">%(kick)s</div><h1>%(t)s</h1>%(tag)s
%(acts)s</div>
<div class="wrap"><div class="hero%(anim)s"><img src="%(g0)s" alt="%(t)s">%(live)s</div>
%(more)s
<div id="tryhere"></div>
<div class="body"><div><p>%(desc)s</p></div><div><dl class="kv">%(kv)s</dl>%(mini)s</div></div>
<nav class="pn" aria-label="More projects"><a href="%(pid)s.html"><span>← PREVIOUS</span><b>%(pt)s</b></a><a href="%(nid)s.html"><span>NEXT →</span><b>%(nt)s</b></a></nav>
</div>
</main>
""" % dict(id=E(e['id']), kick=E(kick), t=E(e['title']),
           tag='<p class="lede">%s</p>' % E(e['tag']) if e.get('tag') else '',
           acts='<div class="row" style="margin-top:18px">%s</div>' % ''.join(acts) if acts else '',
           g0=E(gal[0]), anim=' anim' if gal[0].endswith('.gif') else (' live' if e.get('live') else ''), live='<iframe src="../%s" title="%s in 3D" tabindex="-1" aria-hidden="true"></iframe>' % (E(e['live']), E(e['title'])) if e.get('live') else '', more='<div class="more">%s</div>' % ''.join('<img src="%s" alt="%s" loading="lazy">' % (E(x), E(e['title'])) for x in gal[1:]) if len(gal) > 1 else '',
           desc=E(e['desc']), kv=''.join('<div><dt>%s</dt><dd>%s</dd></div>' % (E(a), E(b)) for a, b in e['facts']),
           mini='<div id="mini" role="region" aria-label="Map"></div>' if e['places'] else '',
           pid=E(prv['id']), pt=E(prv['title']), nid=E(nxt['id']), nt=E(nxt['title']))
    pg = HEAD % dict(title='%s · Alexander Karshis' % E(e['title']), desc=E(e['short']), r='../', css=CSS % dict(r='../'), extra=DEXTRA)
    pg += fix(body, 1) + FOOT % dict(r='../')
    pg += "<script>\n"
    if e['places']:
        pg += "const P=%s;const m=kdMap('mini',{zoomControl:false});const b=L.latLngBounds(P.map(p=>[p.lat,p.lon]));m.fitBounds(b,{padding:[30,30],maxZoom:4});P.forEach(p=>L.circleMarker([p.lat,p.lon],{radius:8,color:'#0b1033',weight:2,fillColor:'#fbfd54',fillOpacity:1}).addTo(m).bindTooltip(p.name));\n" % json.dumps([dict(name=x['name'], lat=x['lat'], lon=x['lon']) for x in e['places']])
    if e.get('live'):
        pg += "{const fr=document.querySelector('.hero.live iframe');if(matchMedia('(prefers-reduced-motion: reduce)').matches)fr.remove();else{let ready=false,vis=false,went=false;const send=m=>{try{fr.contentWindow.postMessage({kd:m},location.origin)}catch(e){}};const upd=()=>{if(!ready)return;if(vis){send(went?'play':'go');went=true}else send('pause')};addEventListener('message',e=>{if(e.source!==fr.contentWindow||e.origin!==location.origin||!e.data)return;if(e.data.kd==='qrcity-fail'){if(!ready)fr.remove();return}if(e.data.kd!=='qrcity-ready')return;ready=true;fr.classList.add('on');upd()});new IntersectionObserver(es=>{vis=es[0].isIntersecting;upd()},{threshold:.35}).observe(fr)}}\n"
    if e.get('embed'):
        pg += "document.getElementById('trybtn').onclick=e=>{const t=document.getElementById('tryhere');t.innerHTML='<iframe class=\"try\" title=\"%s\" loading=\"lazy\" allow=\"fullscreen\"></iframe>';t.firstChild.src=e.currentTarget.dataset.src;e.currentTarget.remove();t.scrollIntoView({behavior:'smooth',block:'nearest'})};\n" % E(e['title'])
    pg += "</script>\n</body></html>\n"
    out['p/%s.html' % e['id']] = pg

# ---------- write ----------
CSP = '<meta http-equiv="Content-Security-Policy" content="object-src \'none\'; base-uri \'self\'; form-action \'self\' https://formsubmit.co"/><meta name="referrer" content="strict-origin-when-cross-origin"/>'
LIBSRC = os.path.join(ROOT, 'tools', 'maplib')
for base in (HOME, SITE):
    os.makedirs(os.path.join(base, 'p'), exist_ok=True)
    os.makedirs(os.path.join(base, '_home', 'lib'), exist_ok=True)
    for f in os.listdir(LIBSRC):
        shutil.copy(os.path.join(LIBSRC, f), os.path.join(base, '_home', 'lib', f))
    for name, s in out.items():
        canon = '<link rel="canonical" href="https://karshisdesigns.com/%s"><meta property="og:url" content="https://karshisdesigns.com/%s">' % (name, name)
        s = s.replace('</title>', '</title>' + canon, 1)
        if base == SITE: s = s.replace('<head>', '<head>' + CSP, 1)
        open(os.path.join(base, name), 'w', encoding='utf-8').write(s)
# every local file a page points at must exist
missing = set()
for name, s in out.items():
    d = os.path.dirname(os.path.join(HOME, name))
    for u in re.findall(r'(?:src|href)="([^"#:]+)"', s):
        if u.startswith(('http', 'mailto')): continue
        pth = os.path.normpath(os.path.join(d, u))
        if not os.path.exists(pth) and not os.path.exists(os.path.join(pth, 'index.html')): missing.add((name, u))
print(len(out), 'pages;', len(L), 'projects;', len(places), 'places')
for m in sorted(missing): print('MISSING', *m)

# sitemap: add the Projects page and the project pages
sm_path = os.path.join(SITE, 'sitemap.xml')
sm = open(sm_path, encoding='utf-8').read()
sm = re.sub(r'\s*<url><loc>https://karshisdesigns.com/(?:projects\.html|p/[^<]+)</loc>.*?</url>', '', sm)
add = ''.join('\n  <url><loc>https://karshisdesigns.com/%s</loc><lastmod>2026-12-15</lastmod><priority>%s</priority></url>' % (n, '0.9' if n == 'projects.html' else '0.6') for n in sorted(out, key=lambda n: (n != 'projects.html', n)))
sm = sm.replace('\n</urlset>', add + '\n</urlset>')
open(sm_path, 'w', encoding='utf-8').write(sm)
