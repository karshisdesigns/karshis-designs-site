'use strict';
const $=id=>document.getElementById(id),q=(s)=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),reduced=matchMedia('(prefers-reduced-motion:reduce)');
function select(n,v){all('#'+n+' button').forEach(b=>b.setAttribute('aria-pressed',b===v?'true':'false'))}
function group(n,fn){all('#'+n+' button').forEach(b=>b.onclick=()=>{select(n,b);fn(b)})}
function motion(pause){q('.heroArt').classList.toggle('still',pause);$('motion').setAttribute('aria-label',pause?'Play light animation':'Pause light animation');q('#motion use').setAttribute('href',pause?'#play':'#pause')}
motion(reduced.matches);$('motion').onclick=()=>motion(!q('.heroArt').classList.contains('still'));
addEventListener('message',e=>{if(e.source===$('rooms').contentWindow&&Number.isFinite(e.data?.smokeHeight))$('rooms').height=Math.max(300,Math.min(2700,e.data.smokeHeight))});
$('rooms').addEventListener('load',()=>{try{let h=$('rooms').contentDocument.getElementById('study').getBoundingClientRect().height;if(h>0)$('rooms').height=Math.ceil(h)+2}catch{}});
const video=q('#player video');
all('[data-film]').forEach(el=>{el.onclick=()=>{video.src='SMOKE-'+el.dataset.film+'.mp4';$('saveVideo').href=video.src;video.setAttribute('aria-label',el.dataset.film==='Film'?'SMOKE concept film':'SMOKE parts and light animation');$('player').showModal();video.play().catch(()=>{})}});
$('player').onclose=()=>{video.pause();video.removeAttribute('src');video.load()};
all('dialog').forEach(d=>{d.querySelector('button').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}});
for(const [file,label] of [['Floating','Graphite'],['Chalk','Chalk'],['Fjord','Fjord'],['Underside','Test pad and vents']]){
 let b=document.createElement('button'),im=document.createElement('img');im.src=''+file+'.webp';im.alt='';im.loading='lazy';b.append(im,label);b.onclick=()=>{q('#photo img').src=im.src;q('#photo img').alt=label;q('#photo p').textContent=label+'  /  CAD render';$('photo').showModal()};$('gallery').append(b)
}
const states=[['OK','Normal supply','The line stays dark. A local check would report the status of both batteries.'],['AC','Supply lost','Loss of charging power would trigger a local notice. The alarm would still use its own sealed cell.'],['!','Cue battery fault','A local fault indicator would identify the lighting pack. The line would stay dark. The alarm would have its own fault signal.'],['S','Blade removed','The fixed core would indicate that lighting is unavailable. Detection and sound must remain independent. Reconfirm aim when the blade returns.']];
function showState(i){let a=states[i];$('signal').textContent=a[0];$('state').textContent=a[1];$('explain').textContent=a[2]}
group('states',b=>showState(+b.dataset.s));showState(0);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:true}),geo=prepareMesh(parts);
const pose={az:-.72,el:-.39,tint:0x323639,explode:0,cut:0,mode:'cue',side:-1,phase:.75,zoom:1};
let frame=null,render,w=0,h=0,interactive=false,vis=false,finished=0,start=0,frameDue=0,play=false,down=null;
function paint(low=false){
 const box=canvas.getBoundingClientRect(),s=Math.min(low?540:1320,Math.round(box.width*(low?.94:1.8))),t=Math.round(s*box.height/box.width);if(!s||!t)return;
 if(w!==s||h!==t){w=canvas.width=s;h=canvas.height=t;render=view3D(geo,w,h)}
 ctx.putImageData(new ImageData(render(pose),w,h),0,0);
 if(pose.mode==='cue'&&pose.explode<.01&&!pose.cut&&Math.sin(pose.az)*pose.side>.09){
  const s=Math.min(w/277,h/146)*pose.zoom, x=105*pose.side,ca=Math.cos(pose.az),sa=Math.sin(pose.az);
  ctx.save();ctx.globalCompositeOperation='screen';
  for(const y of [-16,16]){
   const u=w*.5+s*(ca*x+sa*y),v=h*.5+s*Math.sin(pose.el)*(sa*x-ca*y);
   const g=ctx.createRadialGradient(u,v,0,u,v,24*s);
   g.addColorStop(0,'#fffadc');g.addColorStop(.19,'#ffd281d8');g.addColorStop(.49,'#ff892947');g.addColorStop(1,'#ff780000');
   ctx.fillStyle=g;ctx.fillRect(u-24*s,v-24*s,48*s,48*s)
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
 $('modelText').textContent=pose.cut?'The shell is sectioned and the board lifted away. Blue marks the light pack and sand marks the alarm reserve.':pose.explode>.03?'The clearances are exaggerated to show the parts. This view does not show assembly order.':pose.mode==='boot'?'Both halves fill outward together during a brief start-up check.':pose.mode==='idle'?'Standby keeps the side bars and end lights dark.':'The bar sweeps toward end '+(pose.side<0?'A':'B')+'. Both windows at that end stay lit. Select Cue to replay.'
}
function view(name){pose.cut=name==='section'?1:0;pose.explode=name==='open'?1:0;pose.az=pose.cut?-.24:pose.explode?-.53:pose.side*.72;pose.el=pose.cut?.88:pose.explode?.43:-.39;pose.zoom=1;$('spread').value=pose.explode*100;$('pct').textContent=$('spread').value+'%';select('views',q('[data-view="'+name+'"]'));explain();request()}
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
 All:['Form studies','One line, four profiles.','The upper row pairs the original OG with Delta. Below them, Orbit curves the light around a disc, and Capsule wraps a soft arc under a straight line.'],
 OG:['210 × 66 × 38 mm','OG','The original rectangle carries a line of light along each side. At either end, two flush windows sit over adjustable optics.'],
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
 const file=name==='All'?'family':name==='OG'?'Floating':name;
 $('portrait').src=''+file+'.webp?v=2';
 $('portrait').alt=name==='All'?'OG and triangular Delta above round Orbit and curved Capsule':name+' finish study';
 $('portrait').hidden=false;shape.hidden=$('modelHint').hidden=true;
 select('angle',angles[n]);
 if(name==='All'||n===3)return;
 if(!cache[name]){
  try{await useForms();if(token!==renderToken)return;cache[name]=prepareMesh(newForms[name]);cache[name][0].form=name}
  catch{if(token!==renderToken)return;loadForms=null;$('modelHint').textContent='3D unavailable. Select Rotate to retry.';$('modelHint').hidden=false;select('angle',angles[3]);return}
 }
 const end=n===1,below=n===2,orbit=name==='Orbit';
 shapeSettings={
  tint:({Delta:0xe5dfd3,Capsule:0x79938c,Orbit:0xd2d0c6,OG:0x3c4043})[name],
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
addEventListener('message',ev=>{
 if(ev.source===mountDemo.contentWindow&&Number.isFinite(ev.data?.mountHeight))
 mountDemo.height=Math.max(240,Math.min(1800,Math.ceil(ev.data.mountHeight)+3))
});
mountDemo.addEventListener('load',()=>{try{mountDemo.height=Math.ceil(mountDemo.contentDocument.querySelector('main').getBoundingClientRect().height)+3}catch{}});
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
/* The interactive study uses the OG geometry. While the ray-traced sequence loads
   or when data saving is on, draw the equivalent CAD pose with the existing viewer. */
(()=>{
 const panel=$('inside'),frame=$('unpack'),g=frame.getContext('2d'),indicator=panel.querySelector('.progress i');
 const buttons=all('.unpack-nav button'),chapters=all('.beat'),inf=$('scrollCue');
 const minimal=matchMedia('(max-height:520px), (max-width:650px) and (orientation:landscape)');
 const available=()=>!reduced.matches&&!minimal.matches&&innerHeight>=550;
 const ramp=(v,a,b)=>{const z=Math.max(0,Math.min(1,(v-a)/(b-a)));return z*z*(3-2*z)};
 const limit=n=>Math.max(0,Math.min(n,1)),degrees=Math.PI/180;
 const alt=['The closed graphite housing and two flush optical windows.','The back plate lifts above the open enclosure.','Twin lenses and adjustable cradles separate from both ends of the housing.','The lighting pack, reserve, sensor and sounder below the circuit board.','The parts return to the long rectangular housing.'];
 let index=-1,p=0,tracked=false,near=false,raf=0,activeFrame=-1,desired=0,prevTarget=-1,lastTime=0;
 let bytes=null,offsets=[],fetchStarted=false,dirSign=0;
 const store=new Map(),pending=new Set(),frozen=!!navigator.connection?.saveData;
 const scratch=document.createElement('canvas');scratch.width=700;scratch.height=600;
 const quick=scratch.getContext('2d'),calc=view3D(geo,700,600);
 function selectChapter(n){
  if(n===index)return;index=n;
  chapters.forEach((c,i)=>{c.classList.toggle('active',i===n);c.setAttribute('aria-hidden',String(i!==n))});
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
  frame.setAttribute('aria-label',alt[n])
 }
 function position(val){
  p=limit(val);
  selectChapter(p<.132?0:p<.325?1:p<.525?2:p<.808?3:4);
  indicator.style.transform='scaleX('+(.02+p*.98)+')';
  desired=Math.round(95*(p<.755?limit((p-.026)/.686):1-ramp(p,.755,.968)));
  const hint=tracked?(p<.1?'Scroll to open':p<.735?'Scroll to explore':p<.93?'Scroll to close':'Continue to the 3D viewer'):'Choose a view';
  if(inf.textContent!==hint)inf.textContent=hint;
  if(near)plan()
 }
 function paint(img,i){
  g.clearRect(0,0,1120,960);g.drawImage(img,0,0,1120,960);frame.classList.add('ready');activeFrame=i
 }
 function meshFrame(i){
  const t=i/95,open=ramp(t,.05,.5);
  const rgba=calc({clear:true,az:(-42+63*ramp(t,0,.79))*degrees,el:(-21+40*ramp(t,0,.38)+13*ramp(t,.45,.89))*degrees,tint:0x464c51,mode:'cue',phase:.79,explode:open,zoom:1.03});
  quick.putImageData(new ImageData(rgba,700,600),0,0);
  g.clearRect(0,0,1120,960);g.drawImage(scratch,0,0,1120,960);frame.classList.add('draft','ready');activeFrame=i
 }
 function dispose(o){if(o&&o.close)o.close()}
 function requestPic(i){
  if(!bytes||i<0||i>95||pending.has(i)||store.has(i)||pending.size>=4)return;
  const source=new Blob([bytes.subarray(offsets[i],offsets[i+1])],{type:'image/webp'});
  pending.add(i);
  const decode=async()=>{
   if(typeof createImageBitmap==='function'){try{return await createImageBitmap(source)}catch{}}
   let im=new Image(),u=URL.createObjectURL(source);
   try{im.src=u;await im.decode();return im}finally{URL.revokeObjectURL(u)}
  };
  decode().then(im=>{
   pending.delete(i);if(!near){dispose(im);return}store.set(i,im);
   if(store.size>10){
    const far=[...store.keys()].sort((a,b)=>Math.abs(b-desired)-Math.abs(a-desired))[0];
    dispose(store.get(far));store.delete(far)
   }
   if(near)plan()
  }).catch(()=>{pending.delete(i);bytes=null;activeFrame=-1;if(near)plan()})
 }
 function plan(){if(!raf)raf=requestAnimationFrame(draw)}
 function draw(now){
  raf=0;if(!near)return;
  const step=desired>=prevTarget?1:-1;
  if(prevTarget!==desired){dirSign=step;prevTarget=desired}
  if(!bytes){
   if(activeFrame!==desired){
    if(lastTime&&now-lastTime<44){plan();return}
    lastTime=now;meshFrame(desired)
   }
   return
  }
  requestPic(desired);
  for(const x of [1,2,-1,3,-2,4])requestPic(desired+x*(dirSign||1));
  if(store.has(desired)){
   if(activeFrame!==desired||frame.classList.contains('draft')){
    frame.classList.remove('draft');paint(store.get(desired),desired)
   }
  }else if(store.size){
   const i=[...store.keys()].sort((a,b)=>Math.abs(a-desired)-Math.abs(b-desired))[0];
   if(activeFrame<0||Math.abs(i-desired)<Math.abs(activeFrame-desired)){
    frame.classList.remove('draft');paint(store.get(i),i)
   }
  }else if(activeFrame<0)meshFrame(desired)
 }
 async function start(){
  if(fetchStarted||frozen)return;
  fetchStarted=true;
  try{
   const resp=await fetch('smoke-layers.bin');
   if(!resp.ok)throw Error('Sequence unavailable');
   const a=await resp.arrayBuffer(),head=new DataView(a);
   const ix=Array.from({length:97},(_,i)=>head.getUint32(i*4,true));
   if(ix[0]!==388||ix[96]!==a.byteLength||ix.some((v,i)=>i&&v<=ix[i-1]))throw Error('Invalid index');
   offsets=ix;bytes=new Uint8Array(a);
   if(near)plan()
  }catch{bytes=null}
 }
 let readRaf=0;
 function update(){
  readRaf=0;
  const r=panel.getBoundingClientRect();
  const visible=r.top<innerHeight*2.25 && r.bottom>-innerHeight;
  if(!visible){
   if(near){
    near=false;
    for(const pic of store.values())dispose(pic);
    store.clear();activeFrame=-1
   }
   return
  }
  if(!near){near=true;start()}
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
 addEventListener('load',layout);
 addEventListener('hashchange',scrolling);
 addEventListener('scrollend',scrolling);
 document.addEventListener('visibilitychange',scrolling);
 new ResizeObserver(scrolling).observe(panel);
 addEventListener('scroll',scrolling,{passive:true});addEventListener('resize',layout,{passive:true});
 addEventListener('pageshow',layout);reduced.addEventListener('change',layout);
 layout()
})();

;(()=>{
 const root=document.getElementById('dStudy');
 const elem=id=>document.getElementById(id);
 const notes={
  dock:{apart:'The blade would slide 10 mm before separating. The alarm core would stay attached.',together:'Studs and a sprung latch would retain the blade. Magnets would help align the two housings.'},
  og:{apart:'Both systems would leave the ceiling together. The detachable latch is still a proposal.',together:'The OG print uses four screws inserted from above. It has no working ceiling latch.'}
 };
 function refresh(){
  const {form,view}=root.dataset;
  root.querySelector('.dDock').hidden=form!=='dock';
  root.querySelector('.dOriginal').hidden=form!=='og';
  elem('dFig').textContent=(form==='dock'?'Dock':'OG')+'  /  '+(view==='apart'?'Service view':'Assembled view');
  elem('dStatus').textContent=notes[form][view];
  for(const prop of ['form','view'])for(const b of root.querySelectorAll('button[data-'+prop+']')){
   b.setAttribute('aria-pressed',String(root.dataset[prop]===b.dataset[prop]))
  }
 }
 root.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
  if(b.dataset.form)root.dataset.form=b.dataset.form;
  if(b.dataset.view)root.dataset.view=b.dataset.view;
  refresh()
 }));
 elem('openOG').addEventListener('click',()=>document.querySelector('#views [data-view="open"]').click());
 for(const id of ['print-study','kickstarter'])document.querySelectorAll('a[href="#'+id+'"]').forEach(a=>a.addEventListener('click',()=>{elem(id).open=true}));
 function anchor(){if(['#kickstarter','#print-study'].includes(location.hash))elem(location.hash.slice(1)).open=true}
 window.addEventListener('hashchange',anchor);anchor()
})();
