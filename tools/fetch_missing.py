#!/usr/bin/env python3
"""Fetch files the pages build in code (and so the copy missed) from Webflow's storage.
usage: fetch_missing.py SITE_ID OUT_DIR [SCAN_DIR ...]"""
import os, re, subprocess, sys, urllib.parse
site_id, out = sys.argv[1], sys.argv[2]
scan = sys.argv[3:] or ['mirror']
os.makedirs(out, exist_ok=True)
pat = re.compile(re.escape(site_id) + r'/([0-9a-f]{24}_[^"\'\s)\\?#<>,]+)')
pat2 = re.compile(r'url\(\s*["\']?https?://[^/]+/' + re.escape(site_id) + r'/([0-9a-f]{24}_[^"\')]+)')
pat3 = re.compile(r'(?<![0-9a-f/])([0-9a-f]{24}_[A-Za-z0-9._\-]+?\.(?:jpe?g|JPE?G|png|PNG|gif|webp|svg|mp4|js|json|html))(?![A-Za-z0-9])')
seen, have = set(), set()
for d in scan:
    for dp, dn, fn in os.walk(d):
        for f in fn:
            have.add(urllib.parse.unquote(f))
def texts():
    for d in scan + [out]:
        for dp, dn, fn in os.walk(d):
            for f in fn:
                if re.search(r'\.(html|js|css|json)', f):
                    yield open(os.path.join(dp, f), encoding='utf-8', errors='ignore').read()
for rnd in range(5):
    new = set()
    for t in texts():
        found = pat.findall(t) + pat2.findall(t) + pat3.findall(t)
        for m in found:
            n = urllib.parse.unquote(m).rstrip('.')
            if n not in have and n not in seen:
                new.add(n)
    if not new:
        break
    for n in sorted(new):
        seen.add(n)
        url = 'https://s3.amazonaws.com/webflow-prod-assets/%s/%s' % (site_id, urllib.parse.quote(n))
        dest = os.path.join(out, n)
        r = subprocess.run(['curl', '-sS', '-f', '--retry', '2', '-o', dest, url])
        if r.returncode:
            print('missing on Webflow too:', n)
            if os.path.exists(dest): os.remove(dest)
    print('round', rnd, 'fetched', len(new))
