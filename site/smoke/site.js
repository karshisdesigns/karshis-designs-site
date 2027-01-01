'use strict';
const $=id=>document.getElementById(id),q=(s)=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),reduced=matchMedia('(prefers-reduced-motion:reduce)');
function select(n,v){all('#'+n+' button').forEach(b=>b.setAttribute('aria-pressed',b===v?'true':'false'))}
function group(n,fn){all('#'+n+' button').forEach(b=>b.onclick=()=>{select(n,b);fn(b)})}
function motion(pause){document.documentElement.classList.toggle('holdCue',pause);q('.heroArt').classList.toggle('still',pause);$('motion').setAttribute('aria-label',pause?'Play light animation':'Pause light animation');q('#motion use').setAttribute('href',pause?'#play':'#pause')}
motion(reduced.matches);reduced.addEventListener('change',e=>motion(e.matches));$('motion').onclick=()=>motion(!q('.heroArt').classList.contains('still'));
addEventListener('message',e=>{if(e.source===$('rooms').contentWindow&&Number.isFinite(e.data?.smokeHeight))$('rooms').height=Math.max(300,Math.min(2700,e.data.smokeHeight))});
$('rooms').addEventListener('load',()=>{try{let h=$('rooms').contentDocument.getElementById('study').getBoundingClientRect().height;if(h>0)$('rooms').height=Math.ceil(h)+2}catch{}});
all('dialog').forEach(d=>{d.querySelector('button').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}});
for(const [file,label] of [['hero','Ceiling view'],['lenses','Twin optics'],['underside','Underside']]){
 const b=document.createElement('button'),im=document.createElement('img'); im.src='sg-'+file+'.webp';im.alt='';im.loading='lazy';b.append(im,label);b.onclick=()=>{q('#photo img').src=im.src;q('#photo img').alt=label;q('#photo p').textContent=label+'  /  CAD render';$('photo').showModal()};$('gallery').append(b)
}
$('macro').onclick=()=>{
 const img=q('#photo img');img.src='sg-lenses.webp';img.alt='Detail of the concentric lens rings and high amber line';
 q('#photo p').textContent='Twin 21 mm windows  /  Graphite  /  Concept render';$('photo').showModal()
};
const states=[['OK','Normal supply','The core would monitor its own supply and 9V backup. The shell would report the light pack’s charge separately.'],['9V','Primary supply lost','The core would signal the outage and switch to 9V backup for sensing and sound. The end lights and amber strips would draw only from the shell’s pack.'],['!','Light pack fault','A local indicator would flag the light pack. Both strips and all four end lights would stay off. The alarm would report its own faults separately.'],['S','Shell removed','The shell would charge through a USB-C port on its inner face. The core would indicate that the light cue is unavailable. Recheck aim after refitting.']];
function showState(i){let a=states[i];$('signal').textContent=a[0];$('state').textContent=a[1];$('explain').textContent=a[2]}
group('states',b=>showState(+b.dataset.s));showState(0);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:true}),geo=prepareMesh(parts);
const pose={undock:0,az:-.72,el:-.39,tint:0x353536,explode:0,cut:0,mode:'cue',side:-1,phase:.75,zoom:1};
let frame=null,render,w=0,h=0,interactive=false,vis=false,finished=0,start=0,frameDue=0,play=false,down=null;
let steadyEnds=reduced.matches||new URLSearchParams(location.search).get('ends')==='steady';
function showEndMode(steady,replay=false){
 steadyEnds=steady;
 document.documentElement.dataset.ends=steady?'steady':'pulse';
 for(const el of [$('rooms'),$('mountDemo')])el.contentWindow.postMessage({smokeEnds:steady?'steady':'pulse'},'*');
 q('.heroArt').dataset.ends=steady?'steady':'pulse';
 for(const b of all('[data-endmode]'))b.setAttribute('aria-pressed',String(b.dataset.endmode===(steady?'steady':'pulse')));
 if(replay){pose.mode='cue';select('light',q('[data-mode="cue"]'));view('closed');sample()}
 else if(vis){request();explain()}
}
for(const b of all('[data-endmode]'))b.onclick=()=>showEndMode(b.dataset.endmode==='steady',!!b.closest('#oldViewer'));
for(const el of [$('rooms'),$('mountDemo')])el.addEventListener('load',()=>el.contentWindow.postMessage({smokeEnds:steadyEnds?'steady':'pulse'},'*'));
addEventListener('message',e=>{
 if(![$('rooms').contentWindow,$('mountDemo').contentWindow].includes(e.source)||!['steady','pulse'].includes(e.data?.smokeEnds))return;
 showEndMode(e.data.smokeEnds==='steady')
});
showEndMode(steadyEnds);
reduced.addEventListener('change',e=>{if(e.matches)showEndMode(true)});

function paint(low=false){
 const box=canvas.getBoundingClientRect(),s=Math.min(low?540:1320,Math.round(box.width*(low?.94:1.8))),t=Math.round(s*box.height/box.width);if(!s||!t)return;
 if(w!==s||h!==t){w=canvas.width=s;h=canvas.height=t;render=view3D(geo,w,h)}
 ctx.putImageData(new ImageData(render(pose),w,h),0,0);
 if(!pose.undock&&pose.mode==='cue'&&pose.explode<.01&&!pose.cut&&Math.sin(pose.az)*pose.side>.09){
  const {s}=fdLensPosition(w,h,pose,0);
  ctx.save();ctx.globalCompositeOperation='screen';
  if(!steadyEnds&&!reduced.matches)ctx.globalAlpha=.16+.84*Math.exp(-Math.pow((pose.phase-.765)/.158,2));
  for(const y of [-16,16]){
   const {u,v}=fdLensPosition(w,h,pose,y);
   const g=ctx.createRadialGradient(u,v,0,u,v,21*s);
   g.addColorStop(0,'#fffadc');g.addColorStop(.19,'#ffd28199');g.addColorStop(.49,'#ff892947');g.addColorStop(1,'#ff780000');
   ctx.fillStyle=g;ctx.fillRect(u-21*s,v-21*s,42*s,42*s)
  }
  ctx.restore()
 }
}
function request(){
 if(frame==null&&vis)frame=requestAnimationFrame(tick)
}
function tick(t){
 frame=null;if(!vis)return;
 if(play){const d=t-start;
 if(d>=finished){pose.phase=pose.mode==='boot'?1:.79;play=false;
 if(pose.mode==='boot'){pose.mode='idle';select('light',q('[data-mode="idle"]'));explain()}}
 else pose.phase=(d%(pose.mode==='boot'?1850:2100))/(pose.mode==='boot'?1850:2100)
 }
 paint(play||interactive);if(play)request()
}
function sample(){start=performance.now();finished=pose.mode==='boot'?1850:4200;play=pose.mode!=='idle'&&!reduced.matches;pose.phase=pose.mode==='boot'?.58:.79;request()}
function explain(){
 $('modelText').textContent=pose.undock?'The rechargeable pack in blue moves with the light shell. The cover is hidden here so you can see the battery. The alarm and its 9V backup stay on the ceiling.':pose.cut?'Blue marks the rechargeable pack in the light shell. Orange marks the proposed 9V backup in the ceiling core. Electronics are illustrative.':pose.explode>.03?'The blue pack sits inside the light shell. This view shifts it toward the center and spreads the parts apart for clarity.':pose.mode==='boot'?'The line fills outward from the center during a brief start-up check.':pose.mode==='idle'?'Standby keeps the side bars and end lights dark.':'The bar sweeps toward end '+(pose.side<0?'A':'B')+(steadyEnds?'. Both lights stay on.':'. Both lights pulse as the sweep arrives.')+' Select Cue to replay.'
}
let unclipFrame=0;
function view(name){
 cancelAnimationFrame(unclipFrame);pose.undock=0;
 if(name==='undocked'){
  play=false;pose.mode='idle';select('light',q('[data-mode="idle"]'));pose.explode=0;pose.cut=0;pose.zoom=1;pose.az=-.55;pose.el=.62;
  $('spread').value=0;$('pct').textContent='0%';select('views',q('[data-view="undocked"]'));
  const st=performance.now();function detach(now){
   let f=reduced.matches?1:Math.min(1,Math.max(0,(now-st)/1250));pose.undock=.0001+.9999*f*f*(3-2*f);
   explain();interactive=f<1;request();if(f<1)unclipFrame=requestAnimationFrame(detach)
  }detach(st);return
 }
 interactive=false;pose.cut=name==='section'?1:0;pose.explode=name==='open'?1:0;pose.az=pose.cut?-.19:pose.explode?-.53:pose.side*.72;pose.el=pose.cut?.37:pose.explode?.43:-.39;pose.zoom=1;$('spread').value=pose.explode*100;$('pct').textContent=$('spread').value+'%';select('views',q('[data-view="'+name+'"]'));explain();request()}
group('views',b=>view(b.dataset.view));group('coats',b=>{pose.tint=parseInt(b.style.getPropertyValue('--c').slice(1),16);$('finish').textContent=b.getAttribute('aria-label');request()});
group('light',b=>{pose.mode=b.dataset.mode;view('closed');sample()});
group('side',b=>{pose.side=+b.dataset.end;pose.mode='cue';select('light',q('[data-mode="cue"]'));view('closed');sample()});
$('reset').onclick=()=>{play=false;pose.phase=.79;view('closed')};
function touch(){interactive=true;clearTimeout(frameDue);frameDue=setTimeout(()=>{interactive=false;request()},170);request()}
$('spread').oninput=e=>{cancelAnimationFrame(unclipFrame);pose.undock=0;pose.cut=0;pose.explode=e.target.value/100;pose.el=.45;pose.az=-.53;$('pct').textContent=e.target.value+'%';select('views',q(pose.explode?'[data-view=open]':'[data-view=closed]'));touch();explain()};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);down=[e.clientX,e.clientY,pose.az,pose.el]};
canvas.onpointermove=e=>{if(!down)return;pose.az=down[2]-(e.clientX-down[0])*.012;pose.el=Math.min(1.5,Math.max(-1.5,down[3]+(e.clientY-down[1])*.012));touch()};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{down=null;interactive=false;request()};
canvas.onkeydown=e=>{if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();pose.az+=e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0;pose.el=Math.max(-1.5,Math.min(1.5,pose.el+(e.key==='ArrowUp'?.15:e.key==='ArrowDown'?-.15:0)));touch()};
new ResizeObserver(request).observe(canvas);
let first=true;new IntersectionObserver(v=>{vis=v[0].isIntersecting;if(vis){if(first){first=false;sample()}else request()}},{rootMargin:'100px'}).observe(canvas);
explain()
const formInfo={
 All:['Concept collection','One line, four profiles.','OG keeps the linear silhouette. Compare each new profile with the same twin lenses and amber line.'],
 OG:['210 × 66 mm · 38.8 mm installed','OG','The twin circular lenses and single amber line return to the original slim profile. One shell covers the swivel and alarm core.'],
 Delta:['206 × 86 × 50 mm','Delta','A triangle runs the full length of the housing. Two lenses sit just below the ceiling, and two sloped faces meet in a soft ridge underneath.'],
 Orbit:['128 mm diameter · 38 mm deep','Orbit','A circular footprint gives Orbit the proportions of a familiar ceiling fixture. A short arc of amber light traces the rim toward the two lenses.'],
 Capsule:['194 × 76 × 58 mm','Capsule','A continuous curve sweeps under the housing and rounds both ends. A straight amber line follows the narrow shoulder above the curve.']
};
const shape=$('shapeCanvas'),shapeCtx=shape.getContext('2d'),cache={OG:geo};let form='All',loadForms,dragForm=null,formRequest=0,formPolish=0,shapeSettings={};
function useForms(){if(!loadForms)loadForms=new Promise((ok,fail)=>{const src=document.createElement('script');src.onload=ok;src.onerror=fail;src.src='family.js?v=2';document.head.append(src)});return loadForms}
function formDraw(fast=false){if(!cache[form]||shape.hidden)return;cancelAnimationFrame(formRequest);formRequest=requestAnimationFrame(()=>{
 if(!cache[form]||shape.hidden)return;const w=fast?540:1272,h=Math.round(w/1.5);shape.width=w;shape.height=h;
 const draw=view3D(cache[form],w,h);shapeCtx.putImageData(new ImageData(draw({...shapeSettings,mode:'cue',phase:.79,side:-1}),w,h),0,0)
 })}
let activeAngle=3,renderToken=0;
const angles=all('#angle button');
async function setAngle(n){
 activeAngle=n;
 const name=form,token=++renderToken;
 const file=name==='All'?'sg-family':name==='OG'?'sg-hero':name;
 $('portrait').src=''+file+'.webp?v=2';
 $('portrait').alt=name==='All'?'OG and triangular Delta above round Orbit and curved Capsule':name+' finish study';
 $('portrait').dataset.cover=name;
 $('portrait').hidden=false;shape.hidden=$('modelHint').hidden=true;
 select('angle',angles[n]);
 if(name==='All'||n===3)return;
 if(!cache[name]){
  try{await useForms();if(token!==renderToken)return;cache[name]=prepareMesh(newForms[name]);cache[name][0].form=name}
  catch{if(token!==renderToken)return;loadForms=null;$('modelHint').textContent='3D unavailable. Select Rotate to retry.';$('modelHint').hidden=false;select('angle',angles[3]);return}
 }
 const end=n===1,below=n===2,orbit=name==='Orbit';
 shapeSettings={
  tint:({Delta:0xe5dfd3,Capsule:0x79938c,Orbit:0xd2d0c6,OG:0x353536})[name],
  az:end?(orbit?-70*Math.PI/180:-Math.PI/2):below?0:name==='Delta'?-.91:-.72,
  el:end?0:below?-Math.PI/2:name==='Delta'?-.25:orbit?-.57:-.38,
  zoom:end?({Delta:2.23,Capsule:2.14,OG:2.56,Orbit:1.55})[name]:orbit?1.14:1.05
 };
 $('modelHint').textContent='Drag to rotate';
 $('portrait').hidden=true;shape.hidden=$('modelHint').hidden=false;formDraw()
}
function showForm(name){
 form=name;dragForm=null;
 const [size,title,idea]=formInfo[name];
 $('size').textContent=size;$('formTitle').textContent=title;$('formIdea').textContent=idea;
 $('formHotspots').hidden=name!=='All';$('angle').hidden=name==='All';

 setAngle(name==='All'?3:activeAngle)
}
all('#formHotspots button').forEach((b,i)=>b.onclick=()=>{
 const tab=all('#formMenu button')[i+1];tab.click();if(b.matches(':focus-visible'))tab.focus({preventScroll:true})
});
group('formMenu',b=>showForm(b.textContent));
group('angle',b=>setAngle(angles.indexOf(b)));
showForm('All');
shape.onpointerdown=e=>{shape.setPointerCapture(e.pointerId);dragForm=[e.clientX,e.clientY,shapeSettings.az,shapeSettings.el]};
function adjustForm(){activeAngle=0;shapeSettings.zoom=form==='Orbit'?1.14:1.05;select('angle',angles[0]);clearTimeout(formPolish);formDraw(true);formPolish=setTimeout(()=>formDraw(),165)}
shape.onpointermove=e=>{if(!dragForm)return;shapeSettings.az=dragForm[2]-(e.clientX-dragForm[0])*.012;shapeSettings.el=Math.max(-1.57,Math.min(1.55,dragForm[3]+(e.clientY-dragForm[1])*.012));adjustForm()};
shape.onpointerup=shape.onlostpointercapture=shape.onpointercancel=()=>{dragForm=null;formDraw()};
shape.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();shapeSettings.az+=e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0;shapeSettings.el=Math.max(-1.57,Math.min(1.57,shapeSettings.el+(e.key==='ArrowUp'?.15:e.key==='ArrowDown'?-.15:0)));adjustForm()}

const mountDemo=$('mountDemo');
const dockTitle=document.querySelector('#mounting h2'),dockLead=document.querySelector('#mounting .split > p');
const mountTitle=dockTitle.textContent,mountLead=dockLead.textContent;
let lastDockView='';
addEventListener('message',e=>{
 const view=e.data?.mountView;
 if(e.source!==mountDemo.contentWindow||!['light','mount'].includes(view)||lastDockView===view)return;
 lastDockView=view;
 const lit=view==='light';$('aimLinks').hidden=lit;
 $('ceiling').textContent=lit?'Ceiling light':'Recessed swivel';
 dockTitle.textContent=lit?'Look up.':mountTitle;
 dockLead.textContent=lit?'The concept aims light up from both long edges. Watch the reflection move with the amber line toward the selected end.':mountLead;
});
addEventListener('message',ev=>{
 if(ev.source===mountDemo.contentWindow&&Number.isFinite(ev.data?.mountHeight))
 mountDemo.height=Math.max(240,Math.min(1800,Math.ceil(ev.data.mountHeight)+3))
});
mountDemo.addEventListener('load',()=>{
 mountDemo.contentWindow.postMessage({dockMode:location.hash==='#ceiling'?'light':'mount'},'*');
 try{mountDemo.height=Math.ceil(mountDemo.contentDocument.querySelector('main').getBoundingClientRect().height)+3}catch{}});
const shareURL=(location.protocol.startsWith('http') ? new URL('.',location.href).href : 'https://karshisdesigns.com/smoke/');
const shareTitle='SMOKE | Karshis Designs',shareText='Saving Moments On Knowing the Exit. Explore the SMOKE design concept.';
$('shareAddress').value=shareURL;
$('send').href='mailto:?subject='+encodeURIComponent(shareTitle)+'&body='+encodeURIComponent(shareText+'\n\n'+shareURL);
all('.share').forEach(button=>button.onclick=async()=>{
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){
  try{await navigator.share({url:shareURL,title:shareTitle,text:shareText});return}catch(err){if(err.name==='AbortError')return}
 }
 $('shareFeedback').textContent='';$('sharing').showModal()
});
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(shareURL);$('shareFeedback').textContent='Public link copied.'}
 catch{$('shareAddress').focus();$('shareAddress').select();$('shareFeedback').textContent='Copy the selected link to share it.'}
};
$('shareAddress').onclick=()=>{$('shareAddress').select()};

;
const preview=q('.dockScreen');
;(()=>{
 const pane=$('mountViewer'),previous=$('oldViewer');
 const slide=$('dockSpread'),assemblyScene=Turn360.create(preview,geo,{assembly:true}),opts=all('#poseGroup button');
 preview.setAttribute('role','img');
 function pose(v){assemblyScene.draw(Math.max(0,(v-40)/60)*.138,53,v)}
 function pick(isDock){
  pane.hidden=!isDock;previous.hidden=isDock;
  $('modelTitle').textContent=isDock?'The hidden mount.':'Rotate SMOKE.';
  $('dock-model').setAttribute('aria-pressed',String(isDock));
  $('og-model').setAttribute('aria-pressed',String(!isDock));
 }
 function swap(next){
  pick(next);history.replaceState(null,'',next?'#dock-model':'#og-model')
 }
 $('dock-model').onclick=()=>swap(true);
 $('og-model').onclick=()=>swap(false);

 window.pickAssembly=pick;
 function set(v){
  pose(v);slide.value=v;$('dockRead').textContent=v+'%';
  for(const b of opts)b.setAttribute('aria-pressed',String(v===+b.dataset.placement));
  const [title,desc]=v===0?['Locked','The final 4.5 mm press brings both brake shoes against a continuous friction ring. The shell hides the core and the joint along the ceiling.']:v<=40?['First click','The shell catches while the housing can still turn. Aim the lit end at the door before pressing again.']:v<90?['Light released','Slide both underside pads inward. The shell, lights and rechargeable pack come down together. The core and 9V backup stay overhead.']:['Exploded view','The swivel nests in the alarm core. Four hooks catch the shell from inside. The ceiling plate carries a smooth ring so the swivel can lock at any angle.'];
  $('partTitle').textContent=title;$('partCopy').textContent=desc;
  preview.setAttribute('aria-label',title+'. '+desc);
 }
 let raf=0;
 slide.oninput=()=>{cancelAnimationFrame(raf);set(+slide.value)};
 for(const b of opts)b.onclick=()=>{
  cancelAnimationFrame(raf);
  const from=+slide.value,to=+b.dataset.placement,t0=performance.now();
  if(reduced.matches||from===to){set(to);return}
  function glide(now){let t=Math.min(1,Math.max(0,(now-t0)/760));set(Math.round(from+(to-from)*t*t*(3-2*t)));if(t<1)raf=requestAnimationFrame(glide)}
  raf=requestAnimationFrame(glide)
 };
 set(100)
})();


/* Scroll, play, chapters, refitting and direct links use one reversible pose. */
;(()=>{
 const {stops,ease,delta,mod}=Turn360,keys=Object.keys(stops);
 const panel=$('inside'),pin=q('#inside .pin'),indicator=q('#inside .progress i'),art=$('glideArt');
 const buttons=all('.unpack-nav button'),beats=all('#inside .beat'),inf=$('scrollCue');
 const credit=$('insideCredit'),dial=$('yaw'),reading=$('jointRead'),playBtn=$('playMount');
 const minimal=matchMedia('(max-height:549px), (max-width:650px) and (orientation:landscape)');
 const limit=n=>Math.max(0,Math.min(n,1)),deg=v=>(Math.round(v*10)/10).toFixed(1).replace(/\.0$/,'')+'°';
 const nav=['inside','exploded','clip','aim','lock','release','charge'];
 const hints=['Scroll to open','Scroll to fit the shell','Scroll to swivel','Scroll to lock','Scroll to unclip','Scroll to charge','Next · Room study'];
 const desc=['Graphite light shell with twin optics and a single amber strip.','Ceiling plate, brass friction ring and the recessed swivel over the alarm core.','Four magnetic guides align the shell and four hooks catch it.','Top view. The ceiling plate is shown translucent to reveal the swivel. Drag the housing to aim the lit end at the door.','The final press closes the gap at the ceiling.','Two underside pads release only the light shell. The alarm stays up.','A USB-C cable plugs into the shell. Blue marks the lighting battery.'];
 let heading=53,door=53,p=0,tracked=true,playing=0,aligning=0,index=-1,goal=0,ticking=0,lastTime=0,interacted=false,retour=false;
 new IntersectionObserver(([entry])=>entry.target.classList.toggle('outside',!entry.isIntersecting)).observe(q('.heroArt'));
 const scene=Turn360.create(art,geo,{door:()=>door,steady:()=>steadyEnds,onTurn:v=>setHeading(v)});
 function put(el,t){if(el.textContent!==t)el.textContent=t}
 function readout(v=mod(heading)){
  const shown=deg(v);
  dial.value=v;dial.setAttribute('aria-valuetext',shown);dial.style.setProperty('--amt',(v/3.6)+'%');
  put(reading,shown);
  put($('centerAim'),Math.abs(delta(door,heading))<.05?'Move door':'Align with door')
 }
 function status(){
  put(inf,retour?'Refitting the shell':playing?'Playing sequence':tracked?hints[index]:'Choose a step');
  put(playBtn,playing?'Pause':reduced.matches?'Next step':p>.966?'Replay':'Play sequence');
  playBtn.setAttribute('aria-pressed',String(!!playing))
 }
 function render(v){
  p=limit(v);let n=p<.073?0:p<.191?1:p<.427?2:p<.579?3:p<.716?4:p<.889?5:6;
  if(n!==index){
   index=n;panel.dataset.chapter=nav[n];art.setAttribute('aria-label',desc[n]);
   for(let i=0;i<beats.length;i++){
    const active=i===n;beats[i].classList.toggle('active',active);beats[i].inert=!active;
    beats[i].setAttribute('aria-hidden',String(!active));buttons[i].setAttribute('aria-pressed',String(active))
   }
   status()
  }
  if(p<.32||p>.6)heading=228+delta(228,heading);
  put($('uncatch'),p<.802?'Release the shell':'See the charger');
  put($('guideToggle'),p<.265?'Click the shell in':'See the guides');
  put(credit,n===4&&p>.648?'Locked · '+deg(mod(heading)):n===3?'Top view · Door '+deg(door):'CAD concept · Untested');
  indicator.style.transform='scaleX('+Math.min(1,.014+p)+')';
  scene.draw(p,heading);if(p>.965||p<.02)status()
 }
 function stop(){
  if(aligning){cancelAnimationFrame(aligning);aligning=0}
  if(playing){cancelAnimationFrame(playing);playing=0;retour=false;syncScroll(p);status()}
 }
 function stopTick(){cancelAnimationFrame(ticking);ticking=0;lastTime=0}
 function syncScroll(v){
  if(tracked){
   const r=panel.getBoundingClientRect(),y=scrollY+r.top+v*(r.height-pin.offsetHeight);
   if(Math.abs(scrollY-y)>.45)window.scrollTo({top:y,behavior:'instant'})
  }
 }
 function seek(v){
  syncScroll(v);goal=v;render(v)
 }
 function setHeading(h,specified){
  interacted=true;stop();stopTick();heading=h;readout(specified);
  if(p<.489||p>.558)glide(stops.aim,370);else render(p)
 }
 dial.oninput=()=>setHeading(heading+delta(heading,+dial.value),+dial.value);
 dial.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();const n=(e.key==='ArrowLeft'||e.key==='ArrowDown')?-1:1;
   setHeading(heading+n*(e.shiftKey?10:.1))
  }
 };
 $('centerAim').onclick=()=>{
  stop();stopTick();
  if(p<.489||p>.558){glide(stops.aim,380);return}
  if(Math.abs(delta(door,heading))<.05){door=mod(door+103.5);readout();render(p);return}
  const st=performance.now(),start=heading,offset=delta(start,door);
  function f(now){
    const t=reduced.matches?1:limit((now-st)/650);
    heading=start+offset*ease(t,0,1);readout();render(p);aligning=t===1?0:requestAnimationFrame(f)
  }
  aligning=requestAnimationFrame(f)
 };
 function onFrame(now){
  ticking=0;if(playing||!tracked)return;
  const box=panel.getBoundingClientRect(),span=Math.max(1,box.height-pin.offsetHeight);goal=limit(-box.top/span);
  if(box.top>innerHeight||box.bottom<0){lastTime=0;if(p!==goal)render(goal);return}
  let gap=goal-p;
  if(Math.abs(gap)<.00025){lastTime=0;if(p!==goal)render(goal);return}
  const dt=lastTime?Math.min(42,Math.max(6,now-lastTime)):16;lastTime=now;
  const dist=Math.min(.017,dt*.00074,Math.abs(gap)*(1-Math.exp(-dt/60)));
  render(p+Math.sign(gap)*dist);
  ticking=requestAnimationFrame(onFrame)
 }
 function scrolling(){if(tracked&&!playing&&!ticking)ticking=requestAnimationFrame(onFrame)}
 function glide(to,duration,full=false){
  stop();stopTick();const from=p;
  if(reduced.matches||Math.abs(to-p)<.00035){seek(to);return}
  syncScroll(from);let elapsed=0,before=performance.now();
  const ms=duration??Math.max(570,Math.min(4600,Math.abs(to-from)*6150));
  retour=from>.86&&to===stops.lock;
  function step(now){
   elapsed+=Math.min(138,Math.max(0,now-before));before=now;
   const f=limit(elapsed/ms);render(from+(to-from)*(full?f:ease(f,0,1)));
   if(f<1)playing=requestAnimationFrame(step);
   else{syncScroll(to);playing=0;retour=false;status();if(to===0&&full)glide(1,21600,true)}
  }
  playing=requestAnimationFrame(step);status()
 }
 function openKey(k,direct=false){
  if(!keys.includes(k))return;
  stop();stopTick();const box=panel.getBoundingClientRect();
  if(!direct&&box.top<innerHeight*.24&&box.bottom>innerHeight*.75)glide(stops[k]);
  else{if(!tracked)panel.scrollIntoView({behavior:'instant'});seek(stops[k])}
 }
 function layout(){
  const was=tracked;tracked=!minimal.matches&&!reduced.matches;panel.classList.toggle('driven',tracked);
  if(was!==tracked){stop();stopTick()}
  scrolling();status()
 }
 buttons.forEach(b=>b.onclick=()=>glide(+b.dataset.point));
 for(const e of ['wheel','pointerdown','touchstart','keydown'])addEventListener(e,ev=>{
  interacted=true;if(ev.target===playBtn&&e!=='wheel')return;stop()
 },{passive:true});
 playBtn.onclick=()=>{
  if(playing){stop();return}
  if(reduced.matches){const next=keys.find(k=>stops[k]>p+.001);seek(stops[next||'inside']);return}
  if(p>.966){glide(0,3900,true);return}
  glide(1,(1-p)*21600,true)
 };
 $('guideToggle').onclick=()=>glide(p<.265?stops.clip:stops.guides);
 $('lockHere').onclick=()=>glide(stops.lock,1430);
 $('uncatch').onclick=()=>glide(p<.802?stops.release:stops.charge,1480);
 $('refit').onclick=()=>glide(stops.lock,3370);
 document.addEventListener('click',e=>{
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0)return;
   const a=e.target.closest('a[href^="#"]'),k=a?.hash.slice(1);if(!keys.includes(k))return;
   e.preventDefault();history.pushState(null,'',a.hash);openKey(k)
 });
 const anchor=()=>openKey(location.hash.slice(1),true);
 addEventListener('hashchange',anchor);
 addEventListener('scroll',scrolling,{passive:true});addEventListener('resize',layout,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();scrolling()});
 reduced.addEventListener('change',layout);new ResizeObserver(scrolling).observe(panel);
 readout();render(0);layout();anchor();
 const alignOnce=()=>{if(!interacted&&!playing)anchor()};
 document.fonts.ready.then(alignOnce);addEventListener('load',alignOnce,{once:true});
})();


/* Shareable views in a single engineering section. */
;(()=>{
 const root=$('engineering'),links=all('.worklinks a'),panes=all('.workpane');
 function change(hash,move=false){
  const target=$(hash.slice(1));
  if(!target||!root.contains(target))return false;
  const panel=target.closest('.workpane')||$('mounting');
  if(panel.id==='product')window.pickAssembly(hash!=='#og-model');
  for(const el of panes)el.hidden=el!==panel;
  for(const a of links){
   if(a.dataset.pane===panel.id)a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
  }
  const detail=target.closest('details');
  if(detail)detail.open=true;
  if(panel.id==='mounting'){
   const m=$('mountDemo');
   m.contentWindow.postMessage({dockMode:hash==='#ceiling'?'light':'mount',restart:move&&hash!=='#ceiling'},'*');
   requestAnimationFrame(()=>{try{const h=m.contentDocument.querySelector('main').getBoundingClientRect().height;if(h>0)m.height=Math.ceil(h)+3}catch{}});
  }
  if(move){
   const aim=detail||root;
   aim.scrollIntoView({block:'start',behavior:'instant'});
  }
  return true;
 }
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const link=e.target.closest('a[href^="#"]');
  if(!link||!change(link.hash,true))return;
  e.preventDefault();
  if(location.hash!==link.hash)history.pushState(null,'',link.hash);
  if(!link.closest('.worklinks')){
   const to=$(link.hash.slice(1)).closest('details')?.querySelector('summary')||root.querySelector('.worklinks [aria-current]');
   to?.focus({preventScroll:true});
  }
 });
 addEventListener('hashchange',()=>change(location.hash,true));
 if(change(location.hash))requestAnimationFrame(()=>change(location.hash,true));
})();

/* When a shared link lands below the room demonstration, keep the selected
   control in view as the iframe and web fonts acquire their final size. */
;(()=>{
 const target=$(location.hash.slice(1)),region=$('engineering');
 if(!target||!region.contains(target))return;
 const anchor=target.closest('details')||region;
 let done=false;
 function stop(){done=true;observer.disconnect()}
 function align(){if(!done)anchor.scrollIntoView({block:'start',behavior:'instant'})}
 const observer=new ResizeObserver(align);
 observer.observe($('rooms'));
 for(const event of ['pointerdown','wheel','keydown','touchstart','hashchange'])addEventListener(event,stop,{once:true,passive:true});
 document.fonts.ready.then(align);
 addEventListener('load',()=>{requestAnimationFrame(align);setTimeout(stop,3000)},{once:true});
})();
