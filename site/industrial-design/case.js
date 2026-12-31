document.querySelectorAll('.zoom').forEach(button=>button.addEventListener('click',()=>{
  const dialog=document.querySelector('dialog');
  if(!dialog)return;
  const img=button.querySelector('img'); dialog.querySelector('img').src=img.src;dialog.querySelector('img').alt=img.alt;dialog.showModal();
}));
document.querySelector('dialog [data-close]')?.addEventListener('click',()=>document.querySelector('dialog').close());
document.querySelector('dialog')?.addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
const demo=document.querySelector('#day-image');
if(demo) document.querySelectorAll('[data-day]').forEach(b=>b.addEventListener('click',()=>{
 document.querySelectorAll('[data-day]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 const night=b.dataset.day==='night';demo.src='_home/img/little-ord-'+b.dataset.day+'.jpg';demo.alt=(night?'Nighttime':'Daytime')+' view of the Little ORD airport model';
 document.querySelector('#day-caption').textContent=night?'Night view of Little ORD, with the airport and surrounding streets illuminated.':'Day view of Little ORD, showing the airport in its surrounding metropolitan context.';
}));
