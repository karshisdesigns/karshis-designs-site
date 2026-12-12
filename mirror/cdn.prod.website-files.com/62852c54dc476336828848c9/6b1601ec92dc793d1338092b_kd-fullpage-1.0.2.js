/* Karshis Designs: project view as a full page with a picture grid + click-to-enlarge. Runs alongside kd-site-v7.js. */
(function(){
  if(window.__kdfp) return; window.__kdfp=1;
  var st=document.createElement('style');
  st.textContent=
    'html body .kd2-panel{top:0!important;right:0;bottom:0;left:0;width:100%!important;height:100%!important;border-radius:0!important;box-shadow:none;transform:translateY(16px);opacity:0}'+
    'html body .kd2-panel.show{transform:none!important;opacity:1}'+
    'html body .kd2-panel .bar{padding:12px max(20px,calc((100% - 1240px)/2))}'+
    'html body .kd2-panel .body{flex:1;padding:32px max(20px,calc((100% - 1240px)/2)) 56px}'+
    '.kd2-panel .kdfp-top{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:20px 48px;align-items:start;margin-bottom:28px}'+
    '.kd2-panel .kdfp-top .lede{margin:14px 0 0;max-width:62ch}'+
    '.kd2-panel .kdfp-top .kd2-meta{margin:0}'+
    '.kd2-panel .kdfp-n{font-family:"JetBrains Mono",ui-monospace,Menlo,monospace;font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:#4a4f78;margin:0 0 12px}'+
    '.kd2-panel .vid{max-width:900px}'+
    '.kd2-panel .imgs{display:block!important;columns:4 250px;column-gap:14px}'+
    '.kd2-panel .imgs img{break-inside:avoid;margin:0 0 14px;background:#fff;border:1px solid #d6d5cb;border-radius:6px!important;cursor:zoom-in;transition:transform .25s}'+
    '.kd2-panel .imgs img:hover{transform:scale(1.015)}'+
    '.kd2-panel .kdfp-back{font:600 14px "Inter",system-ui,sans-serif;color:#0a0f3d;background:#fff;border:1px solid #d6d5cb;border-radius:999px;padding:9px 16px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}'+
    '.kd2-panel .kdfp-back:hover{background:#0a0f3d;color:#fff}'+
    '.kd2-panel .bar .ey{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
    '.kdfp-lb{position:fixed;inset:0;z-index:9999;background:rgba(10,15,61,.94);display:none;align-items:center;justify-content:center}'+
    '.kdfp-lb.show{display:flex}'+
    '.kdfp-lb img{max-width:calc(100% - 140px);max-height:calc(100% - 90px);object-fit:contain;background:#fff;border-radius:4px}'+
    '.kdfp-lb button{position:absolute;width:48px;height:48px;border-radius:999px;border:0;background:#fff;color:#0a0f3d;font-size:22px;line-height:1;cursor:pointer}'+
    '.kdfp-lb .c{top:16px;right:16px}.kdfp-lb .p{left:16px;top:50%;margin-top:-24px}.kdfp-lb .n{right:16px;top:50%;margin-top:-24px}'+
    '.kdfp-lb .k{position:absolute;bottom:18px;left:0;right:0;text-align:center;color:#fff;font:500 12px "JetBrains Mono",ui-monospace,Menlo,monospace;letter-spacing:.1em}'+
    '@media (max-width:760px){.kd2-panel .kdfp-top{grid-template-columns:1fr}.kd2-panel .imgs{columns:2 140px;column-gap:10px}.kd2-panel .imgs img{margin-bottom:10px}.kdfp-lb img{max-width:calc(100% - 24px);max-height:calc(100% - 150px)}.kdfp-lb .p,.kdfp-lb .n{top:auto;bottom:48px;margin:0}}';
  document.head.appendChild(st);

  var lb=document.createElement('div'); lb.className='kdfp-lb'; lb.setAttribute('role','dialog'); lb.setAttribute('aria-label','Enlarged picture');
  lb.innerHTML='<img alt=""><button class="c" aria-label="Close picture">&#215;</button><button class="p" aria-label="Previous picture">&larr;</button><button class="n" aria-label="Next picture">&rarr;</button><div class="k"></div>';
  document.body.appendChild(lb);
  var big=lb.querySelector('img'), cnt=lb.querySelector('.k'), list=[], at=0;
  function show(i){ if(!list.length) return; at=(i+list.length)%list.length; big.src=list[at].src; big.alt=list[at].alt; cnt.textContent=(at+1)+' / '+list.length; }
  function openLb(img){ list=[].slice.call(document.querySelectorAll('.kd2-panel .imgs img')); show(list.indexOf(img)); if(!lb.classList.contains('show')) pushLayer(); lb.classList.add('show'); lb.querySelector('.c').focus(); }
  function closeLb(fromPop){ if(!lb.classList.contains('show')) return; lb.classList.remove('show'); big.removeAttribute('src'); if(!fromPop) popLayer(); }
  lb.addEventListener('click',function(e){
    var b=e.target.closest('button');
    if(b&&b.classList.contains('p')) show(at-1); else if(b&&b.classList.contains('n')) show(at+1); else if(b||e.target===lb) closeLb();
  });
  document.addEventListener('keydown',function(e){
    if(!lb.classList.contains('show')) return;
    if(e.key==='Escape'){ e.stopImmediatePropagation(); e.preventDefault(); closeLb(); }
    else if(e.key==='ArrowLeft') show(at-1); else if(e.key==='ArrowRight') show(at+1);
  },true);
  document.addEventListener('click',function(e){ var im=e.target.closest('.kd2-panel .imgs img'); if(im){ e.preventDefault(); openLb(im); } });

  /* Back button support: each open layer (project page, enlarged picture) gets its own history entry,
     so the browser/phone Back button closes it instead of leaving the site. */
  var depth=0, skip=0;
  function pushLayer(){ depth++; try{ history.pushState({kdfp:depth},'',location.href); }catch(e){} }
  function popLayer(){ if(depth>0){ depth--; skip++; history.back(); } }
  function cleanHash(){ if(/^#p=/.test(location.hash)) try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} }
  function panelEl(){ return document.querySelector('.kd2-panel'); }
  function panelOpen(){ var p=panelEl(); return !!(p&&p.classList.contains('show')); }
  window.addEventListener('popstate',function(){
    if(skip>0){ skip--; if(!panelOpen()) cleanHash(); return; }
    if(depth>0) depth--;
    if(lb.classList.contains('show')){ closeLb(true); return; }
    if(panelOpen()){ fromPop=true; var x=document.getElementById('kd-p-x'); if(x) x.click(); fromPop=false; cleanHash(); }
  });
  var fromPop=false, wasOpen=false;
  function watchPanel(p){
    new MutationObserver(function(){
      var open=p.classList.contains('show');
      if(open&&!wasOpen){ pushLayer(); }
      else if(!open&&wasOpen){ if(lb.classList.contains('show')) closeLb(true); if(!fromPop) popLayer(); }
      wasOpen=open;
    }).observe(p,{attributes:true,attributeFilter:['class']});
    if(p.classList.contains('show')){ wasOpen=true; pushLayer(); }
    var bar=p.querySelector('.bar');
    if(bar&&!bar.querySelector('.kdfp-back')){
      var bk=document.createElement('button'); bk.type='button'; bk.className='kdfp-back'; bk.innerHTML='&larr; Back';
      bk.addEventListener('click',function(){ var x=document.getElementById('kd-p-x'); if(x) x.click(); });
      bar.insertBefore(bk,bar.firstChild);
    }
  }

  /* tidy the top of each project: title + text on the left, details on the right, picture count above the grid */
  function tidy(body){
    if(body.querySelector('.kdfp-top')) return;
    var h=body.querySelector('h2'), l=body.querySelector('.lede'), m=body.querySelector('.kd2-meta'), g=body.querySelector('.imgs');
    if(!h||!m) return;
    var top=document.createElement('div'); top.className='kdfp-top';
    var left=document.createElement('div'); left.appendChild(h); if(l) left.appendChild(l);
    top.appendChild(left); top.appendChild(m); body.insertBefore(top,body.firstChild);
    var n=g?g.querySelectorAll('img').length:0;
    if(n>1){ var c=document.createElement('div'); c.className='kdfp-n'; c.textContent=n+' pictures · click any to enlarge'; g.parentNode.insertBefore(c,g); }
  }
  var t=0;
  (function w(){
    var body=document.getElementById('kd-p-body');
    if(!body){ if(++t<120) setTimeout(w,125); return; }
    new MutationObserver(function(){ tidy(body); }).observe(body,{childList:true});
    var p=panelEl(); if(p) watchPanel(p);
    tidy(body);
  })();
})();
