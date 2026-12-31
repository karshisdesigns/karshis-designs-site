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
const states=[['OK','Normal supply','The bar stays dark. A local check would report the status of both reserves.'],['AC','Supply lost','A stationary power symbol and local message would identify an outage. The alarm and lighting branches would draw on separate reserves.'],['!','Cue battery fault','A named fault and local trouble signal would distinguish a failed light pack from a problem with the alarm. No directional sweep.'],['S','Service due','A stationary service mark and audible status would identify the affected part. An installer would reconfirm aim after service.']];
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
 All:['Form studies','A shared detail','The upper row pairs OG with Delta. Below them, Orbit and Capsule soften the edges. Capsule is the next candidate for a fit study. It keeps the long sweep of light while softening both ends.'],
 OG:['210 × 66 × 38 mm','OG','The original long rectangle gives the light its longest run. Two cradles let a host select the end that faces the planned doorway. This is the only version with a full fit model.'],
 Delta:['160 mm nominal side · 38 mm deep','Delta','A fillet softens each corner of the triangular extrusion. The two lenses share one flat face, with the light on the next. Test whether a viewer follows the light or the opposite point.'],
 Orbit:['128 mm diameter · 38 mm deep','Orbit','A round housing sits quietly among familiar ceiling fixtures. A short arc leads to the lens pair. Check whether the curve reads as a direction or as a status ring.'],
 Capsule:['194 × 76 × 38 mm','Capsule','Semicircular ends soften the outline while the long side gives the light room to travel. Keep the lenses on one end. The curved windows would need a new optical study.']
};
const shape=$('shapeCanvas'),shapeCtx=shape.getContext('2d'),cache={OG:geo};let form='All',loadForms,dragForm=null,formRequest=0,formPolish=0,shapeSettings={};
function useForms(){if(!loadForms)loadForms=new Promise((ok,fail)=>{const src=document.createElement('script');src.onload=ok;src.onerror=fail;src.src='family.js';document.head.append(src)});return loadForms}
function formDraw(fast=false){if(!cache[form]||shape.hidden)return;cancelAnimationFrame(formRequest);formRequest=requestAnimationFrame(()=>{
 if(!cache[form]||shape.hidden)return;const w=fast?540:1272,h=Math.round(w/1.5);shape.width=w;shape.height=h;
 const draw=view3D(cache[form],w,h);shapeCtx.putImageData(new ImageData(draw({...shapeSettings,mode:'cue',phase:.79,side:-1}),w,h),0,0)
 })}
function setAngle(flat=false){$('portrait').hidden=true;shape.hidden=$('modelHint').hidden=false;shapeSettings={tint:({Delta:0xe5dfd3,Capsule:0x79938c,Orbit:0xd2d0c6,OG:0x3c4043})[form],az:flat?0:form==='Delta'?-.8:-.62,el:flat?-Math.PI/2:form==='Delta'?-.8:-.60,zoom:flat?.96:1};select('angle',all('#angle button')[flat?1:0]);formDraw()}
async function showForm(name){
 form=name;$('portrait').src='family.webp';$('portrait').alt='OG and Delta above Orbit and Capsule';let [size,title,idea]=formInfo[form];$('size').textContent=size;$('formTitle').textContent=title;$('formIdea').textContent=idea;
 $('angle').hidden=name==='All';
 $('portrait').hidden=false;shape.hidden=$('modelHint').hidden=true;
 if(name==='All')return;
 if(!cache[name]){try{await useForms();if(form!==name)return;cache[name]=prepareMesh(newForms[name]);cache[name][0].form=name}catch{loadForms=null;$('formIdea').textContent+=' The 3D view could not load. Select the form to try again.';return}}
 $('portrait').hidden=true;shape.hidden=$('modelHint').hidden=false;setAngle(false)
}
group('formMenu',b=>showForm(b.textContent));group('angle',b=>{if(b.textContent!=='Render'){setAngle(b.textContent==='From below');return}shape.hidden=$('modelHint').hidden=true;$('portrait').src=''+(form==='OG'?'Floating':form)+'.webp';$('portrait').alt=form+' finish study';$('portrait').hidden=false});showForm('All');
shape.onpointerdown=e=>{shape.setPointerCapture(e.pointerId);dragForm=[e.clientX,e.clientY,shapeSettings.az,shapeSettings.el]};
function adjustForm(){select('angle',null);clearTimeout(formPolish);formDraw(true);formPolish=setTimeout(()=>formDraw(),165)}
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
