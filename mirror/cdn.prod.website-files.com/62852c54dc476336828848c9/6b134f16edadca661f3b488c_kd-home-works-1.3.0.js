/* Karshis Designs home page: hand drawings + early work sections, photo in About, Process moved lower. Runs alongside kd-site-v6.js. */
(function(){
  var U='https://cdn.prod.website-files.com/62852c54dc476336828848c9/6b134eadf73acef904b27adc_kd-projects-v9.json', PHOTO='https://cdn.prod.website-files.com/62852c54dc476336828848c9/62bc8a5592de90ea50f3303b_Screen%20Shot%202022-06-29%20at%2012.22.17%20PM.png';
  var DRAW=['early-hand-drawings',[[0,'big'],[1,'big'],[4,'tall'],[2,''],[3,''],[5,'tall fl'],[21,''],[25,'']]];
  var EARLY=['early-tom-daley-house','early-castiglion','early-screen-house','early-magic-bridge','early-ubrica','early-raffia-x-bridge'];
  function e(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function css(){
    var st=document.createElement('style');
    st.textContent='.kd2 .kd-hd-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:210px;grid-auto-flow:dense;gap:14px}'+
      '.kd2 .kd-hd{display:block;width:100%;height:100%;background:#fff;border:1px solid var(--line);border-radius:6px;overflow:hidden;padding:10px;cursor:zoom-in}'+
      '.kd2 .kd-hd.big{grid-column:span 2;grid-row:span 2}'+
      '.kd2 .kd-hd.tall{grid-row:span 2;background:#1c1c1c;border-color:#1c1c1c}'+
      '.kd2 .kd-hd.fl{background:#5b5454;border-color:#5b5454}'+
      '.kd2 .kd-hd img{width:100%;height:100%;object-fit:contain;display:block;transition:transform .5s cubic-bezier(.2,.7,.2,1)}'+
      '.kd2 .kd-hd:hover img{transform:scale(1.04)}'+
      '.kd2 .kd-about-photo{width:100%;max-width:360px;aspect-ratio:1;object-fit:cover;border-radius:6px;margin-top:22px;display:block}'+
      '@media (max-width:860px){.kd2 .kd-hd-grid{grid-template-columns:repeat(2,1fr);grid-auto-rows:160px}}';
    document.head.appendChild(st);
  }
  function head(eyebrow,title,linkHtml){return '<div class="kd2-sec-head kd2-rv in"><div><div class="kd2-eyebrow">'+e(eyebrow)+'</div><h2 class="kd2-h2">'+e(title)+'</h2></div>'+linkHtml+'</div>';}
  function card(p){return '<button class="kd2-card" data-open="'+e(p.id)+'"><div class="kd2-ph"><img src="'+e(p.thumb)+'" alt="'+e(p.alt||p.title)+'" loading="lazy"></div><h3>'+e(p.title)+'</h3><div class="kd2-card-m">'+e(p.short)+'</div><span class="kd2-tag">'+e(p.tag)+'</span></button>';}
  function go(D){
    if(document.getElementById('kd-hand')) return;
    var by={}; D.projects.forEach(function(p){by[p.id]=p;});
    var work=document.getElementById('work'); if(!work) return;
    css();
    var after=work;
    var hd=by[DRAW[0]];
    if(hd&&hd.shots&&hd.shots.length){
      var s1=document.createElement('section'); s1.className='kd2-section kd2-paper-2'; s1.id='kd-hand';
      s1.innerHTML='<div class="kd2-wrap">'+head('Hand drawings','Drawn by hand','<button class="kd2-link" data-open="'+e(hd.id)+'">See all '+hd.shots.length+' drawings →</button>')+
        '<div class="kd-hd-grid">'+DRAW[1].filter(function(t){return hd.shots[t[0]];}).map(function(t){return '<button class="kd-hd '+t[1]+'" data-open="'+e(hd.id)+'" aria-label="Open hand drawings"><img src="'+e(hd.shots[t[0]])+'" alt="Drawing by Alexander Karshis" loading="lazy"></button>';}).join('')+'</div></div>';
      after.parentNode.insertBefore(s1,after.nextSibling); after=s1;
    }
    var ew=EARLY.map(function(id){return by[id];}).filter(Boolean);
    if(ew.length){
      var s2=document.createElement('section'); s2.className='kd2-section kd2-paper'; s2.id='kd-early';
      s2.innerHTML='<div class="kd2-wrap">'+head('Early work, 2014–2018','Studio projects from Texas A&M and Italy','<a class="kd2-link" href="/architecturaldesign">All early work →</a>')+
        '<div class="kd2-grid">'+ew.map(card).join('')+'</div></div>';
      after.parentNode.insertBefore(s2,after.nextSibling);
    }
    var about=document.getElementById('about');
    if(about&&!about.querySelector('.kd-about-photo')){
      var col=about.querySelector('.kd2-rv');
      if(col){var im=document.createElement('img'); im.className='kd-about-photo'; im.src=PHOTO; im.alt='Alexander Karshis'; im.loading='lazy'; col.appendChild(im);}
    }
    var proc=document.getElementById('process');
    if(proc&&about&&about.parentNode) about.parentNode.insertBefore(proc,about.nextSibling);
  }
  var t=0;
  (function w(){
    var sel=document.getElementById('kd-sel');
    if(sel&&sel.children.length){
      var r=document.querySelector('.kd2');
      fetch((r&&r.getAttribute('data-kd'))||U).then(function(x){return x.json();}).then(go).catch(function(){});
      return;
    }
    if(++t<120) setTimeout(w,125);
  })();
})();
