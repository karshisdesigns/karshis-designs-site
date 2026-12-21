'use strict';
const $=id=>document.getElementById(id);
const $$=sel=>[...document.querySelectorAll(sel)];
const icons={
  ruler:'M3 7h18v10H3z M7 7v5 M11 7v3 M15 7v5 M19 7v3',
  link:'M10 13a4.5 4.5 0 0 0 6.6.5l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.7 1.7 M14 11a4.5 4.5 0 0 0-6.6-.5l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.7-1.7',
  info:'M12 22a10 10 0 1 0 0-20a10 10 0 1 0 0 20M12 11v5m0-9v.25',
  airport:'m3 6 3-3 15 15-3 3zM3 18l6-6m3-3 6-6 3 3-6 6m-3 3-6 6-3-3',
  box:'M3 20h18M5 20V8l7-4 7 4v12M9 20v-8h6v8m-6-4h6',
  cube:'m12 2 9 5v10l-9 5-9-5V7z M3.4 7.2 12 12l8.6-4.8 M12 12v10',
  expand:'M9 4H4v5M15 4h5v5M4 15v5h5m6 0h5v-5',
  close:'M5 5l14 14M5 19 19 5',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',reset:'M4 10a8 8 0 1 1 1 6M4 5v5h5',
  printer:'M5 18H3V9h18v9h-2M6 9V3h12v6M6 14h12v7H6zM17 11.5h1',
  chevron:'M6 9l6 6 6-6',download:'M12 3v12M7 10l5 5 5-5M4 16v4h16v-4',
  archive:'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
  paper:'M6 2h8l5 5v15H5V2zM14 2v6h5M9 12h6m-6 4h6',
  bambu:'M4 20V4h16v16M3 20h18M4 9h16M9 9v3l3 3 3-3V9M7 17h10',
  tiles:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  rhino:'m3 16 2-7 7-5 4 2 3-3v6l3 6-3 4-7 1-6-2z M5 9l6 3 5-6M11 12l1 8m-1-8 8 7m-3-13 3 13',
  revit:'M4 20V5l12-2v18zM16 7l4-1v13h-4M8 16V9h2a2 2 0 0 1 0 4H8m2 0 2 3',
  check:'m4 12 5 5 11-11'
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>'}
$$('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const params=new URLSearchParams(location.search);
let area=params.get('site')==='west'?'West':'Airport',view='render',printer=params.get('bed')==='180'?'180':'256';
const specs={Airport:{dim:'21.87 × 18.81 in',mm:'555.56 × 477.78 mm',256:[6,'19h 43m',704],180:[12,'21h 57m',709]},West:{dim:'6.56 × 8.75 in',mm:'166.67 × 222.22 mm',256:[1,'2h 48m',99],180:[2,'3h 10m',100]}};
const kinds=['b','s','rhino','revit'];
const labels=['Bambu Studio','STL tiles','Rhino','Revit'];
const picked=new Set(['b']);
const record=(site,kind)=>site+kind+(['b','s'].includes(kind)?printer:'');
const size=n=>n<1000000?Math.round(n/1000)+' KB':(n/1e6).toFixed(1)+' MB';
const target=key=>files[key].name;
let hideTimer;
function toast(message){clearTimeout(hideTimer);$('toast').textContent=message;$('toast').hidden=false;hideTimer=setTimeout(()=>$('toast').hidden=true,4300)}
function updateButton(){
  const count=picked.size*($('both').checked?2:1);
  $('selectAll').textContent=picked.size===kinds.length?'Clear all':'Select all';
  $('download').disabled=!count;
  $('download').querySelector('span').textContent=count?'Download '+count+' file'+(count===1?'':'s'):'Choose files';
}
kinds.forEach((k,i)=>{
  const label=document.createElement('label');
  label.className='choice';
  label.innerHTML='<span class="fileicon">'+icon(['bambu','tiles','rhino','revit'][i])+'</span><span class="filelabel"><b>'+labels[i]+'</b><small id="summary'+i+'"></small></span><input type="checkbox" name="'+k+'">';
  label.lastChild.onchange=e=>{e.target.checked?picked.add(k):picked.delete(k);updateButton()};
  $('choices').append(label);
});
function update(){
  const m=specs[area],[tiles,time,pla]=m[printer];
  $('printer').value=printer;
  const count=tiles+(tiles===1?' plate':' plates');
  const notes=['3MF · '+count,'ZIP · '+tiles+(tiles===1?' tile':' tiles'),'3DM · 1:3,600','IFC · Full size'];
  $('dim').textContent=m.dim;$('dim').title=m.mm;
  $('plates').textContent=tiles;$('time').textContent=time;$('pla').textContent=pla+' g';
  $('bothText').textContent=area==='Airport'?'Also include the west site':'Also include the overall airport';
  $$('[data-site]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.site===area));
  $$('.choice input').forEach((el,i)=>{
    el.checked=picked.has(el.name);
    $('summary'+i).textContent=notes[i]+' · '+size(files[record(area,el.name)].size);
  });
  updateButton();
}
function shareUrl(){
 const url=new URL('https://karshisdesigns.com/mdw/');
 if(area==='West')url.searchParams.set('site','west');if(printer==='180')url.searchParams.set('bed','180');
 return url.href;
}
$('printer').onchange=e=>{printer=e.target.value;update()};
$('both').onchange=updateButton;
$('selectAll').onclick=()=>{if(picked.size===4)picked.clear();else kinds.forEach(k=>picked.add(k));update()};
$('share').onclick=async()=>{
  try{await navigator.clipboard.writeText(shareUrl());toast('Link copied for the '+(area==='Airport'?'overall airport':'west site')+'.')}
  catch{prompt('Copy the model link',shareUrl())}
};
$('notes').onclick=()=>$('guide').showModal();
$('closeGuide').onclick=()=>$('guide').close();
$('guide').onclick=e=>{if(e.target===$('guide')&&e.clientX<$('guide').getBoundingClientRect().left)$('guide').close()};
$$('[data-file]').forEach(a=>a.href=target(a.dataset.file));
async function getBytes(key){
  const f=files[key],r=await fetch(target(key));
  if(!r.ok)throw Error('File unavailable');
  const bytes=new Uint8Array(await r.arrayBuffer());
  if(bytes.length!==f.size)throw Error('Incomplete file');
  return {name:f.name,bytes};
}
function saveFile(url,name){
 const a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
}
$('download').onclick=async()=>{
 const keys=($('both').checked?['Airport','West']:[area]).flatMap(site=>kinds.filter(k=>picked.has(k)).map(k=>record(site,k)));
 if(!keys.length)return;
 const zipName='MDW-'+($('both').checked?'Airport-West':area)+'-selection.zip';
 $('download').disabled=true;$('download').querySelector('span').textContent='Preparing files…';
 try{
   if(keys.length===1)saveFile(target(keys[0]),files[keys[0]].name);
   else{
     const items=await Promise.all(keys.map(getBytes));
     const blob=makeZip(items),url=URL.createObjectURL(blob);
     saveFile(url,zipName);setTimeout(()=>URL.revokeObjectURL(url),60000);
   }
   toast(keys.length===1?'Download requested.':'ZIP prepared with '+keys.length+' selected files.');
 }catch{toast('Download unavailable. Try again or use the full package.')}
 finally{updateButton()}
};
const stage=$('stage'),photo=$('image'),canvas=$('canvas');
let orbit=null,scale=1,x=0,y=0,token=0,drag=null;
function move(){
 const maxX=(scale-1)*stage.clientWidth/2,maxY=(scale-1)*stage.clientHeight/2;
 x=Math.min(maxX,Math.max(-maxX,x));y=Math.min(maxY,Math.max(-maxY,y));
 photo.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
 photo.style.cursor=scale>1?'grab':'zoom-in';photo.style.touchAction=scale>1?'none':'pan-y';
}
function zoom(f){if(orbit){orbit.zoom(f);return}scale=Math.max(1,Math.min(6,scale*f));move()}
function reset(){scale=1;x=y=0;move();orbit?.reset()}
photo.onpointerdown=e=>{if(scale>1){drag={x:e.clientX-x,y:e.clientY-y};photo.setPointerCapture(e.pointerId)}};
photo.onpointermove=e=>{if(drag){x=e.clientX-drag.x;y=e.clientY-drag.y;move()}};
photo.onpointerup=photo.onpointercancel=()=>{drag=null};
photo.onclick=e=>{if(scale===1){const rect=stage.getBoundingClientRect();scale=2;x=rect.left+rect.width/2-e.clientX;y=rect.top+rect.height/2-e.clientY;move()}};
photo.onwheel=e=>{if(scale>1||stage.classList.contains('large')){e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15)}};
$('minus').onclick=()=>zoom(1/1.3);$('plus').onclick=()=>zoom(1.3);$('home').onclick=reset;
async function show(){
  const current=++token;
  orbit?.destroy();orbit=null;reset();
  $$('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===view));
  stage.classList.toggle('plan',view==='plan');
  canvas.hidden=view!=='orbit';photo.hidden=!canvas.hidden;
  $('busy').hidden=canvas.hidden;$('hint').textContent=view==='orbit'?'Drag to rotate':'';
  if(view==='orbit'){
    try{
      const result=await getBytes(area+'model');if(token!==current)return;
      orbit=window.createOrbit(canvas,result.bytes.buffer,area==='West');$('busy').hidden=true;
    }catch(err){
      if(token!==current)return;
      view='render';show();toast('Interactive 3D is unavailable in this browser. Showing the render.');
    }
  }else{
    photo.alt=(area==='West'?'West site':'Overall airport')+(view==='plan'?' plan':' relief rendering');
    photo.src=area+(view==='plan'?'-map.png':'.webp');
  }
}
$$('[data-site]').forEach(el=>el.onclick=()=>{if(area===el.dataset.site)return;area=el.dataset.site;update();show()});
$$('[data-mode]').forEach(el=>el.onclick=()=>{if(view===el.dataset.mode)return;view=el.dataset.mode;show()});
$('expand').onclick=()=>{
  const big=stage.classList.toggle('large');
  $('expand').innerHTML=icon(big?'close':'expand');
  $('expand').setAttribute('aria-label',$('expand').title=big?'Close enlarged view':'Enlarge view');
  for(const el of $$('header,.titles,.modelTabs,.specs,.card,.strip,footer'))el.inert=big;
  reset();$('expand').focus({preventScroll:true});
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('large'))$('expand').click()});
update();show();
