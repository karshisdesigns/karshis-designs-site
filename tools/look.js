// Open every page of site/ in a real browser, save a picture of each, and list errors.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const base = 'http://localhost:8765/';
  const pages = fs.readdirSync('site').filter(f => f.endsWith('.html')).sort();
  // Small apps hosted in their own folder (for example smallchicago/) get a picture too.
  for (const d of fs.readdirSync('site').sort()) {
    if (!d.startsWith('_') && fs.existsSync('site/' + d + '/index.html')) pages.push(d + '/index.html');
  }
  // A few of the one-per-project pages under p/ (all are built the same way).
  for (const f of ['little-ord', 'small-chicago', 'glowbar', 'vet-ground-up', 'hydralamp', 'early-castiglion', 'early-hand-drawings']) {
    if (fs.existsSync('site/p/' + f + '.html')) pages.push('p/' + f + '.html');
  }
  fs.mkdirSync('checks', { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const out = [];
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'phone']]) {
    for (const p of pages) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const pg = await ctx.newPage();
      const errs = [], bad = [], ext = new Set();
      pg.on('pageerror', e => errs.push(e.message.slice(0, 160)));
      pg.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().replace(base, '')); });
      pg.on('requestfailed', r => bad.push('FAILED ' + r.url().replace(base, '').slice(0, 140)));
      pg.on('request', r => { const u = new URL(r.url()); if (u.host !== 'localhost:8765') ext.add(u.host); });
      try { await pg.goto(base + p, { waitUntil: 'networkidle', timeout: 45000 }); } catch (e) { errs.push('load: ' + e.message.slice(0, 80)); }
      await pg.waitForTimeout(2500);
      const shot = 'checks/' + tag + '-' + p.replace('.html', '').replace(/\//g, '-') + '.jpg';
      await pg.screenshot({ path: shot, type: 'jpeg', quality: 70, fullPage: false });
      if (p === 'projects.html') {
        // scroll partway down: the map should follow the project in view
        for (const y of [1400, 3200]) {
          await pg.evaluate(y => window.scrollTo(0, y), y); await pg.waitForTimeout(1800);
          await pg.screenshot({ path: 'checks/' + tag + '-projects-at-' + y + '.jpg', type: 'jpeg', quality: 70 });
        }
        await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(1200);
      }
      if (tag === 'desktop') {
        await pg.screenshot({ path: 'checks/full-' + p.replace('.html', '').replace(/\//g, '-') + '.jpg', type: 'jpeg', quality: 55, fullPage: true }).catch(() => {});
      }
      out.push(`${tag} ${p}\n  script errors: ${errs.length}${errs.length ? '\n    ' + errs.join('\n    ') : ''}\n  broken loads: ${bad.length}${bad.length ? '\n    ' + bad.slice(0, 12).join('\n    ') : ''}\n  outside sites: ${[...ext].sort().join(', ')}`);
      await ctx.close();
    }
  }
  await b.close();
  fs.writeFileSync('checks/report.txt', out.join('\n') + '\n');
})();
