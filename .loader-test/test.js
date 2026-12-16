// Loader test: WebKit as iPhone 13, slow network, CPU-starved page.
const { webkit, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2], label = process.argv[3];
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const srv = http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';const f=path.join(root,u);
  const delay = /\.(jpg|png)$/.test(u)?1500:300; // slow phone network
  setTimeout(()=>{fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(d)})},delay)}).listen(8800);
(async()=>{
  const b = await webkit.launch();
  for (const scen of ['normal','stuck-3d','busy-main-thread','back-forward']) {
    const ctx = await b.newContext({...devices['iPhone 13']});
    const page = await ctx.newPage();
    // CDN libs for QR City: in "stuck-3d", never answer them
    await page.route(/cdnjs|open-meteo/, rt => scen==='stuck-3d' ? new Promise(()=>{}) : rt.abort());
    if (scen==='busy-main-thread') await page.addInitScript(()=>{ // starve rAF: 400ms of busy work every 450ms
      setInterval(()=>{const t=performance.now();while(performance.now()-t<400){}},450)});
    const t0 = Date.now();
    await page.goto('http://localhost:8800/index.html',{waitUntil:'commit'});
    let gone=null;
    for (let i=0;i<120;i++){ // 12 s
      const st = await page.evaluate(()=>{const b=document.getElementById('board');if(!b)return 'none';const cs=getComputedStyle(b);const r=b.getBoundingClientRect();return {bar:(document.getElementById('prog')||{}).style?.width, off:r.bottom<=0||cs.display==='none'||cs.visibility==='hidden', skip:!!document.getElementById('skip')}}).catch(()=>null);
      if (st && st!=='none' && st.off){ gone=(Date.now()-t0)/1000; break; }
      await page.waitForTimeout(100);
    }
    let back=null;
    if (scen==='back-forward' && gone){
      await page.goto('http://localhost:8800/404.html'); await page.goBack();
      const t1=Date.now();
      for (let i=0;i<80;i++){const off=await page.evaluate(()=>{const b=document.getElementById('board');const r=b.getBoundingClientRect();return r.bottom<=0||getComputedStyle(b).display==='none'}).catch(()=>false);if(off){back=(Date.now()-t1)/1000;break}await page.waitForTimeout(100)}
    }
    const skip = await page.evaluate(()=>!!document.getElementById('skip')).catch(()=>null);
    const iframeSrc = await page.evaluate(()=>{const f=document.querySelector('#buildcards .live');return f?f.getAttribute('src'):'(no iframe)'}).catch(()=>null);
    if (scen==='normal') await page.screenshot({path:`shot-${label}-during.png`}).catch(()=>{});
    console.log(`${label} | ${scen}: board gone after ${gone===null?'NEVER (12s+)':gone+'s'}${back!==null?`, after back button ${back}s`:''} | skip shown: ${skip} | 3D card src at end: ${iframeSrc?String(iframeSrc).slice(0,25):iframeSrc}`);
    await ctx.close();
  }
  await b.close(); srv.close();
})();
