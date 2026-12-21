/* Tornado Funnel — a real 3D ride (hand-written WebGL, no libraries).
   The rider swirls around a giant funnel on her inner tube, sweeping left-to-right across the bowl
   as she spirals down. Drag to bank across the wall and catch boosts. At the drain she shoots down a
   bright tube slide, splashes into a pool, and floats back to the Lazy River.
   Grab coins and star crystals, shoot through rainbow rings for speed, bonk floaties (slows you).
   Bob's button gives a speed push. Talks to the park only through window.MW. */
(function(){
'use strict';
const MW=window.MW,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const FUN=[
 {name:'Twister',Rr:20,Rh:2.3,D:12,theme:0,A:[1,.55,.78],B:[.62,.86,1],v0:15,ride:24}];
const SKY_TOP=[.33,.6,.98],SKY_LOW=[.86,.94,1];
const POOL={x:34,z:16,r:11};

/* ---------- tiny math ---------- */
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];},lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
function persp(fov,asp,n,f){const t=1/Math.tan(fov/2),m=new Float32Array(16);m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m;}
function lookAt(e,c,u){const z=V.norm(V.sub(e,c)),x=V.norm(V.cross(u,z)),y=V.cross(z,x),m=new Float32Array(16);
  m[0]=x[0];m[1]=y[0];m[2]=z[0];m[4]=x[1];m[5]=y[1];m[6]=z[1];m[8]=x[2];m[9]=y[2];m[10]=z[2];m[12]=-V.dot(x,e);m[13]=-V.dot(y,e);m[14]=-V.dot(z,e);m[15]=1;return m;}
function mulv(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14],m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]];}
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

/* ---------- WebGL ---------- */
let cv=null,gl=null,ok=null,P=null,S=null,K=null,quad=null,meshes={},tex={},cssW=0,cssH=0,dpr=1,proj=null,view=null,slowFrames=0;
const VS_SURF=`attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;uniform mat4 uPr,uVw;varying vec2 vU;varying vec3 vN,vW;
void main(){vU=aU;vN=aN;vW=aP;gl_Position=uPr*uVw*vec4(aP,1.);}`;
const FS_SURF=`precision mediump float;varying vec2 vU;varying vec3 vN,vW;uniform float uT,uMode,uTheme;uniform vec3 uA,uB,uCam,uFog;
vec3 hsv(float h){vec3 k=clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return mix(vec3(1.),k,.62);}
void main(){vec3 n=normalize(vN);float u=vU.x,s=vU.y;vec3 c;
 if(uMode<.5){float k=fract(u*8.+s*2.6-uT*.12);float st=smoothstep(.44,.5,k)-smoothstep(.94,1.,k);
  c=uTheme>1.5?hsv(fract(u*2.+s*.4-uT*.06)):mix(uA,uB,st);
  if(uTheme>1.5)c=mix(c,vec3(1.),.22*st);
  float fl=sin(u*6.2832*26.-uT*7.+s*34.)*.5+.5;c=mix(c,vec3(1.),smoothstep(.9,1.,fl)*smoothstep(.04,.35,s)*.45);
  float ripple=sin(u*6.2832*9.+s*60.-uT*5.)*.5+.5;c*=.93+.07*ripple;
  c=mix(vec3(.03,.08,.26),c,smoothstep(.015,.2,s));
  c=mix(c,vec3(1.),smoothstep(.972,.992,s)*.85);}
 else if(uMode<1.5){vec2 p=vW.xz*.22;float ch=mod(floor(p.x)+floor(p.y),2.);c=mix(vec3(1.,.95,.88),vec3(.95,.86,.76),ch);}
 else if(uMode<2.5){float k=fract(u*5.+s*.9+uT*1.6);c=mix(uA,uB,step(.5,k))*.75;c=mix(c,vec3(.02,.05,.2),clamp(s*.06,0.,.8));}
 else{float w=sin(vW.x*.35+uT*1.4)*sin(vW.z*.31-uT*1.1)*.5+.5;c=mix(vec3(.25,.7,.95),vec3(.6,.9,1.),w*.6);}
 vec3 L=normalize(vec3(.35,1.,.25));c*=max(dot(n,L),0.)*.5+.62;
 float d=length(vW-uCam);c=mix(c,uFog,clamp((d-45.)/150.,0.,.75));gl_FragColor=vec4(c,1.);}`;
const VS_SKY=`attribute vec2 aC;varying float vY;void main(){vY=aC.y+.5;gl_Position=vec4(aC*2.,.999,1.);}`;
const FS_SKY=`precision mediump float;varying float vY;uniform vec3 uTop,uLow;void main(){gl_FragColor=vec4(mix(uLow,uTop,smoothstep(.2,1.,vY)),1.);}`;
const VS_SPR=`attribute vec2 aC;uniform mat4 uPr,uVw;uniform vec3 uPos,uR,uUp;uniform vec2 uSz;uniform float uRot,uFlip;varying vec2 vT;
void main(){float cs=cos(uRot),sn=sin(uRot);vec2 c=vec2(aC.x*cs-aC.y*sn,aC.x*sn+aC.y*cs);vec3 p=uPos+uR*c.x*uSz.x+uUp*c.y*uSz.y;
 vT=vec2(uFlip>0.?.5-aC.x:aC.x+.5,.5-aC.y);gl_Position=uPr*uVw*vec4(p,1.);}`;
const FS_SPR=`precision mediump float;varying vec2 vT;uniform sampler2D uTx;uniform float uAl,uLit;uniform vec3 uTn;
void main(){vec4 c=texture2D(uTx,vT);if(c.a<.04)discard;
  float shade=mix(1.,mix(1.06,.8,smoothstep(.08,.95,vT.y)),clamp(uLit,0.,1.));
  gl_FragColor=vec4(c.rgb*uTn*shade,c.a*uAl);}`;
function prog(vs,fs){const mk=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const o={p,a:{},u:{}},na=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES),nu=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<na;i++){const n=gl.getActiveAttrib(p,i).name;o.a[n]=gl.getAttribLocation(p,n);}for(let i=0;i<nu;i++){const n=gl.getActiveUniform(p,i).name;o.u[n]=gl.getUniformLocation(p,n);}return o;}
function mesh(verts,idx){const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);return {vb,ib,n:idx.length};}
function grid(nu,nv,fn){const v=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=fn(i/nu,j/nv);v.push(...q);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;ix.push(a,c,b,b,c,d);}return mesh(v,ix);}
let EXIT=[];
function bez(p0,p1,p2,p3,t){const u=1-t;return [0,1,2].map(i=>u*u*u*p0[i]+3*u*u*t*p1[i]+3*u*t*t*p2[i]+t*t*t*p3[i]);}
function buildExit(fn){EXIT=[];const D=fn.D;
  const A=[0,-D-1.2,0],B=[2,-D-8,4],C=[14,-6,10],E=[POOL.x-4,1.6,POOL.z-2];
  for(let i=0;i<=48;i++)EXIT.push(bez(A,B,C,E,i/48));
  EXIT.push([POOL.x-3.2,1.15,POOL.z-1.4]);}
function exitAt(u){u=clamp(u,0,1);const f=u*(EXIT.length-1),i=Math.min(EXIT.length-2,Math.floor(f)),k=f-i;return V.lerp(EXIT[i],EXIT[i+1],k);}
function exitTan(u){const a=exitAt(Math.max(0,u-.02)),b=exitAt(Math.min(1,u+.02));return V.norm(V.sub(b,a));}
function tubeMesh(pts,rad,nu){const n=pts.length-1;return grid(nu,n,(u,s)=>{
  const f=s*n,i=Math.min(n-1,Math.floor(f)),k=f-i,c=V.lerp(pts[i],pts[i+1],k);
  const t=V.norm(V.sub(pts[Math.min(n,i+1)],pts[Math.max(0,i)]));
  let up=Math.abs(t[1])>.92?[1,0,0]:[0,1,0];const r=V.norm(V.cross(t,up)),b=V.norm(V.cross(r,t));
  const a=u*TAU,cs=Math.cos(a),sn=Math.sin(a),p=V.add(c,V.add(V.mul(r,cs*rad),V.mul(b,sn*rad)));
  const nrm=V.norm(V.add(V.mul(r,-cs),V.mul(b,-sn)));
  return [p[0],p[1],p[2],...nrm,u,s];});}
function buildMeshes(fn){for(const k in meshes){gl.deleteBuffer(meshes[k].vb);gl.deleteBuffer(meshes[k].ib);}meshes={};const {Rr,Rh,D}=fn;
  meshes.funnel=grid(96,48,(u,s)=>{const th=u*TAU,r=Rh+(Rr-Rh)*s,y=-D*Math.pow(1-s,1.8),dr=Rr-Rh,dy=1.8*D*Math.pow(1-s,.8),n=V.norm([-dy*Math.cos(th),dr,-dy*Math.sin(th)]);
    return [r*Math.cos(th),y,r*Math.sin(th),...n,u,s];});
  meshes.deck=grid(96,1,(u,j)=>{const th=u*TAU,r=Rr+j*16;return [r*Math.cos(th),0,r*Math.sin(th),0,1,0,u,j];});
  meshes.pool=grid(64,1,(u,j)=>{const th=u*TAU,r=Rr+16+j*170;return [r*Math.cos(th),-.4,r*Math.sin(th),0,1,0,u,j];});
  meshes.tube=grid(40,16,(u,j)=>{const th=u*TAU;return [Rh*Math.cos(th),-D-j*8,Rh*Math.sin(th),-Math.cos(th),0,-Math.sin(th),u,j*8];});
  buildExit(fn);
  meshes.slide=tubeMesh(EXIT,2.15,28);
  meshes.splash=grid(48,1,(u,j)=>{const th=u*TAU,r=j*POOL.r;return [POOL.x+r*Math.cos(th),.18,POOL.z+r*Math.sin(th),0,1,0,u,j];});
  meshes.rim=grid(48,1,(u,j)=>{const th=u*TAU,r=POOL.r+j*1.3;return [POOL.x+r*Math.cos(th),.05+j*.35,POOL.z+r*Math.sin(th),0,1,0,u,j];});}
function texFrom(src){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return {t,asp:(src.naturalWidth||src.width)/(src.naturalHeight||src.height)};}
function draw2d(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;}
function makeTextures(){const star=draw2d(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,240,140,.75)');g.addColorStop(1,'rgba(255,240,140,0)');x.fillStyle=g;x.fillRect(0,0,w,w);
    x.fillStyle='#ffe066';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?20:44;x.lineTo(64+Math.cos(a)*r,66+Math.sin(a)*r);}x.closePath();x.fill();x.stroke();});
  const ring=draw2d(256,256,(x)=>{const cols=['#ff5f8f','#ffb347','#ffe066','#7be08a','#5bc0eb','#b388ff'];x.lineWidth=22;
    cols.forEach((c,i)=>{x.strokeStyle=c;x.beginPath();x.arc(128,128,100,i/6*TAU,(i+1)/6*TAU+.02);x.stroke();});x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=6;x.beginPath();x.arc(128,128,112,0,TAU);x.stroke();x.beginPath();x.arc(128,128,88,0,TAU);x.stroke();});
  const palm=draw2d(128,256,(x)=>{x.strokeStyle='#8a5a32';x.lineWidth=14;x.lineCap='round';x.beginPath();x.moveTo(64,250);x.quadraticCurveTo(52,160,66,70);x.stroke();
    x.fillStyle='#3fbf6a';for(let i=0;i<7;i++){const a=-Math.PI+i*Math.PI/6;x.save();x.translate(66,70);x.rotate(a);x.beginPath();x.ellipse(34,0,36,10,0,0,TAU);x.fill();x.restore();}
    x.fillStyle='#7a4a24';x.beginPath();x.arc(60,78,8,0,TAU);x.arc(72,80,8,0,TAU);x.fill();});
  const spark=draw2d(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
  tex.star=texFrom(star);tex.ring=texFrom(ring);tex.palm=texFrom(palm);tex.spark=texFrom(spark);
  const img=n=>MW.IMG[n]&&MW.IMG[n].width?MW.IMG[n]:null;
  if(img('coin'))tex.coin=texFrom(img('coin'));if(img('unifloat'))tex.float=texFrom(img('unifloat'));if(img('pup_fly'))tex.bob=texFrom(img('pup_fly'));
  riderTex();}
const riderCache=new Map();
function texFor(im){if(!im||!im.width)return null;let t=riderCache.get(im);if(!t){t=texFrom(im);riderCache.set(im,t);}return t;}
function riderTex(){tex.rider=texFor(MW.charImg('tube_back')||MW.charImg('tube_front')||MW.charImg('back')||MW.charImg('front'));}
function init(){if(ok!==null)return ok;try{cv=document.createElement('canvas');cv.id='glcv';cv.setAttribute('aria-hidden','true');
    cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:none;touch-action:none';const g=document.getElementById('game');g.parentNode.insertBefore(cv,g);
    gl=cv.getContext('webgl',{antialias:true,alpha:false,premultipliedAlpha:false})||cv.getContext('experimental-webgl');if(!gl)return ok=false;
    S=prog(VS_SURF,FS_SURF);K=prog(VS_SKY,FS_SKY);P=prog(VS_SPR,FS_SPR);
    quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),gl.STATIC_DRAW);
    makeTextures();
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;});
    cv.addEventListener('webglcontextrestored',()=>{ok=null;cv.remove();cv=null;meshes={};tex={};riderCache.clear();if(init())buildMeshes(FUN[f]);});
    return ok=true;}catch(e){console.error('Funnel 3D could not start',e);return ok=false;}}
function sizeCanvas(){const W=innerWidth,H=innerHeight,want=Math.min(devicePixelRatio||1,1.5)*(slowFrames>2?.75:1);
  if(W!==cssW||H!==cssH||want!==dpr){cssW=W;cssH=H;dpr=want;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}}

/* ---------- the ride ---------- */
let f=0,phase='idle',t=0,ft=0,dropT=0,slideT=0,splashT=0,endT=0,th=0,s=.93,nat=.93,v=15,lean=0,leanX=0,leanY=0,keyLean=0,keyBank=0,
  ptr=null,coins=0,stars=0,coolT=0,flash=0,doneSent=false,items=null,spr=[],cam=[0,30,0],look=[0,-10,0],camUp=[0,1,0],
  hintT=0,wob=0,bob=[0,0,0],perf={n:0,ms:0,last:0},ridePose='tube_back',bounce=0;
const R=(q,fn=FUN[f])=>fn.Rh+(fn.Rr-fn.Rh)*q,Y=(q,fn=FUN[f])=>-fn.D*Math.pow(1-q,1.8);
function nrm(a,q,fn=FUN[f]){const dr=fn.Rr-fn.Rh,dy=1.8*fn.D*Math.pow(1-q,.8);return V.norm([-dy*Math.cos(a),dr,-dy*Math.sin(a)]);}
function at(a,q,lift){const r=R(q),p=[r*Math.cos(a),Y(q),r*Math.sin(a)];return lift?V.add(p,V.mul(nrm(a,q),lift)):p;}
function layout(fi){const rnd=rng(77+fi*101),it={coins:[],stars:[],rings:[],floats:[]};
  for(let k=0;k<8;k++){const sq=.88-k*.08,a0=k*1.05+rnd()*.3,cnt=5;for(let i=0;i<cnt;i++)it.coins.push({a:a0+i*.16,s:sq,got:false});}
  for(let i=0;i<10;i++)it.coins.push({a:2.2+i*.18,s:.42+.18*Math.sin(i*.8),got:false});
  it.stars=[{a:1.2,s:.82},{a:3.6,s:.54},{a:5.4,s:.28}].map(q=>({a:q.a,s:q.s,got:false}));
  it.rings=[{a:2.1,s:.7},{a:4.4,s:.48},{a:.7,s:.32}].map(q=>({a:q.a,s:q.s,used:0}));
  it.floats=[{a:1.7,s:.74},{a:3.9,s:.5},{a:5.6,s:.34}].map((q,i)=>({a:q.a,s:q.s,da:(i%2?.09:-.07),hit:0}));
  it.palms=[];for(let i=0;i<14;i++){const a=i/14*TAU+.1;it.palms.push([(FUN[fi].Rr+5+(i%2)*4)*Math.cos(a),0,(FUN[fi].Rr+5+(i%2)*4)*Math.sin(a)]);}
  for(let i=0;i<6;i++){const a=i/6*TAU+.4;it.palms.push([POOL.x+(POOL.r+8)*Math.cos(a),0,POOL.z+(POOL.r+8)*Math.sin(a)]);}
  return it;}
function startFunnel(i){f=i;const fn=FUN[f];buildMeshes(fn);items=layout(f);th=.4;s=.93;nat=.93;v=fn.v0;lean=0;leanX=0;leanY=0;ft=0;phase='ride';spr=[];
  bounce=0;dropT=0;slideT=0;splashT=0;cam=V.add(at(th,s,.55),[-6,7,-4]);look=at(th,s,.55);flash=1;MW.setLabel('Tornado Funnel · '+fn.name);}
function start(){if(!init()){return false;}riderTex();t=0;coins=0;stars=0;coolT=0;doneSent=false;hintT=6;ptr=null;lean=0;leanX=0;leanY=0;keyLean=0;keyBank=0;startFunnel(0);
  MW.magicCool(false);MW.updHUD();cv.style.display='block';if(window.Sidekicks)Sidekicks.reset('funnel');
  if(img('chars/fairy/front'))tex.fairy=texFrom(img('chars/fairy/front'));if(img('chars/mermaid/front'))tex.maya=texFrom(img('chars/mermaid/front'));
  if(img('tube'))tex.tube=texFrom(img('tube'));return true;}
function hide(){if(cv&&cv.style.display!=='none')cv.style.display='none';}
const img=n=>MW.IMG[n]&&MW.IMG[n].width?MW.IMG[n]:null;

/* controls: drag to bank across the bowl; up climbs a little, down dives. Release eases back into the swirl. */
function down(e){if(phase!=='ride')return;ptr={id:e.pointerId,x:e.clientX,y:e.clientY};hintT=Math.min(hintT,.6);}
function move(e){if(!ptr||e.pointerId!==ptr.id)return;
  leanX=clamp((e.clientX-ptr.x)/(innerWidth*.22),-1,1);
  leanY=clamp((ptr.y-e.clientY)/(innerHeight*.22),-1,1);}
function up(e){if(ptr&&e.pointerId===ptr.id){ptr=null;}}
function key(c){if(c==='ArrowUp'||c==='KeyW')keyLean=1;else if(c==='ArrowDown'||c==='KeyS')keyLean=-1;
  else if(c==='ArrowLeft'||c==='KeyA')keyBank=-1;else if(c==='ArrowRight'||c==='KeyD')keyBank=1;}
function keyUp(c){if((c==='ArrowUp'||c==='KeyW')&&keyLean>0)keyLean=0;else if((c==='ArrowDown'||c==='KeyS')&&keyLean<0)keyLean=0;
  else if((c==='ArrowLeft'||c==='KeyA')&&keyBank<0)keyBank=0;else if((c==='ArrowRight'||c==='KeyD')&&keyBank>0)keyBank=0;}
function special(){if(phase!=='ride'||coolT>0)return;const fn=FUN[f];v=Math.min(v+.28*fn.v0,1.22*fn.v0);coolT=9;MW.magicCool(true);MW.sfx.whoosh();MW.sfx.bark();
  MW.say(MW.pupName()+' pushes you!',innerWidth/2,innerHeight*.3,'#fff3a8',32);for(let i=0;i<16;i++)sparkle(at(th,s,.6),[1,.95,.6],3);}
function sparkle(p,col,spd){spr.push({p:p.slice(),vel:[(Math.random()-.5)*spd,Math.random()*spd*.8+1,(Math.random()-.5)*spd],life:.9,max:.9,col});if(spr.length>160)spr.shift();}
function screenOf(p){if(!proj||!view)return null;const q=mulv(view,p),cl=mulv(proj,[q[0],q[1],q[2]]);
  const w=cl[3];if(w<=.01)return null;return {x:(cl[0]/w*.5+.5)*innerWidth,y:(1-(cl[1]/w*.5+.5))*innerHeight};}

function update(dt){if(!ok||!items)return;t+=dt;flash=Math.max(0,flash-dt*1.6);hintT=Math.max(0,hintT-dt);if(coolT>0){coolT-=dt;if(coolT<=0)MW.magicCool(false);}
  const fn=FUN[f];
  for(const q of spr){q.life-=dt;q.vel[1]-=6*dt;q.p=V.add(q.p,V.mul(q.vel,dt));}spr=spr.filter(q=>q.life>0);
  bounce=Math.max(0,bounce-dt*2.4);
  if(phase==='ride'){ft+=dt;
    if(!ptr){leanX+=(0-leanX)*(1-Math.exp(-dt*3.2));leanY+=(0-leanY)*(1-Math.exp(-dt*3.2));}
    const wantX=keyBank||leanX,wantY=keyLean||leanY;
    lean+=(wantY-lean)*(1-Math.exp(-dt*8));
    const bank=wantX;
    v=Math.max(fn.v0*.72,v-fn.v0*.018*dt);if(v<fn.v0)v+=(fn.v0-v)*(1-Math.exp(-dt*.6));
    nat=lerp(.93,.11,smooth(ft/fn.ride));
    const tgt=clamp(nat+.16*lean+.13*bank, .09, .97);
    s+=(tgt-s)*(1-Math.exp(-dt*4.2));s=clamp(s,.08,.975);
    const omega=v/Math.max(4.2,R(s));
    th+=omega*dt;wob=Math.max(0,wob-dt*2);
    if(Math.random()<dt*28*(v/fn.v0))sparkle(V.add(at(th,s,.25),V.mul([Math.sin(th),0,-Math.cos(th)],1.2)),[.85,.95,1],1.5);
    collide();tickFunnelKicks(dt);
    for(const q of items.floats){q.a+=q.da*dt;q.hit=Math.max(0,q.hit-dt);}
    for(const q of items.rings)q.used=Math.max(0,q.used-dt);
    if(s<.12&&nat<.16){phase='drop';dropT=0;ptr=null;MW.sfx.whoosh();MW.sfx.splash();MW.say('Down the drain!',innerWidth/2,innerHeight*.28,'#ffffff',34);}}
  else if(phase==='drop'){dropT+=dt;th+=5.2*dt;s=lerp(s,.04,1-Math.exp(-dt*3));
    if(dropT>1.35){phase='slide';slideT=0;MW.sfx.whoosh();MW.say('Tube slide!',innerWidth/2,innerHeight*.28,'#fff3a8',34);}}
  else if(phase==='slide'){slideT+=dt;const u=clamp(slideT/2.35,0,1);
    if(Math.random()<dt*26){const p=exitAt(u);sparkle(p,[.75,.92,1],2.2);}
    if(slideT>2.35){phase='splash';splashT=0;bounce=1;flash=.7;MW.sfx.splash();MW.sfx.fanfare();
      for(let i=0;i<48;i++)sparkle([POOL.x+(Math.random()-.5)*4,.6,POOL.z+(Math.random()-.5)*4],[.8,.95,1],6);
      MW.say('Splash!',innerWidth/2,innerHeight*.3,'#ffffff',40);}}
  else if(phase==='splash'){splashT+=dt;if(splashT>2.1&&!doneSent){doneSent=true;finish();}}
  camUpdate(dt);}
function collide(){const fn=FUN[f],Lsl=Math.hypot(fn.Rr-fn.Rh,fn.D),r=R(s);
  const near=(a,q,rad)=>{let d=((a-th)%TAU+TAU*1.5)%TAU-Math.PI;return Math.abs(d)*R(q)<rad&&Math.abs(q-s)*Lsl<rad;};
  for(const c of items.coins)if(!c.got&&near(c.a,c.s,1.15))takeFunnelCoin(c);
  for(const c of items.stars)if(!c.got&&near(c.a,c.s,1.25))takeFunnelStar(c);
  for(const q of items.rings)if(!q.used&&near(q.a,q.s,1.45)){q.used=5;v=Math.min(v+.2*fn.v0,1.18*fn.v0);MW.sfx.whoosh();const p=at(q.a,q.s,1.2);for(let i=0;i<14;i++)sparkle(p,[.7,.9,1],4);
    const sc=screenOf(p);MW.say('Zoom!',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-30,'#bfefff',30);}
  for(const q of items.floats)if(q.hit<=0&&near(q.a,q.s,1.3)){q.hit=1.5;q.da=-q.da;v=Math.max(fn.v0*.7,v-.1*fn.v0);wob=1;bounce=.45;MW.sfx.bump();const sc=screenOf(at(q.a,q.s,1));MW.say('Bonk!',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-20,'#ffb3d1',28);}}
function takeFunnelCoin(c){if(!c||c.got)return;c.got=true;c.claim=null;coins++;MW.save.wallet++;MW.updHUD();MW.sfx.coin();const p=at(c.a,c.s,.7);for(let i=0;i<5;i++)sparkle(p,[1,.85,.3],2.5);}
function takeFunnelStar(c){if(!c||c.got)return;c.got=true;c.claim=null;stars++;coins+=5;MW.save.wallet+=5;MW.updHUD();MW.sfx.candy();const p=at(c.a,c.s,.9);for(let i=0;i<18;i++)sparkle(p,[1,.95,.4],4);
  const sc=screenOf(p);MW.say('Star crystal! '+stars+' of 3',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-30,'#ffe066',30);}
function funnelKickHome(id){const p=riderPos(),et=[-Math.sin(th),0,Math.cos(th)],er=[Math.cos(th),0,Math.sin(th)];
  if(id==='bob')return {x:p[0]-et[0]*1.55,y:p[1]+1.45+Math.sin(t*4)*.1,z:p[2]-et[2]*1.55};
  if(id==='fairy')return {x:p[0]+et[0]*1.2+er[0]*.2,y:p[1]+2.15+Math.sin(t*2.5)*.12,z:p[2]+et[2]*1.2+er[2]*.2};
  return {x:p[0]+et[0]*1.65,y:p[1]+.35+Math.sin(t*3)*.05,z:p[2]+et[2]*1.65};}
function tickFunnelKicks(dt){if(!window.Sidekicks||phase!=='ride'||!items)return;const bag=[],rp=riderPos();
  for(const c of items.coins)if(!c.got){const p=at(c.a,c.s,.7);bag.push({x:p[0],y:p[1],z:p[2],kind:'coin',claim:c.claim,live:()=>!c.got,grab:()=>takeFunnelCoin(c),ref:c});}
  for(const c of items.stars)if(!c.got){const p=at(c.a,c.s,.9);bag.push({x:p[0],y:p[1],z:p[2],kind:'star',claim:c.claim,live:()=>!c.got,grab:()=>takeFunnelStar(c),ref:c});}
  Sidekicks.tick(dt,{t,dim:3,water:true,face:1,player:{x:rp[0],y:rp[1],z:rp[2]},home:id=>funnelKickHome(id),items:bag,reach:4.6,skip:1,grabR:.75,zip:10});
  for(const it of bag)if(it.ref)it.ref.claim=it.claim;}
function riderPos(){const hop=Math.sin(Math.min(1,bounce)*Math.PI)*.55+(wob?Math.sin(t*18)*.08*wob:0);
  if(phase==='drop'){const fn=FUN[f],k=clamp(dropT/1.35,0,1);return [fn.Rh*.35*Math.cos(th),lerp(Y(s),-fn.D-6.2,k*k)+hop,fn.Rh*.35*Math.sin(th)];}
  if(phase==='slide'){const u=clamp(slideT/2.35,0,1),p=exitAt(u);return [p[0],p[1]+.15+hop,p[2]];}
  if(phase==='splash'||phase==='end'){const k=Math.min(1,splashT*1.15),launch=V.lerp(exitAt(1),[POOL.x,0.9,POOL.z],smooth(k));
    const bob=Math.sin(Math.min(1,splashT)*Math.PI)*2.1*(1-k)+Math.sin(t*3)*.1;
    return [launch[0],launch[1]+bob,launch[2]];}
  return V.add(at(th,s,.55),[0,hop,0]);}
function camUpdate(dt){const p=riderPos();let ct,lk;
  if(phase==='drop'){ct=[p[0]+1.6,p[1]+3.6,p[2]+2.8];lk=[p[0],p[1]+.35,p[2]];camUp=[0,1,0];}
  else if(phase==='slide'){const u=clamp(slideT/2.35,0,1),tn=exitTan(u),c=exitAt(u);
    ct=V.add(c,V.add(V.mul(tn,-4.6),[0,.85,0]));lk=V.add(c,V.add(V.mul(tn,3.4),[0,.2,0]));camUp=[0,1,0];}
  else if(phase==='splash'||phase==='end'){ct=[POOL.x+7.5,5.8,POOL.z-10.5];lk=[POOL.x,1.35,POOL.z];camUp=[0,1,0];}
  else{camUp=[0,1,0];
    ct=[p[0]*.32,12.8+(1-s)*1.1,p[2]*.32];
    lk=V.add(p,[0,.35,0]);}
  const k=1-Math.exp(-dt*(phase==='ride'&&ft<1.2?2.6:phase==='drop'?14:phase==='slide'?8:5.5));
  cam=V.lerp(cam,ct,k);look=V.lerp(look,lk,k);
  const bt=V.add(p,V.add(V.mul([-Math.sin(th),0,Math.cos(th)],-1.7),[0,1.5+Math.sin(t*4)*.15,0]));bob=V.lerp(bob,bt,Math.min(1,dt*6));
  const kb=window.Sidekicks&&Sidekicks.get('bob');if(kb)bob=[kb.x,kb.y,kb.z];}
function finish(){const sv=MW.save,best=sv.funnelBest||0,nb=coins>best;if(nb)sv.funnelBest=coins;MW.persist();
  const result={kind:'funnel',coins,stars,starsTotal:3,best:Math.max(best,coins),newBest:nb&&best>0};
  if(MW.returnFromFunnel)MW.returnFromFunnel(result);else MW.done(result);}

/* ---------- drawing ---------- */
function tubePose(){return MW.charImg('tube_back')?'tube_back':(MW.charImg('tube_front')?'tube_front':'back');}
function render(){if(!ok||!items)return;sizeCanvas();if(cv.style.display==='none')cv.style.display='block';const W=cv.width,H=cv.height,fn=FUN[f];
  gl.viewport(0,0,W,H);gl.clearColor(SKY_LOW[0],SKY_LOW[1],SKY_LOW[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const asp=W/H,baseFov=1.08,fov=asp<1?Math.min(1.29,2*Math.atan(Math.tan(baseFov/2)/Math.max(asp,.35))):baseFov;
  proj=persp(fov,asp,.1,400);view=lookAt(cam,look,camUp);
  const now=performance.now();if(perf.last&&now-perf.last<250){perf.ms+=now-perf.last;perf.n++;if(perf.n>=60){if(perf.ms/perf.n>28&&slowFrames<3)slowFrames++;perf.n=0;perf.ms=0;}}perf.last=now;
  gl.disable(gl.DEPTH_TEST);gl.useProgram(K.p);gl.uniform3fv(K.u.uTop,SKY_TOP);gl.uniform3fv(K.u.uLow,SKY_LOW);bindQuad(K.a.aC,true);gl.drawArrays(gl.TRIANGLES,0,6);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.useProgram(S.p);
  gl.uniformMatrix4fv(S.u.uPr,false,proj);gl.uniformMatrix4fv(S.u.uVw,false,view);gl.uniform1f(S.u.uT,t);gl.uniform3fv(S.u.uCam,cam);gl.uniform3fv(S.u.uFog,SKY_LOW);
  gl.uniform1f(S.u.uTheme,fn.theme);gl.uniform3fv(S.u.uA,fn.A);gl.uniform3fv(S.u.uB,fn.B);
  const drawMesh=(k,mode,A,B)=>{const m=meshes[k];if(!m)return;gl.uniform1f(S.u.uMode,mode);if(A){gl.uniform3fv(S.u.uA,A);gl.uniform3fv(S.u.uB,B||A);}
    gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);
    gl.enableVertexAttribArray(S.a.aP);gl.vertexAttribPointer(S.a.aP,3,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(S.a.aN);gl.vertexAttribPointer(S.a.aN,3,gl.FLOAT,false,32,12);
    gl.enableVertexAttribArray(S.a.aU);gl.vertexAttribPointer(S.a.aU,2,gl.FLOAT,false,32,24);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);};
  drawMesh('pool',3);drawMesh('deck',1);drawMesh('funnel',0);drawMesh('tube',2);
  gl.uniform1f(S.u.uTheme,0);drawMesh('slide',0,[1,.42,.78],[.42,.84,1]);gl.uniform1f(S.u.uTheme,fn.theme);drawMesh('rim',1);drawMesh('splash',3);
  gl.uniform3fv(S.u.uA,fn.A);gl.uniform3fv(S.u.uB,fn.B);
  gl.disableVertexAttribArray(S.a.aN);gl.disableVertexAttribArray(S.a.aU);gl.disableVertexAttribArray(S.a.aP);
  const list=[];const add=(tx,p,h,o={})=>{if(tx)list.push({tx,p,h,a:o.a??1,tn:o.tn||[1,1,1],rot:o.rot||0,flip:o.flip||0,stand:o.stand||0,lit:o.lit});};
  for(const p of items.palms)add(tex.palm,V.add(p,[0,3.6,0]),7.5);
  if(phase==='ride'||phase==='drop'){
    for(const q of items.floats)add(tex.float,at(q.a,q.s,.9),1.9,{rot:q.hit>0?Math.sin(t*20)*.4:Math.sin(t*2+q.a)*.08});
    for(const q of items.rings)add(tex.ring,at(q.a,q.s,1.3),2.8,{a:q.used?.35:1,rot:t*.8});
    for(const c of items.coins)if(!c.got)add(tex.coin,at(c.a,c.s,.75),.95,{rot:Math.sin(t*3+c.a*5)*.25});
    for(const c of items.stars)if(!c.got)add(tex.star,at(c.a,c.s,1),1.9*(1+Math.sin(t*4)*.08));}
  for(const q of spr)add(tex.spark,q.p,.34*(q.life/q.max+.3),{a:Math.min(1,q.life/q.max*1.4),tn:q.col});
  if(phase!=='end'){if(window.Sidekicks)Sidekicks.add3d(add,{t,water:true,sparkTex:tex.spark,tubeTex:tex.tube,waterY:riderPos()[1],
      h:k=>k.id==='bob'?1.18:k.id==='fairy'?1.32:1.4,faceDir:[-Math.sin(th),Math.cos(th)],
      viewPose:(face,id)=>Sidekicks.viewArt(id,face,cam,funnelKickHome(id))});
    else add(tex.bob,bob,1.25,{flip:0,stand:1,lit:1});
    const rp=riderPos();ridePose=tubePose();
    const rtx=texFor(MW.charImg(ridePose)||MW.charImg('tube_back')||MW.charImg('tube_front')||MW.charImg('back'));
    add(rtx,V.add(rp,[0,.42,0]),phase==='drop'?2.5:phase==='slide'?2.15:2.7,{rot:-lean*.16+(keyBank||leanX)*.12+Math.sin(t*7)*.02,flip:0,stand:1,lit:1});}
  const fw=V.norm(V.sub(look,cam));for(const q of list)q.d=V.dot(V.sub(q.p,cam),fw);list.sort((a,b)=>b.d-a.d);
  gl.useProgram(P.p);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.uniformMatrix4fv(P.u.uPr,false,proj);gl.uniformMatrix4fv(P.u.uVw,false,view);
  bindQuad(P.a.aC,false);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(P.u.uTx,0);
  const sprBasis=stand=>{const sphR=[view[0],view[4],view[8]],sphU=[view[1],view[5],view[9]];if(!stand)return {r:sphR,u:sphU};
    const dir=V.norm(V.sub(look,cam));let fx=dir[0],fz=dir[2],fl=Math.hypot(fx,fz);if(fl<1e-4){fx=sphR[0];fz=sphR[2];fl=Math.hypot(fx,fz)||1;}fx/=fl;fz/=fl;
    const yawR=[fz,0,-fx],yawU=[0,1,0],pitch=Math.abs(dir[1]),b=pitch<.62?0:pitch>.92?1:(pitch-.62)/.3,mix=(a,c)=>[a[0]+(c[0]-a[0])*b,a[1]+(c[1]-a[1])*b,a[2]+(c[2]-a[2])*b];
    return {r:V.norm(mix(yawR,sphR)),u:V.norm(mix(yawU,sphU))};};
  const upB=sprBasis(true),flatB=sprBasis(false);
  for(const q of list){if(q.d<.2)continue;const b=q.stand?upB:flatB;gl.uniform3f(P.u.uR,b.r[0],b.r[1],b.r[2]);gl.uniform3f(P.u.uUp,b.u[0],b.u[1],b.u[2]);
    gl.bindTexture(gl.TEXTURE_2D,q.tx.t);gl.uniform3fv(P.u.uPos,q.p);gl.uniform2f(P.u.uSz,q.h*q.tx.asp,q.h);gl.uniform1f(P.u.uRot,q.rot);
    gl.uniform1f(P.u.uFlip,q.flip);gl.uniform1f(P.u.uAl,q.a);gl.uniform3fv(P.u.uTn,q.tn);gl.uniform1f(P.u.uLit,q.lit!=null?q.lit:(q.stand?1:0));gl.drawArrays(gl.TRIANGLES,0,6);}
  gl.depthMask(true);gl.disable(gl.BLEND);
  overlay();}
function bindQuad(loc,sky){gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  if(sky){/* full-screen: corners are -.5..+.5, stretch them */}}
function overlay(){const c=MW.ctx,W=innerWidth,H=innerHeight,fn=FUN[f];c.clearRect(0,0,W,H);
  const sp=phase==='drop'||phase==='slide'?1:clamp(v/fn.v0,0,1.1);if(sp>.55&&phase!=='splash'&&phase!=='end'){c.save();c.strokeStyle='rgba(255,255,255,'+((sp-.55)*.9).toFixed(2)+')';c.lineWidth=2;
    for(let i=0;i<18;i++){const a=i/18*TAU+t*.7,r0=Math.max(W,H)*.42,r1=r0+40+((t*900+i*97)%120);c.beginPath();c.moveTo(W/2+Math.cos(a)*r0,H/2+Math.sin(a)*r0);c.lineTo(W/2+Math.cos(a)*r1,H/2+Math.sin(a)*r1);c.stroke();}c.restore();}
  if(phase==='ride'&&ft<2.2){const a=Math.min(1,ft*3)*Math.min(1,(2.2-ft)*2);c.save();c.globalAlpha=a;c.textAlign='center';c.textBaseline='middle';const fs=Math.round(Math.min(W,H)*.075);
    c.font='800 '+fs+'px Fredoka, Nunito, sans-serif';c.lineWidth=fs*.16;c.strokeStyle='#3b2a5a';c.fillStyle='#ffffff';const txt=fn.name+' Funnel';c.strokeText(txt,W/2,H*.22);c.fillText(txt,W/2,H*.22);c.restore();}
  if(hintT>0&&phase==='ride'){c.save();c.globalAlpha=Math.min(1,hintT);const x=Math.min(70,W*.1),yc=H*.55,h=Math.min(H*.22,150);c.fillStyle='rgba(255,255,255,.8)';c.strokeStyle='#3b2a5a';c.lineWidth=3;
    c.beginPath();c.roundRect?c.roundRect(x-26,yc-h/2-10,52,h+20,26):c.rect(x-26,yc-h/2-10,52,h+20);c.fill();c.stroke();c.fillStyle='#3b2a5a';
    const yy=Math.sin(t*3)*h*.3;c.beginPath();c.arc(x,yc-yy,12,0,TAU);c.fill();c.beginPath();c.moveTo(x,yc-h/2+2);c.lineTo(x-10,yc-h/2+16);c.lineTo(x+10,yc-h/2+16);c.fill();
    c.beginPath();c.moveTo(x,yc+h/2-2);c.lineTo(x-10,yc+h/2-16);c.lineTo(x+10,yc+h/2-16);c.fill();c.restore();}
  if(flash>0){c.fillStyle='rgba(255,255,255,'+(flash*.9).toFixed(2)+')';c.fillRect(0,0,W,H);}
  if(phase==='splash'){c.textAlign='center';c.textBaseline='middle';const fs=Math.round(Math.min(W,H)*.09);
    c.font='800 '+fs+'px Fredoka, Nunito, sans-serif';c.lineWidth=fs*.16;c.strokeStyle='#3b2a5a';c.fillStyle='#fff';c.strokeText('Splashdown!',W/2,H*.22);c.fillText('Splashdown!',W/2,H*.22);}
  MW.drawParts();}

window.Funnel={start,update,render,down,move,up,key,keyUp,special,hide,FUN,
  _state(){return {phase,f,th:+th.toFixed(2),s:+s.toFixed(3),nat:+nat.toFixed(3),v:+v.toFixed(2),lean:+lean.toFixed(2),leanX:+leanX.toFixed(2),coins,stars,pose:ridePose,ok};},
  _lean(x){keyLean=x;},_bank(x){keyBank=x;},_drain(){s=.1;nat=.1;ft=FUN[f].ride;},_speed(k){v=FUN[f].v0*k;}};
})();
