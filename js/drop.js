/* Super Slide — the drop slide, in 3D.
   Ellie stands in a capsule at the top of the tower. 3, 2, 1... the floor drops out! She free-falls down the shaft,
   whips into a twisting tube (turns swing her up the walls), grabs gems and star crystals by steering around the
   tube, and shoots out into the splash pool. Every ride is a little faster ("Speed level"). Bob's button pulls gems in.
   Uses GL3D for drawing; talks to the park only through window.MW. */
(function(){
'use strict';
const MW=window.MW,G=window.GL3D,V=G.V,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const RT=2.1,RR=1.45; // tube radius, rider distance from the middle
const CTRL=[[0,66,0],[0,64,0],[0,50,0],[0,36,.6],[0,26,8],[0,19,19],[5,13.5,31],[15,10.5,38],[24,8.5,33],[23,7,22],[13,5.8,18],[5,4.8,27],[7,3.8,42],
  [16,3,52],[11,2.3,63],[1,1.7,71],[-8,1.3,81],[-6,1,92],[0,.8,100],[0,.75,104]];
let S=[],len=0,built=false,M={},T={};
function buildPath(){const pts=[],n=CTRL.length;const cr=(a,b,c,d,t)=>{const t2=t*t,t3=t2*t;return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);};
  for(let i=0;i<n-1;i++){const p0=CTRL[Math.max(0,i-1)],p1=CTRL[i],p2=CTRL[i+1],p3=CTRL[Math.min(n-1,i+2)];for(let k=0;k<30;k++){const t=k/30;pts.push([0,1,2].map(a=>cr(p0[a],p1[a],p2[a],p3[a],t)));}}
  pts.push(CTRL[n-1]);
  // resample every half unit
  const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+V.len(V.sub(pts[i],pts[i-1])));len=cum[cum.length-1];S=[];let j=0;
  for(let s=0;s<=len;s+=.5){while(j<cum.length-2&&cum[j+1]<s)j++;const f=(s-cum[j])/((cum[j+1]-cum[j])||1);S.push({c:V.lerp(pts[j],pts[j+1],f)});}
  // directions and a frame that turns smoothly (parallel transport)
  for(let i=0;i<S.length;i++){const a=S[Math.max(0,i-1)].c,b=S[Math.min(S.length-1,i+1)].c;S[i].t=V.norm(V.sub(b,a));}
  let r=[1,0,0];for(let i=0;i<S.length;i++){const t=S[i].t;r=V.norm(V.sub(r,V.mul(t,V.dot(r,t))));S[i].r=r;S[i].u=V.cross(t,r);}
  for(let i=0;i<S.length;i++){const a=S[Math.max(0,i-1)].t,b=S[Math.min(S.length-1,i+1)].t;S[i].k=V.mul(V.sub(b,a),1/((Math.min(S.length-1,i+1)-Math.max(0,i-1))*.5||1));}}
function sample(s){const f=clamp(s,0,len)/.5,i=Math.min(S.length-2,Math.floor(f)),k=f-i,a=S[i],b=S[i+1];
  return {c:V.lerp(a.c,b.c,k),t:V.norm(V.lerp(a.t,b.t,k)),r:V.norm(V.lerp(a.r,b.r,k)),u:V.norm(V.lerp(a.u,b.u,k)),k:V.lerp(a.k,b.k,k)};}
function onWall(s,phi,rr){const q=sample(s);return V.add(q.c,V.add(V.mul(q.r,Math.sin(phi)*(rr??RR)),V.mul(q.u,-Math.cos(phi)*(rr??RR))));}
const FALL_END=30;
function build(){if(built)return;buildPath();const ex=S[S.length-1].c;
  M.tube=G.mesh(...Object.values(G.tube(S.filter((_,i)=>i%2===0).map(q=>q.c).concat([S[S.length-1].c]),RT,22,true)));
  M.outer=G.mesh(...Object.values(G.tube(S.filter((q,i)=>i%2===0&&q.c[1]<CTRL[0][1]-3.6).map(q=>q.c).concat([S[S.length-1].c]),RT+.25,16,false)));
  const top=CTRL[0];
  M.tower=G.mesh(...Object.values(G.merge([G.cyl([0,0,0],3,top[1]-3,20,2.6)])));
  M.deck=G.mesh(...Object.values(G.merge([G.disc([0,top[1]-3,0],6,28),G.cyl([0,top[1]-3.4,0],6,.4,28)])));
  // capsule: the back half of a cylinder so we can see her inside, a roof, and the trapdoor floor
  const half=G.grid(18,1,(u,j)=>{const a=Math.PI*.05+u*Math.PI*.9+Math.PI;return [Math.cos(a)*1.7,top[1]-3+j*3.6,Math.sin(a)*1.7,-Math.cos(a),0,-Math.sin(a),u,j];});
  M.cap=G.mesh(...Object.values(G.merge([half,G.disc([0,top[1]+.6,0],1.9,24)])));M.floor=G.mesh(...Object.values(G.disc([0,top[1]-2.95,0],1.65,24)));
  M.ground=G.mesh(...Object.values(G.grid(1,1,(u,v)=>[(u-.5)*700,.02,(v-.5)*700+50,0,1,0,u,v])));
  M.pool=G.mesh(...Object.values(G.disc([ex[0],.12,ex[2]+9],13,40)));M.poolRim=G.mesh(...Object.values(G.cyl([ex[0],-.3,ex[2]+9],13.6,.7,40)));
  const I=n=>MW.IMG[n]&&MW.IMG[n].width?MW.IMG[n]:null;T.palm=G.palmTex();T.spark=G.sparkTex();if(I('pup_fly'))T.bob=G.texFrom(I('pup_fly'));
  T.gem=G.canvasTex(96,96,(x)=>{x.fillStyle='#9fd8ff';x.strokeStyle='#3b2a5a';x.lineWidth=5;x.beginPath();x.moveTo(48,8);x.lineTo(84,38);x.lineTo(48,90);x.lineTo(12,38);x.closePath();x.fill();x.stroke();
    x.fillStyle='#d9f2ff';x.beginPath();x.moveTo(48,8);x.lineTo(64,38);x.lineTo(32,38);x.closePath();x.fill();x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.moveTo(30,30);x.lineTo(42,18);x.lineTo(44,30);x.closePath();x.fill();});
  T.star=G.canvasTex(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,240,140,.75)');g.addColorStop(1,'rgba(255,240,140,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
    x.fillStyle='#ffe066';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?20:44;x.lineTo(64+Math.cos(a)*r,66+Math.sin(a)*r);}x.closePath();x.fill();x.stroke();});
  palms=[];for(let i=0;i<18;i++){const a=i/18*TAU,r=17+(i%3)*4;palms.push([ex[0]+Math.cos(a)*r,3.6,ex[2]+9+Math.sin(a)*r]);}for(let i=0;i<10;i++){const a=i/10*TAU;palms.push([Math.cos(a)*10,3.6,Math.sin(a)*10]);}
  built=true;}
let palms=[];

/* ---------- state ---------- */
let phase='idle',t=0,pt=0,s=0,v=0,phi=0,steer=0,ptr=null,keyDir=0,gems=[],got=0,stars=0,starsTotal=0,top=0,lvl=1,magT=0,coolT=0,spr=[],cam=[0,70,-8],look=[0,64,0],camUp=[0,1,0],count=3,done=false,coins=0;
function layout(){gems=[];let k=0;for(let q=FALL_END+8;q<len-10;q+=3.2){const ph=Math.sin(k*.55)*1.05+(k%9===4?.4:0);gems.push({s:q,phi:ph,got:false,k:'gem'});k++;}
  const starAt=[.42,.66,.86];starsTotal=starAt.length;for(const f of starAt)gems.push({s:FALL_END+(len-FALL_END)*f,phi:(f>.6?-1:1)*1.35,got:false,k:'star'});}
function start(){if(!G.init())return false;build();const sv=MW.save;lvl=Math.min(9,(sv.dropRides||0)+1);
  phase='count';t=0;pt=0;s=0;v=0;phi=0;steer=0;ptr=null;keyDir=0;got=0;stars=0;top=0;magT=0;coolT=0;spr=[];count=3;done=false;coins=0;layout();if(window.Sidekicks)Sidekicks.reset('drop');
  const tp=CTRL[0];cam=[0,tp[1]-.6,9];look=[0,tp[1]-1.4,0];camUp=[0,1,0];MW.magicCool(false);MW.setLabel('Super Slide · Speed level '+lvl);MW.updHUD();G.show();
  ensureTilt();tilt.s0=null;if(MW.save.tilt&&typeof window.DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission!=='function')enableTilt(true);return true;}
function hide(){G.hide();if(tiltBtn)tiltBtn.hidden=true;}
const mult=()=>1+(lvl-1)*.12;

/* tilt the tablet to steer (iPad asks once for permission; Kindle just works) */
const tilt={on:false,s0:null,raw:0,last:0,asked:false};let tiltBtn=null;
function onOrient(e){if(e.beta==null||e.gamma==null)return;const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180,gx=Math.cos(b)*Math.sin(g),gy=-Math.sin(b);
  const deg=(screen.orientation&&typeof screen.orientation.angle==='number')?screen.orientation.angle:(+window.orientation||0),an=deg*Math.PI/180;
  tilt.raw=gx*Math.cos(an)-gy*Math.sin(an);if(tilt.s0===null)tilt.s0=tilt.raw;tilt.last=performance.now();}
async function enableTilt(quiet){if(tilt.on)return;if(typeof window.DeviceOrientationEvent==='undefined'){if(!quiet)MW.toast('This tablet can\u2019t tilt to steer. Drag with your finger instead!');return;}
  try{if(typeof DeviceOrientationEvent.requestPermission==='function'){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted'){if(!quiet)MW.toast('Tilt is turned off. Drag with your finger instead!');return;}}}
  catch(err){if(!quiet)MW.toast('Tap the Tilt button to turn tilting on.');return;}
  addEventListener('deviceorientation',onOrient);tilt.on=true;tilt.s0=null;tilt.last=0;MW.save.tilt=1;MW.persist();tiltLabel();
  setTimeout(()=>{if(tilt.on&&!tilt.last){disableTilt(true);if(!quiet)MW.toast('This tablet didn\u2019t send any tilting. Drag with your finger instead!');}},2000);
  if(!quiet)MW.say('Tilt to steer!',innerWidth/2,innerHeight*.35,'#fff3a8',30);}
function disableTilt(keepPref){removeEventListener('deviceorientation',onOrient);tilt.on=false;if(!keepPref){MW.save.tilt=0;MW.persist();}tiltLabel();}
function tiltLabel(){if(!tiltBtn)return;tiltBtn.classList.toggle('on',tilt.on);tiltBtn.querySelector('b').textContent=tilt.on?'Tilt is on':'Tilt to steer';}
function ensureTilt(){if(tiltBtn)return;tiltBtn=document.createElement('button');tiltBtn.id='tiltBtn';tiltBtn.type='button';tiltBtn.className='chip tiltb';tiltBtn.hidden=true;
  tiltBtn.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><rect x="7" y="3" width="10" height="18" rx="2.5" fill="#bfe8ff" stroke="#3b2a5a" stroke-width="2" transform="rotate(-18 12 12)"/><path d="M2 9 q-1 3 0 6 M22 9 q1 3 0 6" stroke="#3b2a5a" stroke-width="2" fill="none" stroke-linecap="round"/></svg><b>Tilt to steer</b>';
  tiltBtn.addEventListener('click',()=>{if(tilt.on)disableTilt();else enableTilt(false);MW.sfx.hop();});document.body.appendChild(tiltBtn);tiltLabel();}
/* controls: drag sideways to slide around the tube */
function down(e){if(MW.save.tilt&&!tilt.on&&!tilt.asked){tilt.asked=true;enableTilt(true);}ptr={id:e.pointerId,x:e.clientX,s0:steer};}
function move(e){if(!ptr||e.pointerId!==ptr.id)return;steer=clamp(ptr.s0+(e.clientX-ptr.x)/(innerWidth*.28),-1,1);}
function up(e){if(ptr&&e.pointerId===ptr.id)ptr=null;}
function key(c){if(c==='ArrowLeft'||c==='KeyA')keyDir=-1;else if(c==='ArrowRight'||c==='KeyD')keyDir=1;}
function keyUp(c){if((c==='ArrowLeft'||c==='KeyA')&&keyDir<0)keyDir=0;else if((c==='ArrowRight'||c==='KeyD')&&keyDir>0)keyDir=0;}
function special(){if(coolT>0||phase==='splash'||phase==='count')return;magT=3.5;coolT=8;MW.magicCool(true);MW.sfx.magnet();MW.say(MW.pupName()+' pulls the gems in!',innerWidth/2,innerHeight*.3,'#fff3a8',30);}

function update(dt){if(!built)return;t+=dt;pt+=dt;coolT=Math.max(0,coolT-dt);if(coolT<=0)MW.magicCool(false);magT=Math.max(0,magT-dt);
  for(const q of spr){q.life-=dt;q.vel[1]-=(q.g??6)*dt;q.p=V.add(q.p,V.mul(q.vel,dt));}spr=spr.filter(q=>q.life>0);
  if(keyDir)steer=clamp(steer+keyDir*dt*2.5,-1,1);
  if(tilt.on&&!ptr&&tilt.last&&performance.now()-tilt.last<1000){const want=clamp((tilt.raw-(tilt.s0??0))/.36,-1,1);steer+=(want-steer)*Math.min(1,dt*10);}
  if(phase==='count'){const c=3-Math.floor(pt);if(c!==count&&c>=1){count=c;MW.sfx.candy();}if(pt>=3){phase='fall';pt=0;MW.sfx.whoosh();MW.sfx.splash();
      const tp=CTRL[0];for(let i=0;i<24;i++)spr.push({p:[(Math.random()-.5)*2,tp[1]-3,(Math.random()-.5)*2],vel:[(Math.random()-.5)*6,Math.random()*3,(Math.random()-.5)*6],life:1,max:1,col:[1,.9,.6],h:.6});}}
  else if(phase==='fall'||phase==='slide'){const q=sample(s),m=mult();
    let a=12.5*(-q.t[1])*m-.018*v*v/m-.4;v=clamp(v+a*dt,phase==='slide'?Math.min(v,15*m)+(v<15*m?dt*6:0):7,48*m);/* water jets keep her zooming */s+=v*dt;top=Math.max(top,v);
    if(phase==='fall'&&s>FALL_END){phase='slide';pt=0;}
    // where she settles in the tube: gravity plus the turn pushing her out, plus steering
    const D=V.sub([0,-9.8,0],V.mul(q.k,v*v*.38)),dr=V.dot(D,q.r),du=V.dot(D,q.u);const rest=Math.atan2(dr,-du);
    const tgt=phase==='fall'?steer*1.2:clamp(rest,-1.2,1.2)+steer*1.05;phi+=(tgt-phi)*(1-Math.exp(-dt*(phase==='fall'?7:10)));
    // gems
    for(const g of gems){if(g.got)continue;const ds=g.s-s;if(ds<-1.5)continue;if(ds>4)break;
      const near=Math.abs(ds)<1.3&&Math.abs(((g.phi-phi+Math.PI*3)%TAU)-Math.PI)*RR<1.05;if(near||(magT>0&&ds<3&&ds>-1))takeDropGem(g);}
    gems.sort((a,b)=>a.s-b.s);
    if(Math.random()<dt*30){const p=onWall(s-.6,phi+(Math.random()-.5)*.4,RR+.3);spr.push({p,vel:[(Math.random()-.5)*2,(Math.random())*2,(Math.random()-.5)*2],life:.4,max:.4,col:[.85,.95,1],h:.35,g:0});}
    if(s>=len-.5){phase='splash';pt=0;MW.sfx.splash();MW.sfx.fanfare();const ex=S[S.length-1].c;for(let i=0;i<60;i++)spr.push({p:[ex[0]+(Math.random()-.5)*3,.6,ex[2]+5+Math.random()*3],vel:[(Math.random()-.5)*9,5+Math.random()*9,(Math.random()-.5)*7+3],life:1.6,max:1.6,col:[.8,.95,1],h:1.1,g:9});}}
  else if(phase==='splash'){if(pt>2&&!done){done=true;finish();}}
  tickDropKicks(dt);camUpdate(dt);}
function takeDropGem(g){if(!g||g.got)return;g.got=true;g.claim=null;const p=onWall(g.s,g.phi,RR);
  if(g.k==='star'){stars++;coins+=5;MW.save.wallet+=5;MW.sfx.candy();const sc=G.project(p);MW.say('Star crystal!',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-30,'#ffe066',30);}
  else{got++;coins++;MW.save.wallet++;MW.sfx.coin();}MW.updHUD();for(let i=0;i<(g.k==='star'?14:5);i++)spr.push({p:p.slice(),vel:[(Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4],life:.6,max:.6,col:g.k==='star'?[1,.9,.4]:[.7,.9,1],h:.35,g:0});}
function dropKickHome(id){const p=riderPos();
  if(phase==='count'){const tp=CTRL[0];if(id==='bob')return {x:1.4,y:tp[1]-.6+Math.sin(t*4)*.12,z:.8};if(id==='fairy')return {x:-1.35,y:tp[1]-.15+Math.sin(t*2.4)*.1,z:.55};return {x:1.55,y:tp[1]-2.35,z:-.4};}
  if(id==='bob')return {x:p[0]-1.15,y:p[1]+.85+Math.sin(t*4)*.08,z:p[2]-.2};
  if(id==='fairy')return {x:p[0]+.2,y:p[1]+1.7+Math.sin(t*2.5)*.1,z:p[2]-.9};
  return {x:p[0]+1.25,y:Math.max(.45,p[1]-.15),z:p[2]+.15};}
function tickDropKicks(dt){if(!window.Sidekicks)return;if(phase==='fall'||phase==='slide')return;const rp=riderPos();
  Sidekicks.tick(dt,{t,dim:3,water:phase==='splash',face:1,player:{x:rp[0],y:rp[1],z:rp[2]},home:id=>dropKickHome(id),items:[],reach:3.2,skip:.8,grabR:.6,zip:8});}
function riderPos(){if(phase==='count'){const tp=CTRL[0];return [0,tp[1]-1.5,0];}if(phase==='splash'){const ex=S[S.length-1].c;const k=Math.min(1,pt*1.4);return [ex[0],lerp(ex[1]+.8,.8,k)+Math.sin(Math.min(1,pt)*Math.PI)*2.2,ex[2]+k*7];}
  return V.add(onWall(s,phi,RR),V.mul(sample(s).u,.15));}
function camUpdate(dt){let ct,lk,upv;const p=riderPos();
  if(phase==='count'){const tp=CTRL[0],sw=Math.sin(t*.6)*.8;ct=[sw,tp[1]-1.2,6.2];lk=[0,tp[1]-1.6,0];upv=[0,1,0];}
  else if(phase==='fall'){const q=sample(s);ct=V.add(sample(Math.max(0,s-7)).c,V.mul(q.u,.6));lk=sample(s+6).c;upv=q.u;}
  else if(phase==='slide'){const qb=sample(Math.max(0,s-4.4)),q=sample(s);ct=V.add(qb.c,V.add(V.mul(qb.u,.8),V.mul(qb.r,Math.sin(phi)*.45)));lk=V.add(sample(s+5).c,V.mul(q.u,-.2));
    upv=V.norm(V.add(V.mul(q.u,Math.cos(phi*.45)),V.mul(q.r,-Math.sin(phi*.45))));}
  else{const ex=S[S.length-1].c;ct=[ex[0]+7,7,ex[2]-6];lk=[ex[0],1.2,ex[2]+6];upv=[0,1,0];}
  const k=1-Math.exp(-dt*(phase==='slide'||phase==='fall'?14:3));cam=V.lerp(cam,ct,k);look=V.lerp(look,lk,k);camUp=V.norm(V.lerp(camUp,upv,1-Math.exp(-dt*8)));}
function finish(){const sv=MW.save;sv.dropRides=(sv.dropRides||0)+1;const best=sv.dropBest||0,nb=got+stars*5>best;if(nb)sv.dropBest=got+stars*5;MW.persist();
  MW.done({kind:'drop',gems:got,gemsTotal:gems.filter(g=>g.k==='gem').length,stars,starsTotal,coins,top:Math.round(top*2.237),level:lvl,newBest:nb&&best>0});}

/* ---------- drawing ---------- */
let rTex={},rSrc={};
function charTex(pose){const im=MW.charImg(pose)||MW.charImg('back')||MW.charImg('front');if(!im||!im.width)return null;if(rSrc[pose]!==im){if(rTex[pose])G.freeTex(rTex[pose]);rTex[pose]=G.texFrom(im);rSrc[pose]=im;}return rTex[pose];}
/* her 3D self: standing and waving in the capsule, lying on her back feet first down the tube, arms up at the splash */
function drawDoll(){const id=MW.save.char,tp=CTRL[0],w=Math.sin(t*9);
  if(phase==='count'){Doll.draw(id,[0,tp[1]-2.95+.62*1.15,0],[[1,0,0],[0,1,0],[0,0,1]],-.25,Math.PI-.55+.35*w,1.15);return;}
  if(phase==='splash'){const p=riderPos(),z=V.norm([cam[0]-p[0],0,cam[2]-p[2]]),Y=[0,1,0];Doll.draw(id,p,[V.cross(Y,z),Y,z],Math.PI-.3+.2*w,Math.PI-.3-.2*w,1.05);return;}
  // lying on her tummy, head first, arms stretched out in front like she's flying
  const q=sample(s),n=V.norm(V.sub(V.mul(q.u,Math.cos(phi)),V.mul(q.r,Math.sin(phi)))),Y=q.t,Zt=V.mul(n,-1),X=V.norm(V.cross(Y,Zt)),Z=V.cross(X,Y);
  const a1=Math.PI-.12+.12*Math.sin(t*6),a2=Math.PI-.12+.12*Math.sin(t*6+1.7);let P=onWall(s,phi,RT-.44),B=[X,Y,Z];
  if(phase==='fall'&&pt<.45){const k=pt/.45,th=Math.PI*k*k*(3-2*k),c=Math.cos(th),sn=Math.sin(th),tp=CTRL[0];
    B=[[1,0,0],[0,c,sn],[0,-sn,c]];P=V.lerp([0,tp[1]-2.95+.62*1.15,0],P,k);}
  Doll.draw(id,P,B,a1,a2,1.12);}
function render(){if(!built||!G.ok)return;const inside=phase==='fall'||phase==='slide';if(tiltBtn)tiltBtn.hidden=!(MW.state==='ride'&&phase!=='splash');
  G.begin({cam,look,up:camUp,t,fogN:inside?20:80,fogF:inside?70:320,fog:inside?[.35,.2,.55]:[.85,.94,1],skyTop:[.36,.62,.98],skyLow:[.85,.94,1],near:.1});
  const tp=CTRL[0];
  if(!inside){G.surf(M.ground,1,[.42,.78,.42],[.56,.86,.48]);G.surf(M.pool,0,[.2,.65,.95],[.5,.88,1]);G.surf(M.poolRim,5,[1,.95,.85]);G.surf(M.tower,5,[1,.85,.92]);G.surf(M.deck,3,[.85,.62,.4],[.6,.4,.24]);
    G.surf(M.outer,6,[.62,.46,1],[.3,.85,.9]);G.surf(M.cap,5,[1,.55,.8]);if(phase==='count')G.surf(M.floor,6,[1,.85,.3],[1,.5,.6]);}
  else G.surf(M.tube,6,[1,.45,.78],[.55,.82,1]);
  const list=[];const add=(tx,p,h,o)=>{if(tx)list.push(Object.assign({tx,p,h},o||{}));};
  if(!inside)for(const p of palms)add(T.palm,p,7.4);
  for(const g of gems){if(g.got)continue;if(inside&&(g.s<s-2||g.s>s+40))continue;add(g.k==='star'?T.star:T.gem,onWall(g.s,g.phi,RR-.05),g.k==='star'?1.4:.75,{rot:Math.sin(t*3+g.s)*.3});}
  for(const q of spr)add(T.spark,q.p,(q.h||.5)*(q.life/q.max*.7+.3),{a:Math.min(1,q.life/q.max*1.5),tn:q.col});
  const p=riderPos();if(window.Doll&&Doll.has(MW.save.char))drawDoll();else{const flying=phase==='slide'||phase==='fall',pose=phase==='count'?'front':phase==='splash'?'jump':'back';
    add(charTex(pose),p,phase==='count'?2.4:1.9,{rot:phase==='slide'?-phi*.35:0,stand:!flying,lit:1});}
  if((phase==='count'||phase==='splash')&&window.Sidekicks)Sidekicks.add3d(add,{t,water:phase==='splash',sparkTex:T.spark,tubeTex:T.tube,waterY:.5,
    h:k=>k.id==='bob'?1.08:k.id==='fairy'?1.22:1.3,faceDir:[0,1],viewPose:(face,id)=>Sidekicks.viewArt(id,face,cam,dropKickHome(id))});
  else if(phase==='count')add(T.bob,[1.4,tp[1]-.6+Math.sin(t*4)*.12,.8],1.1,{stand:1,lit:1});
  G.sprites(list);overlay();}
function overlay(){const c=MW.ctx,W=innerWidth,H=innerHeight;c.clearRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';
  const big=(txt,y,col,fs)=>{c.font='800 '+fs+'px Fredoka, Nunito, sans-serif';c.lineWidth=fs*.16;c.strokeStyle='#3b2a5a';c.fillStyle=col;c.strokeText(txt,W/2,y);c.fillText(txt,W/2,y);};
  if(phase==='count'){const f=pt%1,fs=Math.round(Math.min(W,H)*(.16+.06*(1-f)));big(String(Math.max(1,3-Math.floor(pt))),H*.28,'#ffffff',fs);
    big('Speed level '+lvl,H*.82,'#ffe066',Math.round(Math.min(W,H)*.05));}
  if(phase==='fall'&&pt<.9){c.save();c.globalAlpha=1-pt/.9;big('Wheee!',H*.25,'#ffffff',Math.round(Math.min(W,H)*.12));c.restore();}
  if(phase==='fall'||phase==='slide'){const sp=clamp(v/(40*mult()),0,1);c.save();c.strokeStyle='rgba(255,255,255,'+(.15+sp*.45).toFixed(2)+')';c.lineWidth=2;
      for(let i=0;i<22;i++){const a=i/22*TAU+t*.5,r0=Math.max(W,H)*.36,r1=r0+30+((t*1100+i*83)%140)*sp;c.beginPath();c.moveTo(W/2+Math.cos(a)*r0,H/2+Math.sin(a)*r0);c.lineTo(W/2+Math.cos(a)*r1,H/2+Math.sin(a)*r1);c.stroke();}c.restore();
    c.font='800 '+Math.round(Math.max(16,Math.min(26,H*.035)))+'px Fredoka, Nunito, sans-serif';const mph=Math.round(v*2.237);c.fillStyle='#fff';c.strokeStyle='#3b2a5a';c.lineWidth=4;
    const txt=mph+' mph',my=H-Math.max(30,H*.06)-(W<560&&tiltBtn&&!tiltBtn.hidden?58:0);c.strokeText(txt,W/2,my);c.fillText(txt,W/2,my);}
  if(phase==='splash')big('Splash!',H*.3,'#ffffff',Math.round(Math.min(W,H)*.12));
  MW.drawParts();}

window.Drop={start,update,render,down,move,up,key,keyUp,special,hide,
  _state(){return {phase,s:+s.toFixed(1),len:+len.toFixed(1),v:+v.toFixed(1),phi:+phi.toFixed(2),steer:+steer.toFixed(2),got,stars,lvl};},_end(){s=len-1;},_steer(x){steer=x;}};
})();
