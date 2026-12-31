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
  const [title,desc]=v===0?['Locked','The final 4.5 mm press seats both pins. The shell hides the core and the joint along the ceiling.']:v<=40?['First click','The shell catches while the housing can still turn. Aim the lit end at the door before pressing again.']:v<90?['Light released','Slide both underside pads inward. The shell, lights and rechargeable pack come down together. The core and 9V backup stay overhead.']:['Exploded view','The swivel nests in the alarm core. Four hooks catch the shell from inside. A final press engages both pins.'];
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

/* One timeline shared by scrolling, tap targets, and replay. Distances follow the CAD model. */
;(()=>{
 const panel=$('inside'),pin=q('#inside .pin'),frame=$('unpack'),indicator=q('#inside .progress i');
 const buttons=all('.unpack-nav button'),beats=all('#inside .beat'),inf=$('scrollCue');
 const holder=q('#inside .aimHolder'),credit=$('insideCredit'),dial=$('yaw'),reading=$('jointRead'),playBtn=$('playMount');
 const minimal=matchMedia('(max-height:549px), (max-width:650px) and (orientation:landscape)');
 const limit=n=>Math.max(0,Math.min(n,1));
 const ramp=(v,a,b)=>{const z=limit((v-a)/(b-a));return z*z*(3-2*z)};
 
 const sv='http://www.w3.org/2000/svg',snap=$('snapArt');
 const set=(el,k,v)=>{if(el.getAttribute(k)!==String(v))el.setAttribute(k,String(v))};
 const put=(el,s)=>{if(el.textContent!==s)el.textContent=s};
 const alpha=(el,t)=>{const s=String(Math.round(1000*limit(t))/1000);if(el.style.opacity!==s)el.style.opacity=s};
 const place=(el,x=0,y=0)=>set(el,'transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');
 const pt=(el,[x,y])=>{set(el,'cx',x);set(el,'cy',y)};
 const deg=n=>(n>0?'+':n<0?'−':'')+Math.abs(n)+'°';
 const poses={"0":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[469.45,409.54],"padB":[370.55,437.22],"lensF":[192.28,287.95],"lensB":[119.69,308.27],"lensCenter":[155.98,298.11],"bulbF":[201.85,290.12],"bulbB":[129.26,310.44],"lineL":[263.08,264.79],"lineR":[726.63,370.0],"amberLeft":[230.33,217.99],"amberRight":[759.38,338.06],"nineVolt":[568.64,419.42],"port":[286.48,357.09],"core":[420.0,343.27],"coreFront":[450.51,321.77],"pack":[583.75,442.11],"packFloor":[583.75,460.81]},"2":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[471.34,409.98],"padB":[368.66,436.78],"lensF":[202.12,285.99],"lensB":[126.76,305.66],"lensCenter":[164.44,295.82],"bulbF":[211.38,288.24],"bulbB":[136.03,307.91],"lineL":[273.36,263.45],"lineR":[722.06,372.67],"amberLeft":[241.66,216.37],"amberRight":[753.76,341.02],"nineVolt":[563.88,420.71],"port":[290.76,355.93],"core":[420.0,343.27],"coreFront":[454.15,322.05],"pack":[578.51,443.53],"packFloor":[578.51,462.23]},"4":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[473.16,410.44],"padB":[366.84,436.32],"lensF":[212.22,284.11],"lensB":[134.19,303.11],"lensCenter":[173.21,293.61],"bulbF":[221.17,286.45],"bulbB":[143.14,305.45],"lineL":[283.82,262.21],"lineR":[717.12,375.31],"amberLeft":[253.21,214.85],"amberRight":[747.74,343.94],"nineVolt":[558.94,421.95],"port":[295.19,354.81],"core":[420.0,343.27],"coreFront":[457.75,322.37],"pack":[573.07,444.9],"packFloor":[573.07,463.6]},"6":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[474.92,410.92],"padB":[365.08,435.84],"lensF":[222.58,282.33],"lensB":[141.97,300.63],"lensCenter":[182.28,291.48],"bulbF":[231.2,284.75],"bulbB":[150.59,303.04],"lineL":[294.45,261.06],"lineR":[711.82,377.9],"amberLeft":[264.96,213.44],"amberRight":[741.31,346.79],"nineVolt":[553.83,423.15],"port":[299.78,353.74],"core":[420.0,343.27],"coreFront":[461.3,322.72],"pack":[567.44,446.22],"packFloor":[567.44,464.92]},"8":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[476.61,411.41],"padB":[363.39,435.35],"lensF":[233.19,280.64],"lensB":[150.09,298.22],"lensCenter":[191.64,289.43],"bulbF":[241.47,283.13],"bulbB":[158.37,300.71],"lineL":[305.22,260.0],"lineR":[706.17,380.45],"amberLeft":[276.9,212.12],"amberRight":[734.5,349.59],"nineVolt":[548.56,424.31],"port":[304.51,352.7],"core":[420.0,343.27],"coreFront":[464.8,323.1],"pack":[561.64,447.49],"packFloor":[561.64,466.19]},"10":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[478.24,411.91],"padB":[361.76,434.85],"lensF":[244.01,279.05],"lensB":[158.53,295.88],"lensCenter":[201.27,287.46],"bulbF":[251.95,281.6],"bulbB":[166.46,298.44],"lineL":[316.14,259.04],"lineR":[700.17,382.94],"amberLeft":[289.01,210.92],"amberRight":[727.3,352.32],"nineVolt":[543.14,425.42],"port":[309.38,351.7],"core":[420.0,343.27],"coreFront":[468.25,323.51],"pack":[555.66,448.71],"packFloor":[555.66,467.41]},"12":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[479.79,412.43],"padB":[360.21,434.33],"lensF":[255.06,277.55],"lensB":[167.3,293.62],"lensCenter":[211.18,285.58],"bulbF":[262.63,280.17],"bulbB":[174.87,296.24],"lineL":[327.19,258.17],"lineR":[693.82,385.37],"amberLeft":[301.28,209.82],"amberRight":[719.73,355.0],"nineVolt":[537.56,426.47],"port":[314.39,350.75],"core":[420.0,343.27],"coreFront":[471.64,323.95],"pack":[549.52,449.88],"packFloor":[549.52,468.58]},"14":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[481.27,412.96],"padB":[358.73,433.8],"lensF":[266.3,276.14],"lensB":[176.37,291.43],"lensCenter":[221.33,283.79],"bulbF":[273.5,278.84],"bulbB":[183.57,294.13],"lineL":[338.34,257.4],"lineR":[687.15,387.75],"amberLeft":[313.7,208.83],"amberRight":[711.79,357.6],"nineVolt":[531.84,427.48],"port":[319.53,349.85],"core":[420.0,343.27],"coreFront":[474.96,324.41],"pack":[543.22,450.99],"packFloor":[543.22,469.69]},"16":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[482.67,413.51],"padB":[357.33,433.25],"lensF":[277.73,274.84],"lensB":[185.74,289.33],"lensCenter":[231.73,282.09],"bulbF":[284.56,277.59],"bulbB":[192.56,292.09],"lineL":[349.6,256.74],"lineR":[680.14,390.07],"amberLeft":[326.25,207.95],"amberRight":[703.5,360.13],"nineVolt":[525.99,428.44],"port":[324.79,348.98],"core":[420.0,343.27],"coreFront":[478.22,324.91],"pack":[536.77,452.05],"packFloor":[536.77,470.75]},"18":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[484.0,414.07],"padB":[356.0,432.69],"lensF":[289.34,273.64],"lensB":[195.39,287.31],"lensCenter":[242.36,280.48],"bulbF":[295.78,276.45],"bulbB":[201.83,290.12],"lineL":[360.94,256.17],"lineR":[672.82,392.33],"amberLeft":[338.91,207.18],"amberRight":[694.86,362.59],"nineVolt":[520.0,429.35],"port":[330.16,348.17],"core":[420.0,343.27],"coreFront":[481.41,325.44],"pack":[530.18,453.05],"packFloor":[530.18,471.74]},"20":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[485.25,414.63],"padB":[354.75,432.13],"lensF":[301.1,272.54],"lensB":[205.32,285.38],"lensCenter":[253.21,278.96],"bulbF":[307.15,275.41],"bulbB":[211.37,288.25],"lineL":[372.36,255.7],"lineR":[665.19,394.52],"amberLeft":[351.67,206.52],"amberRight":[685.88,364.97],"nineVolt":[513.9,430.2],"port":[335.65,347.4],"core":[420.0,343.27],"coreFront":[484.52,325.99],"pack":[523.45,453.99],"packFloor":[523.45,472.68]},"-20":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[447.68,406.11],"padB":[392.32,440.65],"lensF":[110.92,311.81],"lensB":[70.28,337.16],"lensCenter":[90.6,324.48],"bulbF":[122.86,313.02],"bulbB":[82.22,338.38],"lineL":[172.74,282.75],"lineR":[751.08,341.65],"amberLeft":[131.88,239.23],"amberRight":[791.94,306.45],"nineVolt":[605.45,404.57],"port":[253.41,370.43],"core":[420.0,343.27],"coreFront":[412.82,320.73],"pack":[624.3,425.75],"packFloor":[624.3,444.45]},"-10":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[459.16,407.58],"padB":[380.84,439.18],"lensF":[147.46,298.98],"lensB":[89.97,322.17],"lensCenter":[118.71,310.58],"bulbF":[158.38,300.7],"bulbB":[100.89,323.89],"lineL":[214.79,272.77],"lineR":[743.77,356.09],"amberLeft":[177.42,227.52],"amberRight":[781.14,322.61],"nineVolt":[589.62,412.4],"port":[267.63,363.39],"core":[420.0,343.27],"coreFront":[431.85,320.84],"pack":[606.87,434.38],"packFloor":[606.87,453.08]},"30":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[490.28,417.62],"padB":[349.72,429.14],"lensF":[361.8,268.64],"lensB":[258.63,277.09],"lensCenter":[310.21,272.86],"bulbF":[365.78,271.72],"bulbB":[262.61,280.17],"lineL":[430.02,254.87],"lineR":[622.77,404.4],"amberLeft":[416.4,204.94],"amberRight":[636.39,375.6],"nineVolt":[481.81,433.64],"port":[364.48,344.32],"core":[420.0,343.27],"coreFront":[498.83,329.15],"pack":[488.09,457.77],"packFloor":[488.09,476.47]},"-30":{"pivot":[420.0,296.36],"swivel":[420.0,314.24],"center":[420.0,361.31],"top":[420.0,298.98],"bottom":[420.0,423.64],"padF":[435.37,405.16],"padB":[404.63,441.6],"lensF":[83.77,326.04],"lensB":[61.21,352.79],"lensCenter":[72.49,339.41],"bulbF":[96.37,326.71],"bulbB":[73.81,353.46],"lineL":[138.19,294.42],"lineR":[748.32,327.11],"amberLeft":[95.09,252.74],"amberRight":[791.43,290.05],"nineVolt":[615.64,396.17],"port":[244.26,377.98],"core":[420.0,343.27],"coreFront":[394.02,321.46],"pack":[635.53,416.49],"packFloor":[635.53,435.19]}};
 const swAnchors={"-30":[360.24,120.2],"-20":[355.16,123.93],"-10":[352.05,127.9],"0":[351.0,132.0],"10":[352.05,136.1],"20":[355.16,140.07],"30":[360.24,143.8]};
 const chapters={"inside":0,"exploded":0.134,"guides":0.23,"clip":0.351,"aim":0.54,"lock":0.674,"unclip":0.758,"release":0.856,"charge":0.984};
 const nav=['inside','exploded','clip','aim','lock','release','charge'];
 const timing=[0,.079,.196,.374,.587,.712,.888,1.1];
 const frames=new Map(),still=new Map(),aselect=[-30,-20,-10,0,10,20,30];
 const releaseHead=beats[5].querySelector('h3'),releaseCopy=beats[5].querySelector('p');
 const releaseText=[releaseHead.textContent,releaseCopy.textContent];
 function refitting(yes){
   put(releaseHead,yes?'Back in place.':releaseText[0]);
   put(releaseCopy,yes?'Match the four guides and press the shell home. The pins hold the chosen angle. Check the light against the door again.':releaseText[1]);
   $('uncatch').hidden=yes;
 }
 let p=0,index=-1,tracked=false,angle=null,chosen=null,playing=0,readRaf=0,prevPose='',lastVisible=null,retour=false;
 function addArt(parent,store,key,src){
    const i=document.createElementNS(sv,'image');set(i,'href',src);set(i,'width',840);set(i,'height',720);
    i.style.display='none';parent.appendChild(i);store.set(String(key),i)
 }
 function prime(){
   if(frames.size)return;
   for(const n of [0,10,20,-10,-20,30,-30])addArt($('jointFrames'),still,n,'sg-swivel-'+n+'.webp');
   const stages=$('swivelArt');
   for(const n of [0,2,4,6,8,10,12,14,16,18,20,-20,-10,30,-30])addArt(stages,frames,n,'sc-swing-'+n+'.webp');
   for(const n of [20,0,-20,10,-10,30,-30])for(const kind of ['core','shell','locked'])addArt(stages,frames,kind+'-'+n,'sc-swing-'+kind+'-'+n+'.webp')
 }
 function showAngle(value){
   prime(); if(value===angle)return;angle=value;
   const [x,y]=swAnchors[value];pt($('swDot'),[x,y]);set($('swLead'),'d','M'+x+' '+y+'H282L244 120H179');
   still.forEach((el,k)=>el.style.display=+k===value?'':'none');
   put(reading,deg(value));dial.value=value;set(dial,'aria-valuetext',deg(value));set(frame,'aria-label','Fixed plate above the swivel and core. Angle '+deg(value))
 }
 dial.oninput=()=>{stop();chosen=Number(dial.value);showAngle(chosen);window.selectSwivel(chosen)};
 const guide=$('guideStrip'),mechanism=$('mechanism'),chargeArt=$('chargeArt'),flash=$('flash');
 function guides(){
   const pins=$('guidePins');
   let g='<path class="fine" d="M230 78V24H293 M610 78V24H547"/><text x="420" y="34" text-anchor="middle">Steel targets</text>';
   for(let x of [230.08,609.92])for(let y of [98.35,273.65,446.35,621.65])g+='<circle class="ghost" r="18" cx="'+x+'" cy="'+y+'"/>';
   g+='<path class="fine" d="M128 424V358H251 M712 424V358H589"/><text x="420" y="367" text-anchor="middle">Mechanical hooks</text>';
   g+='<path class="fine" d="M230 642V695H277 M610 642V695H563"/><text x="420" y="704" text-anchor="middle">Magnetic guides</text>';
   for(let x of [128,712])for(let y of [445,623])g+='<rect x="'+(x-22)+'" y="'+(y-19)+'" width="44" height="38" rx="9" class="fine"/>';
   pins.innerHTML=g
 }
 guides();
 const glow=all('#flash .tip circle'),spinSignal=$('amberRace'),stage=$('swivelArt');
 function drawMechanism(d,seat,drop,squeeze){
   const a=poses[d],offset=14.7624*(1-seat)+drop,down=drop>0,moving=seat>0&&seat<1;
   const key=down||moving?'parts'+d:(seat===1?'locked-':'')+d;
   if(key!==prevPose){
    prevPose=key;const on=down||moving?['core-'+d,'shell-'+d]:[String(key)];
    frames.forEach((el,k)=>el.style.display=on.includes(k)?'':'none');
    pt(glow[0],a.bulbF);pt(glow[1],a.bulbB);
    const [ax,ay]=a.lineL,[bx,by]=a.lineR;
    set(spinSignal,'transform','translate('+ax+' '+ay+') rotate('+(Math.atan2(by-ay,bx-ax)*180/Math.PI)+') scale('+(Math.hypot(bx-ax,by-ay)/475)+' 1)');
    const topEdge=a.amberLeft.map((x,i)=>.6*x+.4*a.amberRight[i]);
    set($('lockLead'),'d','M'+topEdge.join(' ')+'L600 161H790');pt($('lockSpot'),topEdge);
    pt($('cSpot'),a.nineVolt);set($('cLead'),'d','M'+a.nineVolt.join(' ')+'L'+(a.nineVolt[0]+96)+' 148V125H80')
   }
   if(down||moving)place(frames.get('shell-'+d),0,offset);
   place(flash,0,offset);
   alpha(flash,1-ramp(p,.764,.799));
   if(squeeze>0){
     const squeezeIn=ramp(p,.728,.772);
     for(const [pad,tag,other] of [[a.padB,'padA',a.padF],[a.padF,'padB',a.padB]]){
       const theta=Math.atan2(other[1]-pad[1],other[0]-pad[0])*180/Math.PI;
       const shift=squeezeIn*2.65/43.6,x=pad[0]+(other[0]-pad[0])*shift,y=pad[1]+(other[1]-pad[1])*shift+offset;
       set($(tag),'transform','translate('+x+' '+y+') rotate('+theta+')');
       place($(tag).querySelector('path'),(squeezeIn-1)*36)
     }
   }
   const [x,y]=a.lineL;
   pt($('sSpot'),[x,offset+y]);set($('sLead'),'d','M'+x+' '+(y+offset)+'L'+Math.max(54,x-175)+' 633H50');
 }
 const alts=['Slim one-piece light shell with twin circular end lights and an amber line.','The plate is fixed to the ceiling. The alarm core swivels below it.','Four magnetic guides help align the shell. Four stepped hooks catch.','The lenses turn toward the door chosen during setup.','The shell seats flush and two pins engage to hold the angle.','Slide both release pads inward. Only the lights and their pack come down. The alarm core stays overhead.','A cable plugs into the inside of the detached light shell. Blue marks its rechargeable battery.'];
 const hints=['Scroll to open','Scroll to fit the shell','Scroll to swivel','Scroll to lock','Scroll to unclip','Scroll to charge','Next · Room study'];
 const refs=['210 × 66 × 38 mm  /  Concept','Recessed swivel  /  CAD study','Magnetic assist  /  Concept','Illustrative door position','0.8 mm ceiling gap  /  CAD','Separation enlarged  /  Concept','Light pack exposed for clarity'];
 function selectChapter(n){
   if(n===index)return; index=n;
   beats.forEach((c,i)=>{c.classList.toggle('active',i===n);set(c,'aria-hidden',i!==n);c.inert=i!==n});
   buttons.forEach((b,i)=>set(b,'aria-pressed',i===n));
   panel.dataset.chapter=nav[n];set(snap,'aria-label',alts[n]);set(pinArt,'aria-label',alts[n]);
 }
 function render(t){
   p=limit(t);const n=timing.findIndex(a=>a>p)-1;
   selectChapter(n);indicator.style.transform='scaleX('+(.018+p*.982)+')';
   const m=ramp(p,.059,.096)*(1-ramp(p,.176,.21)),a=ramp(p,.186,.213)*(1-ramp(p,.254,.278));
   const toCore=ramp(p,.249,.28)*(1-ramp(p,.354,.373));
   const toPlan=ramp(p,.434,.465)*(1-ramp(p,.562,.599));
   const spin=ramp(p,.354,.373)*(1-toPlan)*(1-ramp(p,.876,.907)),power=ramp(p,.876,.907);
   const initial=1-ramp(p,.059,.096);
   const staticAlpha=Math.max(initial,toCore);
   alpha(frame,m);set(frame,'aria-hidden',m<.51);
   alpha(pinArt,staticAlpha);set(pinArt,'aria-hidden',staticAlpha<.51);
   if(m>.001)showAngle(chosen??(10*Math.round(2*ramp(p,.096,.135)-2*ramp(p,.148,.179))));
   if(staticAlpha>.001)pinPose(p<.19?100*ramp(p,.011,.095):85-45*ramp(p,.281,.346));
   // Separate captions from the image dissolves, so no two sets are superimposed.
   alpha(q('#inside .dockLabels'),0);
   alpha($('guidePins'),ramp(p,.206,.216)*(1-ramp(p,.249,.259)));
   alpha(q('#unpack .jointID'),ramp(p,.092,.102)*(1-ramp(p,.171,.187)));
   const onPlan=toPlan>.5;
   holder.classList.toggle('livePlan',toPlan>0);
   holder.inert=!onPlan;set(holder,'aria-hidden',!onPlan);alpha(holder,toPlan);
   const target=window.setAimProgress(limit((p-.452)/.123));
   $('centerAim').hidden=!onPlan;
   alpha(snap,Math.max(a,spin,power)>0?1:0);set(snap,'aria-hidden',Math.max(a,spin,power)<.5);
   alpha(guide,a);alpha(chargeArt,power);alpha(mechanism,spin);
   const guidesOn=p<.266;
   put($('guideToggle'),guidesOn?'Watch it clip in':'See the magnetic guides');
   put($('uncatch'),p<.795?'Release the shell':'Replay the release');
   if(spin>0){
     prime();
     const yaw=target===20&&p<.456?2*Math.round(10*ramp(p,.374,.444)):target;
     const seat=ramp(p,.608,.656),drop=226*ramp(p,.777,.85);
     const grip=retour?0:ramp(p,.704,.731)*(1-ramp(p,.775,.804));
     const rotate=ramp(p,.364,.386)*(1-ramp(p,.431,.457));
     const pinLabel=ramp(p,.584,.607)*(1-ramp(p,.68,.72));
     place(mechanism,0,-55*ramp(p,.566,.595));
     drawMechanism(yaw,seat,drop,grip);
     alpha($('squeeze'),grip);alpha($('swingArrow'),rotate);
     alpha($('separate'),ramp(p,.813,.85)*(1-ramp(p,.863,.877)));alpha($('pinMark'),pinLabel);
     alpha($('lastPress'),1-ramp(p,.65,.667));place($('lastPress'),0,-31*seat);
     put($('readTurn'),deg(yaw));put($('lockNote'),seat>.93?'Locked at '+deg(yaw):'Final press · 4.5 mm');
     alpha($('rotationArc'),.45+.55*ramp(p,.372,.41));
   }
   if(power>0){
    const insert=ramp(p,.916,.966);
    place($('cord'),0,-95*(1-insert));alpha($('cord'),ramp(p,.901,.933));
    alpha($('powerNotes'),ramp(p,.897,.924));alpha($('usbNote'),ramp(p,.939,.968));
   }
   put(credit,refs[index]);
   put(inf,playing?(retour?'Refitting the shell':'Playing sequence'):tracked?hints[index]:'Choose a step');
   if(!playing)put(playBtn,reduced.matches?'Next step':p>.968?'Replay':'Play sequence')
 }

 const keys=Object.keys(chapters);
 function stop(){
   if(!playing)return;cancelAnimationFrame(playing);playing=0;retour=false;refitting(false);
   set(playBtn,'aria-pressed','false');put(playBtn,reduced.matches?'Next step':p>.968?'Replay':'Play sequence');put(inf,tracked?hints[index]:'Choose a step')
 }
 function syncFrame(){
   readRaf=0;
   if(playing)return;
   const r=panel.getBoundingClientRect();
   if(r.top>innerHeight*2.5||r.bottom< -innerHeight)return;
   render(tracked?-r.top/Math.max(1,r.height-pin.offsetHeight):p)
 }
 function scrolling(){if(!playing&&!readRaf)readRaf=requestAnimationFrame(syncFrame)}
 function layout(){
    const before=tracked;tracked=!minimal.matches&&!reduced.matches;
    panel.classList.toggle('driven',tracked);
    if(!tracked&&before)stop();syncFrame()
 }
 function seek(value){
   if(tracked){
     const r=panel.getBoundingClientRect();
     const y=scrollY+r.top+value*(r.height-pin.offsetHeight);
     if(Math.abs(scrollY-y)>.25)window.scrollTo({top:y,behavior:'instant'});
   }
   render(value)
 }
 function glide(from,to,ms,full=false){
   stop();
   if(reduced.matches||ms<20||Math.abs(from-to)<.001){seek(to);return}
   const stamp=performance.now();
   retour=to<from&&to===chapters.lock&&from>.87;refitting(retour);
   function show(now){
     const f=limit((now-stamp)/ms),v=full?f:ramp(f,0,1);
     seek(from+(to-from)*v);
     if(f>=1){stop();render(to);return}
     playing=requestAnimationFrame(show)
   }
   playing=requestAnimationFrame(show);set(playBtn,'aria-pressed','true');put(playBtn,'Pause')
 }
 const jump=(end,ms)=>glide(p,end,ms??Math.max(520,Math.min(1530,Math.abs(end-p)*4500)));
 function openKey(key,direct=false){
   if(!keys.includes(key))return;
   stop();
   const r=panel.getBoundingClientRect();
   if(!direct&&Math.abs(pin.getBoundingClientRect().top)<innerHeight*.25)jump(chapters[key]);
   else{
    if(!tracked)window.scrollTo({top:scrollY+r.top,behavior:'instant'});
    seek(chapters[key])
   }
 }
 const anchor=()=>openKey(location.hash.slice(1),true);
 buttons.forEach(b=>b.onclick=()=>jump(+b.dataset.point));
 for(const e of ['wheel','pointerdown','touchstart','keydown','hashchange'])addEventListener(e,ev=>{if(ev.target===playBtn&&e!=='wheel')return;stop()},{passive:true});
 playBtn.onclick=()=>{
   if(playing){stop();return}
   const start=p>.96?0:p;
   if(start<.01){window.resetAim();chosen=null}
   if(reduced.matches){const stops=['inside','exploded','guides','clip','aim','lock','unclip','release','charge'];const next=stops.find(k=>chapters[k]>p+.001);seek(chapters[next||'inside']);return}
   if(!tracked)panel.scrollIntoView({block:'center',behavior:'instant'});
   glide(start,1,Math.max(1400,(1-start)*22400),true)
 };
 $('guideToggle').onclick=()=>jump(p<.266?chapters.clip:chapters.guides,1450);
 $('centerAim').onclick=()=>window.centerAim();
 $('uncatch').onclick=()=>glide(p>.794?chapters.unclip:p,chapters.release,1800);
 $('refit').onclick=()=>glide(p,chapters.lock,2400);
 holder.addEventListener('aimlock',e=>jump(e.detail?chapters.lock:chapters.aim,1400));
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="#"]');
   if(!a||e.defaultPrevented||e.altKey||e.metaKey||e.shiftKey||e.ctrlKey)return;
   const key=a.hash.slice(1);if(!keys.includes(key))return;
   e.preventDefault();if(location.hash!==a.hash)history.pushState(null,'',a.hash);
   openKey(key)
 });
 addEventListener('hashchange',anchor);
 if(keys.includes(location.hash.slice(1))){
   let moved=false;for(const ev of ['pointerdown','touchstart','wheel','keydown','hashchange'])addEventListener(ev,()=>{moved=true},{once:true,passive:true});
   const alignOnce=()=>{if(!moved&&!playing)anchor()};
   document.fonts.ready.then(alignOnce);addEventListener('load',()=>requestAnimationFrame(alignOnce),{once:true})
 }
 addEventListener('load',layout);addEventListener('resize',layout,{passive:true});
 for(const ev of ['scroll','scrollend','pageshow'])addEventListener(ev,scrolling,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();scrolling()});
 reduced.addEventListener('change',layout);new ResizeObserver(scrolling).observe(panel);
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
