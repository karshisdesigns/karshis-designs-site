#!/usr/bin/env python3
"""List local links in site/ that point at files that are not there."""
import os, re, sys, urllib.parse
SITE = sys.argv[1] if len(sys.argv) > 1 else 'site'
missing = {}
pat = re.compile(r'''(?:src|href|poster|data-src)\s*=\s*["']([^"'#]+)["']|srcset\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)["']?\s*\)|["'](_ext/[^"']+)["']''')
for dp, dn, fn in os.walk(SITE):
    for f in fn:
        if not f.endswith(('.html', '.css', '.js')):
            continue
        p = os.path.join(dp, f)
        s = open(p, encoding='utf-8', errors='ignore').read()
        for m in pat.finditer(s):
            cands = []
            if m.group(2):
                cands = [c.strip().split(' ')[0] for c in m.group(2).split(',')]
            else:
                cands = [m.group(1) or m.group(3) or m.group(4)]
            for c in cands:
                if not c or re.match(r'^(https?:|mailto:|tel:|data:|blob:|javascript:|//|#|\{|\$)', c) or '+' in c and c.endswith(('+', "'")):
                    continue
                c = c.split('?')[0].split('#')[0].rstrip('\\').replace('&amp;', '&')
                if not c:
                    continue
                base = SITE if (m.group(4) or f.endswith('.js') or c.startswith('/')) else dp
                c = c.lstrip('/')
                t = os.path.normpath(os.path.join(base, urllib.parse.unquote(c)))
                if c.endswith('/') or os.path.exists(t) or os.path.exists(t + '.html'):
                    continue
                missing.setdefault(os.path.relpath(t, SITE), set()).add(os.path.relpath(p, SITE))
for k in sorted(missing):
    print(k, '<-', ', '.join(sorted(missing[k])[:3]))
print('missing:', len(missing))
