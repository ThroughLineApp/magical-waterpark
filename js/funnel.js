/* Tornado Funnel — a real 3D ride (hand-written WebGL, no libraries).
   Ellie shoots into a giant spinning funnel on her tube. Drag up to climb the wall, drag down to dive toward
   the middle. The faster she goes the higher she rides; she slows down over time and spirals into the drain,
   whooshes down the tube and pops out in the next, bigger funnel. Three funnels, then a splashdown.
   Grab coins and star crystals on the wall, shoot through rainbow rings for speed, bonk floaties (slows you).
   Bob's button gives a speed push. Talks to the park only through window.MW. */
(function(){
'use strict';
const MW=window.MW,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const FUN=[
 {name:'Twister',Rr:18,Rh:2.2,D:10,theme:0,A:[1,.55,.78],B:[.62,.86,1],v0:13},
 {name:'Whirlpool',Rr:23,Rh:2.4,D:13,theme:1,A:[.2,.78,.88],B:[.64,.48,1],v0:16},
 {name:'Mega Funnel',Rr:29,Rh:2.6,D:16,theme:2,A:[1,1,1],B:[1,1,1],v0:20}];
const SKY_TOP=[.33,.6,.98],SKY_LOW=[.86,.94,1];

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
function buildMeshes(fn){for(const k in meshes){gl.deleteBuffer(meshes[k].vb);gl.deleteBuffer(meshes[k].ib);}meshes={};const {Rr,Rh,D}=fn;
  meshes.funnel=grid(96,48,(u,s)=>{const th=u*TAU,r=Rh+(Rr-Rh)*s,y=-D*Math.pow(1-s,1.8),dr=Rr-Rh,dy=1.8*D*Math.pow(1-s,.8),n=V.norm([-dy*Math.cos(th),dr,-dy*Math.sin(th)]);
    return [r*Math.cos(th),y,r*Math.sin(th),...n,u,s];});
  meshes.deck=grid(96,1,(u,j)=>{const th=u*TAU,r=Rr+j*16;return [r*Math.cos(th),0,r*Math.sin(th),0,1,0,u,j];});
  meshes.pool=grid(64,1,(u,j)=>{const th=u*TAU,r=Rr+16+j*170;return [r*Math.cos(th),-.4,r*Math.sin(th),0,1,0,u,j];});
  meshes.tube=grid(40,20,(u,j)=>{const th=u*TAU;return [Rh*Math.cos(th),-D-j*44,Rh*Math.sin(th),-Math.cos(th),0,-Math.sin(th),u,j*20];});}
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
function riderTex(){tex.rider=texFor(MW.charImg('tube_back')||MW.charImg('back')||MW.charImg('front'));}
function init(){if(ok!==null)return ok;try{cv=document.createElement('canvas');cv.id='glcv';cv.setAttribute('aria-hidden','true');
    cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:none;touch-action:none';const g=document.getElementById('game');g.parentNode.insertBefore(cv,g);
    gl=cv.getContext('webgl',{antialias:true,alpha:false,premultipliedAlpha:false})||cv.getContext('experimental-webgl');if(!gl)return ok=false;
    S=prog(VS_SURF,FS_SURF);K=prog(VS_SKY,FS_SKY);P=prog(VS_SPR,FS_SPR);
    quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),gl.STATIC_DRAW);
    makeTextures();
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;});
    cv.addEventListener('webglcontextrestored',()=>{ok=null;cv.remove();cv=null;meshes={};tex={};riderCache.clear();if(init()&&L)buildMeshes(FUN[f]);});
    return ok=true;}catch(e){console.error('Funnel 3D could not start',e);return ok=false;}}
function sizeCanvas(){const W=innerWidth,H=innerHeight,want=Math.min(devicePixelRatio||1,1.5)*(slowFrames>2?.75:1);
  if(W!==cssW||H!==cssH||want!==dpr){cssW=W;cssH=H;dpr=want;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}}

/* ---------- the ride ---------- */
let f=0,phase='idle',t=0,ft=0,dropT=0,endT=0,th=0,s=.96,v=13,L=0,leanIn=0,keyLean=0,ptr=null,coins=0,stars=0,coolT=0,flash=0,doneSent=false,
  items=null,spr=[],cam=[0,30,0],look=[0,-10,0],camUp=[0,1,0],hintT=0,wob=0,bob=[0,0,0],perf={n:0,ms:0,last:0};
const R=(q,fn=FUN[f])=>fn.Rh+(fn.Rr-fn.Rh)*q,Y=(q,fn=FUN[f])=>-fn.D*Math.pow(1-q,1.8);
function nrm(a,q,fn=FUN[f]){const dr=fn.Rr-fn.Rh,dy=1.8*fn.D*Math.pow(1-q,.8);return V.norm([-dy*Math.cos(a),dr,-dy*Math.sin(a)]);}
function at(a,q,lift){const r=R(q),p=[r*Math.cos(a),Y(q),r*Math.sin(a)];return lift?V.add(p,V.mul(nrm(a,q),lift)):p;}
function layout(fi){const rnd=rng(77+fi*101),it={coins:[],stars:[],rings:[],floats:[]},n=6+fi;
  for(let k=0;k<n;k++){const sq=.9-k*(.72/n),a0=k*1.15+rnd()*.4,cnt=6;for(let i=0;i<cnt;i++)it.coins.push({a:a0+i*.14*(18/FUN[fi].Rr),s:sq,got:false});}
  for(let i=0;i<12;i++)it.coins.push({a:3.6+i*.12,s:.55+.22*Math.sin(i*.9),got:false});
  it.stars=[{a:2.4,s:.9},{a:4.7,s:.56},{a:1.1,s:.2}].map(q=>({a:q.a+fi*.6,s:q.s,got:false}));
  it.rings=[{a:3.4,s:.64},{a:.55,s:.46},{a:5.3,s:.34},{a:1.9,s:.75}].slice(0,3+(fi>0?1:0)).map(q=>({a:q.a+fi*.3,s:q.s,used:0}));
  it.floats=[{a:1.8,s:.72},{a:4.1,s:.5},{a:5.9,s:.4},{a:.9,s:.3}].slice(0,3+fi).map((q,i)=>({a:q.a,s:q.s,da:(i%2?.09:-.07),hit:0}));
  it.palms=[];for(let i=0;i<14;i++){const a=i/14*TAU+.1;it.palms.push([(FUN[fi].Rr+5+(i%2)*4)*Math.cos(a),0,(FUN[fi].Rr+5+(i%2)*4)*Math.sin(a)]);}
  return it;}
function startFunnel(i){f=i;const fn=FUN[f];buildMeshes(fn);items=layout(f);th=0;s=.96;v=fn.v0;L=0;ft=0;phase='ride';spr=[];
  cam=[0,fn.Rr*1.3,.01];look=at(0,.6);flash=1;MW.setLabel('Tornado Funnel · '+fn.name+' ('+(f+1)+' of 3)');}
function start(){if(!init()){return false;}riderTex();t=0;coins=0;stars=0;coolT=0;doneSent=false;hintT=6;ptr=null;leanIn=0;keyLean=0;startFunnel(0);
  MW.magicCool(false);MW.updHUD();cv.style.display='block';if(window.Sidekicks)Sidekicks.reset('funnel');
  if(img('chars/fairy/front'))tex.fairy=texFrom(img('chars/fairy/front'));if(img('chars/mermaid/front'))tex.maya=texFrom(img('chars/mermaid/front'));
  if(img('tube'))tex.tube=texFrom(img('tube'));return true;}
function hide(){if(cv&&cv.style.display!=='none')cv.style.display='none';}

/* controls: drag up to climb the wall, down to dive; keys too */
function down(e){if(phase!=='ride')return;ptr={id:e.pointerId,y:e.clientY};hintT=Math.min(hintT,.6);}
function move(e){if(!ptr||e.pointerId!==ptr.id)return;leanIn=clamp((ptr.y-e.clientY)/(innerHeight*.2),-1,1);}
function up(e){if(ptr&&e.pointerId===ptr.id){ptr=null;leanIn=0;}}
function key(c){if(c==='ArrowUp'||c==='KeyW')keyLean=1;else if(c==='ArrowDown'||c==='KeyS')keyLean=-1;}
function keyUp(c){if((c==='ArrowUp'||c==='KeyW')&&keyLean>0)keyLean=0;else if((c==='ArrowDown'||c==='KeyS')&&keyLean<0)keyLean=0;}
function special(){if(phase!=='ride'||coolT>0)return;const fn=FUN[f];v=Math.min(v+.3*fn.v0,1.25*fn.v0);coolT=9;MW.magicCool(true);MW.sfx.whoosh();MW.sfx.bark();
  MW.say(MW.pupName()+' pushes you!',innerWidth/2,innerHeight*.3,'#fff3a8',32);for(let i=0;i<16;i++)sparkle(at(th,s,.6),[1,.95,.6],3);}
function sparkle(p,col,spd){spr.push({p:p.slice(),vel:[(Math.random()-.5)*spd,Math.random()*spd*.8+1,(Math.random()-.5)*spd],life:.9,max:.9,col});if(spr.length>160)spr.shift();}
function screenOf(p){if(!proj||!view)return null;const q=mulv(view,p),cl=mulv(proj,[q[0],q[1],q[2]]);
  const w=cl[3];if(w<=.01)return null;return {x:(cl[0]/w*.5+.5)*innerWidth,y:(1-(cl[1]/w*.5+.5))*innerHeight};}

function update(dt){if(!ok||!items)return;t+=dt;flash=Math.max(0,flash-dt*1.6);hintT=Math.max(0,hintT-dt);if(coolT>0){coolT-=dt;if(coolT<=0)MW.magicCool(false);}
  const fn=FUN[f];
  for(const q of spr){q.life-=dt;q.vel[1]-=6*dt;q.p=V.add(q.p,V.mul(q.vel,dt));}spr=spr.filter(q=>q.life>0);
  if(phase==='ride'){ft+=dt;const want=keyLean||leanIn;L+=(want-L)*(1-Math.exp(-dt*9));
    const v0=fn.v0,vlo=.18*v0,vhi=.95*v0;let fr=v0*.026*(ft>55?2.6:1);if(L>0)fr+=v0*.012*L;else fr-=v0*.006*(-L);
    v=Math.max(0,v-fr*dt);const seq=clamp((v-vlo)/(vhi-vlo),0,1),tgt=clamp(seq+.32*L,0,1);s+=(tgt-s)*(1-Math.exp(-dt*3.4));s=clamp(s,.02,.985);
    th+=v/R(s)*dt;wob=Math.max(0,wob-dt*2);
    // spray behind her when she's fast
    if(Math.random()<dt*30*(v/v0))sparkle(V.add(at(th,s,.25),V.mul([Math.sin(th),0,-Math.cos(th)],1.2)),[.85,.95,1],1.5);
    collide();tickFunnelKicks(dt);
    for(const q of items.floats){q.a+=q.da*dt;q.hit=Math.max(0,q.hit-dt);}
    for(const q of items.rings)q.used=Math.max(0,q.used-dt);
    if(s<.06&&seq<.12){phase='drop';dropT=0;MW.sfx.whoosh();MW.sfx.splash();MW.say('Down the drain!',innerWidth/2,innerHeight*.28,'#ffffff',34);}}
  else if(phase==='drop'){dropT+=dt;th+=7*dt;if(dropT>2.1){if(f<FUN.length-1){startFunnel(f+1);MW.sfx.candy();}else{phase='end';endT=0;flash=1;MW.sfx.splash();MW.sfx.fanfare();}}}
  else if(phase==='end'){endT+=dt;if(endT>1.5&&!doneSent){doneSent=true;finish();}}
  camUpdate(dt);}
function collide(){const fn=FUN[f],Lsl=Math.hypot(fn.Rr-fn.Rh,fn.D),r=R(s);
  const near=(a,q,rad)=>{let d=((a-th)%TAU+TAU*1.5)%TAU-Math.PI;return Math.abs(d)*R(q)<rad&&Math.abs(q-s)*Lsl<rad;};
  for(const c of items.coins)if(!c.got&&near(c.a,c.s,1.05))takeFunnelCoin(c);
  for(const c of items.stars)if(!c.got&&near(c.a,c.s,1.2))takeFunnelStar(c);
  for(const q of items.rings)if(!q.used&&near(q.a,q.s,1.4)){q.used=5;v=Math.min(v+.22*fn.v0,1.05*fn.v0);MW.sfx.whoosh();const p=at(q.a,q.s,1.2);for(let i=0;i<14;i++)sparkle(p,[.7,.9,1],4);
    const sc=screenOf(p);MW.say('Zoom!',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-30,'#bfefff',30);}
  for(const q of items.floats)if(q.hit<=0&&near(q.a,q.s,1.3)){q.hit=1.5;q.da=-q.da;v=Math.max(0,v-.12*fn.v0);wob=1;MW.sfx.bump();const sc=screenOf(at(q.a,q.s,1));MW.say('Bonk!',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-20,'#ffb3d1',28);}}
function takeFunnelCoin(c){if(!c||c.got)return;c.got=true;c.claim=null;coins++;MW.save.wallet++;MW.updHUD();MW.sfx.coin();const p=at(c.a,c.s,.7);for(let i=0;i<5;i++)sparkle(p,[1,.85,.3],2.5);}
function takeFunnelStar(c){if(!c||c.got)return;c.got=true;c.claim=null;stars++;coins+=5;MW.save.wallet+=5;MW.updHUD();MW.sfx.candy();const p=at(c.a,c.s,.9);for(let i=0;i<18;i++)sparkle(p,[1,.95,.4],4);
  const sc=screenOf(p);MW.say('Star crystal! '+stars+' of 9',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-30,'#ffe066',30);}
function funnelKickHome(id){const p=riderPos(),et=[-Math.sin(th),0,Math.cos(th)],er=[Math.cos(th),0,Math.sin(th)];
  if(id==='bob')return {x:p[0]-et[0]*1.55,y:p[1]+1.45+Math.sin(t*4)*.1,z:p[2]-et[2]*1.55};
  if(id==='fairy')return {x:p[0]+et[0]*1.2+er[0]*.2,y:p[1]+2.15+Math.sin(t*2.5)*.12,z:p[2]+et[2]*1.2+er[2]*.2};
  return {x:p[0]+et[0]*1.65,y:p[1]+.35+Math.sin(t*3)*.05,z:p[2]+et[2]*1.65};}
function tickFunnelKicks(dt){if(!window.Sidekicks||phase!=='ride'||!items)return;const bag=[],rp=riderPos();
  for(const c of items.coins)if(!c.got){const p=at(c.a,c.s,.7);bag.push({x:p[0],y:p[1],z:p[2],kind:'coin',claim:c.claim,live:()=>!c.got,grab:()=>takeFunnelCoin(c),ref:c});}
  for(const c of items.stars)if(!c.got){const p=at(c.a,c.s,.9);bag.push({x:p[0],y:p[1],z:p[2],kind:'star',claim:c.claim,live:()=>!c.got,grab:()=>takeFunnelStar(c),ref:c});}
  Sidekicks.tick(dt,{t,dim:3,water:true,face:1,player:{x:rp[0],y:rp[1],z:rp[2]},home:id=>funnelKickHome(id),items:bag,reach:4.6,skip:1,grabR:.75,zip:10});
  for(const it of bag)if(it.ref)it.ref.claim=it.claim;}
function riderPos(){if(phase==='drop'){const fn=FUN[f];return [fn.Rh*.4*Math.cos(th),-fn.D-dropT*dropT*9,fn.Rh*.4*Math.sin(th)];}return at(th,s,.55);}
function camUpdate(dt){const fn=FUN[f],p=riderPos();let ct,lk;
  if(phase==='drop'){ct=[.01,p[1]+7,0];lk=[0,p[1]-8,0];camUp=[Math.cos(th*.5),0,Math.sin(th*.5)];}
  else{const er=[Math.cos(th),0,Math.sin(th)],et=[-Math.sin(th),0,Math.cos(th)],r=R(s),kin=Math.min(6.5,r*.85),kup=4.2+(1-s)*7.5,kb=4.5*(.55+.45*s);
    camUp=[0,1,0];ct=V.add(V.add(V.sub(p,V.mul(er,kin)),[0,kup,0]),V.mul(et,-kb));const ah=Math.min(1,innerWidth/innerHeight);lk=V.add(V.add(V.add(p,V.mul(et,3*(.5+.5*s)*ah)),V.mul(er,-3.2*s)),[0,.2-1.6*s,0]);if(ah<1)lk=V.lerp(lk,p,(1-ah)*.9);}
  const k=1-Math.exp(-dt*(phase==='ride'&&ft<1.6?2.4:phase==='drop'?9:6));cam=V.lerp(cam,ct,k);look=V.lerp(look,lk,k);
  const bt=V.add(p,V.add(V.mul([-Math.sin(th),0,Math.cos(th)],-1.7),[0,1.5+Math.sin(t*4)*.15,0]));bob=V.lerp(bob,bt,Math.min(1,dt*6));
  const kb=window.Sidekicks&&Sidekicks.get('bob');if(kb)bob=[kb.x,kb.y,kb.z];}
function finish(){const sv=MW.save,best=sv.funnelBest||0,nb=coins>best;if(nb)sv.funnelBest=coins;MW.persist();
  MW.done({kind:'funnel',coins,stars,starsTotal:9,best:Math.max(best,coins),newBest:nb&&best>0});}

/* ---------- drawing ---------- */
function render(){if(!ok||!items)return;sizeCanvas();if(cv.style.display==='none')cv.style.display='block';const W=cv.width,H=cv.height,fn=FUN[f];
  gl.viewport(0,0,W,H);gl.clearColor(SKY_LOW[0],SKY_LOW[1],SKY_LOW[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const asp=W/H,baseFov=1.08,fov=asp<1?Math.min(1.29,2*Math.atan(Math.tan(baseFov/2)/Math.max(asp,.35))):baseFov;
  proj=persp(fov,asp,.1,400);view=lookAt(cam,look,camUp);
  const now=performance.now();if(perf.last&&now-perf.last<250){perf.ms+=now-perf.last;perf.n++;if(perf.n>=60){if(perf.ms/perf.n>28&&slowFrames<3)slowFrames++;perf.n=0;perf.ms=0;}}perf.last=now;
  // sky
  gl.disable(gl.DEPTH_TEST);gl.useProgram(K.p);gl.uniform3fv(K.u.uTop,SKY_TOP);gl.uniform3fv(K.u.uLow,SKY_LOW);bindQuad(K.a.aC,true);gl.drawArrays(gl.TRIANGLES,0,6);
  // the funnel, deck, pool and drain tube
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.useProgram(S.p);
  gl.uniformMatrix4fv(S.u.uPr,false,proj);gl.uniformMatrix4fv(S.u.uVw,false,view);gl.uniform1f(S.u.uT,t);gl.uniform3fv(S.u.uCam,cam);gl.uniform3fv(S.u.uFog,SKY_LOW);
  gl.uniform1f(S.u.uTheme,fn.theme);gl.uniform3fv(S.u.uA,fn.A);gl.uniform3fv(S.u.uB,fn.B);
  for(const [k,mode] of [['pool',3],['deck',1],['funnel',0],['tube',2]]){const m=meshes[k];gl.uniform1f(S.u.uMode,mode);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);
    gl.enableVertexAttribArray(S.a.aP);gl.vertexAttribPointer(S.a.aP,3,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(S.a.aN);gl.vertexAttribPointer(S.a.aN,3,gl.FLOAT,false,32,12);
    gl.enableVertexAttribArray(S.a.aU);gl.vertexAttribPointer(S.a.aU,2,gl.FLOAT,false,32,24);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);}
  gl.disableVertexAttribArray(S.a.aN);gl.disableVertexAttribArray(S.a.aU);gl.disableVertexAttribArray(S.a.aP);
  // sprites, far to near
  const list=[];const add=(tx,p,h,o={})=>{if(tx)list.push({tx,p,h,a:o.a??1,tn:o.tn||[1,1,1],rot:o.rot||0,flip:o.flip||0,stand:o.stand||0,lit:o.lit});};
  for(const p of items.palms)add(tex.palm,V.add(p,[0,3.6,0]),7.5);
  for(const q of items.floats)add(tex.float,at(q.a,q.s,.9),1.9,{rot:q.hit>0?Math.sin(t*20)*.4:Math.sin(t*2+q.a)*.08});
  for(const q of items.rings)add(tex.ring,at(q.a,q.s,1.3),2.8,{a:q.used?.35:1,rot:t*.8});
  for(const c of items.coins)if(!c.got)add(tex.coin,at(c.a,c.s,.75),.95,{rot:Math.sin(t*3+c.a*5)*.25});
  for(const c of items.stars)if(!c.got)add(tex.star,at(c.a,c.s,1),1.9*(1+Math.sin(t*4)*.08));
  for(const q of spr)add(tex.spark,q.p,.34*(q.life/q.max+.3),{a:Math.min(1,q.life/q.max*1.4),tn:q.col});
  if(phase!=='end'){if(window.Sidekicks)Sidekicks.add3d(add,{t,water:true,sparkTex:tex.spark,tubeTex:tex.tube,waterY:riderPos()[1],
      h:k=>k.id==='bob'?1.18:k.id==='fairy'?1.32:1.4,faceDir:[-Math.sin(th),Math.cos(th)],
      viewPose:(face,id)=>Sidekicks.viewArt(id,face,cam,funnelKickHome(id))});
    else add(tex.bob,bob,1.25,{flip:0,stand:1,lit:1});
    const rp=riderPos(),face=[-Math.sin(th),Math.cos(th)],vp=MW.viewPose?MW.viewPose(face,cam,rp,true):{pose:'tube_back',flip:0};
    const rtx=texFor(MW.charImg(vp.pose)||MW.charImg('tube_back')||MW.charImg('back')||MW.charImg('front'));
    add(rtx,V.add(rp,[0,.35,0]),2.3,{rot:-L*.22+Math.sin(t*9)*.03+(wob?Math.sin(t*30)*.15*wob:0),flip:vp.flip,stand:1,lit:1});}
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
  // speed lines at the edges when she's flying
  const sp=phase==='drop'?1:clamp(v/fn.v0,0,1.1);if(sp>.55&&phase!=='end'){c.save();c.strokeStyle='rgba(255,255,255,'+((sp-.55)*.9).toFixed(2)+')';c.lineWidth=2;
    for(let i=0;i<18;i++){const a=i/18*TAU+t*.7,r0=Math.max(W,H)*.42,r1=r0+40+((t*900+i*97)%120);c.beginPath();c.moveTo(W/2+Math.cos(a)*r0,H/2+Math.sin(a)*r0);c.lineTo(W/2+Math.cos(a)*r1,H/2+Math.sin(a)*r1);c.stroke();}c.restore();}
  if(phase==='ride'&&ft<2.2){const a=Math.min(1,ft*3)*Math.min(1,(2.2-ft)*2);c.save();c.globalAlpha=a;c.textAlign='center';c.textBaseline='middle';const fs=Math.round(Math.min(W,H)*.075);
    c.font='800 '+fs+'px Fredoka, Nunito, sans-serif';c.lineWidth=fs*.16;c.strokeStyle='#3b2a5a';c.fillStyle='#ffffff';const txt='Funnel '+(f+1)+': '+fn.name;c.strokeText(txt,W/2,H*.22);c.fillText(txt,W/2,H*.22);c.restore();}
  if(hintT>0&&phase==='ride'&&f===0){c.save();c.globalAlpha=Math.min(1,hintT);const x=Math.min(70,W*.1),yc=H*.55,h=Math.min(H*.22,150);c.fillStyle='rgba(255,255,255,.8)';c.strokeStyle='#3b2a5a';c.lineWidth=3;
    c.beginPath();c.roundRect?c.roundRect(x-26,yc-h/2-10,52,h+20,26):c.rect(x-26,yc-h/2-10,52,h+20);c.fill();c.stroke();c.fillStyle='#3b2a5a';
    const yy=Math.sin(t*3)*h*.3;c.beginPath();c.arc(x,yc-yy,12,0,TAU);c.fill();c.beginPath();c.moveTo(x,yc-h/2+2);c.lineTo(x-10,yc-h/2+16);c.lineTo(x+10,yc-h/2+16);c.fill();
    c.beginPath();c.moveTo(x,yc+h/2-2);c.lineTo(x-10,yc+h/2-16);c.lineTo(x+10,yc+h/2-16);c.fill();c.restore();}
  if(flash>0){c.fillStyle='rgba(255,255,255,'+(flash*.9).toFixed(2)+')';c.fillRect(0,0,W,H);}
  if(phase==='end'){c.fillStyle='rgba(120,210,255,'+Math.min(.6,endT*.6).toFixed(2)+')';c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';const fs=Math.round(Math.min(W,H)*.1);
    c.font='800 '+fs+'px Fredoka, Nunito, sans-serif';c.lineWidth=fs*.16;c.strokeStyle='#3b2a5a';c.fillStyle='#fff';c.strokeText('Splashdown!',W/2,H*.4);c.fillText('Splashdown!',W/2,H*.4);}
  MW.drawParts();}

window.Funnel={start,update,render,down,move,up,key,keyUp,special,hide,FUN,
  _state(){return {phase,f,th:+th.toFixed(2),s:+s.toFixed(3),v:+v.toFixed(2),L:+L.toFixed(2),coins,stars,ok};},
  _lean(x){keyLean=x;},_drain(){s=.03;v=0;},_speed(k){v=FUN[f].v0*k;}};
})();
