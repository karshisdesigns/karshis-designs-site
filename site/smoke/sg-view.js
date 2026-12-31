/* Each pass uses the same orthographic projection. The plate and carrier nest inside the top of the core. */
function mountArt(node){
 const ids=['plate','yoke','hooks','core','blade','first','locked'];
 node.innerHTML=ids.map(id=>'<image data-piece="'+id+'" width="840" height="720" href="sg-'+id+'.webp" />').join('')+
 '<g class="dockLabels" font-size="27" fill="#fff6ed" font-weight="600">'+
 [[504,74,580,45,'Ceiling plate'],[355,129,245,105,'Swivel'],[475,210,545,158,'Index pin'],[322,253,190,188,'Alarm core'],[569,386,682,258,'9V backup'],[306,518,197,633,'Light shell'],[469,607,564,677,'Release pads']].map(([x,y,a,b,t])=>'<path fill="none" stroke="#ffb978" stroke-width="2" d="M'+x+' '+y+' L'+a+' '+b+'"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#ffb978"/><text x="'+(a+(a>x?13:-13))+'" y="'+(b+8)+'" text-anchor="'+(a>x?'start':'end')+'">'+t+'</text>').join('')+
 '</g><g class="dockLift" stroke="#ffbe7b" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="3"><path class="dockArrow" d="M225 527V463m-13 15 13-15 13 15M612 612V548m-13 15 13-15 13 15"/></g>';
 const keyLight='gd'+(mountArt.n=(mountArt.n||0)+1);
 node.insertAdjacentHTML('beforeend','<defs><radialGradient id="'+keyLight+'"><stop stop-color="#fff8db"/><stop offset=".1" stop-color="#ffe3b5" stop-opacity=".87"/><stop offset=".39" stop-color="#ffb760" stop-opacity=".3"/><stop offset="1" stop-color="#ff8930" stop-opacity="0"/></radialGradient><linearGradient id="line'+keyLight+'"><stop stop-color="#fff2bf" stop-opacity="0"/><stop offset=".49" stop-color="#ffffdd"/><stop offset="1" stop-color="#ffca82" stop-opacity="0"/></linearGradient></defs><g class="signalGroup" style="mix-blend-mode:screen"><g class="tip" fill="url(#'+keyLight+')"><ellipse cx="128" cy="506" rx="53" ry="57"/><ellipse cx="200" cy="486" rx="53" ry="57"/></g><g transform="translate(263 462.48) rotate(12.78)"><svg width="475" height="6" x="0" y="-3" overflow="hidden"><rect class="travel" width="134" height="6" fill="url(#line'+keyLight+')"/></svg></g></g>');
 const signal=node.querySelector('.signalGroup');
 const pieces=Array.from(node.querySelectorAll('[data-piece]')),labels=node.querySelector('.dockLabels'),lift=node.querySelector('.dockLift');
 const offset={plate:243.09857,yoke:177.23655,core:33.26928};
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
   const y=id==='hooks'||id==='blade'?-182.92539*blade-14.76240*seat:swivel*(offset[id]||0);
   el.setAttribute('transform','translate(0 '+y.toFixed(3)+')')
  }
  signal.style.opacity=sat((blade-.94)/.06);
  signal.setAttribute('transform','translate(0 '+(-182.92539*blade-14.7624*seat)+')');
  labels.style.opacity=release?0:sat((separation-91)/9);
  lift.style.opacity=release?0:sat(1-Math.abs(separation-40)/7);
 }
}
