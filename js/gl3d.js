/* GL3D — the small shared 3D engine for the river and the drop slide (hand-written WebGL 1, no libraries).
   One full-screen canvas sits under the park's 2D canvas, so buttons, effects and text still draw on top.
   Surfaces use one shader with a few looks (water, grass, sand, wood, rock, plain paint, slide tube, glow);
   pictures (characters, coins, posters, trees) are camera-facing sprites. */
(function(){
'use strict';
const TAU=Math.PI*2;
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];},lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
function persp(fov,asp,n,f){const t=1/Math.tan(fov/2),m=new Float32Array(16);m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m;}
function lookAt(e,c,u){const z=V.norm(V.sub(e,c));let x=V.cross(u,z);if(V.len(x)<1e-4)x=V.cross([1,0,0],z);x=V.norm(x);const y=V.cross(z,x),m=new Float32Array(16);
  m[0]=x[0];m[1]=y[0];m[2]=z[0];m[4]=x[1];m[5]=y[1];m[6]=z[1];m[8]=x[2];m[9]=y[2];m[10]=z[2];m[12]=-V.dot(x,e);m[13]=-V.dot(y,e);m[14]=-V.dot(z,e);m[15]=1;return m;}
function mulv(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14],m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]];}

const VS_SURF=`attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;uniform mat4 uPr,uVw,uMd;varying vec2 vU;varying vec3 vN,vW;
void main(){vU=aU;vec4 w=uMd*vec4(aP,1.);vN=(uMd*vec4(aN,0.)).xyz;vW=w.xyz;gl_Position=uPr*uVw*w;}`;
const FS_SURF=`precision mediump float;varying vec2 vU;varying vec3 vN,vW;uniform float uT,uMode,uUseTx;uniform vec3 uA,uB,uCam,uFog;uniform float uFogN,uFogF;uniform sampler2D uTx;uniform vec2 uUvMul,uUvAdd;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 n=normalize(vN);vec3 c;float lit=1.;
 if(uUseTx>.5){vec2 uv=vU*uUvMul+uUvAdd;c=texture2D(uTx,uv).rgb;
  if(uMode<.5){float sp=smoothstep(.9,1.,n2(vec2(uv.x*5.-uT*.7,uv.y*6.)));c=mix(c,vec3(1.),sp*.32);
   float edge=smoothstep(.0,.08,vU.y)*smoothstep(1.,.92,vU.y);c=mix(c*1.08+.05,c,edge);}}
 else if(uMode<.5){/* water flowing along the path */float f1=sin(vU.x*6.2832*1.3-uT*2.2+vU.y*5.)*.5+.5,f2=sin(vU.x*6.2832*.7-uT*1.4-vU.y*9.+1.7)*.5+.5;
  c=mix(uA,uB,f1*.45+f2*.25);float sp=smoothstep(.93,1.,n2(vec2(vU.x*3.-uT*.6,vU.y*6.))*f2);c=mix(c,vec3(1.),sp*.75);
  float edge=smoothstep(.0,.08,vU.y)*smoothstep(1.,.92,vU.y);c=mix(c*1.1+.08,c,edge);}
 else if(uMode<1.5){/* grass */float g=n2(vW.xz*.25)*.6+n2(vW.xz*1.3)*.4;c=mix(uA,uB,g);}
 else if(uMode<2.5){/* sand */float g=n2(vW.xz*.6);c=mix(uA,uB,g*.6);}
 else if(uMode<3.5){/* wood planks */float k=fract(vU.x*3.);c=mix(uA,uB,step(.88,k)+n2(vU*vec2(3.,30.))*.25);}
 else if(uMode<4.5){/* rock */float g=n2(vW.xz*.9+vW.y*.7)*.7+n2(vW.xz*3.)*.3;c=mix(uA,uB,g);}
 else if(uMode<5.5){/* plain paint */c=uA;}
 else if(uMode<6.5){/* slide tube from the inside: stripes around and lights along */float k=fract(vU.x*6.),s=fract(vU.y*.35);
  c=mix(uA,uB,step(.5,k));c=mix(c,vec3(1.),smoothstep(.9,1.,s)*.6);c*=.85+.15*sin(vU.y*1.7-uT*8.);}
 else if(uMode>8.5){/* a waterfall curtain: see-through water pouring down */float f=sin(vU.y*22.-uT*14.+sin(vU.x*31.)*2.)*.5+.5,g=sin(vU.x*57.+vU.y*3.)*.5+.5;c=mix(uA,uB,f*.55+g*.25);c=mix(c,vec3(1.),smoothstep(.82,1.,vU.y)*.7+f*g*.2);gl_FragColor=vec4(c,.74);return;}
 else if(uMode>7.5){/* painted stripes (awnings, funnels, the coaster track) */c=mix(uA,uB,step(.5,fract(vU.x*6.)));}
 else{/* glow (geyser ring) */float r=length(vU-.5)*2.;float a=smoothstep(1.,.62,r)*smoothstep(.15,.5,r)+smoothstep(.35,0.,r)*.5;c=mix(uA,vec3(1.),.35+.3*sin(uT*6.-r*8.));lit=0.;
  gl_FragColor=vec4(c,min(1.,a*(.85+.15*sin(uT*5.))));return;}
 vec3 L=normalize(vec3(.35,1.,.25));if(lit>.5)c*=max(dot(n,L),0.)*.45+.66;
 float d=length(vW-uCam);c=mix(c,uFog,clamp((d-uFogN)/(uFogF-uFogN),0.,.85));gl_FragColor=vec4(c,1.);}`;
const VS_SKY=`attribute vec2 aC;varying float vY;void main(){vY=aC.y+.5;gl_Position=vec4(aC*2.,.999,1.);}`;
const FS_SKY=`precision mediump float;varying float vY;uniform vec3 uTop,uLow;void main(){gl_FragColor=vec4(mix(uLow,uTop,smoothstep(.25,1.,vY)),1.);}`;
const VS_SPR=`attribute vec2 aC;uniform mat4 uPr,uVw;uniform vec3 uPos,uR,uUp,uCam;uniform vec2 uSz;uniform float uRot,uFlip,uFogN,uFogF;varying vec2 vT;varying float vF;
void main(){float cs=cos(uRot),sn=sin(uRot);vec2 c=vec2(aC.x*cs-aC.y*sn,aC.x*sn+aC.y*cs);vec3 p=uPos+uR*c.x*uSz.x+uUp*c.y*uSz.y;
 vT=vec2(uFlip>0.?.5-aC.x:aC.x+.5,.5-aC.y);vF=clamp((length(uPos-uCam)-uFogN)/(uFogF-uFogN),0.,.8);gl_Position=uPr*uVw*vec4(p,1.);}`;
const FS_SPR=`precision mediump float;varying vec2 vT;varying float vF;uniform sampler2D uTx;uniform float uAl,uLit;uniform vec3 uTn,uFog;
void main(){vec4 c=texture2D(uTx,vT);if(c.a<.04)discard;
  float shade=mix(1.,mix(1.06,.8,smoothstep(.08,.95,vT.y)),clamp(uLit,0.,1.));
  gl_FragColor=vec4(mix(c.rgb*uTn*shade,uFog,vF),c.a*uAl);}`;

let cv=null,gl=null,ok=null,S,K,P,quad,cssW=0,cssH=0,dpr=1,slow=0,perf={n:0,ms:0,last:0},onLost=null,white=null;
const st={proj:null,view:null,cam:[0,0,0],look:[0,0,-1],up:[0,1,0],fogN:60,fogF:260,fog:[.86,.94,1],t:0};
function prog(vs,fs){const mk=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const o={p,a:{},u:{}},na=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES),nu=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<na;i++){const n=gl.getActiveAttrib(p,i).name;o.a[n]=gl.getAttribLocation(p,n);}for(let i=0;i<nu;i++){const n=gl.getActiveUniform(p,i).name;o.u[n]=gl.getUniformLocation(p,n);}return o;}
function init(){if(ok!==null)return ok;try{cv=document.createElement('canvas');cv.id='gl3d';cv.setAttribute('aria-hidden','true');
    cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:none;touch-action:none';const g=document.getElementById('game');g.parentNode.insertBefore(cv,g);
    gl=cv.getContext('webgl',{antialias:true,alpha:false,premultipliedAlpha:false})||cv.getContext('experimental-webgl');if(!gl)return ok=false;
    S=prog(VS_SURF,FS_SURF);K=prog(VS_SKY,FS_SKY);P=prog(VS_SPR,FS_SPR);
    quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),gl.STATIC_DRAW);
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;});
    cv.addEventListener('webglcontextrestored',()=>{try{S=prog(VS_SURF,FS_SURF);K=prog(VS_SKY,FS_SKY);P=prog(VS_SPR,FS_SPR);quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),gl.STATIC_DRAW);white=null;ok=true;if(onLost)onLost();}catch(e){ok=false;}});
    return ok=true;}catch(e){console.error('3D could not start',e);return ok=false;}}
/* geometry: every mesh is [x,y,z, nx,ny,nz, u,v] per vertex */
function mesh(verts,idx){const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  const big=verts.length/8>65535,ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  if(big){const ext=gl.getExtension('OES_element_index_uint');gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.STATIC_DRAW);return {vb,ib,n:idx.length,t:ext?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};}
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);return {vb,ib,n:idx.length,t:gl.UNSIGNED_SHORT};}
function free(m){if(m&&gl){gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib);}}
function grid(nu,nv,fn){const v=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)v.push(...fn(i/nu,j/nv,i,j));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;ix.push(a,c,b,b,c,d);}return {v,ix};}
function merge(parts){const v=[],ix=[];for(const p of parts){const off=v.length/8;for(const x of p.v)v.push(x);for(const i of p.ix)ix.push(i+off);}return {v,ix};}
function box(c,s,u0){const [x,y,z]=c,[a,b,d]=[s[0]/2,s[1]/2,s[2]/2],faces=[[[1,0,0],[[a,-b,-d],[a,b,-d],[a,b,d],[a,-b,d]]],[[-1,0,0],[[-a,-b,d],[-a,b,d],[-a,b,-d],[-a,-b,-d]]],
    [[0,1,0],[[-a,b,-d],[-a,b,d],[a,b,d],[a,b,-d]]],[[0,-1,0],[[-a,-b,d],[-a,-b,-d],[a,-b,-d],[a,-b,d]]],[[0,0,1],[[a,-b,d],[a,b,d],[-a,b,d],[-a,-b,d]]],[[0,0,-1],[[-a,-b,-d],[-a,b,-d],[a,b,-d],[a,-b,-d]]]];
  const v=[],ix=[];faces.forEach(([n,q],k)=>{const uv=[[0,0],[0,1],[1,1],[1,0]];q.forEach((p,i)=>v.push(x+p[0],y+p[1],z+p[2],...n,uv[i][0]*(u0||1),uv[i][1]));ix.push(k*4,k*4+1,k*4+2,k*4,k*4+2,k*4+3);});return {v,ix};}
function cyl(c,r,h,seg,r2){r2=r2??r;return grid(seg,1,(u,j)=>{const a=u*TAU,rr=j?r2:r;return [c[0]+rr*Math.cos(a),c[1]+j*h,c[2]+rr*Math.sin(a),Math.cos(a),0,Math.sin(a),u,j];});}
function disc(c,r,seg){const v=[c[0],c[1],c[2],0,1,0,.5,.5],ix=[];for(let i=0;i<=seg;i++){const a=i/seg*TAU;v.push(c[0]+r*Math.cos(a),c[1],c[2]+r*Math.sin(a),0,1,0,.5+.5*Math.cos(a),.5+.5*Math.sin(a));if(i)ix.push(0,i,i+1);}return {v,ix};}
/* a tube along a list of centre points (for slides); inside=true flips normals */
function tube(pts,r,seg,inside){const n=pts.length,frames=[];let up=[0,1,0];
  for(let i=0;i<n;i++){const t=V.norm(V.sub(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)]));let x=V.cross(up,t);if(V.len(x)<1e-3)x=V.cross([1,0,0],t);x=V.norm(x);const y=V.cross(t,x);up=y;frames.push([x,y]);}
  let along=0;return grid(seg,n-1,(u,_,i,j)=>{if(i===0&&j>0)along+=V.len(V.sub(pts[j],pts[j-1]));const [x,y]=frames[j],a=u*TAU,dir=V.add(V.mul(x,Math.cos(a)),V.mul(y,Math.sin(a))),p=V.add(pts[j],V.mul(dir,r));
    const nn=inside?V.mul(dir,-1):dir;return [p[0],p[1],p[2],...nn,u,along];});}
function pot(n){return n>0&&(n&(n-1))===0;}
function texFrom(src,repeat){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height,wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
  if(pot(w)&&pot(h)){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);}
  else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  return {t,asp:w/(h||1)};}
function whiteTex(){if(white)return white;const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1,1);return white=texFrom(c);}
function canvasTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return texFrom(c);}
function freeTex(x){if(x&&gl)gl.deleteTexture(x.t);}
function show(){if(cv&&cv.style.display==='none')cv.style.display='block';}
function hide(){if(cv&&cv.style.display!=='none')cv.style.display='none';}
/* one frame: sky, then surfaces, then sprites far to near */
/* Portrait used to open the lens past 90° to keep the same horizontal view, which stretched
   everyone at the edges. Cap the vertical lens near 74° so tablets stay in proportion. */
function fitFov(fov,asp){if(!(asp>0)||asp>=1)return fov;return Math.min(1.29,2*Math.atan(Math.tan(fov/2)/Math.max(asp,.35)));}
function begin(o){const W=innerWidth,H=innerHeight,want=Math.min(devicePixelRatio||1,1.5)*(slow>2?.75:1);
  if(W!==cssW||H!==cssH||want!==dpr){cssW=W;cssH=H;dpr=want;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}show();
  const now=performance.now();if(perf.last&&now-perf.last<250){perf.ms+=now-perf.last;perf.n++;if(perf.n>=60){if(perf.ms/perf.n>28&&slow<3)slow++;perf.n=0;perf.ms=0;}}perf.last=now;
  Object.assign(st,o);const asp=cv.width/cv.height,fov=o.fov||1.08;st.proj=persp(fitFov(fov,asp),asp,o.near||.3,o.far||600);
  st.view=lookAt(st.cam,st.look,st.up||[0,1,0]);gl.viewport(0,0,cv.width,cv.height);const f=st.fog;gl.clearColor(f[0],f[1],f[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.useProgram(K.p);gl.uniform3fv(K.u.uTop,o.skyTop||[.33,.6,.98]);gl.uniform3fv(K.u.uLow,o.skyLow||f);bindQuad(K.a.aC);gl.drawArrays(gl.TRIANGLES,0,6);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.useProgram(S.p);
  gl.uniformMatrix4fv(S.u.uPr,false,st.proj);gl.uniformMatrix4fv(S.u.uVw,false,st.view);gl.uniform1f(S.u.uT,st.t);gl.uniform3fv(S.u.uCam,st.cam);gl.uniform3fv(S.u.uFog,f);
  gl.uniform1f(S.u.uFogN,st.fogN);gl.uniform1f(S.u.uFogF,st.fogF);}
const IDENT=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const UV1=[1,1],UV0=[0,0];
/* a mesh placed in the world: moved to pos, turned so its local x,y,z point along basis [X,Y,Z], spun by ang around its local z, and scaled */
function xform(pos,basis,ang,sc){const X=basis?basis[0]:[1,0,0],Y=basis?basis[1]:[0,1,0],Z=basis?basis[2]:[0,0,1],c=Math.cos(ang||0),s=Math.sin(ang||0),k=sc??1,m=new Float32Array(16);
  for(let i=0;i<3;i++){m[i]=k*(c*X[i]+s*Y[i]);m[4+i]=k*(-s*X[i]+c*Y[i]);m[8+i]=k*Z[i];m[12+i]=pos[i];}m[15]=1;return m;}
function surf(m,mode,A,B,opt){if(!m)return;opt=opt||{};gl.useProgram(S.p);gl.uniform1f(S.u.uMode,mode);gl.uniformMatrix4fv(S.u.uMd,false,opt.model||IDENT);gl.uniform3fv(S.u.uA,A||[1,1,1]);gl.uniform3fv(S.u.uB,B||A||[1,1,1]);
  const tx=opt.tex&&opt.tex.t?opt.tex:whiteTex();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx.t);
  if(S.u.uTx)gl.uniform1i(S.u.uTx,0);if(S.u.uUseTx)gl.uniform1f(S.u.uUseTx,opt.tex&&opt.tex.t?1:0);
  const um=opt.uvMul||UV1,ua=opt.uvAdd||UV0;if(S.u.uUvMul)gl.uniform2f(S.u.uUvMul,um[0],um[1]);if(S.u.uUvAdd)gl.uniform2f(S.u.uUvAdd,ua[0],ua[1]);
  if(opt.always)gl.depthFunc(gl.ALWAYS);if(opt.blend){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
  gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.enableVertexAttribArray(S.a.aP);gl.vertexAttribPointer(S.a.aP,3,gl.FLOAT,false,32,0);
  if(S.a.aN>=0){gl.enableVertexAttribArray(S.a.aN);gl.vertexAttribPointer(S.a.aN,3,gl.FLOAT,false,32,12);}if(S.a.aU>=0){gl.enableVertexAttribArray(S.a.aU);gl.vertexAttribPointer(S.a.aU,2,gl.FLOAT,false,32,24);}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.n,m.t,0);
  if(opt.always)gl.depthFunc(gl.LEQUAL);if(opt.blend){gl.disable(gl.BLEND);gl.depthMask(true);}
  gl.disableVertexAttribArray(S.a.aP);if(S.a.aN>=0)gl.disableVertexAttribArray(S.a.aN);if(S.a.aU>=0)gl.disableVertexAttribArray(S.a.aU);}
function bindQuad(loc){gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);}
/* sprites: [{tx, p:[x,y,z], h, a, tn, rot, flip, w, stand, lit}] — p is the centre; w overrides width.
   stand:1 keeps people upright (yaw-only billboard) so they don't lie flat when the camera looks down.
   A steep top-down glance blends back toward the camera so they don't turn into a sliver. */
function spriteBasis(stand){const vw=st.view,sphR=[vw[0],vw[4],vw[8]],sphU=[vw[1],vw[5],vw[9]];
  if(!stand)return {r:sphR,u:sphU};
  const fw=V.norm(V.sub(st.look,st.cam));let fx=fw[0],fz=fw[2],fl=Math.hypot(fx,fz);
  if(fl<1e-4){fx=sphR[0];fz=sphR[2];fl=Math.hypot(fx,fz)||1;}fx/=fl;fz/=fl;
  const yawR=[fz,0,-fx],yawU=[0,1,0],pitch=Math.abs(fw[1]),b=pitch<.62?0:pitch>.92?1:(pitch-.62)/.3;
  const mix=(a,c)=>[a[0]+(c[0]-a[0])*b,a[1]+(c[1]-a[1])*b,a[2]+(c[2]-a[2])*b];
  return {r:V.norm(mix(yawR,sphR)),u:V.norm(mix(yawU,sphU))};}
function sprites(list){const fw=V.norm(V.sub(st.look,st.cam));for(const q of list)q.d=V.dot(V.sub(q.p,st.cam),fw);list.sort((a,b)=>b.d-a.d);
  gl.useProgram(P.p);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  const vw=st.view;gl.uniformMatrix4fv(P.u.uPr,false,st.proj);gl.uniformMatrix4fv(P.u.uVw,false,vw);
  gl.uniform3fv(P.u.uCam,st.cam);gl.uniform3fv(P.u.uFog,st.fog);gl.uniform1f(P.u.uFogN,st.fogN);gl.uniform1f(P.u.uFogF,st.fogF);
  bindQuad(P.a.aC);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(P.u.uTx,0);
  const upright=spriteBasis(true),flat=spriteBasis(false);
  for(const q of list){if(!q.tx||q.d<.3||q.d>st.fogF+40)continue;const b=q.stand?upright:flat;
    gl.uniform3f(P.u.uR,b.r[0],b.r[1],b.r[2]);gl.uniform3f(P.u.uUp,b.u[0],b.u[1],b.u[2]);
    gl.bindTexture(gl.TEXTURE_2D,q.tx.t);gl.uniform3fv(P.u.uPos,q.p);gl.uniform2f(P.u.uSz,q.w||q.h*q.tx.asp,q.h);
    gl.uniform1f(P.u.uRot,q.rot||0);gl.uniform1f(P.u.uFlip,q.flip||0);gl.uniform1f(P.u.uAl,q.a??1);gl.uniform3fv(P.u.uTn,q.tn||[1,1,1]);
    gl.uniform1f(P.u.uLit,q.lit!=null?q.lit:(q.stand?1:0));gl.drawArrays(gl.TRIANGLES,0,6);}
  gl.disableVertexAttribArray(P.a.aC);gl.depthMask(true);gl.disable(gl.BLEND);}
function project(p){if(!st.proj)return null;const q=mulv(st.view,p),c=mulv(st.proj,[q[0],q[1],q[2]]),w=c[3];if(w<=.05)return null;return {x:(c[0]/w*.5+.5)*innerWidth,y:(1-(c[1]/w*.5+.5))*innerHeight,w};}
function palmTex(){return canvasTex(128,256,(x)=>{x.strokeStyle='#8a5a32';x.lineWidth=14;x.lineCap='round';x.beginPath();x.moveTo(64,250);x.quadraticCurveTo(52,160,66,70);x.stroke();
  x.fillStyle='#3fbf6a';for(let i=0;i<7;i++){const a=-Math.PI+i*Math.PI/6;x.save();x.translate(66,70);x.rotate(a);x.beginPath();x.ellipse(34,0,36,10,0,0,TAU);x.fill();x.restore();}
  x.fillStyle='#2f9f55';for(let i=0;i<4;i++){const a=-Math.PI*.9+i*Math.PI/3.3;x.save();x.translate(66,72);x.rotate(a);x.beginPath();x.ellipse(26,0,26,7,0,0,TAU);x.fill();x.restore();}
  x.fillStyle='#7a4a24';x.beginPath();x.arc(60,78,8,0,TAU);x.arc(72,80,8,0,TAU);x.fill();});}
function sparkTex(){return canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});}
window.GL3D={init,get gl(){return gl;},get ok(){return ok;},get canvas(){return cv;},xform,V,mulv,mesh,free,grid,merge,box,cyl,disc,tube,texFrom,canvasTex,freeTex,show,hide,begin,surf,sprites,project,palmTex,sparkTex,st,TAU,
  set onRestore(f){onLost=f;}};
})();
