/* Karshis Designs 2026 redesign. Renders project lists, detail panel, process steps, route + skyline drawing. */
/* v9 (Dec 12 2026): Live badge moved top-right so it clears the model panel. v8: hero slider opens on a live Little ORD slide (iframe of the public Little ORD page, so it stays current). */
(function(){
  var ROOT=document.querySelector('.kd2'); if(!ROOT) return;
  var DATA_URL=ROOT.getAttribute('data-kd')||'https://cdn.prod.website-files.com/62852c54dc476336828848c9/6ab12d47727f5865c68a4388_kd-projects-v4.json';
  var PAGES_URL='https://cdn.prod.website-files.com/62852c54dc476336828848c9/6ab0ac9343dda102a440fa00_kd-pages.json';
  var $=function(id){return document.getElementById(id);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- scroll-drawn line helper ---------- */
  function drawOnScroll(pathEl,startVh,endVh,onProgress){
    var len=pathEl.getTotalLength(); pathEl.style.strokeDasharray=len; pathEl.style.strokeDashoffset=rm?0:len;
    if(rm){ if(onProgress)onProgress(1); return; }
    function tick(){
      var r=pathEl.closest('svg').getBoundingClientRect(), vh=innerHeight;
      var p=Math.min(1,Math.max(0,(vh*startVh-r.top)/(vh*(startVh-endVh))));
      pathEl.style.strokeDashoffset=len*(1-p); if(onProgress)onProgress(p);
    }
    addEventListener('scroll',tick,{passive:true}); addEventListener('resize',tick); tick();
  }

  /* ---------- skyline (CTA) ---------- */
  var SKY='M0 150 L40 150 L40 118 L70 118 L70 150 L110 150 L110 96 L118 96 L118 84 L134 84 L134 96 L142 96 L142 150 L180 150 L180 128 L215 128 L215 150 L250 150 L250 100 L262 100 L262 150 L300 150 L300 72 L308 72 L308 40 L312 40 L312 20 L316 20 L316 40 L320 40 L320 72 L330 72 L330 150 L370 150 L370 110 L400 110 L400 150 L436 150 L436 88 L452 88 L452 60 L460 60 L460 50 L464 30 L468 50 L476 60 L484 60 L484 88 L500 88 L500 150 L540 150 L540 122 L575 122 L575 150 L610 150 L610 66 L618 66 L618 150 L650 150 L650 104 L690 104 L690 150 L730 150 L730 84 L738 84 L738 56 L752 56 L752 84 L760 84 L760 150 L800 150 L800 132 L840 132 L840 150 L880 150 L880 98 L900 98 L900 78 L910 78 L910 98 L930 98 L930 150 L970 150 L970 116 L1000 116 L1000 150 L1040 150 L1040 92 L1050 92 L1050 150 L1090 150 L1090 124 L1130 124 L1130 150 L1200 150';
  Array.prototype.forEach.call(document.querySelectorAll('.kd2-cta'),function(cta){
    var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
    s.setAttribute('class','kd2-sky'); s.setAttribute('viewBox','0 0 1200 160'); s.setAttribute('preserveAspectRatio','none'); s.setAttribute('aria-hidden','true');
    s.innerHTML='<path class="glow" d="'+SKY+'"/><path class="line" d="'+SKY+'"/>';
    cta.insertBefore(s,cta.firstChild);
    drawOnScroll(s.querySelector('.line'),1.0,0.45); drawOnScroll(s.querySelector('.glow'),1.0,0.45);
  });

  /* ---------- progress bar + reveals ---------- */
  var pb=document.createElement('div'); pb.className='kd2-pbar'; document.body.appendChild(pb);
  addEventListener('scroll',function(){var d=document.documentElement; pb.style.width=(d.scrollTop/(d.scrollHeight-innerHeight)*100)+'%';},{passive:true});
  function reveals(){
    if(!('IntersectionObserver' in window)){Array.prototype.forEach.call(document.querySelectorAll('.kd2-rv'),function(e){e.classList.add('in');});return;}
    var ro=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');ro.unobserve(en.target);}});},{rootMargin:'0px 0px -8% 0px'});
    Array.prototype.forEach.call(document.querySelectorAll('.kd2-rv:not(.in)'),function(el){ro.observe(el);});
  }
  reveals();

  /* ---------- panel ---------- */
  var scrim=document.createElement('div'); scrim.className='kd2-scrim';
  var panel=document.createElement('aside'); panel.className='kd2-panel'; panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true'); panel.setAttribute('aria-hidden','true');
  panel.innerHTML='<div class="bar"><span class="ey" id="kd-p-ey"></span><button class="x" id="kd-p-x" aria-label="Close project">&#215;</button></div><div class="body" id="kd-p-body"></div>';
  document.body.appendChild(scrim); document.body.appendChild(panel);

  fetch(DATA_URL).then(function(r){return r.json();}).then(init).catch(function(e){console.error('KD data',e);});

  function init(D){
    var P=D.projects, byId={}; P.forEach(function(p){byId[p.id]=p;});
    var arch=P.filter(function(p){return p.cat==='arch';});
    function card(p,big){
      return '<button class="kd2-card'+(big?' kd2-card-big':'')+'" data-open="'+p.id+'"><div class="kd2-ph"><img src="'+p.thumb+'" alt="'+esc(p.alt||p.title)+'" loading="lazy"></div><h3>'+esc(p.title)+'</h3><div class="kd2-card-m">'+esc(p.short)+'</div><span class="kd2-tag">'+esc(p.tag)+'</span></button>';
    }
    function metaRows(p){
      var r=[];
      if(p.role)r.push(['Role',p.role]); if(p.type)r.push(['Type',p.type]); if(p.year)r.push(['Year',p.year]);
      if(p.status)r.push(['Status',p.status]); if(p.tools)r.push(['Tools',p.tools]); if(p['with'])r.push(['With',p['with']]);
      if(p.award)r.push(['Award','<span class="aw">'+esc(p.award)+'</span>']);
      return r.map(function(kv){return '<div><b>'+kv[0]+'</b>'+(kv[0]==='Award'?kv[1]:esc(kv[1]))+'</div>';}).join('');
    }

    /* hero image */
    function slider(el,slides,opts){
      opts=opts||{}; var n=slides.length; if(!n) return;
      el.classList.add('kd2-slider');
      el.innerHTML='<div class="kd2-sl-track"'+(opts.ratio?' style="aspect-ratio:'+opts.ratio+'"':'')+'>'+slides.map(function(s,i){if(s.live){return '<a class="kd2-sl kd2-sl-live" href="'+s.href+'" target="_blank" rel="noopener" aria-label="'+esc(s.title+', opens the live model in a new tab')+'"><span class="kd2-live-poster" aria-hidden="true"><b>Little ORD</b><small>Loading the live model</small></span><iframe data-src="'+s.live+'" title="'+esc(s.title)+' live preview" tabindex="-1" aria-hidden="true" loading="eager"></iframe><span class="kd2-live-badge"><i></i>Live</span><span class="kd2-sl-cap"><b>'+esc(s.title)+'</b><small>'+esc(s.cap)+'</small></span><span class="kd2-live-open">Open the live model &#8599;</span></a>';} var tag=s.open?'button':'div'; return '<'+tag+' class="kd2-sl"'+(s.open?' data-open="'+s.open+'"':'')+' aria-label="'+esc(s.title||'')+'"><img src="'+s.src+'" alt="'+esc(s.alt||s.title||'')+'"'+(i>1?' loading="lazy"':'')+'>'+(s.title||s.cap?'<span class="kd2-sl-cap">'+(s.title?'<b>'+esc(s.title)+'</b>':'')+(s.cap?'<small>'+esc(s.cap)+'</small>':'')+'</span>':'')+'</'+tag+'>';}).join('')+'</div>'+(n>1?'<div class="kd2-sl-ui"><button class="kd2-sl-arrow" data-dir="-1" aria-label="Previous">&larr;</button><div class="kd2-sl-dots">'+slides.map(function(s,i){return '<button class="kd2-sl-dot'+(i?'':' on')+'" data-i="'+i+'" aria-label="Slide '+(i+1)+'"></button>';}).join('')+'</div><button class="kd2-sl-arrow" data-dir="1" aria-label="Next">&rarr;</button></div>':'');
      var items=el.querySelectorAll('.kd2-sl'), dots=el.querySelectorAll('.kd2-sl-dot'), si=0, timer=null;
      function go(i){si=(i+n)%n; Array.prototype.forEach.call(items,function(s,k){s.style.opacity=k===si?1:0; s.style.zIndex=k===si?2:1;}); Array.prototype.forEach.call(dots,function(d,k){d.classList.toggle('on',k===si);});}
      function auto(){ clearTimeout(timer); if(rm||!opts.auto||n<2) return; timer=setTimeout(function(){go(si+1); auto();},(slides[si]&&slides[si].dwell)||opts.auto); }
      go(0); auto();
      el.addEventListener('click',function(e){var a=e.target.closest('.kd2-sl-arrow'); if(a){e.preventDefault(); go(si+ +a.getAttribute('data-dir')); auto(); return;} var d=e.target.closest('.kd2-sl-dot'); if(d){e.preventDefault(); go(+d.getAttribute('data-i')); auto();}});
      el.addEventListener('mouseenter',function(){clearTimeout(timer);}); el.addEventListener('mouseleave',auto);
      var tx=null; el.addEventListener('touchstart',function(e){tx=e.touches[0].clientX;},{passive:true});
      el.addEventListener('touchend',function(e){if(tx==null)return; var dx=e.changedTouches[0].clientX-tx; tx=null; if(Math.abs(dx)>40){go(si+(dx<0?1:-1)); auto();}});
    }
    /* live Little ORD slide: style + load the frame after the page settles */
    function liveSlide(root){
      var f=root.querySelector('.kd2-sl-live iframe'); if(!f) return;
      if(!document.getElementById('kd2-live-css')){
        var cs=document.createElement('style'); cs.id='kd2-live-css';
        cs.textContent='.kd2 .kd2-sl-live{color:inherit;text-decoration:none;overflow:hidden;background:#d9e0e4}'+
          '.kd2 .kd2-sl-live iframe{position:absolute;top:0;left:0;width:150%;height:150%;border:0;transform:scale(.6667);transform-origin:0 0;pointer-events:none;opacity:0;transition:opacity .6s ease}'+
          '.kd2 .kd2-sl-live iframe.on{opacity:1}'+
          '.kd2 .kd2-live-poster{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:var(--blue-deep,#0a0f3d);color:#fff}'+
          '.kd2 .kd2-live-poster b{font-family:var(--display,inherit);font-size:28px;line-height:1}'+
          '.kd2 .kd2-live-poster small{font-family:var(--mono,monospace);font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.7}'+
          '.kd2 .kd2-live-badge{position:absolute;top:12px;right:12px;z-index:3;display:inline-flex;align-items:center;gap:6px;background:var(--blue-deep,#0a0f3d);color:#fff;font-family:var(--mono,monospace);font-size:10px;letter-spacing:.12em;text-transform:uppercase;padding:6px 10px;border-radius:999px}'+
          '.kd2 .kd2-live-badge i{width:7px;height:7px;border-radius:999px;background:var(--yellow,#ffd23f);animation:kd2pulse 1.6s ease-in-out infinite}'+
          '@keyframes kd2pulse{0%,100%{opacity:1}50%{opacity:.25}}'+
          '.kd2 .kd2-sl-live .kd2-sl-cap{z-index:3}'+
          '.kd2 .kd2-live-open{position:absolute;right:12px;bottom:12px;z-index:3;background:#fff;color:var(--blue-deep,#0a0f3d);font-size:12px;font-weight:600;padding:8px 12px;border-radius:999px;opacity:0;transform:translateY(4px);transition:opacity .2s,transform .2s}'+
          '.kd2 .kd2-sl-live:hover .kd2-live-open,.kd2 .kd2-sl-live:focus-visible .kd2-live-open{opacity:1;transform:none}'+
          '@media (hover:none){.kd2 .kd2-live-open{opacity:1;transform:none}}'+
          '@media (prefers-reduced-motion:reduce){.kd2 .kd2-live-badge i{animation:none}}';
        document.head.appendChild(cs);
      }
      function load(){ if(f.getAttribute('src')) return; f.addEventListener('load',function(){f.classList.add('on');}); f.setAttribute('src',f.getAttribute('data-src')); }
      if(document.readyState==='complete') setTimeout(load,300); else addEventListener('load',function(){setTimeout(load,300);});
    }
    var sl=$('kd-slider');
    if(sl){
      var pool=['hydralamp','bloom','bridge','smoke','sa-pickleball','olympic-park','boot','grippy','home-addition','tea-house','flotation','private-school','pocket-park','dyson'].map(function(id){return byId[id];}).filter(Boolean);
      var LIVE={live:'https://alexkarshis-little-ord.static.hf.space/',href:'https://huggingface.co/spaces/Alexkarshis/little-ord',title:'Little ORD',cap:'Live O\'Hare model \u00b7 personal project',dwell:9000};
      slider(sl,[LIVE].concat(pool.map(function(p){return {src:p.thumb,alt:p.alt||p.title,title:p.title,cap:p.tag,open:p.id};})),{auto:4200});
      liveSlide(sl);
    }

    /* gallery pages (interiors, prints, murals, graphics) */
    var pg=$('kd-page');
    if(pg){
      fetch(PAGES_URL).then(function(r){return r.json();}).then(function(PG){
        var data=PG[pg.getAttribute('data-page')]; if(!data) return;
        var html=data.items.map(function(it,i){
          return '<article class="kd2-feat'+(i%2?' kd2-feat-rev':'')+' kd2-rv"><div class="kd2-feat-media" data-sl="'+i+'"></div><div class="kd2-feat-body"><span class="kd2-eyebrow">'+esc(it.tag||'')+'</span><h3>'+esc(it.t)+'</h3><p>'+esc(it.p||'')+'</p><div class="kd2-btns">'+(it.open&&byId[it.open]?'<button class="kd2-btn kd2-btn-outline" data-open="'+it.open+'">Project details</button>':'')+(it.link?'<a class="kd2-btn kd2-btn-yellow" href="'+it.link+'" target="_blank" rel="noopener">'+esc(it.linkt||'Open')+'</a>':'')+'</div></div></article>';
        }).join('');
        if(data.groups){ html+='<div class="kd2-groups">'+data.groups.map(function(g,i){return '<div class="kd2-group-card kd2-rv"><div class="kd2-feat-media" data-gl="'+i+'"></div><h4>'+esc(g.t)+'</h4><p>'+esc(g.p||'')+'</p></div>';}).join('')+'</div>'; }
        if(data.recent){ html+='<div class="kd2-subhead" style="margin-top:56px">Recent prints <small>commissions, experiments, and gifts</small></div><div class="kd2-masonry">'+data.recent.map(function(r){return r.imgs.map(function(im,k){return '<figure class="kd2-mtile kd2-rv"><img src="'+im.src+'" alt="'+esc(r.t+': '+(im.cap||''))+'" ><figcaption><b>'+esc(r.t)+'</b><span>'+esc(im.cap||r.sub||'')+'</span></figcaption></figure>';}).join('');}).join('')+'</div>'; }
        pg.innerHTML=html;
        Array.prototype.forEach.call(pg.querySelectorAll('[data-sl]'),function(el){var it=data.items[+el.getAttribute('data-sl')]; slider(el,it.imgs.map(function(u,k){return {src:u,alt:it.t+' image '+(k+1)};}),{auto:0,ratio:'4/3'});});
        Array.prototype.forEach.call(pg.querySelectorAll('[data-gl]'),function(el){var g=data.groups[+el.getAttribute('data-gl')]; slider(el,g.imgs.map(function(u,k){return {src:u,alt:g.t+' image '+(k+1)};}),{auto:0,ratio:'4/3'});});
        reveals();
      }).catch(function(e){console.error('KD pages',e);});
    }

    /* selected work (home) */
    var sel=$('kd-sel');
    if(sel){ sel.innerHTML=['glowbar','picklr','office-suites','vet-ground-up','hydralamp','sa-pickleball','bloom'].map(function(id,i){return card(byId[id],i===0||i===5);}).join(''); }

    /* architecture list with chips */
    var chips=$('kd-chips'), list=$('kd-arch');
    if(chips&&list){
      var groups=['Retail & F&B','Recreation','Healthcare & Education','Commercial','Residential'], filter='All';
      function renderChips(){
        var counts={All:arch.length}; groups.forEach(function(g){counts[g]=arch.filter(function(p){return p.group===g;}).length;});
        chips.innerHTML=['All'].concat(groups).map(function(g){return '<button class="kd2-chip" data-f="'+esc(g)+'" aria-pressed="'+(g===filter)+'">'+esc(g)+'<span class="n">'+counts[g]+'</span></button>';}).join('');
      }
      function renderArch(){
        var gs=filter==='All'?groups:[filter];
        list.innerHTML=gs.map(function(g){
          var items=arch.filter(function(p){return p.group===g;}); if(!items.length)return '';
          return '<div class="kd2-group"><h3>'+esc(g)+'</h3><div class="kd2-group-sub">'+esc(D.groupSubs[g]||'')+'</div>'+items.map(function(p){return '<button class="kd2-row" data-open="'+p.id+'"><div class="kd2-ph"><img src="'+p.thumb+'" alt="'+esc(p.alt||p.title)+'" loading="lazy"></div><div><h4>'+esc(p.title)+'</h4><p>'+esc(p.short)+'</p></div><div class="kd2-meta">'+metaRows(p)+'</div></button>';}).join('')+'</div>';
        }).join('')||'<div class="kd2-empty">Nothing in this category yet.</div>';
      }
      chips.addEventListener('click',function(e){var b=e.target.closest('.kd2-chip');if(!b)return;filter=b.getAttribute('data-f');renderChips();renderArch();});
      renderChips(); renderArch();
    }

    /* product page */
    var hy=$('kd-hydra'), h=byId.hydralamp;
    if(hy&&h) hy.innerHTML='<div class="kd2-ph"><img src="'+h.thumb+'" alt="'+esc(h.alt)+'"></div><div><span class="kd2-eyebrow">Kickstarter funded · on Amazon</span><h3>'+esc(h.title)+'</h3><p>'+esc(h.desc)+'</p><div class="kd2-btns"><a class="kd2-btn kd2-btn-yellow" href="https://www.amazon.com/s?k=HydraLamp" target="_blank" rel="noopener">Buy on Amazon</a><button class="kd2-btn kd2-btn-outline" data-open="hydralamp">Project details</button></div></div>';
    var gr=$('kd-grippy'), g=byId.grippy;
    if(gr&&g) gr.innerHTML='<div class="kd2-ph"><img src="'+g.thumb+'" alt="Grippy 3D-printed case in hand"></div><div><span class="kd2-eyebrow">Queer Mixed Media · 3D printed, hand finished</span><h3>'+esc(g.title)+'</h3><p>'+esc(g.desc)+'</p><div class="kd2-btns"><a class="kd2-btn kd2-btn-yellow" href="https://www.queermixedmedia.com/" target="_blank" rel="noopener">See it at QMM</a><button class="kd2-btn kd2-btn-outline" data-open="grippy">Project details</button></div></div>';
    var cg=$('kd-client'); if(cg) cg.innerHTML=P.filter(function(p){return p.sec==='client';}).map(function(p){return card(p);}).join('');
    var ug=$('kd-uni'); if(ug) ug.innerHTML=P.filter(function(p){return p.sec==='uni';}).map(function(p){return card(p);}).join('');
    var pr=$('kd-prints'); if(pr) pr.innerHTML=(D.prints||[]).map(function(u,i){return '<img src="'+u+'" alt="3D print '+(i+1)+'" loading="lazy">';}).join('');

    /* process steps */
    var stepsEl=$('kd-steps'), body=$('kd-step-body');
    if(stepsEl&&body){
      var steps=D.steps, si=0;
      function renderSteps(){
        stepsEl.innerHTML=steps.map(function(s,i){return '<button class="kd2-step" role="tab" aria-selected="'+(i===si)+'" data-i="'+i+'"><div class="k">0'+(i+1)+'</div><h4>'+esc(s.t)+'</h4></button>';}).join('');
        var s=steps[si]; body.innerHTML='<div><h3>'+esc(s.h)+'</h3><p>'+esc(s.p)+'</p></div><div class="tools"><div class="kd2-eyebrow" style="margin-bottom:6px">What it looks like</div>'+s.tools.map(esc).join('<br>')+'</div>';
      }
      stepsEl.addEventListener('click',function(e){var b=e.target.closest('.kd2-step');if(!b)return;si=+b.getAttribute('data-i');renderSteps();});
      renderSteps();
    }

    /* detail panel */
    var pBody=$('kd-p-body'), cur=null, lastFocus=null;
    function order(p){return p.cat==='arch'?arch:P.filter(function(x){return x.cat==='prod';});}
    function open(id,push){
      var p=byId[id]; if(!p)return; cur=id; lastFocus=document.activeElement;
      var l=order(p), i=l.indexOf(p), prev=l[(i-1+l.length)%l.length], next=l[(i+1)%l.length];
      var shots=(p.shots||[]).map(function(u,k){return '<img src="'+u+'" alt="'+esc(p.title)+' image '+(k+1)+'" loading="lazy">';}).join('');
      $('kd-p-ey').textContent=(p.cat==='arch'?'Architecture · ':'Product · ')+p.tag;
      var vid=p.video?'<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/'+p.video+'?rel=0" title="'+esc(p.title)+' video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>':'';
      var lnk=(p.links&&p.links.length)?'<div class="lnks">'+p.links.map(function(l){return '<a href="'+l.u+'" target="_blank" rel="noopener">'+esc(l.t)+' &#8599;</a>';}).join('')+'</div>':'';
      pBody.innerHTML='<h2>'+esc(p.title)+'</h2><p class="lede">'+esc(p.desc)+'</p><div class="kd2-meta">'+metaRows(p)+'</div>'+vid+'<div class="imgs">'+shots+'</div>'+lnk+'<div class="nav2"><button data-open="'+prev.id+'">&larr; '+esc(prev.title)+'</button><button data-open="'+next.id+'" style="text-align:right">'+esc(next.title)+' &rarr;</button></div>';
      pBody.scrollTop=0; panel.classList.add('show'); scrim.classList.add('show'); panel.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
      if(push!==false) try{history.replaceState(null,'','#p='+id);}catch(e){}
      $('kd-p-x').focus();
    }
    function close(){ panel.classList.remove('show'); scrim.classList.remove('show'); panel.setAttribute('aria-hidden','true'); document.body.style.overflow=''; cur=null; try{history.replaceState(null,'',location.pathname+location.search);}catch(e){} if(lastFocus&&lastFocus.focus)lastFocus.focus(); }
    document.addEventListener('click',function(e){var b=e.target.closest('[data-open]');if(b){e.preventDefault();open(b.getAttribute('data-open'));}});
    $('kd-p-x').addEventListener('click',close); scrim.addEventListener('click',close);
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&cur)close();});
    var m=location.hash.match(/^#p=([\w-]+)/); if(m&&byId[m[1]])open(m[1],false);

    reveals();
  }
})();
