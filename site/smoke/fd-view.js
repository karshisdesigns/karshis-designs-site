/* Each pass uses the same orthographic projection. The plate and carrier nest inside the top of the core. */
function mountArt(node){
 const ids=['plate','yoke','hooks','core','blade','first','locked'];
 node.innerHTML=ids.map(id=>'<image data-piece="'+id+'" width="840" height="720" href="fd-'+id+'.webp" />').join('')+
 '<g class="dockLabels" font-size="27" fill="#fff6ed" font-weight="600">'+
 [[508,74,580,53,'Ceiling plate'],[334,154,242,126,'Swivel'],[474,208,552,172,'Index pin'],[292,268,176,186,'Alarm core'],[567,390,697,256,'9V backup'],[266,455,183,407,'Hook'],[281,565,191,655,'Light blade']].map(([x,y,a,b,t])=>'<path fill="none" stroke="#ffb978" stroke-width="2" d="M'+x+' '+y+' L'+a+' '+b+'"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#ffb978"/><text x="'+(a+(a>x?13:-13))+'" y="'+(b+8)+'" text-anchor="'+(a>x?'start':'end')+'">'+t+'</text>').join('')+
 '</g><g class="dockLift" stroke="#ffbe7b" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="3"><path class="dockArrow" d="M225 527V463m-13 15 13-15 13 15M612 612V548m-13 15 13-15 13 15"/></g>';
 const pieces=Array.from(node.querySelectorAll('[data-piece]')),labels=node.querySelector('.dockLabels'),lift=node.querySelector('.dockLift');
 const offset={plate:224.84264,yoke:142.0953,core:-3.53793};
 const sat=t=>Math.max(0,Math.min(1,t));
 let old='';
 return function(separation,release=false){
  const key=separation+'_'+release;if(old===key)return;old=key;
  const close=1-sat((separation-40)/60),seat=1-sat(separation/40);
  const swivel=release?1:sat(close*1.65),blade=release?close:sat((close-.25)/.75);
  const first=sat((blade-.97)/.03)*(1-sat(seat*1.35)),locked=sat((seat-.74)/.26);
  for(const el of pieces){
   const id=el.dataset.piece;
   let a=id==='first'?first:id==='locked'?locked:id==='yoke'||id==='plate'?sat((.96-swivel)*4):first===1||locked===1?0:1;
   el.style.opacity=a;
   const y=id==='hooks'||id==='blade'?-170.54681*blade-12.46945*seat:swivel*(offset[id]||0);
   el.setAttribute('transform','translate(0 '+y.toFixed(3)+')')
  }
  labels.style.opacity=release?0:sat((separation-91)/9);
  lift.style.opacity=release?0:sat(1-Math.abs(separation-40)/7);
 }
}
