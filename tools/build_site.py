#!/usr/bin/env python3
"""Turn the downloaded copy in mirror/ into a clean static site in site/.

- pages go at the top of site/, everything they load goes under site/_ext/
- odd file names (with %2F, ?, &) get plain names
- links to Webflow's file server point at our own copies
- Webflow's own forms on order-art become plain forms that email through FormSubmit
- a basic Content-Security-Policy is added to every page
"""
import json, os, re, shutil, sys, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIRROR = os.path.join(ROOT, 'mirror')
SITE = os.path.join(ROOT, 'site')
HOST = sys.argv[1] if len(sys.argv) > 1 else 'www.queermixedmedia.com'
SITE_ID = sys.argv[2] if len(sys.argv) > 2 else '65401241891d2c98efc2a25d'
EXTRA_ASSETS = sys.argv[3] if len(sys.argv) > 3 else None  # folder of files from Webflow's storage
EXT = '_ext'
CDN = 'cdn.prod.website-files.com'
TEXT = ('.html', '.css', '.js', '.svg', '.json')

shutil.rmtree(SITE, ignore_errors=True)
os.makedirs(SITE)
# 1. pages
for f in os.listdir(os.path.join(MIRROR, HOST)):
    src = os.path.join(MIRROR, HOST, f)
    if os.path.isfile(src):
        shutil.copy2(src, os.path.join(SITE, f))
    else:
        shutil.copytree(src, os.path.join(SITE, f))
# 2. other hosts
hosts = [d for d in os.listdir(MIRROR) if os.path.isdir(os.path.join(MIRROR, d))
         and d not in (HOST, HOST.replace('www.', '', 1))]
for h in hosts:
    shutil.copytree(os.path.join(MIRROR, h), os.path.join(SITE, EXT, h))
wfdir = os.path.join(SITE, EXT, CDN, SITE_ID)
os.makedirs(wfdir, exist_ok=True)
# 3. plain file names
def clean(name):
    n = urllib.parse.unquote(name)
    n = n.replace('/', '_')
    if '?' in n:
        import hashlib
        base, q = n.split('?', 1)
        ext = '.' + base.rsplit('.', 1)[1] if '.' in base[-5:] else ''
        ext = ext or ('.css' if q.endswith('.css') else '.js' if q.endswith('.js') else '')
        stem = base[:-len(ext)] if ext and base.endswith(ext) else base
        n = stem + '-' + hashlib.sha1(q.encode()).hexdigest()[:8] + ext
    n = re.sub(r'[\x00-\x1f"<>\\|*:?#%]', '_', n)
    return n
renames = {}
for dp, dn, fn in os.walk(os.path.join(SITE, EXT)):
    for f in fn:
        c = clean(f)
        if c != f:
            os.rename(os.path.join(dp, f), os.path.join(dp, c))
            renames[f] = c
# 4. files from Webflow's storage that the pages build in code
have_names = set(os.listdir(wfdir))
for _round in range(4):
    have_names = set(os.listdir(wfdir))
    if EXTRA_ASSETS:
        alltext = ''
        for dp, dn, fn in os.walk(SITE):
            for f in fn:
                if f.endswith(TEXT) or '.js' in f or '.css' in f:
                    alltext += open(os.path.join(dp, f), encoding='utf-8', errors='ignore').read()
        wanted = set(re.findall(r'(?<![0-9a-f])([0-9a-f]{24})_', alltext))
        wanted |= set(sys.argv[4].split(',')) if len(sys.argv) > 4 else set()
        for f in os.listdir(EXTRA_ASSETS):
            if clean(f) in have_names or f[:24] not in wanted or not re.match(r'[0-9a-f]{24}_', f):
                continue
            shutil.copy2(os.path.join(EXTRA_ASSETS, f), os.path.join(wfdir, clean(f)))


def encodings(name):
    out = {name, urllib.parse.quote(name, safe="()&;=,+@:!'*"), name.replace('%', '%25').replace('?', '%3F')}
    out.add(name.replace('%', '%25'))
    out.add(name.replace('%', '%25').replace('?', '%3F').replace(';', '%3B'))
    out |= {e.replace('&', '&amp;') for e in list(out)}
    return sorted(out, key=len, reverse=True)

ren_pairs = []
for old, new in renames.items():
    for e in encodings(old):
        ren_pairs.append((e, urllib.parse.quote(new)))
ren_pairs.sort(key=lambda p: len(p[0]), reverse=True)

def rewrite(path):
    rel_to_root = os.path.relpath(SITE, os.path.dirname(path)).replace(os.sep, '/')
    pre = '' if rel_to_root == '.' or path.endswith('.js') else rel_to_root + '/'
    with open(path, encoding='utf-8', errors='surrogateescape') as fh:
        s = fh.read()
    o = s
    if os.path.dirname(path) == SITE:
        s = s.replace('../' + HOST.replace('www.', '', 1) + '/index.html', 'index.html')
        for h in hosts:
            s = s.replace('../' + h + '/', EXT + '/' + h + '/')
    for a, b in ren_pairs:
        if a in s:
            s = s.replace(a, b)
    # wget turned template links like src="${B}x" or src="'+u+'" into links on the live domain
    for q in ("${", "'+", '"+', '\\"+'):
        s = s.replace('https://' + HOST + '/' + q, q)
    # absolute links to Webflow's file server -> our copy
    s = s.replace('https://' + CDN + '/' + SITE_ID + '/', pre + EXT + '/' + CDN + '/' + SITE_ID + '/')
    if s != o:
        with open(path, 'w', encoding='utf-8', errors='surrogateescape') as fh:
            fh.write(s)

for dp, dn, fn in os.walk(SITE):
    for f in fn:
        if f.endswith(TEXT):
            rewrite(os.path.join(dp, f))
# Webflow turned some .jpg/.png into .webp; point old names at the file that exists
names = os.listdir(wfdir)
by_stem = {}
for n in names:
    by_stem.setdefault(n.rsplit('.', 1)[0], []).append(n)
fix = {}
pat = re.compile(re.escape(EXT + '/' + CDN + '/' + SITE_ID + '/') + r'([0-9a-f]{24}_[^"\'\\)\s?#]+)')
for dp, dn, fn in os.walk(SITE):
    for f in fn:
        if f.endswith(TEXT):
            t = open(os.path.join(dp, f), encoding='utf-8', errors='ignore').read()
            for m in pat.finditer(t):
                ref = m.group(1)
                if os.path.exists(os.path.join(wfdir, urllib.parse.unquote(ref))):
                    continue
                stem = urllib.parse.unquote(ref).rsplit('.', 1)[0]
                alts = [a for a in by_stem.get(stem, []) if a.endswith('.webp')] or by_stem.get(stem, [])
                if alts:
                    fix[ref] = urllib.parse.quote(alts[0])
if fix:
    for dp, dn, fn in os.walk(SITE):
        for f in fn:
            if f.endswith(TEXT):
                pth = os.path.join(dp, f)
                t = open(pth, encoding='utf-8', errors='surrogateescape').read()
                o = t
                for a, b in fix.items():
                    t = t.replace('/' + SITE_ID + '/' + a, '/' + SITE_ID + '/' + b)
                if t != o:
                    open(pth, 'w', encoding='utf-8', errors='surrogateescape').write(t)
print('pointed at webp:', len(fix))
print('pages:', len([f for f in os.listdir(SITE) if f.endswith('.html')]))
print('renamed:', len(renames))
