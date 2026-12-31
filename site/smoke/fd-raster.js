// Orthographic mesh renderer. Same geometry on the interactive page and in the motion study.
function prepareMesh(parts){
 return parts.map(([name,group,tint,motion,count,bin])=>{
 const raw=atob(bin),bytes=new Uint8Array(raw.length); for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
 const dat=new Int16Array(bytes.buffer),v=Float32Array.from(dat.subarray(0,count*3),x=>x/180);
 return {name,g:group,tint:parseInt(tint.slice(1),16),e:motion,p:v,q:new Float32Array(v.length),idx:dat.subarray(3*count),side:name.includes('_left_')||name.includes('_-1')&&name.split('_')[1]=='-1'?-1:1}
 })
}
// Project the end windows and their halos in the same coordinate system.
function fdLensPosition(w,h,{az,el,side,zoom=1,explode=0},y){
 const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el),x=119.8*side;
 const depth=120*Math.abs(sa)+39*Math.abs(ca),cz=25.625+48*explode;
 const s=Math.min(w/293,h/Math.max(158,2.14*(depth*Math.abs(se)+cz*ce+50*explode*ce)))*zoom;
 return {s,cz,u:w*.5+s*(ca*x+sa*y),v:h*.5+s*(se*(sa*x-ca*y)-ce*(13-50*explode-cz))}
}
function view3D(mesh,W,H){
 let buffer=new Uint8ClampedArray(W*H*4),Z=new Float32Array(W*H),grid=new Int32Array(buffer.buffer),back=new Int32Array(W*H)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let d=Math.round(243-14*((x/W-.5)**2+(y/H-.42)**2)-7*y/H);
 back[y*W+x]=0xff000000|d<<16|d+2<<8|d+2
 }
 return function draw({az=-.63,el=-.35,explode=0,cut=0,tint=0x323639,mode='cue',side=-1,phase=0,bright=.9,zoom=1,clear=false}={}){
 let ca=Math.cos(az),sa=Math.sin(az),se=Math.sin(el),ce=Math.cos(el),s=Math.min(W/(277+105*explode),H/(146+157*explode))*zoom,cz=(mesh[0].form==='Delta'?25:mesh[0].form==='Capsule'?29:18)+48*explode;
 const fd=mesh[0].name==='01_Ceiling_plate'&&!mesh[0].form;
 if(fd){let proj=fdLensPosition(W,H,{az,el,side,zoom,explode},0);s=proj.s;cz=proj.cz}
 if(clear)grid.fill(0);else grid.set(back);Z.fill(-1e5);
 for(let m of mesh){
 let {p,q,idx,e,g,side:b}=m,xx=e[0]*explode,yy=e[1]*explode,zz=e[2]*explode-cz;
 if(!fd&&cut>.985&&['lid','lock','board'].includes(g))continue;
 let coat=['body','lid','test'].includes(g),bar=g=='bar',lens=g=='lens',c=coat?tint:m.tint,cuttable=coat||bar||lens||g=='lid'||g=='board'||g=='lock';
 if(fd){
  cuttable=coat||bar||lens||g==='bezel'||g==='tray'||g==='comb';
  if(g==='proxy'&&!cut&&!explode)continue;
 }
 if(bar||lens)c=0x394046;
 let R=c>>16,G=c>>8&255,B=c&255;
 for(let i=0;i<p.length;i+=3){
 let x=p[i]+xx,y=p[i+1]+yy,z=p[i+2]+zz,dep=sa*x-ca*y;
 q[i]=W*.5+s*(ca*x+sa*y);q[i+1]=H*.5+s*(se*dep-ce*z);q[i+2]=ce*dep+se*z
 }
 for(let i=0;i<idx.length;i+=6){
 let a=idx[i]*3,k=idx[i+1]*3,j=idx[i+2]*3;
 let x0=q[a],y0=q[a+1],dx1=q[k]-x0,dy1=q[k+1]-y0,dx2=q[j]-x0,dy2=q[j+1]-y0;
 let det=dx1*dy2-dy1*dx2;
 const rear=det>0;
 if(det>-.0001&&!(det>.0001&&cut&&fd&&coat))continue;
 let x1=Math.max(0,Math.ceil(Math.min(x0,q[k],q[j]))),x2=Math.min(W-1,Math.floor(Math.max(x0,q[k],q[j]))),y1=Math.max(0,Math.ceil(Math.min(y0,q[k+1],q[j+1]))),y2=Math.min(H-1,Math.floor(Math.max(y0,q[k+1],q[j+1])));
 if(x1>x2||y1>y2)continue;
 let nx=idx[i+3]/15000,ny=idx[i+4]/15000,nz=idx[i+5]/15000,rx=ca*nx+sa*ny,d=sa*nx-ca*ny,ry=ce*nz-se*d,rz=d*ce+se*nz;
 let diffuse=.62+.45*Math.max(0,-rx*.47+ry*.7+rz*.48)+.20*Math.max(0,rx*.63-ry*.5+.3*rz);
 let glint=(coat?68:96)*Math.pow(Math.max(0,-.31*rx+.63*ry+.71*rz),36)+.55*92*Math.pow(Math.max(0,.66*rx-.35*ry+.66*rz),48)+Math.pow(Math.max(0,1-rz),4)*60;
 if(fd&&coat){
   diffuse+=.07+.18*ry+.12*Math.max(0,-rx);
   glint+=9*Math.max(0,rz);
   if(rear){glint=2;diffuse=.52}
 }
 let color=0xff000000|Math.min(255,glint+B*diffuse)<<16|Math.min(255,glint+G*diffuse)<<8|Math.min(255,glint+R*diffuse)|0;
 let iv=1/det,du=dy2*iv,dv=-dy1*iv,z0=q[a+2],dz1=q[k+2]-z0,dz2=q[j+2]-z0;
 for(let y=y1;y<=y2;y++){
 let u=du*(x1-x0)-dx2*iv*(y-y0),v=dv*(x1-x0)+dx1*iv*(y-y0),n=y*W+x1;
 for(let x=x1;x<=x2;x++,u+=du,v+=dv,n++){
 if(u<-.00002||v<-.00002||u+v>1.00002)continue;
 let h=z0+dz1*u+dz2*v;
 if(h<=Z[n])continue;
 if(cut>0&&cuttable){
 let fy=p[a+1]+u*(p[k+1]-p[a+1])+v*(p[j+1]-p[a+1]);
 if(fd){if(fy<-39.01+cut*56)continue}
 else if((g!=="body"||p[a+2]+u*(p[k+2]-p[a+2])+v*(p[j+2]-p[a+2])>2.401)&&fy<-34+cut*40||(['lid','lock','board'].includes(g)&&fy<-34+cut*76))continue
 }
 Z[n]=h;
 if(bar||lens){
 let value=0,frac=(p[a]+(p[k]-p[a])*u+(p[j]-p[a])*v)/(fd?204:184)*side+.5,shine=1;
 if(bar){
 if(mode==='cue')value=(.24+.76*Math.min(1,Math.max(0,(phase*1.44-frac)*5))*Math.min(1,5*(1-phase)))*bright;
 if(mode==='boot')value=Math.min(1,Math.max(0,(phase*1.3-Math.abs(frac-.5)*2)*5))*Math.min(1,(1-phase)*5)
 }else{
 let px=p[a]+u*(p[k]-p[a])+v*(p[j]-p[a]),py=p[a+1]+u*(p[k+1]-p[a+1])+v*(p[j+1]-p[a+1]),ly=Math.abs(py)-16,lz=p[a+2]+u*(p[k+2]-p[a+2])+v*(p[j+2]-p[a+2])-(fd?13:18);if(mesh.length===6){let sign=m.name.endsWith('_-1')?-1:1;
if(mesh[0].form==='Delta'){ly=py-14*sign;lz-=14}
else{let pill=mesh[0].form==='Capsule',theta=(200+sign*(pill?17.5:11))*Math.PI/180;if(pill)lz-=23;ly=-(px+(pill?59:0))*Math.sin(theta)+py*Math.cos(theta)}
}
let r=Math.sqrt(ly*ly+lz*lz)*(mesh.length===6?1.25:1);
 shine=.36+.33*(Math.cos(r*4.8)+1)+Math.pow(Math.max(0,(-ly+lz)/13.9),5);
 if(mode==='cue'&&b===side)value=1*bright*(r<3.2?2.3:r<8.8?.88+.26*shine:.16)
 }
 if(fd&&lens){
  let hi=Math.min(255,glint+shine*66+value*221);
  let mid=Math.min(255,glint+shine*54+value*164);
  let lo=Math.min(255,glint+shine*41+value*98);
  grid[n]=0xff000000|lo<<16|mid<<8|hi;continue
 }
 let n1=Math.min(255,shine*34+268*value+glint),n2=Math.min(255,shine*40+value*(fd?181:139)+glint),n3=Math.min(255,shine*43+value*(fd?79:42)+glint);
 grid[n]=0xff000000|n3<<16|n2<<8|n1
 }else if(fd&&coat&&!rear){
   const z=p[a+2]+u*(p[k+2]-p[a+2])+v*(p[j+2]-p[a+2]);
   if((g==='lid'&&z<20.82)||(g==='body'&&z>19.81&&z<20.4))grid[n]=0xff151412;
   else grid[n]=color;
 }else grid[n]=color;
 }
 }
 }
 }
 // Local contact shade with a screen-space depth test.
 let dist=Math.max(2,Math.floor(s*1.4)),vert=W*dist;
 for(let y=dist;y<H-dist;y++)for(let x=dist;x<W-dist;x++){
 let a=x+y*W,h=Z[a];if(h<-90000)continue;
 let count=0,r=Z[a+dist]-h,l=Z[a-dist]-h,t=Z[a-vert]-h,b=Z[a+vert]-h;
 if(r>2&&r<19)count++;if(l>2&&l<19)count++;if(t>2&&t<19)count++;if(b>2&&b<19)count++;
 if(count>0){let f=1-.115*count;buffer[a*4]*=f;buffer[a*4+1]*=f;buffer[a*4+2]*=f}
 }
 return buffer
 }
}
if(typeof module!='undefined')module.exports={prepareMesh,view3D,fdLensPosition}
