'use strict';
const $=id=>document.getElementById(id),q=(s)=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),reduced=matchMedia('(prefers-reduced-motion:reduce)');
function select(n,v){all('#'+n+' button').forEach(b=>b.setAttribute('aria-pressed',b===v?'true':'false'))}
function group(n,fn){all('#'+n+' button').forEach(b=>b.onclick=()=>{select(n,b);fn(b)})}
function motion(pause){document.documentElement.classList.toggle('holdCue',pause);q('.heroArt').classList.toggle('still',pause);$('motion').setAttribute('aria-label',pause?'Play light animation':'Pause light animation');q('#motion use').setAttribute('href',pause?'#play':'#pause')}
motion(reduced.matches);reduced.addEventListener('change',e=>motion(e.matches));$('motion').onclick=()=>motion(!q('.heroArt').classList.contains('still'));
addEventListener('message',e=>{if(e.source===$('rooms').contentWindow&&Number.isFinite(e.data?.smokeHeight))$('rooms').height=Math.max(300,Math.min(2700,e.data.smokeHeight))});
$('rooms').addEventListener('load',()=>{try{let h=$('rooms').contentDocument.getElementById('study').getBoundingClientRect().height;if(h>0)$('rooms').height=Math.ceil(h)+2}catch{}});
all('dialog').forEach(d=>{d.querySelector('button').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}});
for(const [file,label] of [['hero','Ceiling view'],['lenses','Twin optics'],['underside','Underside'],['seated','Ceiling side']]){
 const b=document.createElement('button'),im=document.createElement('img'); im.src='sg-'+file+'.webp';im.alt='';im.loading='lazy';b.append(im,label);b.onclick=()=>{q('#photo img').src=im.src;q('#photo img').alt=label;q('#photo p').textContent=label+'  /  CAD render';$('photo').showModal()};$('gallery').append(b)
}
$('macro').onclick=()=>{
 const img=q('#photo img');img.src='sg-lenses.webp';img.alt='Detail of the concentric lens rings and high amber line';
 q('#photo p').textContent='Twin 21 mm windows  /  Graphite  /  Concept render';$('photo').showModal()
};
const states=[['OK','Normal supply','The core would monitor its own supply and 9V backup. The light shell would report its charge separately.'],['9V','Primary supply lost','The core would switch to its 9V backup for sensing and sound and signal the outage locally. The side lights use the shell’s own pack.'],['!','Cue battery fault','A local fault indicator would identify the lighting pack. The line would stay dark. The alarm would have its own fault signal.'],['S','Shell removed','The fixed core would indicate that lighting is unavailable. Detection and sound must remain independent. Reconfirm aim when the shell returns.']];
function showState(i){let a=states[i];$('signal').textContent=a[0];$('state').textContent=a[1];$('explain').textContent=a[2]}
group('states',b=>showState(+b.dataset.s));showState(0);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:true}),geo=prepareMesh(parts);
const pose={az:-.72,el:-.39,tint:0x353536,explode:0,cut:0,mode:'cue',side:-1,phase:.75,zoom:1};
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
 if(pose.mode==='cue'&&pose.explode<.01&&!pose.cut&&Math.sin(pose.az)*pose.side>.09){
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
 $('modelText').textContent=pose.cut?'A cut through the housing reveals the swivel. Orange marks the proposed 9V backup and blue marks the lighting pack. Electronics are illustrative.':pose.explode>.03?'The clearances are exaggerated to show the parts. This view does not show assembly order.':pose.mode==='boot'?'The line fills outward from the center during a brief start-up check.':pose.mode==='idle'?'Standby keeps the side bars and end lights dark.':'The bar sweeps toward end '+(pose.side<0?'A':'B')+(steadyEnds?'. Both lights stay on.':'. Both lights pulse as the sweep arrives.')+' Select Cue to replay.'
}
function view(name){pose.cut=name==='section'?1:0;pose.explode=name==='open'?1:0;pose.az=pose.cut?-.19:pose.explode?-.53:pose.side*.72;pose.el=pose.cut?.37:pose.explode?.43:-.39;pose.zoom=1;$('spread').value=pose.explode*100;$('pct').textContent=$('spread').value+'%';select('views',q('[data-view="'+name+'"]'));explain();request()}
group('views',b=>view(b.dataset.view));group('coats',b=>{pose.tint=parseInt(b.style.getPropertyValue('--c').slice(1),16);$('finish').textContent=b.getAttribute('aria-label');request()});
group('light',b=>{pose.mode=b.dataset.mode;view('closed');sample()});
group('side',b=>{pose.side=+b.dataset.end;pose.mode='cue';select('light',q('[data-mode="cue"]'));view('closed');sample()});
$('reset').onclick=()=>{play=false;pose.phase=.79;view('closed')};
function touch(){interactive=true;clearTimeout(frameDue);frameDue=setTimeout(()=>{interactive=false;request()},170);request()}
$('spread').oninput=e=>{pose.cut=0;pose.explode=e.target.value/100;pose.el=.45;pose.az=-.53;$('pct').textContent=e.target.value+'%';select('views',q(pose.explode?'[data-view=open]':'[data-view=closed]'));touch();explain()};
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
const pinArt=q('#inside .dockLayers'),pinPose=mountArt(pinArt);
;(()=>{
 const pane=$('mountViewer'),previous=$('oldViewer'),preview=pinArt.cloneNode(true);
 q('.dockScreen').appendChild(preview);
 const slide=$('dockSpread'),pose=mountArt(preview),opts=all('#poseGroup button');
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
  const [title,desc]=v===0?['Locked','The final 4.5 mm press seats both pins. The shell hides the core and the joint along the ceiling.']:v<=40?['First click','The shell catches while the housing can still turn. Aim the lit end at the door before pressing again.']:v<90?['Light released','Sliding both underside pads inward would release the shell for USB-C charging. The alarm and proposed 9V backup stay on the ceiling.']:['Exploded view','The swivel nests in the alarm core. Four hooks catch the shell from inside. A final press engages both pins.'];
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

/* Recessed swivel and its matching housing.
   Each view is an independent orthographic render about the ceiling axis. */
(()=>{
 const panel=$('inside'),frame=$('unpack'),indicator=panel.querySelector('.progress i');
 const buttons=all('.unpack-nav button'),chapters=all('.beat'),inf=$('scrollCue');
 const minimal=matchMedia('(max-height:520px), (max-width:650px) and (orientation:landscape)');
 const available=()=>!reduced.matches&&!minimal.matches&&innerHeight>=550;
 const limit=n=>Math.max(0,Math.min(n,1));
 const ramp=(v,a,b)=>{const z=limit((v-a)/(b-a));return z*z*(3-2*z)};
 const alt=['A stationary plate and swivel nest in the top of SMOKE.','The fixed core houses a proposed 9V backup. A blue lighting pack travels with the shell.'];
 let index=-2,p=0,tracked=false,angle=null,chosen=null,near=false;
 const holder=panel.querySelector('.aimHolder'),credit=$('insideCredit'),dial=$('yaw'),reading=$('jointRead');
 const faces=new Map();
 const frames=[20,10,0,-10,-20,30,-30].map(n=>[n,'sg-swivel-'+n+'.webp']);
 const swAnchors={"-30": [360.24, 120.2], "-20": [355.16, 123.93], "-10": [352.05, 127.9], "0": [351.0, 132.0], "10": [352.05, 136.1], "20": [355.16, 140.07], "30": [360.24, 143.8]};
 function prime(){
   if(faces.size)return;
   for(const [deg,src] of frames){
     const image=document.createElementNS('http://www.w3.org/2000/svg','image');
     image.setAttribute('width',840);image.setAttribute('height',720);
     image.setAttribute('href',src);image.style.opacity=0;
     $('jointFrames').append(image);faces.set(deg,image)
   }
 }
 function showAngle(value){
   if(value===angle)return;
   prime();angle=value;
   const [x,y]=swAnchors[value];
   $('swDot').setAttribute('cx',x);$('swDot').setAttribute('cy',y);$('swLead').setAttribute('d','M'+x+' '+y+'H282L244 120H179');
   faces.forEach((image,d)=>image.style.opacity=d===value?1:0);
   const txt=(value>0?'+':value<0?'−':'')+Math.abs(value)+'°';
   reading.textContent=txt;dial.value=value;
   dial.setAttribute('aria-valuetext',txt);
   frame.setAttribute('aria-label',alt[index===1?1:0]+' '+txt)
 }
 dial.oninput=()=>{
   chosen=Number(dial.value);showAngle(chosen);
   if(window.selectSwivel)window.selectSwivel(chosen);
 };
 holder.addEventListener('aimset',ev=>{chosen=ev.detail});
 function selectChapter(n){
  if(n===index)return;index=n;
  chapters.forEach((c,i)=>{c.classList.toggle('active',i===n+1);c.setAttribute('aria-hidden',String(i!==n+1));c.inert=i!==n+1});
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n+1)));
  if(n>=0&&n<2)frame.setAttribute('aria-label',alt[n]);
 }
 function position(val){
  p=limit(val);
  selectChapter(p<.094?-1:p<.202?0:p<.305?1:p<.486?2:p<.648?3:p<.84?4:5);
  panel.classList.toggle('show-power',index===1);
  indicator.style.transform='scaleX('+(.02+p*.98)+')';
  if(window.setAimProgress)window.setAimProgress(limit((p-.671)/.188));
  const locked=q('.aimStudy').dataset.locked==='true',press=locked?ramp(p,.845,.925):0;
  const toDock=ramp(p,.28,.331),toPlan=ramp(p,.624,.675)*(1-press);
  if(toDock<1){
    const auto=reduced.matches?20:10*Math.round(2-4*ramp(p,.109,.154)+4*ramp(p,.155,.2));
    showAngle(index===1?20:chosen??auto);
  }
  const intro=1-ramp(p,.065,.109);
  frame.style.opacity=(1-intro)*(1-toDock);
  frame.setAttribute('aria-hidden',String(index>1||index<0));
  pinArt.style.opacity=intro+toDock*(1-toPlan);
  pinArt.setAttribute('aria-hidden',String((index>=0&&index<2)||toPlan>.5));
  pinPose(100*ramp(p,.012,.094)-60*ramp(p,.446,.577)-40*press);
  pinArt.setAttribute('aria-label',index<0?'Single graphite shell with twin circular end lights and amber line.':index===2?'Exploded ceiling plate, swivel, alarm core and rechargeable shell.':index===3?'Outer shell clipped around the core.':'Shell pressed into the locked position.');
  holder.style.opacity=toPlan;
  holder.classList.toggle('livePlan',toPlan>.2);
  holder.setAttribute('aria-hidden',String(toPlan<=.2));
  const label=index<0?'210 × 66 × 38 mm  /  CAD study':index<2?'Recessed swivel  /  CAD study':index===4?'Illustrative room plan':'Mounting concept  /  CAD study';
  if(credit.textContent!==label)credit.textContent=label;
  const hint=tracked?index<0?'Scroll to open':['Slide or scroll to turn','Scroll to mount','Scroll to clip in','Scroll to aim','Turn toward the door','Next · Room study'][index]:'Choose a view';
  if(inf.textContent!==hint)inf.textContent=hint;
 }
 let readRaf=0;
 function update(){
  readRaf=0;
  const r=panel.getBoundingClientRect();
  if(r.top>innerHeight*2.25||r.bottom< -innerHeight)return;
  if(tracked)position(-r.top/Math.max(1,r.height-panel.querySelector('.pin').offsetHeight));
  else position(p)
 }
 function scrolling(){if(!readRaf)readRaf=requestAnimationFrame(update)}
 function layout(){
  tracked=available();panel.classList.toggle('driven',tracked);
  update()
 }
 buttons.forEach(b=>b.addEventListener('click',()=>{
  const value=Number(b.dataset.point);
  update();if(!tracked){position(value);return}
  const r=panel.getBoundingClientRect(),h=panel.querySelector('.pin').offsetHeight;
  window.scrollTo({top:window.scrollY+r.top+value*(r.height-h),behavior:'smooth'})
 }));
 function anchor(){
   const key=location.hash;
   if(!['#inside','#aim','#exploded'].includes(key))return;
   const value=key==='#aim' ? .808 : key==='#inside' ? 0 : .393;
   if(!tracked)position(value);
   const r=panel.getBoundingClientRect(),h=panel.querySelector('.pin').offsetHeight;
   const y=window.scrollY+r.top+(tracked?value*(r.height-h):0);
   if(Math.abs(window.scrollY-y)>1)window.scrollTo({top:y,behavior:'instant'});
   update()
 }
 addEventListener('hashchange',anchor);
 holder.addEventListener('aimlock',e=>{
   const value=e.detail ? .956 : .808;
   if(!tracked){position(value);return}
   const r=panel.getBoundingClientRect(),h=panel.querySelector('.pin').offsetHeight;
   window.scrollTo({top:window.scrollY+r.top+value*(r.height-h),behavior:'smooth'})
 });
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href="#aim"],a[href="#exploded"],a[href="#inside"]');
   if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
   if(location.hash!==a.hash)history.pushState(null,'',a.hash);
   anchor()
 });
 addEventListener('load',layout);
 if(['#inside','#aim','#exploded'].includes(location.hash)){
   let moved=false;const stop=()=>{moved=true};
   for(const ev of ['pointerdown','touchstart','wheel','keydown','hashchange'])addEventListener(ev,stop,{once:true,passive:true});
   const alignOnce=()=>{if(!moved)anchor()};
   document.fonts.ready.then(alignOnce);
   addEventListener('load',()=>{requestAnimationFrame(alignOnce);setTimeout(alignOnce,350)},{once:true})
 }
 addEventListener('hashchange',scrolling);
 addEventListener('scrollend',scrolling);
 document.addEventListener('visibilitychange',scrolling);
 new ResizeObserver(scrolling).observe(panel);
 addEventListener('scroll',scrolling,{passive:true});addEventListener('resize',layout,{passive:true});
 addEventListener('pageshow',layout);reduced.addEventListener('change',layout);
 layout();anchor()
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
