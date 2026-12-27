{
const $=i=>document.getElementById(i),YEAR=2027;
const LINES={r:["Roscoe Village and Lincoln Square","#7a4526"],n:["Andersonville, Edgewater and Uptown","#b8122f"],p:["Northalsted, Lakeview and Lincoln Park","#57389c"],d:["Downtown and Gold Coast","#0b62ad"],w:["West Town, Logan and Garfield Park","#0a7a43"],s:["Pilsen and the South Side","#b8430a"]};
const TAGS={free:"Free",dog:"Dogs welcome"};
const fmt=(d,o)=>d.toLocaleDateString("en-US",o),md={month:"short",day:"numeric"};
STOPS.forEach((o,i)=>{o.i=i+1;o.c=LINES[o.z][1];o.from=new Date(YEAR,0,4+i*7);o.to=new Date(YEAR,0,10+i*7);o.span=`${fmt(o.from,md)} to ${fmt(o.to,md)}`;
 const w=Math.max(...o.n.split(/[\s&]+/).map(x=>x.length));o.fit=126/w; // widest word sets the lettering size
 o.hub=o.z=="d"&&!!o.xy&&o.xy[1]<1300;o.ask=/guess|posted|confirmed|check|guarantee|call|closed until|closed now|closed for winter|reopen|for sale|book ahead/i.test(o.chk)});
const today=new Date();today.setHours(0,0,0,0);
const now=STOPS.findIndex(o=>today<=o.to)+1||52,started=today>=STOPS[0].from;
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
let been={},ready=false,sel=now,filt="all",view="week",shown=null;

/* drawings */
let uid=0;
const art=o=>{const k="w"+(++uid),f="M12 0H188V6H194V12H200V128H194V134H188V140H12V134H6V128H0V12H6V6H12z";
 let r="";for(let i=0;i<18;i++){const a=i*20*Math.PI/180,b=a+.17;r+=`M100 74L${(100+260*Math.cos(a)).toFixed(0)} ${(74+260*Math.sin(a)).toFixed(0)}L${(100+260*Math.cos(b)).toFixed(0)} ${(74+260*Math.sin(b)).toFixed(0)}z`}
 return `<svg class="art" viewBox="-6 -6 212 152" aria-hidden="true"><path d="${f}" fill="${o.c}"/><path d="${f}" fill="#000" opacity=".24"/><clipPath id="${k}"><path d="${f}"/></clipPath><g clip-path="url(#${k})"><path d="${r}" fill="#fff" opacity=".07"/><g transform="translate(0 5)">${M[o.m]()}</g></g><path d="${f}" fill="none" stroke="#f4bb3a" stroke-width="3"/><path d="M15 5H185V11H189V15H195V125H189V129H185V135H15V129H11V125H5V15H11V11H15z" fill="none" stroke="#f4bb3a" stroke-width="1"/></svg>`};
const thumb=(s,w)=>s.replace("/960px-",`/${w}px-`);
const NOT={n:"Close by, not the spot itself.",l:"Not theirs, just the idea."};
const img=(x,w,extra="")=>`<img src="${thumb(x.s,w)}" alt="${x.a}" loading="lazy" decoding="async" style="object-position:${x.o}" ${extra}onerror="this.closest('[data-shot]').classList.add('gone')">`;
const credit=x=>`${x.c||NOT[x.k]?`<b>${x.c||NOT[x.k]}</b> `:""}<a href="${x.p}" target="_blank" rel="noopener">Photo${x.y?" "+x.y:""}: ${x.b}, ${x.l}</a>`;
const win=(o,x,w)=>`<div class="win" ${x?"data-shot":""}>${art(o)}${x?`<div class="shot">${img(x,w)}</div>`:""}</div>`;
const QS=["Not a queer spot","A queer thread","Queer-owned or regular queer nights","Queer through and through"];
const meter=q=>`<span class="meter" role="img" aria-label="${q} out of 3">${[1,2,3].map(k=>`<i${k<=q?' class="on"':""}></i>`).join("")}</span>`;
const pics=o=>"https://www.google.com/search?udm=2&q="+encodeURIComponent((o.g||o.n+" "+o.hood)+" Chicago");
// Google Calendar link: the stop's own date, or the Saturday of its week
const cal=o=>{const [d,a,z,last]=o.cal||[],pad=n=>String(n).padStart(2,"0"),ymd=t=>`${t.getFullYear()}${pad(t.getMonth()+1)}${pad(t.getDate())}`,day=d?new Date(YEAR,d.slice(0,2)-1,+d.slice(2)):new Date(YEAR,0,9+(o.i-1)*7);let from=ymd(day),to;
 if(a){const e=new Date(day);if(z<a)e.setDate(e.getDate()+1);from+=`T${a}00`;to=`${ymd(e)}T${z}00`}else{const e=last?new Date(YEAR,last.slice(0,2)-1,+last.slice(2)):new Date(day);e.setDate(e.getDate()+1);to=ymd(e)}
 return "https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=America/Chicago&text="+encodeURIComponent(o.n+(/probably/i.test(o.when)?" (check the date)":""))+`&dates=${from}/${to}&location=`+encodeURIComponent(o.at+", Chicago")+"&details="+encodeURIComponent(`${o.why}\n\nWhen: ${o.when}\nCost: ${o.price}${o.chk?"\n"+o.chk:""}\n\nhttps://karshisdesigns.com/52/#week-${o.i}`)};
// other stops you could walk to, leaving out events that only happen on certain dates
const walk=(a,b)=>Math.round((Math.abs(a.xy[0]-b.xy[0])+Math.abs(a.xy[1]-b.xy[1]))/40); // 800 to the mile, 20 minutes a mile
const near=o=>!o.xy?[]:STOPS.filter(p=>p!=o&&p.xy&&!p.ev&&(!p.sea||o.i>=p.sea[0]&&o.i<=p.sea[1])&&walk(o,p)<=20).sort((p,r)=>walk(o,p)-walk(o,r)).slice(0,2);
const nearby=o=>{const l=near(o);return l.length?`<section><h3>While you're there</h3><div class="near">${l.map(p=>{const m=walk(o,p);return `<button data-open="${p.i}" style="--c:${p.c}"><span class="th">${win(p,p.ph.find(x=>x.k!="l"),250)}</span><span><b>${p.n}</b><small>${m<3?"Right by it":`About ${m} min on foot`}</small></span></button>`}).join("")}</div></section>`:""};
const dir=o=>"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent((/^(queen|pops|handbag|cgmc|aboutface|hambingo|charlies|falala|shedd|reeling|southside)$/.test(o.id)?"":o.n+", ")+o.at+", Chicago");
const stamp='<div class="stamp"><span>Been</span><small></small></div>';
const inner=o=>{const [x,...more]=o.ph;return `<div class="pic"><div class="hold">${win(o,x,960)}${stamp}</div>${x?`<p class="cred">${credit(x)}</p>`:""}</div><div class="name"><div class="wk"><span>Week ${o.i}</span><span>${o.span}</span></div><h2>${o.n}</h2><p class="what">${o.what}</p></div>
<div class="ticket"><section><h3>Why go</h3><p class="why">${o.why}</p></section><section><h3>What you'll see</h3><ul class="see">${o.see.map(t=>`<li>${t}</li>`).join("")}</ul></section>${more.length?`<div class="more">${more.map(y=>`<figure data-shot><div class="ph">${img(y,500)}</div><figcaption>${credit(y)}</figcaption></figure>`).join("")}</div>`:""}<section class="queer q${o.q}"><h3>How queer is it? ${meter(o.q)}</h3><p>${o.q?`<b>${QS[o.q]}.</b> ${o.qw}`:"Not specifically. We found nothing queer about it, so it's here for its own sake."}</p></section><dl><dt>Go</dt><dd>${o.when}</dd><dt>Cost</dt><dd>${o.price}</dd><dt>Where</dt><dd>${o.at}${o.hood=="Citywide"?"":", "+o.hood}</dd></dl>${o.chk?`<p class="chk"><b>${o.ask?"Check first.":"Good to know."}</b> ${o.chk}</p>`:""}${o.t.length?`<div class="tags">${o.t.map(t=>`<span>${TAGS[t]}</span>`).join("")}</div>`:""}
${nearby(o)}
<div class="acts"><button class="big punch" data-punch="${o.i}" disabled>Punch this ticket</button><a class="big line" href="${pics(o)}" target="_blank" rel="noopener">More photos</a><a class="big line" href="${o.url}" target="_blank" rel="noopener">Website</a><a class="big line cal" href="${cal(o)}" target="_blank" rel="noopener">Add to calendar</a>${o.xy?`<a class="big line dirs" href="${dir(o)}" target="_blank" rel="noopener">Directions</a>`:""}</div></div>`};
const sty=o=>`--c:${o.c};--fs:${o.fit.toFixed(1)}vw;--fd:${(o.fit*.43).toFixed(2)}vw;--fk:${(o.fit*4.6).toFixed(0)}px;--ps:${o.fit.toFixed(1)}cqw`;

/* week */
const deck=$("deck"),strip=$("strip");
deck.innerHTML=STOPS.map(o=>`<article class="stop" data-w="${o.i}" style="${sty(o)}" aria-label="Week ${o.i}, ${o.n}">${inner(o)}</article>`).join("");
strip.innerHTML=STOPS.map(o=>`<button data-w="${o.i}" data-jump="${o.i}" style="--c:${o.c}" aria-label="Week ${o.i}, ${o.n}"><span>${o.i}</span></button>`).join("");
function mark(i,smooth){sel=i;strip.querySelector("[aria-current]")?.removeAttribute("aria-current");const b=strip.children[i-1];b.setAttribute("aria-current","true");
 strip.scrollTo({left:b.offsetLeft+b.offsetWidth/2-strip.clientWidth/2,behavior:smooth&&!calm?"smooth":"auto"});
 STOPS.forEach((o,k)=>deck.children[k].inert=k!=i-1);if(view=="week")hash("week-"+i)}
function jump(i,smooth){i=Math.min(52,Math.max(1,i));const far=Math.abs(i-sel)>3;deck.scrollTo({left:(i-1)*deck.clientWidth,behavior:smooth&&!far&&!calm?"smooth":"auto"});mark(i,smooth)}
let settle;deck.addEventListener("scroll",()=>{clearTimeout(settle);settle=setTimeout(()=>{if(!deck.clientWidth)return;const i=Math.round(deck.scrollLeft/deck.clientWidth)+1;if(i!=sel&&i>0&&i<53)mark(i,true)},90)},{passive:true});
let dw=0;const deckRO=new ResizeObserver(()=>{if(deck.clientWidth&&deck.clientWidth!=dw){dw=deck.clientWidth;jump(sel)}});deckRO.observe(deck);

/* year */
let mon=-1;$("line").innerHTML=STOPS.map(o=>{let h="";if(o.from.getMonth()!=mon){mon=o.from.getMonth();h=`<h2>${fmt(o.from,{month:"long"})}</h2>`}
 return h+`<button class="row${o.i==now?" now":""}" data-w="${o.i}" data-open="${o.i}" style="--c:${o.c}"><span class="dot">${o.i}</span><span><b>${o.n}</b><small>${o.i==now?(started?"This week, ":"First stop, "):""}${o.span}</small>${o.q>1?meter(o.q):""}</span><span class="th">${win(o,o.ph.find(x=>x.k!="l"),250)}</span></button>`}).join("");

/* posters */
const FILT=[["all","All"],["todo","Not yet"],["been","Been"],["queer","Queer picks"],["q3","Most queer"],["free","Free"],["dog","Dogs welcome"],["chk","Check first"],...Object.entries(LINES).map(([k,v])=>[k,v[0]])];
const fits=o=>filt=="all"||(filt=="todo"?!been[o.i]:filt=="been"?!!been[o.i]:filt=="chk"?o.ask:filt=="queer"?o.q>1:filt=="q3"?o.q==3:LINES[filt]?o.z==filt:o.t.includes(filt));
$("chips").innerHTML=FILT.map(([k,v])=>`<button data-filt="${k}" aria-pressed="${k=="all"}">${v}</button>`).join("");
$("wall").innerHTML=STOPS.map(o=>`<button class="post" data-w="${o.i}" data-open="${o.i}" style="${sty(o)}" aria-label="Week ${o.i}, ${o.n}, ${o.hood}. ${QS[o.q]}">${win(o,o.ph.find(x=>x.k!="l"),500)}<span class="cap"><b>${o.n}</b><small>${o.hood}</small>${o.q>1?meter(o.q):""}</span>${stamp}</button>`).join("");
$("spares").innerHTML=SPARES.map(x=>`<li>${x.ph?`<figure data-shot><div class="ph">${img(x.ph,500)}</div><figcaption>${credit(x.ph)}</figcaption></figure>`:""}<h3><a href="${x.u}" target="_blank" rel="noopener">${x.n}</a></h3>${x.q?meter(x.q):""}<p>${x.d}</p></li>`).join("");
const nq=STOPS.filter(o=>o.q>1).length;document.querySelectorAll("[data-nq]").forEach(e=>e.textContent=nq);
function sift(){let n=0;STOPS.forEach((o,k)=>{const y=fits(o);$("wall").children[k].hidden=!y;n+=y});$("found").textContent=n==52?"All 52, one for every week.":n?`${n} ${n==1?"stop":"stops"}.${filt=="q3"?" Queer spaces and events.":filt=="queer"?" Queer spaces, queer-owned places and regular queer nights.":""}`:filt=="been"?"Nothing punched yet. Your first stamp shows up here.":"Nothing here.";$("lucky").disabled=!n;
 document.querySelectorAll("[data-filt]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.filt==filt))}
function lucky(){let pool=STOPS.filter(o=>fits(o)&&!been[o.i]);if(!pool.length)pool=STOPS.filter(fits);if(!pool.length)return;const win=pool[Math.floor(Math.random()*pool.length)];
 if(calm)return open(win.i);let k=0;const wall=$("wall");$("lucky").disabled=true;
 const t=setInterval(()=>{wall.querySelector(".lit")?.classList.remove("lit");const o=k++<9?pool[Math.floor(Math.random()*pool.length)]:win,el=wall.children[o.i-1];el.classList.add("lit");
  if(k>9){clearInterval(t);el.scrollIntoView({block:"center",behavior:"smooth"});setTimeout(()=>{el.classList.remove("lit");$("lucky").disabled=false;open(win.i)},600)}},90)}

/* map, in Chicago address numbers: 800 to the mile, 0 at State and Madison */
const SHORE=[[-1050,7600],[-1010,7000],[-960,6400],[-930,5750],[-700,5500],[-650,5000],[-620,4650],[-250,4600],[-200,4350],[-480,4150],[-420,3700],[-170,3300],[-130,2800],[-120,2400],[20,2000],[140,1650],[90,1350],[180,1080],[330,900],[380,620],[1050,600],[1050,520],[420,470],[420,260],[520,150],[500,-500],[560,-1000],[1000,-1180],[960,-1350],[640,-1500],[700,-2200],[860,-3000],[1000,-3600],[1350,-4400]];
const RIVER=[[[420,340],[100,330],[-200,310],[-400,340],[-500,560],[-640,800],[-900,1150],[-960,1500],[-1350,1950],[-1700,2350],[-2050,2750],[-2500,3150],[-2720,3500],[-2850,4000],[-3000,4700],[-3080,5300],[-3150,6400],[-3150,20000]],[[-400,340],[-440,0],[-440,-800],[-330,-1300],[-480,-1750],[-950,-2250],[-1500,-2650],[-2300,-3000],[-3400,-3400],[-20000,-8000]]];
const RAIL=[["#7a4526",[[-3600,4800],[-3100,4760],[-2400,4700],[-1850,4680],[-1800,4000],[-1720,3420],[-1400,3400],[-960,3400],[-950,2000],[-800,1650],[-400,1500],[-300,800],[-260,200],[-200,150]]],["#b8122f",[[-1650,7600],[-1200,6550],[-1150,5500],[-1150,4600],[-950,3900],[-930,1900],[-650,1550],[-100,1200],[0,900],[0,-1200],[-200,-2200],[-220,-9500]]],["#0b62ad",[[-20000,6200],[-5200,4750],[-3900,3900],[-3450,3200],[-3200,2600],[-2300,2000],[-1550,1200],[-850,500],[-540,220],[0,190],[0,-500],[-600,-740],[-20000,-760]]],["#0a7a43",[[-20000,200],[-200,200],[100,170],[100,-480],[0,-900],[0,-6300]]]];
const HOODS=[["Rogers Park",-2500,6900],["Lincoln Square",-3750,5200],["Roscoe Village",-2150,3300],["Avondale",-3900,3150],["Logan Square",-3500,2050],["Garfield Park",-3450,-250],["Norwood Park",-6050,5550],["West Town",-2100,900],["Bridgeport",-1700,-3150],["Bronzeville",-900,-3900]];
const AREAS={city:[-6250,1150,7000,-5900],north:[-3700,250,6700,2200],down:[-560,480,1330,-560]};
let box=[...AREAS.city],cam=null,picked=null,area="city",anim;
const map=$("map");
function frame(a){const W=map.clientWidth||390,H=map.clientHeight||600,padT=70,padB=112;const s=Math.min((W-24)/(a[1]-a[0]),(H-padT-padB)/(a[2]-a[3]));return{s,x:(a[0]+a[1])/2-(W/2)/s,y:(a[2]+a[3])/2+(padT+(H-padT-padB)/2)/s}}
function draw(){const W=map.clientWidth||390,H=map.clientHeight||600;if(!cam)cam=frame(AREAS[area]);const{s}=cam,X=x=>+((x-cam.x)*s).toFixed(1),Y=y=>+((cam.y-y)*s).toFixed(1);
 const path=p=>"M"+p.map(q=>X(q[0])+" "+Y(q[1])).join("L");map.setAttribute("viewBox",`0 0 ${W} ${H}`);
 let h=`<path d="${path([[-20000,20000],[-1050,20000],...SHORE,[1350,-20000],[-20000,-20000]])}z" fill="var(--land)"/>`;
 const step=s>.2?100:s>.09?400:800;let g="";for(let v=-20000;v<=20000;v+=step){const x=X(v),y=Y(v);if(x>-9&&x<W+9)g+=`M${x} 0V${H}`;if(y>-9&&y<H+9)g+=`M0 ${y}H${W}`}
 h=`<defs><clipPath id="land"><path d="${path([[-20000,20000],[-1050,20000],...SHORE,[1350,-20000],[-20000,-20000]])}z"/></clipPath></defs>`+h+`<path d="${g}" stroke="var(--street)" stroke-width="1.5" clip-path="url(#land)"/>`;
 RIVER.forEach(r=>h+=`<path d="${path(r)}" fill="none" stroke="var(--water)" stroke-width="${Math.min(22,Math.max(5,70*s))}" stroke-linejoin="round" stroke-linecap="round"/>`);
 RAIL.forEach(([c,r])=>h+=`<path d="${path(r)}" fill="none" stroke="${c}" stroke-width="${s>.2?7:4}" stroke-linejoin="round" opacity=".55"/>`);
 h+=s<.2?`<text class="lake" text-anchor="middle" transform="translate(${Math.min(W-26,X(1100))} ${Y(1900)}) rotate(90)">Lake Michigan</text>`:`<text class="lake" text-anchor="middle" transform="translate(${W-22} ${Math.max(150,Y(1180))}) rotate(90)">Lake</text>`;
 const pack=s<.16,list=STOPS.filter(o=>o.xy&&!(pack&&o.hub)),P=list.map(o=>({o,x:X(o.xy[0]),y:Y(o.xy[1])}));let hub=null;
 if(pack){const n=STOPS.filter(o=>o.hub).length;hub={x:X(60),y:Y(330),n};}
 for(let k=0;k<60;k++){for(let a=0;a<P.length;a++){for(let b=a+1;b<P.length;b++){let dx=P[b].x-P[a].x,dy=P[b].y-P[a].y,d=Math.hypot(dx,dy)||.1;if(d<29){if(d<.2){dx=1;dy=a%2?1:-1;d=1.4}const m=(29-d)/2/d;P[a].x-=dx*m;P[a].y-=dy*m;P[b].x+=dx*m;P[b].y+=dy*m}}
  if(hub){const dx=P[a].x-hub.x,dy=P[a].y-hub.y,d=Math.hypot(dx,dy)||1;if(d<40){P[a].x+=dx/d*(40-d);P[a].y+=dy/d*(40-d)}}}}
 if(s<.2)HOODS.forEach(([t,x,y])=>{const cx=X(x),cy=Y(y),w=t.length*3.8+16;if(!P.some(p=>Math.abs(p.x-cx)<w&&Math.abs(p.y-cy+4)<21)&&!(hub&&Math.hypot(hub.x-cx,hub.y-cy)<w+16))h+=`<text class="hood" x="${cx}" y="${cy}" text-anchor="middle">${t}</text>`});
 if(hub)h+=`<g class="pin" data-hub role="button" tabindex="0" aria-label="Zoom in on ${hub.n} downtown stops"><circle cx="${hub.x}" cy="${hub.y}" r="25" fill="${LINES.d[1]}" stroke="#f4bb3a" stroke-width="4"/><text x="${hub.x}" y="${hub.y+6}" text-anchor="middle" fill="#fff" style="font-size:18px">${hub.n}</text></g>`;
 P.sort((a,b)=>(a.o.i==picked)-(b.o.i==picked)).forEach(({o,x,y})=>{const on=o.i==picked,r=on?19:13,b=been[o.i];h+=`<g class="pin" data-pin="${o.i}" role="button" tabindex="0" aria-label="Week ${o.i}, ${o.n}${b?", been":""}"><circle cx="${x}" cy="${y}" r="22" fill="#000" fill-opacity="0"/><circle cx="${x}" cy="${y}" r="${r}" fill="${on?"#f4bb3a":b?o.c:"#fff"}" stroke="${on?"#10202b":o.c}" stroke-width="4"/><text x="${x}" y="${y+4.5}" text-anchor="middle" fill="${b&&!on?"#fff":"#10202b"}">${o.i}</text></g>`});
 map.innerHTML=h}
function fly(k){area=k;document.querySelectorAll("[data-area]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.area==k));const to=frame(AREAS[k]);cancelAnimationFrame(anim);if(calm||!cam){cam=to;return draw()}
 const fr={...cam},W=map.clientWidth/2,H=map.clientHeight/2,c=v=>[v.x+W/v.s,v.y-H/v.s],A=c(fr),B=c(to),t0=performance.now();
 const go=t=>{const u=Math.min(1,(t-t0)/450),e=1-(1-u)**3,s=fr.s*(to.s/fr.s)**e,q=to.s==fr.s?e:(1/s-1/fr.s)/(1/to.s-1/fr.s);cam={s,x:A[0]+(B[0]-A[0])*q-W/s,y:A[1]+(B[1]-A[1])*q+H/s};draw();if(u<1)anim=requestAnimationFrame(go);else{cam=to;draw()}};anim=requestAnimationFrame(go)}
function zoomAt(px,py,k){const s=Math.min(1.2,Math.max(.035,cam.s*k)),x=cam.x+px/cam.s,y=cam.y-py/cam.s;cam={s,x:x-px/s,y:y+py/s};document.querySelectorAll("[data-area]").forEach(b=>b.setAttribute("aria-pressed","false"));draw()}
function pin(i){picked=i;const o=STOPS[i-1];$("mini").innerHTML=`<button data-open="${i}" style="--c:${o.c}"><span class="th">${win(o,o.ph.find(x=>x.k!="l"),330)}</span><span><b>${o.n}</b><small>Week ${i}, ${o.hood}</small>${o.q>1?meter(o.q):""}</span></button>`;draw()}
const pts=new Map();let moved=0;
map.addEventListener("pointerdown",e=>{if(!pts.size)moved=0;const r=map.getBoundingClientRect();pts.set(e.pointerId,[e.clientX-r.left,e.clientY-r.top]);cancelAnimationFrame(anim)});
map.addEventListener("pointermove",e=>{const p=pts.get(e.pointerId);if(!p)return;const r=map.getBoundingClientRect(),q=[e.clientX-r.left,e.clientY-r.top];
 if(pts.size==1){moved+=Math.hypot(q[0]-p[0],q[1]-p[1]);if(moved>6){if(!map.hasPointerCapture(e.pointerId))map.setPointerCapture(e.pointerId);cam.x-=(q[0]-p[0])/cam.s;cam.y+=(q[1]-p[1])/cam.s;draw()}}
 else{moved=99;const o=[...pts].find(([k])=>k!=e.pointerId)[1],d0=Math.hypot(p[0]-o[0],p[1]-o[1]),d1=Math.hypot(q[0]-o[0],q[1]-o[1]);if(d0>0&&d1>0)zoomAt(o[0],o[1],d1/d0)}
 pts.set(e.pointerId,q)});
for(const t of["pointerup","pointercancel"])addEventListener(t,e=>pts.delete(e.pointerId));
map.addEventListener("wheel",e=>{e.preventDefault();const r=map.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-e.deltaY*.0025))},{passive:false});
let mw=0;const mapRO=new ResizeObserver(()=>{const w=map.clientWidth+map.clientHeight*1e4;if(map.clientWidth&&w!=mw){mw=w;cam=frame(AREAS[area]);draw()}});mapRO.observe(map);

/* views */
const VIEWS=["week","year","map","posters"];
function hash(h){try{history.replaceState(null,"","#"+h)}catch{}}
function show(v,quiet){view=v;VIEWS.forEach(k=>$("v-"+k).hidden=k!=v);document.querySelectorAll("#tabs a").forEach(a=>a.dataset.v==v?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 if(v=="week")jump(sel);if(v=="map"){if(!picked)pin(now==41?40:now);else draw()}if(v=="year"&&!quiet&&now>3&&!show.y){show.y=1;$("line").querySelector(".now").scrollIntoView({block:"center"})}if(v!="week"&&!quiet)hash(v)}
function route(){const h=location.hash.slice(1),w=/^week-(\d+)$/.exec(h);if(/^been[-.]/.test(h))return offer(h);if(w){sel=Math.min(52,Math.max(1,+w[1]));show("week")}else show(VIEWS.includes(h)?h:"week")}
function open(i){shown=i;const o=STOPS[i-1];$("sheetin").innerHTML=`<article class="stop" data-w="${i}" style="${sty(o)}">${inner(o)}</article>`;paint();if(!$("sheet").open)$("sheet").showModal();$("sheet").scrollTop=0;$("sheet").querySelector("[data-close]").focus({preventScroll:true})}

/* punches: this browser on the website, the owner's account inside Claude */
const KEY="stops52-2027-places",OLDKEY="stops52-2027",iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const okDay=v=>typeof v=="string"&&/^\d{4}-\d\d-\d\d$/.test(v)?v:"";
let db=null;
const at=id=>STOPS.findIndex(o=>o.id==id)+1;
let kept={}; // punches for places that have since left the list
function load(){try{const n={},j=JSON.parse(localStorage.getItem(KEY)||"null"),old=j?{}:JSON.parse(localStorage.getItem(OLDKEY)||"{}");kept={};
 for(const k in j||{}){const i=at(k),v=okDay(j[k])||"yes";if(i)n[i]=v;else kept[k]=v}
 for(const k in old){const i=at(FIRST[k-1]||"");if(i)n[i]=okDay(old[k])||"yes"}
 been=n;ready=true}catch{ready=false}}
function toast(t){const e=$("toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),3200)}
async function save(i,v){if(db){const r=db.doc("ticks/w"+i);return v?r.set({done:true,on:v}):r.delete()}const out={...kept};for(const k in been)out[STOPS[k-1].id]=been[k];localStorage.setItem(KEY,JSON.stringify(out))}
async function punch(i,btn){if(!ready)return;const was=been[i];if(was)delete been[i];else been[i]=iso(new Date());
 paint();if(!was){const el=btn.closest(".stop");el.classList.add("just");setTimeout(()=>el.classList.remove("just"),500);confetti(btn);const s=el.querySelector(".stamp");s?.scrollIntoView?.({block:"nearest",behavior:calm?"auto":"smooth"})}
 try{await save(i,been[i])}catch{if(was)been[i]=was;else delete been[i];paint();toast("That punch didn't save. Try it again.")}}
function confetti(btn){if(calm||!document.body.animate)return;const r=btn.getBoundingClientRect();for(let k=0;k<16;k++){const c=document.createElement("i");c.className="chad";c.style.cssText=`left:${r.left+r.width/2}px;top:${r.top}px;background:${["#f4bb3a","#fff4d6","#c8102e","#8fd3f0"][k%4]}`;($("sheet").open?$("sheet"):document.body).append(c);
 c.animate([{transform:"none"},{transform:`translate(${(Math.random()-.5)*260}px,${-90-Math.random()*130}px)`,offset:.4,easing:"ease-in"},{transform:`translate(${(Math.random()-.5)*340}px,320px)`,opacity:0}],{duration:900+Math.random()*400,easing:"ease-out"}).onfinish=()=>c.remove()}}
function paint(){const n=Object.keys(been).length;$("count").textContent=n?`${n} of 52 punched`:"52 to go";$("bar").style.width=n/52*100+"%";
 document.querySelectorAll("[data-w]").forEach(e=>{const v=been[e.dataset.w],y=!!v;e.classList.toggle("been",y);if(e.matches(".stop,.post"))e.classList.toggle("punched",y);const s=e.querySelector(".stamp small");if(s)s.textContent=okDay(v)?fmt(new Date(v+"T12:00"),md):""});
 document.querySelectorAll("[data-punch]").forEach(b=>{b.disabled=!ready;b.textContent=!ready?"Punches can't save here":been[b.dataset.punch]?"Undo the punch":"Punch this ticket"});
 sift();if(view=="map")draw()}
async function offer(h){const ids=[...new Set(h[4]=="."?h.slice(5).split(".").map(at):h.slice(5).split("-").map(k=>at(FIRST[k-1]||"")))].filter(Boolean);show("posters",true);hash("posters");await booted;const add=ids.filter(i=>!been[i]);
 if(!add.length||!ready)return toast(ready?"Those punches are already here.":"Punches can't save in this browser.");
 $("sheetin").innerHTML=`<div class="pad"><h2>Add ${add.length} ${add.length==1?"punch":"punches"}?</h2><p>This link carries stops someone has been to. Adding them keeps any you already have here.</p><button class="big" id="addthem">Add them here</button></div>`;$("sheet").showModal();
 $("addthem").onclick=async()=>{const d=iso(new Date());add.forEach(i=>been[i]="yes");try{for(const i of add)await save(i,"yes");toast("Added.")}catch{add.forEach(i=>delete been[i]);toast("Those didn't save. Try again.")}paint();$("sheet").close()}}
const booted=(async()=>{let c=null;try{c=await window.claude?.use?.("db")}catch{}
 if(!c){load();$("where").textContent=ready?"They're saved in this browser only, so nobody else can see them. To move them to another phone, open this link there.":"This browser is blocking saved data, so punches can't be kept here.";return}
 $("where").textContent="They're saved with this page in your Claude account.";
 await new Promise(done=>{const t=setTimeout(done,8000);c.collection("ticks").onSnapshot(q=>{clearTimeout(t);const n={};q.docs.forEach(x=>{const v=x.data(),i=+x.id.slice(1);if(v?.done&&i>0&&i<53)n[i]=okDay(v.on)||"yes"});been=n;db=c;ready=true;paint();done()},()=>{clearTimeout(t);done()})})})().then(paint);

/* events */
document.addEventListener("click",e=>{const t=e.target.closest("[data-punch],[data-open],[data-jump],[data-filt],[data-area],[data-pin],[data-hub],[data-v],[data-close]");if(!t)return;const d=t.dataset;
 if(d.punch)punch(+d.punch,t);else if(d.open)open(+d.open);else if(d.jump)jump(+d.jump,true);else if(d.filt){filt=d.filt;sift()}else if(d.area)fly(d.area);
 else if(d.pin){if(moved<=6)pin(+d.pin)}else if("hub"in d){if(moved<=6)fly("down")}else if(d.v){e.preventDefault();show(d.v)}else t.closest("dialog").close()});
document.querySelectorAll("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target==d)d.close()}));
map.addEventListener("keydown",e=>{if(e.key!="Enter"&&e.key!=" ")return;const g=e.target.closest(".pin");if(!g)return;e.preventDefault();if(g.dataset.pin){const i=+g.dataset.pin;pin(i);map.querySelector(`[data-pin="${i}"]`)?.focus()}else fly("down")});
document.addEventListener("keydown",e=>{if(view!="week"||document.querySelector("dialog[open]"))return;const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(k){e.preventDefault();jump(sel+k,true)}});
$("home").onclick=()=>{sel=now;show("week")};$("info").onclick=()=>{$("copied").textContent="";$("about").showModal();$("about").scrollTop=0};$("lucky").onclick=lucky;
$("copy").onclick=async()=>{const ids=Object.keys(been);if(!ids.length)return $("copied").textContent="Nothing punched yet.";const u="https://karshisdesigns.com/52/#been."+ids.map(i=>STOPS[i-1].id).join(".");try{await navigator.clipboard.writeText(u);$("copied").textContent="Copied. Open it on the other phone."}catch{$("copied").textContent=u}};
addEventListener("hashchange",route);addEventListener("storage",e=>{if(e.key==KEY&&!db){load();paint()}});
if(matchMedia("(display-mode:standalone)").matches||navigator.standalone)$("install").hidden=true;
paint();route();
if("serviceWorker"in navigator&&location.hostname.endsWith("karshisdesigns.com"))navigator.serviceWorker.register("sw.js").catch(()=>{});
}
