/* Each CAD triangle is drawn in one common space. Coordinates remain in mm
   until the caller applies a rigid pose and the orthographic camera. */
function makeGlideGL(canvas,mesh){
  const gl=canvas.getContext('webgl',{failIfMajorPerformanceCaveat:true,alpha:true,depth:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false});
  if(!gl) throw Error('WebGL unavailable');
  const derivatives=gl.getExtension('OES_standard_derivatives');
  const vertex=`
    precision highp float;
    attribute vec3 point,dir;
    uniform vec4 rightRow,downRow,eyeRow;
    varying highp vec3 P,N;
    void main(){
      vec4 v=vec4(point,1.0);
      vec3 s=vec3(dot(v,rightRow),dot(v,downRow),dot(v,eyeRow));
      gl_Position=vec4(s.x/420.-1., 1.-s.y/360., -s.z/1600., 1.);
      N=normalize(vec3(dot(rightRow.xyz,dir),-dot(downRow.xyz,dir),dot(eyeRow.xyz,dir)));
      P=point;
    }`;
  const fragment=(derivatives?'#extension GL_OES_standard_derivatives : enable\n#define USE_GRAD\n':'')+`
    precision highp float;
    varying highp vec3 P,N;
    uniform vec4 tone, cue;
    uniform int finish;

    float sat(float v){return clamp(v,0.,1.);}
    float sq(float v){return v*v;}
    float hot(float v){return 1./(1.+v*v);}
    float ink(float d){return 1.-smoothstep(.46,.96,d);}
    float segment(vec2 a,vec2 b,vec2 v){vec2 q=b-a;return length(a+sat(dot(v-a,q)/dot(q,q))*q-v);}
    float nineVolt(vec2 uv){
      float ring=abs(length(uv-vec2(-4.5,1.9))-2.66);
      float tail=segment(vec2(-2.28,.46),vec2(-5.31,-4.4),uv);
      float vee=segment(vec2(0.,4.26),vec2(3.5,-4.23),vec2(3.5-abs(uv.x-3.5),uv.y));
      return ink(min(ring,min(tail,vee)));
    }
    vec3 optic(vec3 n,float level){
      vec2 uv=vec2(P.y-sign(P.y)*16.,P.z-20.);
      float radius=length(uv);
      vec2 tangent=uv/max(radius,.01);
      float d=dot(tangent,vec2(.418,-.908));
      float gloss=pow(sat(d),14.)+.82*pow(sat(-d),21.);
      float ridge=cos(5.26*(radius-1.65));
      float groove=pow(sat(.5+.5*ridge),4.);
      #ifdef USE_GRAD
        float alias;
        alias=1.-smoothstep(.22,.83,fwidth(radius));
      #else
        float alias=.7;
      #endif
      float cut=mix(.24,groove,alias);
      vec3 metal=vec3(.115,.10,.091)+vec3(1.,.859,.70)*
                     (.64+.36*d*d)*(.43*cut+gloss*(.37+.34*cut));
      float edge=smoothstep(9.66,10.22,radius);
      float face=1.-smoothstep(1.32,1.76,radius);
      float glint=hot(1.7*(uv.y-3.55+.12*uv.x))*hot(.22*(uv.x-1.));
      vec3 led=vec3(1.,.636,.312)*level;
      vec3 c=mix(metal,vec3(.088,.08,.074),edge);
      c+=vec3(.28,.245,.22)*glint+led*((.24+.14*cut)*(1.-edge)+.95*hot(.46*radius));
      c=mix(c,vec3(.19,.154,.127)+led*3.52,face);
      return c;
    }
    void main(){
      vec3 n=normalize(N);
      if(!gl_FrontFacing)n=-n;
      float open=cue.w;
      float light=cue.x;
      float phase=cue.y;
      float sweep=117.-245.*smoothstep(.0,.8,phase);
      float run=hot((P.x-sweep)/24.);
      float pulse=mix(.24+.76*hot((phase-.748)/.09),.92,cue.z);
      vec3 material=tone.rgb;
      vec3 ap=abs(P);
      float key=max(0.,dot(n,vec3(-.593,.664,.457)));
      float bounce=max(0.,dot(n,vec3(.812,-.536,.228)));
      float rim=pow(1.-sat(n.z),3.);
      float satin=pow(sat(dot(n,vec3(-.371,.726,.579))),24.);
      float strip=pow(sat(dot(n,vec3(.24,.897,.371))),59.);
      float kick=pow(sat(dot(n,vec3(.824,-.441,.356))),34.);
      float narrow=pow(sat(dot(n,vec3(-.946,.26,.193))),24.);
      float fill=.74+.42*key+.23*bounce+.18*rim;
      vec3 c=material*fill;
      float highlight=.83*satin+.46*kick+.72*strip+.36*narrow;
      vec3 pearl=vec3(1.,.983,.963);
      vec3 ice=vec3(.807,.889,1.);
      if(finish==1||finish==5||finish==9){
        // Circumferential reflections follow the two radiused edges of the cast shell.
        float side=sat(ap.x/105.);
        float facing=1.-smoothstep(.0,.85,n.y);
        float basecoat=.815+.21*key+.22*bounce+.205*facing;
        float wash=.018*hot((P.x+53.)/36.)+.017*(.5-.5*P.x/105.)+.022*sat((38.-P.z)/38.);
        float brightEdge=hot((P.z-.46)/.28);
        c=material*(basecoat+.115*rim)+pearl*wash;
        c+=vec3(.268,.266,.254)*brightEdge*sat(1.-n.y)*.20;
        c+=ice*(.012+.024*rim+.022*kick)+pearl*(.031*key+.038*side*key);
        c+=pearl*highlight*.375;
        // Reflections of a long softbox and a low warm bounce card.
        float x=.5+.5*P.x/105.;
        float longRoll=hot((x-.14+.15*n.x)/.21);
        float foot=smoothstep(.72,.98,-n.y);
        float tall=1.-smoothstep(.38,.96,abs(n.y));
        float broad=hot((n.x+.81)/.48)*hot((P.z-30.)/25.);
        float horizon=hot((P.z-35.+8.*x)/10.);
        float bead=hot((ap.y-31.54)/.45)*hot((P.z-.57)/1.23);
        float beadEnd=hot((ap.x-103.5)/.5)*hot((P.z-.57)/1.23);
        float corner=hot((ap.y-32.36)/.37)*hot((ap.x-104.38)/.58);
        c*=.795-.085*foot;
        c+=vec3(1.,.929,.806)*(.095*broad+.148*foot*longRoll+.081*horizon*tall*longRoll);
        c+=ice*(.054*longRoll+.065*horizon)*tall*(.85+.35*n.x);
        c+=pearl*(.09*bead+.072*beadEnd+.18*corner)*(.54+.45*longRoll);
        c+=ice*hot((P.z-37.6)/.43)*tall*.17;
        float fillet=hot((P.z-.85)/.62)*.15;
        c+=fillet*pearl*(.46+.41*longRoll);
        if(finish==1){
          float longSide=smoothstep(31.9,32.9,ap.y);
          float line=hot((P.z-26.)/.91)*longSide*(1.-smoothstep(91.5,95.,ap.x));
          c+=vec3(.238,.106,.033)*line*light*(.44+.72*run);
          // Occlusion at the inner ledge, along its fillets, and inside each aperture.
          if(ap.x<90.71&&ap.y<29.71&&P.z>10.89){
            float dx=90.71-ap.x,dy=29.71-ap.y;
            float edge=min(dx,dy);
            float floorAO=1.-.32*hot(edge/6.);
            float wallAO=.6+.4*smoothstep(11.,37.,P.z);
            c*=mix(.28,1.,open)*floorAO*wallAO;
          }
          if(ap.x<45.5&&ap.x>24.&&ap.y<4.&&P.z>.011&&P.z<11.04)c*=.12;
          if(ap.x<90.6&&ap.y>14.0&&ap.y<29.68&&P.z<10.96&&P.z>.03)c*=.25;
          if(ap.x>99.3&&ap.x<104.96&&length(vec2(ap.y-16.,P.z-20.))<11.72)c*=.42;
          if(ap.x>24.&&ap.x<45.&&ap.y<4.&&P.z<.08){
            vec2 q=vec2(mod(ap.x-25.5+1.575,3.15),mod(P.y+1.575,3.15))-1.575;
            c*=.24+.76*smoothstep(.65,.97,length(q));
          }
          if(ap.x<10.&&ap.y<10.&&P.z>.04&&P.z<1.76)c*=.34;
        }
        if(finish==5){
          c*=.87+.08*open;
          c+=.066*hot((P.z-11.74)/.3)*pearl;
          if(ap.x<29.&&ap.y<29.&&P.z>31.9&&P.z<37.47)c*=.67;
          if(ap.x>40.&&ap.x<69.&&ap.y>25.&&ap.y<28.995&&P.z>26.9&&P.z<33.1)c*=.22;
        }
        if(finish==9)c*=.87;
      }else if(finish==2){
        c=optic(n,light*pulse);
      }else if(finish==3){
        c=mix(vec3(.32,.267,.212),vec3(1.,.782,.54)+run*vec3(.16,.24,.38),light);
      }else if(finish==4){
        c=material*(.42+.22*key)+pearl*(.27*highlight+.21*rim);
      }else if(finish==6){
        vec2 b=P.xy-vec2(65.,0.);
        if(b.y<0.)b=-b;
        if (b.y<=8. && b.x>-.48*b.y-2.6 && b.x<-.48*b.y+.031*(8.-b.y)*(8.-b.y)) c=vec3(1.);
        float band=1.-smoothstep(.91,1.29,abs(abs(P.x-65.)-15.1));
        c=mix(c,c*vec3(.62,.675,.79),band);
        c+=ice*(.18*highlight+.05*rim);
        c*=.89+.11*smoothstep(.1,3.,min(19.-ap.y,19.-abs(P.x-65.)));
      }else if(finish==7){
        float t=step(15.,P.z);
        if(abs(P.z-23.5)>8.72){
          vec2 q=vec2(P.x-56.75,mix(-P.y,P.y,t));
          c=mix(c,vec3(.994,.974,.95),nineVolt(q));
        }
      }else if(finish==8){
        c=material*(.72+.25*key+.18*bounce)+pearl*(highlight*.16+.08*rim);
      }else{
        float roll=.49+.28*key+.35*bounce+.26*rim+.17*n.z;
        float gleam=hot((P.x-.46*P.y+8.)/9.);
        float radius=length(P.xy);
        float ring=hot((radius-27.8)/.27)+hot((radius-26.28)/.27);
        c=material*(roll+.255*gleam)+pearl*(highlight*.65+.14*rim+.153*ring)+ice*.04;
      }
      gl_FragColor=vec4(clamp(c,0.,1.),tone.a);
    }`;
  function compile(kind,source){
    const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){
      const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg)
    }
    return s
  }
  const prog=gl.createProgram();
  for(const sh of [compile(gl.VERTEX_SHADER,vertex),compile(gl.FRAGMENT_SHADER,fragment)]){
    gl.attachShader(prog,sh);gl.deleteShader(sh)
  }
  gl.bindAttribLocation(prog,0,'point');gl.bindAttribLocation(prog,1,'dir');
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  const loc={};
  for(const k of ['rightRow','downRow','eyeRow','tone','cue','finish'])loc[k]=gl.getUniformLocation(prog,k);
  const finishes={body:1,lens:2,bar:3,bezel:4,lid:5,pack:6,battery:7,cable:8,plug:8,detail:8,test:9};
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  const data=new Float32Array(mesh.reduce((s,m)=>s+m.idx.length*3,0));
  let cursor=0;
  const draws=mesh.map(({p,idx,g,tint})=>{
    const start=cursor/6;
    // Angle-weighted normals at discretized fillets. Keep hard 90-degree folds.
    const fans=new Array(p.length/3),faces=[];
    for(let i=0;i<idx.length;i+=6){
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],
            u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,len=Math.hypot(nx,ny,nz);
      if(len<1e-11)continue;
      const face=[nx/len,ny/len,nz/len,a,b,c];faces.push(face);
      for(let k=0;k<3;k++){
        const j=face[k+3],l=face[(k+1)%3+3],m=face[(k+2)%3+3];
        let d=0;for(let n=0;n<3;n++)d+=(p[l+n]-p[j+n])*(p[m+n]-p[j+n]);
        (fans[j/3]||(fans[j/3]=[])).push(face,Math.atan2(len,d));
      }
    }
    for(const f of faces){
      for(let k=3;k<6;k++){
        const j=f[k],adj=fans[j/3];let x=0,y=0,z=0;
        for(let h=0;h<adj.length;h+=2){
          const a=adj[h],s=adj[h+1];
          if(a[0]*f[0]+a[1]*f[1]+a[2]*f[2]>.766){
            x+=a[0]*s;y+=a[1]*s;z+=a[2]*s
          }
        }
        data[cursor++]=p[j];data[cursor++]=p[j+1];data[cursor++]=p[j+2];
        data[cursor++]=x;data[cursor++]=y;data[cursor++]=z
      }
    }
    return {start,count:cursor/6-start,r:((tint>>16)&255)/255,g:((tint>>8)&255)/255,b:(tint&255)/255,f:finishes[g]||0}
  });
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
  gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  gl.clearColor(0,0,0,0);gl.clearDepth(1);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const draw=(items,style)=>{
    if(gl.isContextLost())throw Error('Lost WebGL context');
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(loc.cue,style.light,style.phase,style.steady?1:0,style.opening);
    const translucent=[];
    function part(i){
      const d=draws[i],item=items[i],m=item.m;
      gl.uniform4f(loc.rightRow,m[0],m[1],m[2],m[3]);
      gl.uniform4f(loc.downRow,m[4],m[5],m[6],m[7]);
      gl.uniform4f(loc.eyeRow,m[8],m[9],m[10],m[11]);
      gl.uniform4f(loc.tone,d.r,d.g,d.b,item.alpha??1);
      gl.uniform1i(loc.finish,d.f);gl.drawArrays(gl.TRIANGLES,d.start,d.count)
    }
    for(let i=0;i<draws.length;i++){
      const item=items[i];if(!item||item.alpha<=.001)continue;
      if(item.alpha<.999)translucent.push(i);else part(i)
    }
    if(translucent.length){
      gl.enable(gl.BLEND);gl.enable(gl.CULL_FACE);
      translucent.sort((a,b)=>items[a].m[11]-items[b].m[11]);
      for(const i of translucent)part(i);
      gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE)
    }
  };
  // A single preflight of our own geometry, before displaying any frames.
  // Software GL may accept the context and still take hundreds of ms per draw.
  draw.fast=(items)=>{
    const pixel=new Uint8Array(4),style={light:1,phase:.7,steady:true,opening:0};
    const sample=()=>{draw(items,style);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)};
    const warm=performance.now();sample();
    if(performance.now()-warm>180)return false;
    const start=performance.now();sample();return performance.now()-start<38
  };
  draw.dispose=()=>{gl.deleteBuffer(buffer);gl.deleteProgram(prog)};
  return draw
}

/* CPU fallback. Project the same CAD triangles with the same transform as
   the accelerated path. Scan spans directly, including narrow vent walls. */
function makeGlideSoft(canvas,mesh){
  const ctx=canvas.getContext('2d',{alpha:true});
  let w=0,h=0,pixels,depth,frame;
  const clamp=x=>x<0?0:x>1?1:x;
  const rgb=(r,g,b)=>0xff000000|(Math.min(255,Math.max(0,b))<<16)|(Math.min(255,Math.max(0,g))<<8)|Math.min(255,Math.max(0,r));
  const sq=x=>x*x,hot=x=>1/(1+x*x);
  // Merge vertex normals on the rolled edges but retain the hard breaks on
  // flat surfaces. Keep a separate index per triangle corner.
  const pre=mesh.map(({p,idx,g,name,tint})=>{
    const kind=({body:1,lid:1,test:1,bar:2,lens:3,battery:4,pack:5,tray:6})[g]||0;
    const soft=kind===1||g==='plug'||g==='cable';
    const metal=['bezel','yoke','plate','strike','magnet','clip'].includes(g);
    const mapped=new Uint32Array(idx.length/2),list=[],links=soft?[]:null;
    for(let i=0;i<idx.length;i+=6){
      const x=idx[i+3]/15000,y=idx[i+4]/15000,z=idx[i+5]/15000;
      if(!soft){
        mapped[i/2]=mapped[i/2+1]=mapped[i/2+2]=list.length/3;
        list.push(x,y,z);continue;
      }
      for(let j=0;j<3;j++){
        const v=idx[i+j],group=links[v]||(links[v]=[]);
        let a=-1;
        for(let f=0;f<group.length;f+=4){
          if(x*group[f]+y*group[f+1]+z*group[f+2]>.81){a=group[f+3];break}
        }
        if(a<0){a=list.length;group.push(x,y,z,a);list.push(0,0,0)}
        list[a]+=x;list[a+1]+=y;list[a+2]+=z;mapped[i/2+j]=a/3;
      }
    }
    const norm=Float32Array.from(list);
    for(let i=0;i<norm.length;i+=3){
      const inv=1/(Math.hypot(norm[i],norm[i+1],norm[i+2])||1);
      norm[i]*=inv;norm[i+1]*=inv;norm[i+2]*=inv;
    }
    const R=tint>>>16&255,G=tint>>>8&255,B=tint&255;
    return {p,idx,g,name,kind,mapped,norm,soft,metal,R,G,B,q:new Float32Array(p.length),lum:new Float32Array(norm.length/3)};
  });
  const order=pre.map((_,i)=>i).sort((a,b)=>(pre[b].kind===1)-(pre[a].kind===1));
  // Screen-depth occlusion varies continuously as a module passes over another.
  function contact(x0,x1,y0,y1,scale){
    const d=Math.max(2,Math.round(scale*1.4)),f=d*w,reach=scale*6;
    const last=Math.min(w-d,x1),bottom=Math.min(h-d,y1),start=Math.max(d,x0);
    for(let y=Math.max(d,y0);y<bottom;y++){
      for(let k=y*w+start,to=y*w+last;k<to;k++){
        const z=depth[k];if(z< -9000)continue;
        const a=depth[k-d]-z,b=depth[k+d]-z,c=depth[k-f]-z,e=depth[k+f]-z;
        const oc=((a>2&&a<reach)?1:0)+((b>2&&b<reach)?1:0)+((c>2&&c<reach)?1:0)+((e>2&&e<reach)?1:0);
        if(oc){
          const light=1-oc*.09,v=pixels[k];
          pixels[k]=(v&0xff000000)|((v&255)*light)|((((v>>>8)&255)*light)<<8)|((((v>>>16)&255)*light)<<16);
        }
      }
    }
  }
  return function draw(items,style){
    if(w!==canvas.width||h!==canvas.height){
      w=canvas.width;h=canvas.height;
      if(!w||!h)return;
      frame=ctx.createImageData(w,h);
      pixels=new Uint32Array(frame.data.buffer);
      depth=new Float32Array(w*h);
    }
    if(!w||!h)return;
    pixels.fill(0);depth.fill(-1e5);
    let xMin=w,xMax=0,yMin=h,yMax=0;
    const sx=w/840,sy=h/720;
    const phase=style.phase||0,light=style.light??1,r=clamp(phase/.8),pulse=light*(style.steady?.92:.24+.76*hot((phase-.748)/.09));
    const peak=117-245*r*r*(3-2*r);
    // Process translucent components last and depth-test against the opaque pass.
    let fade=false;
    for(let pass=0;pass<2;pass++){
     if(pass&&!fade)break;
     for(let ix=0;ix<order.length;ix++){
      const id=order[ix],item=items[id];if(!item)continue;
      const opacity=clamp(item.alpha??1);
      if(opacity<=.001)continue;
      if(opacity<.999){if(!pass){fade=true;continue}}else if(pass)continue;
      const m=item.m,part=pre[id],{p,q,idx,mapped,norm,lum,kind,metal,soft,R,G,B}=part;
      const inv=1/(Math.hypot(m[0],m[1],m[2])||1);
      for(let v=0;v<p.length;v+=3){
        const x=p[v],y=p[v+1],z=p[v+2];
        q[v]=(m[0]*x+m[1]*y+m[2]*z+m[3])*sx-.5;
        q[v+1]=(m[4]*x+m[5]*y+m[6]*z+m[7])*sy-.5;
        q[v+2]=m[8]*x+m[9]*y+m[10]*z+m[11];
      }
      // Two broad studio lights and a grazing rim.
      for(let j=0,k=0;j<norm.length;j+=3,k++){
        const x=norm[j],y=norm[j+1],z=norm[j+2];
        const X=(m[0]*x+m[1]*y+m[2]*z)*inv,Y=-(m[4]*x+m[5]*y+m[6]*z)*inv,Z=(m[8]*x+m[9]*y+m[10]*z)*inv;
        if(Z<-.65){lum[k]=.36;continue}
        const a=Math.max(0,-X*.597+Y*.67+Z*.44),b=Math.max(0,X*.74-Y*.61+Z*.28);
        const l=Math.max(0,-X*.346+Y*.448+Z*.824),t=Math.max(0,X*.71-Y*.5+Z*.493);
        const u=sq(sq(sq(l))),v=sq(sq(sq(t))),shine=sq(sq(u))*u+.84*sq(sq(v));
        if(kind===1){
          const rim=1-Math.max(0,Z),face=1-clamp(Y*1.16);
          const edge=Math.max(0,-X*.946+Y*.26+Z*.193),gloss=sq(sq(sq(edge)));
          lum[k]=.815+.35*a+.22*b+.205*face+.21*rim*rim*rim+.72*gloss*gloss*gloss+1.36*shine;
        }else lum[k]=.55+.47*a+.27*b+.105*Z+.45*sq(sq(1-Math.max(0,Z)))+(metal?.85:1.48)*shine;
      }
      const smooth=soft&&kind!==1;
      const lensPower=pulse,isLid=part.g==="lid",isTest=part.g==="test",open=style.opening||0;
      for(let i=0;i<idx.length;i+=6){
        let A=i/2,C=A+2,D=A+1;
        let a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
        if(q[b+1]<q[a+1]&&q[b+1]<=q[c+1]){
          let tmp=a;a=b;b=c;c=tmp;tmp=A;A=D;D=C;C=tmp;
        }else if(q[c+1]<q[a+1]){
          let tmp=a;a=c;c=b;b=tmp;tmp=A;A=C;C=D;D=tmp;
        }
        const x0=q[a],y0=q[a+1],z0=q[a+2];
        const xb=q[b]-x0,yb=q[b+1]-y0,xc=q[c]-x0,yc=q[c+1]-y0;
        const det=xb*yc-yb*xc;
        if(det>-.000001)continue;
        const first=Math.max(0,Math.ceil(y0)),last=Math.min(h-1,Math.floor(y0+Math.max(yb,yc)));
        if(first>last)continue;
        const t1=yb>1e-8?xb/yb:0,t2=yc>1e-8?xc/yc:0,t3=yc!==yb?(xc-xb)/(yc-yb):0;
        const iv=1/det,du=yc*iv,dv=-yb*iv,su=-xc*iv,sv=xb*iv;
        const dz1=q[b+2]-z0,dz2=q[c+2]-z0;
        const base=lum[mapped[A]],li1=lum[mapped[D]]-base,li2=lum[mapped[C]]-base;
        const baseColor=rgb(R*base,G*base,B*base);
        for(let y=first;y<=last;y++){
          const dy=y-y0;
          const lo=Math.max(0,Math.ceil(x0+(dy<=yb?t1*dy:xb+t3*(dy-yb))-.00001));
          const hi=Math.min(w-1,Math.floor(x0+(dy<=yc?t2*dy:xc+t3*(dy-yc))+.00001));
          if(lo>hi)continue;
          if(lo<xMin)xMin=lo;if(hi>xMax)xMax=hi;
          if(y<yMin)yMin=y;if(y>yMax)yMax=y;
          let u=du*(lo-x0)+su*dy,v=dv*(lo-x0)+sv*dy;
          
          for(let x=lo,n=y*w+lo;x<=hi;x++,n++,u+=du,v+=dv){
            const depthHere=z0+u*dz1+v*dz2;
            if(depthHere<=depth[n])continue;
            const under=pixels[n];
            depth[n]=depthHere;
            let c32=baseColor;
            if(kind===1){
              const xx=p[a]+u*(p[b]-p[a])+v*(p[c]-p[a]),yy=p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]),zz=p[a+2]+u*(p[b+2]-p[a+2])+v*(p[c+2]-p[a+2]);
              const ax=Math.abs(xx),ay=Math.abs(yy);
              const factor=.84*(base+u*li1+v*li2);
              const roll=hot((xx+74)/44),horizon=hot((zz-31+xx*.038)/10);
              const foot=zz<.02?1:0;
              const pearl=roll*(9+foot*14)+horizon*(6+7*roll)+28*hot((zz-.85)/.62)*(1-.85*foot)+26*hot((zz-37.6)/.43)*(1-foot);
              const corner=ay>30&&ax>101?44*hot((ay-32.36)/.37)*hot((ax-104.38)/.58):0;
              const wash=corner+pearl+2.6-.018*xx+.086*(38-zz);
              let occ=1,edge=0;
              if(isLid){
                occ=.84+.08*open;
                if(ax>40&&ax<69&&ay>25&&ay<28.995&&zz>26.9&&zz<33.1)occ*=.22;
              }else if(isTest)occ=.87;
              else{
                if(ay>31.9&&ax<94)edge=hot((zz-26)/.91)*light*(.44+.72*hot((xx-peak)/24));
                if(ax<90.71&&ay<29.71&&zz>10.89)occ=(.28+.72*open)*(1-.32*hot(Math.min(90.71-ax,29.71-ay)/6))*(.60+.4*clamp((zz-11)/26));
                if(ax>24&&ax<45.5&&ay<4&&zz>.011&&zz<11.04)occ=.12;
                if(ax<90.6&&ay>14&&ay<29.68&&zz<10.96&&zz>.03)occ=.25;
                if(ax>99.3&&ax<104.96&&sq(ay-16)+sq(zz-20)<137.36)occ=.42;
                if(ax<10&&ay<10&&zz>.04&&zz<1.76)occ=.34;
              }
              c32=rgb((R*factor+wash+61*edge)*occ,(G*factor+wash+27*edge)*occ,(B*factor+wash+9*edge)*occ);
            }else if(kind===2){
              const x1=p[a]+u*(p[b]-p[a])+v*(p[c]-p[a]);
              const glow=light*hot((x1-peak)/24);
              c32=rgb(82+173*light+40*glow,68+131*light+61*glow,54+84*light+97*glow);
            }else if(kind===3){
              const localY=p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]);
              const yy=localY<0?localY+16:localY-16;
              const zz=p[a+2]+u*(p[b+2]-p[a+2])+v*(p[c+2]-p[a+2])-20;
              const dist=Math.sqrt(yy*yy+zz*zz),dot=(.418*yy-.908*zz)/(dist+.001);
              const frac=(Math.max(0,9.9-dist)*.836)%1;
              const groove=(1/(1+sq((frac-.23)*11)))*.9;
              const lobe=sq(sq(sq(dot))),shine=(.33+.67*sq(dot));
              const baseL=dist>9.9?26:dist<1.32?96:(39+87*groove+29*frac+(.76+.24*(dot>0))*lobe*(119-76*frac))*shine;
              const hit=lensPower*(dist<1.45?3.25:.24+.14*groove+.95*hot(dist*.46));
              c32=rgb(baseL*1.13+hit*289,baseL*.97+hit*176,baseL*.8+hit*90);
            }else if(kind===4||kind===5){
              const xx=p[a]+u*(p[b]-p[a])+v*(p[c]-p[a]), yy=p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]);
              if(kind===5){
                const X=xx-65;
                if(Math.abs(X)>13&&Math.abs(X)<16)c32=rgb(61*base,83*base,104*base);
                else if(Math.abs(yy)<8&&((yy>-.9&&X>-.45*yy-2.7&&X<-.45*yy+.018*(8-yy)*(8-yy))||(yy<.9&&X<-.45*yy+2.7&&X>-.45*yy-.018*(8+yy)*(8+yy))))c32=0xfffff9ed;
              }else{
                if(xx>75)c32=rgb(100*base,74*base,52*base);
                const X=xx-55.5,T=yy;
                if((X<0&&((Math.abs(Math.hypot(X+3,T+1.8)-2.05)<.64)||(T>=-1.9&&T<4.4&&Math.abs(X+(T+1.6)*.48+1)<.78)))||(X>0&&Math.abs(Math.abs(X-3.7)-.34*(4-T))<.72&&T<4.4&&T>-4.5))c32=0xffeeffff;
              }
            }else if(smooth){
              const l=base+u*li1+v*li2;
              c32=rgb(R*l,G*l,B*l);
            }
            if(pass){
              const a0=(under>>>24)*(1-opacity),sum=a0+255*opacity,k=a0/sum,l=1-k;
              c32=(sum+.5<<24)|((k*(under>>>16&255)+l*(c32>>>16&255))<<16)|((k*(under>>>8&255)+l*(c32>>>8&255))<<8)|((k*(under&255)+l*(c32&255))|0);
            }
            pixels[n]=c32;
          }
        }
      }
     }
    }
    contact(xMin,xMax+1,yMin,yMax+1,sx*3.39);
    ctx.putImageData(frame,0,0);
  }
}

/* One coordinate system for the ceiling plate, core, light shell and cable.
   Millimetre model, orthographic camera. No stills or camera cuts. */
const Turn360=(()=>{
 const R=Math.PI/180,sat=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t;
 const ease=(v,a,b)=>{let t=sat((v-a)/(b-a));return t*t*(3-2*t)};
 const mod=n=>(n%360+360)%360, delta=(a,b)=>mod(b-a+180)-180;
 const stops={inside:0,exploded:.138,guides:.231,clip:.338,aim:.525,lock:.682,unclip:.754,release:.844,charge:.986};
 const radial=(degrees,r,x=420,y=360)=>[x+Math.sin(degrees*R)*r,y-Math.cos(degrees*R)*r];
 function matrix(az,el,scale,cx,cy,dz=0,dy=0,dx=0){
  const c=Math.cos(az*R),s=Math.sin(az*R),h=Math.sin(el*R),k=Math.cos(el*R);
  const t=scale;
  return new Float32Array([c*t,-s*t,0,cx+t*(dx*c-dy*s),h*s*t,h*c*t,-k*t,cy+t*(h*(dx*s+dy*c)-k*(dz-19.4)),-k*s*t,-k*c*t,-h*t,t*(-k*(dx*s+dy*c)-h*(dz-19.4))])
 }
 function point(m,x,y,z){return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7]]}
 // Build a rounded Type C plug and swept lead in the same space as the CAD.
 function cable(){
  let extras=[];
  function start(name,g,tint){
   let v=[],idx=[];
   function face(i,j,k){
    let a=v[i],b=v[j],c=v[k],u=b.map((x,n)=>x-a[n]),w=c.map((x,n)=>x-a[n]);
    let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],len=Math.hypot(...n);
    if(len>.000001)idx.push(i,j,k,...n.map(q=>Math.round(15000*q/len)))
   }
   function tube(rows){
    const N=rows[0].length,j=v.length;
    for(let r=0;r<rows.length;r++){
      v.push(...rows[r]);
      if(r>0)for(let n=0;n<N;n++){let a=j+(r-1)*N+n,b=a-n+(n+1)%N;face(a,b,b+N);face(a,b+N,a+N)}
    }
    const k=v.length-N;for(let n=1;n<N-1;n++){face(j,j+n+1,j+n);face(k,k+n,k+n+1)}
   }
   function end(){const p=new Float32Array(v.flat());extras.push({name,g,tint,p,idx:new Int16Array(idx),q:new Float32Array(p.length),e:[0,0,0],side:-1})}
   return {face,tube,end}
  }
  function loop(n,fn){return Array.from({length:n},(_,i)=>fn(i*2*Math.PI/n))}
  function rounded(w,h,z,x=-53,y=0){
   const r=Math.min(w,h)*.27;return loop(32,a=>[x+(w*.5-r)*Math.sign(Math.cos(a+.009))+r*Math.cos(a),y+(h*.5-r)*Math.sign(Math.sin(a+.009))+r*Math.sin(a),z])
  }
  let a=start('shell_USB','plug',0xe5e4e0);
  a.tube([rounded(11,5,11.55),rounded(11.6,5.55,11.95),rounded(11.6,5.55,25.7),rounded(10.9,5.1,26.32)]);
  a.tube([rounded(5,4.6,26),rounded(4.05,4.05,31.5)]);a.end();
  a=start('shell_port_metal','cable',0xaeb5bc);a.tube([rounded(8.1,2.2,8.5),rounded(8.1,2.2,11.6)]);a.end();
  a=start('shell_lead','cable',0xd9d8d2);
  // A smooth, continuous cable path leaving the inner face, then curving off the canvas.
  a.tube(loop(81,(unused)=>{const t=unused/(Math.PI*2)*81/80,x=-53-322*t*t,z=31+51*(1-Math.exp(-3*t))+27*t*t;
    let dx=-644*t,dz=153*Math.exp(-3*t)+54*t,l=Math.hypot(dx,dz);
    return loop(16,b=>[x+1.77*Math.cos(b)*dz/l,1.77*Math.sin(b),z-1.77*Math.cos(b)*dx/l])}));a.end();
  return extras
 }
 function state(p,heading=53,assembly=null){
  const r=(a,b)=>ease(p,a,b),expl=r(.014,.118)*(1-r(.152,.222));
  const opening=r(.012,.114)*(1-r(.255,.339)),guide=r(.151,.214)*(1-r(.242,.298));
  const press=r(.615,.662),release=r(.775,.872),squeeze=r(.731,.769)*(1-r(.815,.862)),plateClose=1-expl;
  const plan=r(.335,.424)*(1-r(.558,.638)),showCable=r(.922,.98),tilt=r(.838,.936);
  // The CAD ceiling surface is +Z. Looking down from above reverses the
  // projected Y axis, so the illuminated -X end starts at a bearing of 228°.
  // Compute drag, camera and dial in the same clockwise bearing convention.
  let turn=r(.386,.489),a=42-turn*(heading-228);
  // Preserve the selected heading through lock and removal, including multiple revolutions.

  let pitch=14.6-104.6*plan+expl*3+release*4;
  let size=3.36-.58*expl-.54*opening*(1-expl)-.91*plan-.66*r(.668,.766);
  let center=360-66*expl-163*opening*(1-expl)-178*r(.668,.766);
  let seat=(1-r(.013,.052))+press,drop=opening*(82-7*guide+28*(1-expl))+(1-seat)*4.5+release*115;
  if(assembly!==null){
   seat=1-sat(assembly/40);drop=4.5*(1-seat)+82*ease(assembly,40,100);a=42
  }
  // Lift the entire detached, tilted sleeve from beneath the core. The upper module never follows.
  const shellEl=pitch-47*guide-65*tilt;
  // Turn the removed shell toward the nearer of two mirrored presentation angles.
  // This preserves the chosen end of the housing throughout the charge detail.
  const flipped=Math.cos(a*R)<0;
  const shellAz=a+delta(a,flipped?153:27)*tilt;
  const shellY=center+size*Math.cos(pitch*R)*drop+tilt*9;
  const common=matrix(a,pitch,size,420,center),skin=matrix(shellAz,shellEl,size,420,shellY);
  const plate=matrix(42,pitch,size,420,center,58*expl),yoke=matrix(a,pitch,size,420,center,30*expl);
  const rods=matrix(a,pitch,size,420,center, -4.5*(1-seat)+10*expl);
  const plug=matrix(shellAz,shellEl,size,420,shellY,67*(1-showCable));
  const openingRatio=sat(opening+release),light=(1-.83*opening)*(1-r(.761,.826));
  let depth=size*Math.sin(pitch*R)*drop;skin[11]+=depth;plug[11]+=depth;
  return {flipped,depth,p,a,pitch,seat,turn,guide,shellEl,shellAz,shellY,center,skin,common,plate,rods,yoke,opening:openingRatio,press,showCable,plug,plan,tilt,drop,release,squeeze,size,light,expl,heading:mod(270-a)}
 }
 function placeAll(mesh,d){
  return mesh.map(o=>{
    let n=o.name,g=o.g,m=d.common,alpha=1;
    if(g==='proxy')return null;
    if(n.startsWith('shell_')){alpha=ease(d.p,.899,.938);m=d.plug}
    else if(n.startsWith('01_')||n.startsWith('02_')||n.startsWith('Screw'))m=d.plate;
    else if(n.startsWith('03_'))m=d.yoke;
    else if(/^04_(Press|Brake)/.test(n))m=d.rods;
    else if(n.startsWith('08_')||g==='comb'){
      let pos=(n.includes('front')?1:-1)*2.65*d.squeeze;
      m=g==='comb'?matrix(d.a,d.pitch,d.size,420,d.center,0,pos):matrix(d.shellAz,d.shellEl,d.size,420,d.shellY,0,pos)
    }
    else if(o.e[2]<0){
      m=d.skin;
      if(g==='packlid')alpha=1-ease(d.p,.866,.922);
      if(g==='magnet')m=matrix(d.shellAz,d.shellEl,d.size,420,d.shellY,.55*(d.tilt+d.guide));
    }
    if((g==='magnet'||n.startsWith('08_')))m[11]+=d.depth;
    // A translucent outer plate exposes the annular track and central swivel.
    // Its two fasteners and pivot stay absolutely fixed as the housing turns.
    if(n==='01_Ceiling_plate')alpha=1-.85*ease(d.plan,.36,.96);
    if(g==='strike')m=matrix(d.a,d.pitch,d.size,420,d.center,-.55*d.guide);
    if(g==='tray')alpha=1-1*ease(d.opening,.42,.96);
    if(alpha<=.025)return null;
    return {m,alpha}
  })
 }


 function note(d,c,door,assembly){
  const gold='#ffbb78',ice='#a7d9ff',white='#fbf9f5',p=d.p;
  const layer=(op,fn)=>{if(op<.002)return;c.save();c.globalAlpha*=op;fn();c.restore()};
  const band=(a,b,e,f)=>ease(p,a,b)*(1-ease(p,e,f));
  const line=(points,color=gold,width=2)=>{c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=width;c.stroke()};
  const circle=([x,y],r,color=gold,width=0)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);if(!width){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}};
  function label(s,x,y,align='center',col=white,fs=28){
   c.font='600 '+fs+'px Man, system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';
   c.strokeStyle='rgba(24,28,30,.88)';c.lineWidth=6;c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)
  }
  function leader(text,x,y,target,align='left',col=gold){
   const u=align==='left'?1:-1,b=y+19;
   line([[x,b],[x+u*44,b],target],col);circle(target,7,'#171819');circle(target,5,col);
   label(text,x,y,align,col===ice?ice:white)
  }
  function arrow(from,to){
   const ang=Math.atan2(to[1]-from[1],to[0]-from[0]),surf=a=>[to[0]-Math.cos(ang+a)*15,to[1]-Math.sin(ang+a)*15];
   line([from,to],gold,3);line([surf(.65),to,surf(-.65)],gold,3)
  }
  function glow(target,r,col){
   let g=c.createRadialGradient(...target,0,...target,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(255,155,53,0)');
   c.fillStyle=g;c.fillRect(target[0]-r,target[1]-r,2*r,2*r)
  }
  c.clearRect(0,0,840,720);c.lineCap='round';c.lineJoin='round';
  const side=Math.sign(d.skin[8]);
  layer(d.light*sat((Math.abs(d.skin[8])/d.size-.15)*1.8),()=>{
    for(let y of [-16,16])glow(point(d.skin,side*105,y,20),d.size*18,'rgba(255,179,80,.27)')
  });
  layer(band(.048,.102,.157,.191),()=>{
   leader('Ceiling plate',46,56,point(d.plate,-18,0,36));
   leader('Friction ring',790,105,point(d.plate,21,5,35.3),'right');
   leader('Swivel',60,167,point(d.yoke,-6,2,31));
  });
  if(assembly)return;
  layer(band(.177,.21,.247,.276),()=>{
   for(const x of [-52,52])for(const y of [-24,24]){
    const base=point(d.common,x,y,11.5),pos=point(d.skin,x,y,11.55);
    c.save();c.setLineDash([3,8]);line([base,pos],'rgba(255,205,150,.47)',1.7);c.restore();
    circle(base,7,gold,2);circle(pos,9,ice,2)
   }
   leader('Magnetic guides',32,317,point(d.skin,-52,-24,11.5),'left',ice);
   leader('Hook',766,318,point(d.skin,80,25,22),'right')
  });
  layer(band(.276,.309,.345,.378),()=>{
   for(const x of [205,635]){
    const v=d.shellY+(x<420?122:185);arrow([x,v+62],[x,v+4])
   }
   label('First click',420,619,'center',gold)
  });
  layer(band(.389,.427,.561,.590),()=>{
   const rad=(a,l)=>radial(a,l,420,d.center);
   // Technical highlights project onto the CAD track at its actual radius.
   // The two registration marks follow the shoe axes inside the rotating yoke.
   layer(ease(d.plan,.91,1),()=>{
    let center=[420,d.center],k=d.size;
    const finish=c.createLinearGradient(420-25*k,d.center-25*k,420+25*k,d.center+25*k);
    for(const [t,color] of [[0,'#edc187'],[.16,'#fff3d6'],[.36,'#b57744'],[.64,'#ffd094'],[.87,'#a76939'],[1,'#ffe5b4']])finish.addColorStop(t,color);
    circle(center,28.25*k,'#16191c',1.9);
    circle(center,26.6*k,'#e6e6dfaa',1.25);
    circle(center,22*k,'#241b11b3',6*k);
    circle(center,22*k,finish,4.7*k);
    circle(center,22*k,'#fff5dc55',1.05);
    circle(center,5.1*k,'#232628',2.0);
    circle(center,4.2*k,'#e5e5dfad',1.35);
    for(const sign of [-1,1]){
      const fixed=point(d.plate,0,14.5*sign,38.4);
      circle(fixed,4.06*k,'#232428b0',1.5);
      circle(fixed,2.13*k,'#e8e7dda6',1.1);
      const shoe=point(d.rods,sign*22,0,35.3);
      circle(shoe,3.2*k,'#272421');circle(shoe,2.3*k,'#ffda9d');circle(shoe,1.38*k,'#865631');
    }
    const bearing=308,clear=Math.abs(Math.sin((d.heading-bearing)*R));
    layer(ease(clear,.34,.62)*ease(Math.abs(delta(door,bearing)),9,23),()=>{
      const t=rad(bearing,24.5*k);
      leader('Swivel',43,115,t)
    });
   });
   circle([420,d.center],305,'rgba(226,231,232,.29)',1.5);
   for(let i=0;i<360;i+=5)line([rad(i,305),rad(i,i%45===0?286:298)],i%45===0?'#adb7b9':'#717b80',i%45===0?2.5:1.3);
   const a=d.heading,to=rad(a,309);
   const t=point(d.skin,-105,0,20);
   const off=Math.abs(delta(a,door)),aligned=off<.25;
   line([t,to],gold,4);
   layer(.6,()=>{const grad=c.createLinearGradient(...t,...to);grad.addColorStop(0,'#ffc17d88');grad.addColorStop(1,'#ffad4822');c.beginPath();[point(d.skin,-105,-25,0),point(d.skin,-105,25,0),rad(a-11,303),rad(a+11,303)].forEach(q=>c.lineTo(...q));c.fillStyle=grad;c.fill()});
   const end=rad(a,255);glow(end,72,'rgba(255,178,82,.44)');circle(to,12,'#17191b');circle(to,9,gold);
   c.save();c.translate(420,d.center);c.rotate(door*R);c.translate(0,-305);
   line([[-38,0],[-28,0],[-28,-39]],white,4);line([[12,0],[23,0]],white,4);
   c.beginPath();c.arc(-28,0,40,-Math.PI/2,0);c.strokeStyle='#ced5d7';c.lineWidth=1.75;c.stroke();c.restore();
   let pt=rad(door,353);
   label('Door',Math.min(787,Math.max(54,pt[0]+(pt[0]>420?27:-27))),Math.max(20,Math.min(698,pt[1]+(pt[1]<360?-9:9))),'center',aligned?gold:white,27);
   label(mod(Math.round(a*10)/10).toFixed(1).replace(/\.0$/,'')+'°',43,59,'left',gold,40)
  });
  layer(band(.606,.631,.652,.673),()=>{
   const b=point(d.skin,0,0,.25);arrow([b[0],b[1]+127],[b[0],b[1]+44]);
   label('Press 4.5 mm',420,b[1]+167,'center',gold)
  });
  layer(band(.660,.674,.714,.739),()=>{label('Locked at '+mod(Math.round(d.heading*10)/10).toFixed(1).replace(/\.0$/,'')+'°',420,d.center+215,'center',gold,30)});
  layer(band(.711,.74,.78,.813),()=>{
   for(const s of [-1,1]){
    const t=point(d.skin,0,s*(21.8-2.65*d.squeeze),.08);
    const dx=t[0]-420,dy=t[1]-point(d.skin,0,0,0)[1],l=Math.hypot(dx,dy);
    const along=r=>[t[0]+dx*r/l,t[1]+dy*r/l];
    circle(t,20,gold,2.5);arrow(along(98),along(28))
   }
   label('Slide both pads inward',420,d.center+257,'center',gold)
  });
  layer(ease(p,.789,.839),()=>{
   const x=point(d.common,56.75,0,14.75),left=x[0]<420;
   leader('Alarm core  /  9V bay',left?38:802,314,x,left?'left':'right')
  });
  layer(band(.821,.85,.88,.912),()=>{label('Light shell',420,669,'center',ice)});
  layer(ease(p,.922,.96),()=>{
   leader('USB-C',d.flipped?792:48,448,point(d.plug,-53,0,20),d.flipped?'right':'left');
   leader('Light battery',d.flipped?50:790,658,point(d.skin,65,0,9.2),d.flipped?'left':'right',ice)
  })
 }
 function create(host,sourceMesh,options={}){
  const mesh=sourceMesh.concat(cable()),frame=document.createElement('div');
  frame.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);user-select:none;-webkit-user-select:none;pointer-events:none';
  function surface(){const el=document.createElement('canvas');el.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;max-width:none;max-height:none;transform:none;filter:none';el.setAttribute('aria-hidden','true');return el}
  let canvas=surface(),overlay=surface(),soft=false,renderer,last,active=false,hold,polish,width=0,hint=0,visible=false,dirty=true;
  const ink=overlay.getContext('2d',{willReadFrequently:true});frame.append(canvas,overlay);host.append(frame);
  const overlaySize=matchMedia('(max-width:660px)').matches?1.25:1.5;
  overlay.width=840*overlaySize;overlay.height=720*overlaySize;ink.scale(overlaySize,overlaySize);
  function fallback(){
    const fresh=surface();canvas.replaceWith(fresh);canvas=fresh;soft=true;
    renderer=makeGlideSoft(canvas,mesh)
  }
  function init(){
   try{
    canvas.width=700;canvas.height=600;
    renderer=makeGlideGL(canvas,mesh);
    if(!renderer.fast(placeAll(mesh,state(0)))){renderer.dispose();fallback();return}
    canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fallback();paint(false)},{once:true})}
   catch(e){fallback()}
  }
  function paint(still){
   if(!last||!visible||!width)return;
   if(!renderer)init();
   const d=last;
   const w=soft?(still?Math.min(1260,hint):Math.min(602,hint)):Math.min(1372,hint);
   if(canvas.width!==w){canvas.width=w;canvas.height=w*6/7}
   let phase=.48+.27*ease(d.p,0,.13)-.36*ease(d.p,.165,.29)+.36*ease(d.p,.3,.52);
   renderer(placeAll(mesh,d),{light:d.light,phase,steady:options.steady?.()??true,opening:d.opening});
   note(d,ink,options.door?.()??53,options.assembly);
   dirty=false;
   clearTimeout(polish);if(soft&&!still)polish=setTimeout(()=>paint(true),235)
  }
  function resize(){
   let next=Math.floor(Math.min(host.clientWidth,host.clientHeight*7/6));
   if(next<=0){width=0;return}
   if(next===width)return;
   width=next;hint=14*Math.round(Math.max(700,width*Math.min(2.5,Math.max(1.55,devicePixelRatio)))/14);
   frame.style.width=width+'px';frame.style.height=(width*6/7)+'px';paint(true)
  }
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible&&(dirty||!renderer)){resize();paint(true)}},{rootMargin:'440px 0px'}).observe(host);
  function draw(p,heading=53,assembly=null){
   last=state(p,heading,assembly);dirty=true;
   const on=options.onTurn&&p>=.489&&p<=.558;
   if(!!on!==active){
    active=!!on;frame.style.touchAction=active?'none':'pan-y';frame.style.pointerEvents=active?'auto':'none';frame.style.cursor=active?'grab':'';
   }
   paint(false);return last
  }
  function pos(e){
   const rect=frame.getBoundingClientRect(),x=(e.clientX-rect.left)*840/rect.width-420,y=(e.clientY-rect.top)*720/rect.height-360;
   return {ang:Math.atan2(x,-y)/R,r:Math.hypot(x,y)}
  }
  frame.onpointerdown=e=>{
   if(!active||e.button!==0)return;
   const t=pos(e);if(t.r<22||t.r>352)return;
   e.preventDefault();frame.setPointerCapture(e.pointerId);frame.style.cursor='grabbing';
   let actual=270-last.a;
   if(t.r>270)actual+=delta(actual,t.ang);
   hold={id:e.pointerId,ang:t.ang,head:actual};options.onTurn(actual)
  };
  frame.onpointermove=e=>{
   if(!hold||hold.id!==e.pointerId||!active)return;
   const t=pos(e);if(t.r<21)return;
   hold.head+=delta(hold.ang,t.ang);hold.ang=t.ang;options.onTurn(hold.head)
  };
  frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=()=>{hold=null;frame.style.cursor=active?'grab':''};
  document.fonts?.ready.then(()=>{if(last&&visible)paint(true)});
  return {draw}
 }
 return {create,mod,delta,stops,ease,state,point,placeAll,cable}
})();
