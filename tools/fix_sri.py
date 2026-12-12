#!/usr/bin/env python3
"""Recompute subresource-integrity hashes for local scripts and styles.

The copied files were edited (paths rewritten), so Webflow's original
hashes no longer match and browsers refuse to load them. This keeps the
integrity check, with hashes of our own copies. Usage: fix_sri.py SITE_DIR
"""
import base64, hashlib, os, re, sys, urllib.parse

SITE = os.path.abspath(sys.argv[1])
tag_re = re.compile(r'<(?:link|script)\b[^>]*>', re.I)
attr_re = re.compile(r'\b(src|href)="([^"]+)"')
integ_re = re.compile(r'\sintegrity="[^"]*"')
fixed = dropped = 0

def sri(path):
    with open(path, 'rb') as fh:
        return 'sha384-' + base64.b64encode(hashlib.sha384(fh.read()).digest()).decode()

for root, _, files in os.walk(SITE):
    for f in files:
        if not f.endswith('.html'):
            continue
        p = os.path.join(root, f)
        with open(p, encoding='utf-8', errors='surrogateescape') as fh:
            s = fh.read()
        def fix(m):
            global fixed, dropped
            t = m.group(0)
            if 'integrity=' not in t:
                return t
            a = attr_re.search(t)
            if not a or a.group(2).startswith(('http:', 'https:', '//')):
                return t
            local = os.path.normpath(os.path.join(root, urllib.parse.unquote(a.group(2).split('?')[0])))
            if not os.path.isfile(local):
                dropped += 1
                return integ_re.sub('', t)
            fixed += 1
            return integ_re.sub(' integrity="%s"' % sri(local), t)
        n = tag_re.sub(fix, s)
        if n != s:
            with open(p, 'w', encoding='utf-8', errors='surrogateescape') as fh:
                fh.write(n)
print('integrity rehashed:', fixed, 'dropped (file missing):', dropped)
