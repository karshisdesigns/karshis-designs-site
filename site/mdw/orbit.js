/* Local binary STL viewer. Orthographic camera, one static light-space depth map. */
window.createOrbit = function createOrbit(canvas, arrayBuffer, isWest) {
  'use strict';
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,depth:true});
  if(!gl) throw Error('WebGL 2 unavailable');
  const raw=new DataView(arrayBuffer), count=raw.getUint32(80,true);
  if(!count || 84+count*50>raw.byteLength) throw Error('Invalid binary STL');
  const data=new Float32Array(count*18+108), min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
  for(let i=0;i<count;i++){
    const start=84+i*50;
    for(let j=0;j<3;j++) for(let k=0;k<3;k++){
      const x=raw.getFloat32(start+12+12*j+4*k,true), dst=18*i+6*j+k;
      data[dst]=x; data[dst+3]=raw.getFloat32(start+4*k,true);
      min[k]=Math.min(min[k],x); max[k]=Math.max(max[k],x);
    }
  }
  const unit=Math.max(max[0]-min[0],max[1]-min[1])/2;
  const [w,h,t]=min.map((x,i)=>(max[i]-x)/(2*unit));
  for(let j=0;j<count*18;j+=6){
    data[j]=(data[j]-min[0])/unit-w;
    data[j+1]=(data[j+1]-min[1])/unit-h;
    data[j+2]=(data[j+2]-min[2])/unit;
  }
  // Receiver plane has no normal, so it can be shaded separately.
  const plane=[[-12,-12],[12,-12],[12,12],[-12,-12],[12,12],[-12,12]];
  plane.forEach(([x,y],i)=>data.set([x,y,-.00003],count*18+i*6));
  const cleanup=[];
  function program(v,f){
    const p=gl.createProgram();
    for(const [type,body] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+body);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    cleanup.push(()=>gl.deleteProgram(p));return p;
  }
  const sun=`
    const vec3 sun=vec3(-1.92,1.36,1.);
    vec3 lightCoord(vec3 q){return vec3((q.xy-sun.xy*q.z)/1.24,.6-9.*q.z);}
  `;
  const depth=program(sun+`
    layout(location=0) in vec3 p;
    void main(){gl_Position=vec4(lightCoord(p),1.);}
  `, 'void main(){}');
  const paint=program(`
    layout(location=0) in vec3 p;
    layout(location=1) in vec3 normal;
    uniform mat3 camera;
    uniform vec2 offset;
    out vec3 world,n;
    void main(){
      world=p;n=normal;
      gl_Position=vec4(camera*p+vec3(offset,0.),1.);
    }
  `,sun+`
    in vec3 world,n;
    uniform highp sampler2DShadow shadow;
    uniform vec2 base;
    out vec4 color;
    float visibility(){
      vec3 uv=.5+.5*lightCoord(world);
      if(any(greaterThan(abs(uv.xy-.5),vec2(.497))))return 1.;
      uv.z-=.00065;
      vec2 stepXY=.78/vec2(textureSize(shadow,0));
      float total=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)
        total+=texture(shadow,uv+vec3(vec2(x,y)*stepXY,0.));
      return total/9.;
    }
    void main(){
      float direct=visibility();
      vec3 rgb;
      if(dot(n,n)<.1){
        float d=length(max(abs(world.xy)-base,vec2(0.)));
        float light=1.-.31*exp(-27.*d);
        rgb=vec3(.08235,.14118,.20784)*light*(.54+.46*direct);
      }else{
        vec3 N=normalize(n);
        float up=clamp(N.z,0.,1.);
        float side=max(dot(N,normalize(vec3(-.9,.6,.35))),0.);
        vec3 fill=mix(vec3(.53,.534,.53),vec3(.70,.688,.655),up);
        float bounce=.05*max(dot(N,normalize(vec3(1.,-.5,.1))),0.);
        vec3 key=vec3(1.,.946,.853)*(.20*side+.169*up);
        rgb=fill+key*direct+bounce;
      }
      color=vec4(rgb,1.);
    }
  `);
  const vao=gl.createVertexArray(),buf=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i);}
  const shadow=gl.createTexture(),fb=gl.createFramebuffer();
  const size=Math.min(3072,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadow);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
  for(const [name,val] of [['TEXTURE_MIN_FILTER','LINEAR'],['TEXTURE_MAG_FILTER','LINEAR'],
    ['TEXTURE_WRAP_S','CLAMP_TO_EDGE'],['TEXTURE_WRAP_T','CLAMP_TO_EDGE'],
    ['TEXTURE_COMPARE_MODE','COMPARE_REF_TO_TEXTURE'],['TEXTURE_COMPARE_FUNC','LEQUAL']])
    gl.texParameteri(gl.TEXTURE_2D,gl[name],gl[val]);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth target unavailable');
  gl.viewport(0,0,size,size);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depth);gl.drawArrays(gl.TRIANGLES,0,count*3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);
  gl.useProgram(paint);
  const loc=name=>gl.getUniformLocation(paint,name);
  const camera=loc('camera'),offset=loc('offset');
  gl.uniform1i(loc('shadow'),0);gl.uniform2f(loc('base'),w,h);
  const {sin,cos,abs,min:less,max:more}=Math;
  const yaw0=isWest?-1.16:.25, pitch0=.91;
  let yaw,pitch,mag,dx,dy,frame=0,dead=false;
  const clamp=(x,a,b)=>more(a,less(b,x));
  function draw(){
    frame=0;
    const rect=canvas.getBoundingClientRect();
    if(dead||rect.width<1||rect.height<1)return;
    const dpr=less(window.devicePixelRatio||1,2.25,3000/more(rect.width,rect.height));
    const W=Math.round(rect.width*dpr),H=Math.round(rect.height*dpr);
    if(canvas.width!==W)canvas.width=W;
    if(canvas.height!==H)canvas.height=H;
    const a=W/H,c=cos(yaw),s=sin(yaw),e=sin(pitch),b=cos(pitch);
    const x0=w*abs(cos(yaw0))+h*abs(sin(yaw0));
    const y0=(w*abs(sin(yaw0))+h*abs(cos(yaw0)))*sin(pitch0)+t*cos(pitch0);
    const z=(canvas.clientWidth<530?.73:.81)*mag*less(a/x0,1/y0);
    gl.viewport(0,0,W,H);gl.clearColor(21/255,36/255,53/255,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(paint);gl.bindVertexArray(vao);gl.bindTexture(gl.TEXTURE_2D,shadow);
    gl.uniformMatrix3fv(camera,false,[c*z/a,-s*e*z,-s*b*.16,s*z/a,c*e*z,c*b*.16,0,b*z,-e*.16]);
    gl.uniform2f(offset,dx,dy-b*t*z);
    gl.drawArrays(gl.TRIANGLES,0,count*3+6);
  }
  function invalidate(){if(!frame&&!dead)frame=requestAnimationFrame(draw);}
  function reset(){yaw=yaw0;pitch=pitch0;mag=1;dx=dy=0;invalidate();}
  function zoom(factor,x=0,y=0){
    const next=clamp(mag*factor,.55,14),ratio=next/mag;
    dx=x+(dx-x)*ratio;dy=y+(dy-y)*ratio;mag=next;invalidate();
  }
  const old=canvas.style.touchAction,points=new Map();
  canvas.style.touchAction='none';
  function on(name,fn){canvas.addEventListener(name,fn,{passive:false});cleanup.push(()=>canvas.removeEventListener(name,fn));}
  function coords(x,y){const r=canvas.getBoundingClientRect();return [2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height];}
  function pair(){
    const [p,q]=points.values();
    return [Math.hypot(p.x-q.x,p.y-q.y),...coords((p.x+q.x)/2,(p.y+q.y)/2)];
  }
  on('contextmenu',e=>e.preventDefault());
  on('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1)*.0014,-.45,.45)),...coords(e.clientX,e.clientY));});
  on('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});});
  on('pointermove',e=>{
    const p=points.get(e.pointerId);if(!p)return;
    const oldPair=points.size>1?pair():null;
    const mx=e.clientX-p.x,my=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(oldPair){
      const [d,x,y]=pair(),[d0,x0,y0]=oldPair;
      if(d0>1)zoom(d/d0,x0,y0);
      dx+=x-x0;dy+=y-y0;
    }else if(e.shiftKey||(e.buttons&6)){
      dx+=2*mx/canvas.clientWidth;dy-=2*my/canvas.clientHeight;
    }else{yaw-=mx*.008;pitch=clamp(pitch+my*.007,.19,Math.PI/2);}
    invalidate();
  });
  for(const ev of ['pointercancel','pointerup','lostpointercapture'])on(ev,e=>points.delete(e.pointerId));
  on('dblclick',reset);
  const observer=new ResizeObserver(invalidate);observer.observe(canvas);
  reset();
  return {reset,zoom:factor=>zoom(factor),destroy(){
    if(dead)return;dead=true;cancelAnimationFrame(frame);observer.disconnect();
    canvas.style.touchAction=old;points.clear();cleanup.forEach(fn=>fn());
    gl.bindVertexArray(null);gl.useProgram(null);gl.deleteBuffer(buf);gl.deleteTexture(shadow);gl.deleteVertexArray(vao);
  }};
};
