/* Splash Dash — a 3-lane runner along the waterpark boardwalk.
   Loaded after the park (index.html) and talks to it only through window.MW.
   Two ways to play: 'travel' (run to a ride; bumps cost a few coins, she always gets there)
   and 'free' (go as far as you can; 3 bumps and the run is over). */
(function(){
'use strict';
const MW=window.MW;
const LANE=1.7,TW=LANE*1.5+.8,CAM_BACK=5.6,CAM_Y=2.7,FAR=150,PH=1.55,G=24,JUMP_V=8.2;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
const laneX=l=>(l-1)*LANE;
let o={},pz=0,v=0,vmax=0,acc=0,lane=1,px=0,py=0,vy=0,slideT=0,crashT=0,inv=0,coins=0,bumps=0,objs=[],scen=[],nextZ=0,nextScen=0,t=0,
  magT=0,shield=false,boostT=0,blastCD=0,sw=null,phase='run',endT=0,camX=0,lean=0,goal=0,lastPow=0,pupT=0,shake=0,flash=0,started=false,jumpBuf=0;

function start(opts){
  o=Object.assign({mode:'travel',dest:null,destName:'',goal:650},opts||{});
  pz=0;t=0;lane=1;px=0;py=0;vy=0;slideT=0;crashT=0;inv=1.2;coins=0;bumps=0;objs=[];scen=[];magT=0;shield=false;boostT=0;blastCD=0;sw=null;
  phase='run';endT=0;camX=0;lean=0;pupT=0;shake=0;flash=0;lastPow=60;
  if(o.mode==='travel'){v=13;vmax=17.5;acc=.95;goal=o.goal;}else{v=12.5;vmax=26;acc=.62;goal=0;}
  jumpBuf=0;if(window.Sidekicks)Sidekicks.reset('runner');
  nextZ=38;nextScen=-10;fillScenery();
  while(nextZ<pz+FAR)spawnRow();
  started=true;hud();
}
const dist=()=>Math.max(0,Math.floor(pz));
function hud(){
  if(o.mode==='travel'){MW.setLabel('Splash Dash to the '+o.destName);MW.setProg(clamp(pz/goal,0,1));}
  else{MW.setLabel('Splash Dash · '+dist()+' m');MW.setHearts(Math.max(0,3-bumps));MW.setProg(0);}
}

/* ---------- building the boardwalk ahead ---------- */
function spawnRow(){
  const z=nextZ,prog=o.mode==='travel'?clamp(pz/goal,0,1):clamp(pz/1800,0,1);
  if(o.mode==='travel'&&z>goal-30){nextZ=goal+400;return;}
  const n=Math.random()<.3+prog*.45?2:1,lanes=[0,1,2].sort(()=>Math.random()-.5),used=lanes.slice(0,n),free=lanes.slice(n);
  for(const l of used){
    const r=Math.random();
    if(r<.3){if(Math.random()<.45)objs.push({k:'train',lane:l,z,len:9,rider:pick(['gator_h_front','shark_h_front','crab_h_front','gull_h_front']),ph:rnd(0,6)});
      else objs.push({k:'cart',lane:l,z,len:1.4,c:pick(['#ff7fbf','#5bc0eb','#b388ff','#ffb347'])});}
    else if(r<.65)objs.push({k:'low',lane:l,z,len:.9,look:pick(['tubes','tubes','uni','balls'])});
    else objs.push({k:'high',lane:l,z,len:.6,c:pick(['#ff5fa2','#5bc0eb','#b388ff','#ffb347'])});
    if(objs[objs.length-1].k==='low'&&Math.random()<.5)for(let k=0;k<5;k++)objs.push({k:'coin',lane:l,z:z-3+k*1.5,y:.6+Math.sin(k/4*Math.PI)*1.4});
  }
  const cl=pick(free.length?free:[lanes[0]]);
  if(z-lastPow>110&&Math.random()<.5&&free.length){objs.push({k:'pow',lane:cl,z:z+4,p:pick(['magnet','bubble','wings']),y:.9});lastPow=z;}
  else{const cnt=5+(Math.random()*4|0);for(let k=0;k<cnt;k++)objs.push({k:'coin',lane:cl,z:z+k*1.6,y:.6});}
  const gap=o.mode==='travel'?clamp(24-v*.5,16,24):clamp(25-v*.55,13,25);
  nextZ=z+gap+rnd(0,6);
}
function fillScenery(){
  while(nextScen<pz+FAR+10){const z=nextScen;
    for(const s of [-1,1]){
      if(Math.random()<.75)scen.push({k:'palm',x:s*(TW+rnd(6.5,12)),z:z+rnd(0,6),h:rnd(5,7.5),lean:s*rnd(.05,.2)});
      if(Math.random()<.35)scen.push({k:'umb',x:s*(TW+rnd(7,10)),z:z+rnd(0,6),c:pick(['#ff5fa2','#5bc0eb','#ffd84a','#b388ff'])});
      if(Math.random()<.4)scen.push({k:'float',x:s*(TW+rnd(1.6,4.6)),z:z+rnd(0,6),im:pick(['tube','tube','unifloat']),ph:rnd(0,6)});
    }
    nextScen+=8;}
  if(o.mode==='travel'&&!scen.some(s=>s.k==='gate'))scen.push({k:'gate',x:0,z:goal});
}

/* ---------- controls ---------- */
function move(d){if(phase!=='run')return;const nl=clamp(lane+d,0,2);if(nl!==lane){lane=nl;lean=d;MW.sfx.bump();}}
function jump(){if(phase!=='run')return;jumpBuf=.15;}
function slide(){if(phase!=='run')return;jumpBuf=0;if(py>.05)vy=-14;slideT=.8;MW.sfx.whoosh&&MW.sfx.splash();}
function down(e){sw={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),acted:false};}
function moveP(e){if(!sw||e.pointerId!==sw.id)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y,th=Math.max(24,Math.min(MW.W,MW.H)*.04);
  if(Math.abs(dx)<th&&Math.abs(dy)<th)return;
  if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else if(dy<0)jump();else slide();
  sw.acted=true;sw.x=e.clientX;sw.y=e.clientY;}
function up(e){if(!sw||e.pointerId!==sw.id)return;if(!sw.acted&&performance.now()-sw.t<350)jump();sw=null;}
function key(code){
  if(code==='ArrowLeft'||code==='KeyA')move(-1);else if(code==='ArrowRight'||code==='KeyD')move(1);
  else if(code==='ArrowUp'||code==='KeyW'||code==='Space')jump();else if(code==='ArrowDown'||code==='KeyS')slide();
  else if(code==='KeyX'||code==='KeyJ')special();}
// Bob's button: he zooms ahead and pops the next thing in her lane into coins
function special(){if(phase!=='run'||blastCD>0)return;
  const tgt=objs.filter(q=>!q.gone&&q.lane===lane&&q.z>pz+1&&q.z<pz+48&&(q.k==='low'||q.k==='high'||q.k==='cart'||q.k==='train')).sort((a,b)=>a.z-b.z)[0];
  blastCD=4;pupT=.5;MW.magicCool(true);MW.sfx.toss();if(Math.random()<.5)MW.sfx.bark();
  if(!tgt){MW.say('Nothing to clear!',MW.W/2,MW.H*.35,'#fff',28);return;}
  tgt.gone=true;const p=proj(laneX(tgt.lane),1,tgt.z);
  if(p){MW.burst(p.x,p.y,26,['#ff6fa8','#b388ff','#5bc0eb','#ffd84a','#fff'],420);MW.heartBurst(p.x,p.y-30,6);}
  for(let k=0;k<4;k++)objs.push({k:'coin',lane:tgt.lane,z:tgt.z+k*1.4,y:.6});
  MW.say(MW.pupName()+' cleared the way!',MW.W/2,MW.H*.32,'#ffe066',30);}

/* ---------- each frame ---------- */
function update(dt){
  if(!started)return;t+=dt;
  if(phase==='end'){endT+=dt;v*=.96;pz+=v*dt;if(Math.random()<dt*6)MW.burst(rnd(MW.W*.2,MW.W*.8),rnd(MW.H*.15,MW.H*.45),18,['#ff6fa8','#b388ff','#5bc0eb','#ffd84a','#fff'],380);
    if(endT>1.8){phase='done';MW.done({kind:o.mode==='travel'?'arrive':'over',dist:dist(),coins,dest:o.dest});}return;}
  if(phase!=='run')return;
  v=Math.min(vmax,v+acc*dt);if(crashT>0){crashT-=dt;}
  const sp=v*(crashT>0?.55:1)*(boostT>0?1.25:1);pz+=sp*dt;
  px+=(laneX(lane)-px)*(1-Math.exp(-dt*16));lean*=Math.exp(-dt*6);
  if(boostT>0){boostT-=dt;py+=(3.1-py)*Math.min(1,dt*5);vy=0;jumpBuf=0;if(boostT<=0)vy=0;}
  else{vy-=G*dt;py+=vy*dt;if(py<=0){const land=vy<-3;py=0;vy=0;
    if(jumpBuf>0){vy=JUMP_V;slideT=0;jumpBuf=0;py=vy*dt;MW.sfx.hop();}
    else if(land)MW.splashAt(MW.W/2,MW.H*.86,8);}}
  jumpBuf=Math.max(0,jumpBuf-dt);
  slideT=Math.max(0,slideT-dt);inv=Math.max(0,inv-dt);magT=Math.max(0,magT-dt);pupT=Math.max(0,pupT-dt);shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt*2);
  if(blastCD>0){blastCD-=dt;if(blastCD<=0)MW.magicCool(false);}
  camX+=(px*.55-camX)*(1-Math.exp(-dt*8));
  while(nextZ<pz+FAR)spawnRow();
  fillScenery();
  const hitH=slideT>0?.75:PH;
  for(const q of objs){if(q.gone)continue;
    if(q.z+(q.len||0)<pz-4){q.gone=true;continue;}
    if(q.k==='coin'||q.k==='pow'){
      if(q.k==='coin'&&(magT>0||boostT>0)&&q.z-pz<22&&q.z>pz-1){q.mx=(q.mx===undefined?laneX(q.lane):q.mx);q.mx+=(px-q.mx)*Math.min(1,dt*8);q.z+=(pz+.4-q.z)*Math.min(1,dt*6);q.y+=(py+.8-q.y)*Math.min(1,dt*8);}
      const qx=q.mx!==undefined?q.mx:laneX(q.lane);
      if(Math.abs(q.z-pz)<.9&&Math.abs(qx-px)<LANE*.55&&Math.abs((q.y||0)-(py+.6))<1.3){q.gone=true;q.claim=null;
        if(q.k==='coin')takeDashCoin(q);
        else powerUp(q.p);}
      continue;}
    if(boostT>0||inv>0)continue;
    if(pz+.35<q.z||pz-.35>q.z+q.len)continue;
    if(Math.abs(laneX(q.lane)-px)>LANE*.55)continue;
    let hit=false;
    if(q.k==='low')hit=py<.72;
    else if(q.k==='high')hit=hitH>1.15;
    else hit=true;
    if(hit)crash(q);
  }
  tickDashKicks(dt);
  objs=objs.filter(q=>!q.gone||q.z>pz-5);
  scen=scen.filter(s=>s.z>pz-CAM_BACK-2);
  if(o.mode==='travel'&&pz>=goal){phase='end';endT=0;MW.stopMusic();MW.sfx.fanfare();MW.burst(MW.W/2,MW.H*.5,60,['#ff6fa8','#b388ff','#5bc0eb','#ffd84a','#fff'],520);MW.say('You made it!',MW.W/2,MW.H*.3,'#ffe066',48);}
  hud();
}
function powerUp(p){MW.sfx.candy();const c=MW.W/2,y=MW.H*.32;
  if(p==='magnet'){magT=10;MW.say('Coin magnet!',c,y,'#ffc2dc',36);}
  else if(p==='bubble'){shield=true;MW.say('Bubble shield!',c,y,'#bff0ff',36);}
  else{boostT=5;MW.say(MW.pupName()+' lifts you up!',c,y,'#ffe066',36);}}
function crash(q){
  if(shield){shield=false;q.gone=true;inv=1;MW.sfx.splash();const p=proj(laneX(q.lane),1,q.z);if(p)MW.burst(p.x,p.y,20,['#bff0ff','#fff','#7fd4ff'],380);MW.say('Pop! Saved by the bubble',MW.W/2,MW.H*.32,'#bff0ff',30);return;}
  q.gone=q.k!=='train';inv=1.6;crashT=.7;shake=.4;flash=1;MW.sfx.hurt();
  if(q.k==='train'){const free=[0,1,2].filter(l=>l!==q.lane);lane=free.sort((a,b)=>Math.abs(a-lane)-Math.abs(b-lane))[0];}
  if(o.mode==='travel'){const lost=Math.min(3,coins,MW.save.wallet);coins-=lost;MW.save.wallet-=lost;MW.updHUD();MW.say(lost?'Oops! -'+lost+' coins':'Oops!',MW.W/2,MW.H*.34,'#ffc2dc',36);}
  else{bumps++;MW.say(bumps>=3?'Splash!':'Oops! '+(3-bumps)+' left',MW.W/2,MW.H*.34,'#ffc2dc',36);
    if(bumps>=3){phase='end';endT=0;MW.stopMusic();MW.sfx.sad();}}
}

/* ---------- drawing ---------- */
const HOR=()=>MW.H*(MW.W>=MW.H?.36:.4);
const FOC=()=>Math.min(MW.H*.95,MW.W*1.15);
function proj(x,y,z){const dz=z-(pz-CAM_BACK);if(dz<.25)return null;const s=FOC()/dz;return {x:MW.W/2+(x-camX)*s,y:HOR()+(CAM_Y-y)*s,s,dz};}
function quadW(x1,x2,za,zb,y,col){const a1=proj(x1,y,za),a2=proj(x2,y,za),b1=proj(x1,y,zb),b2=proj(x2,y,zb);if(!a1||!b1)return;
  const c=MW.ctx;c.fillStyle=col;c.beginPath();c.moveTo(a1.x,a1.y);c.lineTo(a2.x,a2.y);c.lineTo(b2.x,b2.y);c.lineTo(b1.x,b1.y);c.closePath();c.fill();}
function render(){
  const c=MW.ctx,W=MW.W,H=MW.H,hy=HOR();
  c.save();if(shake>0)c.translate(rnd(-1,1)*shake*14,rnd(-1,1)*shake*14);
  // sky and the park on the horizon
  const g=c.createLinearGradient(0,0,0,hy);g.addColorStop(0,'#2f9cf5');g.addColorStop(1,'#a8e2ff');c.fillStyle=g;c.fillRect(0,0,W,hy+2);
  const im=MW.IMG.horizon;if(im&&im.width){const hh=Math.min(hy*.62,W*(W>=H?.2:.34)),hw=hh*im.width/im.height,off=((camX*40%hw)+hw)%hw;for(let x=-off-hw;x<W;x+=hw)c.drawImage(im,x,hy-hh+4,hw+1,hh);}
  // grass, pool water, boardwalk
  c.fillStyle='#7fd197';c.fillRect(0,hy,W,H-hy);
  const zn=pz-CAM_BACK+.3,zf=pz+FAR;
  quadW(-TW-5.5,TW+5.5,zn,zf,0,'#3fb8ee');
  for(let z=Math.floor(zf/3)*3;z>zn-3;z-=3){const k=Math.floor(z/3)%2;quadW(-TW-5.5,-TW-.1,Math.max(z,zn),z+3,0,k?'#46c0f2':'#3ab3ea');quadW(TW+.1,TW+5.5,Math.max(z,zn),z+3,0,k?'#46c0f2':'#3ab3ea');}
  for(let z=Math.floor(zf/2)*2;z>zn-2;z-=2){const k=Math.floor(z/2)%2,za=Math.max(z,zn);
    quadW(-TW,TW,za,z+2,0,k?'#f3d6a0':'#ebcb92');
    if(k)for(const lx of [-.5,.5])quadW(lx*LANE-.05,lx*LANE+.05,za,z+1.2,0,'rgba(255,255,255,.85)');
    quadW(-TW-.35,-TW,za,z+2,0,k?'#ff7fbf':'#b388ff');quadW(TW,TW+.35,za,z+2,0,k?'#ff7fbf':'#b388ff');}
  const fog=c.createLinearGradient(0,hy,0,hy+H*.12);fog.addColorStop(0,'rgba(220,244,255,.9)');fog.addColorStop(1,'rgba(220,244,255,0)');c.fillStyle=fog;c.fillRect(0,hy,W,H*.12);
  // everything standing on the boardwalk, far to near
  const list=[];
  for(const s of scen)if(s.z<zf&&s.z>zn)list.push(s);
  for(const q of objs)if(!q.gone&&q.z<zf&&q.z+(q.len||0)>zn)list.push(q);
  list.sort((a,b)=>b.z-a.z);
  for(const q of list)drawThing(q);
  drawPlayer();
  if(boostT>0||v>vmax*.92){c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=3;for(let k=0;k<16;k++){const a=k/16*Math.PI*2+t*.4,r1=Math.min(W,H)*(.38+((t*3+k*.37)%1)*.4);c.beginPath();c.moveTo(W/2+Math.cos(a)*r1,hy+Math.sin(a)*r1);c.lineTo(W/2+Math.cos(a)*(r1+50),hy+Math.sin(a)*(r1+50));c.stroke();}}
  MW.drawParts();
  if(flash>0){c.fillStyle='rgba(255,60,120,'+flash*.3+')';c.fillRect(0,0,W,H);}
  c.restore();
}
function sprite(img,p,hM,yOff){if(!img||!img.width||!p)return;const h=hM*p.s,w=h*img.width/img.height;MW.ctx.drawImage(img,p.x-w/2,p.y-h-(yOff||0)*p.s,w,h);}
function drawThing(q){
  const c=MW.ctx,I=MW.IMG;
  if(q.k==='palm'){const p=proj(q.x,0,q.z);if(!p)return;const h=q.h*p.s;c.lineCap='round';c.strokeStyle='#8a5a32';c.lineWidth=Math.max(1,h*.06);c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo(p.x+q.lean*h,p.y-h*.55,p.x+q.lean*h*1.4,p.y-h);c.stroke();
    c.fillStyle='#3fae5a';const tx=p.x+q.lean*h*1.4,ty=p.y-h;for(let j=0;j<6;j++){const a=j/6*Math.PI*2;c.beginPath();c.ellipse(tx+Math.cos(a)*h*.18,ty+Math.sin(a)*h*.07+h*.03,h*.22,h*.05,a,0,Math.PI*2);c.fill();}return;}
  if(q.k==='umb'){const p=proj(q.x,0,q.z);if(!p)return;const h=2.6*p.s,r=1.3*p.s;c.strokeStyle='#fff';c.lineWidth=Math.max(1,.08*p.s);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x,p.y-h);c.stroke();
    for(let k=0;k<4;k++){c.fillStyle=k%2?'#fff':q.c;c.beginPath();c.moveTo(p.x,p.y-h-r*.35);c.arc(p.x,p.y-h+r*.15,r,Math.PI+k*Math.PI/4,Math.PI+(k+1)*Math.PI/4);c.closePath();c.fill();}return;}
  if(q.k==='float'){const p=proj(q.x,0,q.z);if(!p)return;sprite(I[q.im],p,q.im==='unifloat'?1.5:.9,Math.sin(t*2+q.ph)*.08);return;}
  if(q.k==='gate'){drawGate(q);return;}
  const x=laneX(q.lane);
  if(q.k==='coin'){const p=proj(q.mx!==undefined?q.mx:x,q.y,q.z);if(!p)return;const img=I.coin;if(!img||!img.width)return;const h=.62*p.s,w=h*Math.max(.25,Math.abs(Math.cos(t*4+q.z)));c.drawImage(img,p.x-w/2,p.y-h/2,w,h);return;}
  if(q.k==='pow'){const p=proj(x,q.y+Math.sin(t*3+q.z)*.12,q.z);if(!p)return;const r=.55*p.s;
    const gl=c.createRadialGradient(p.x,p.y,1,p.x,p.y,r*1.6);gl.addColorStop(0,'rgba(255,255,255,.9)');gl.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gl;c.beginPath();c.arc(p.x,p.y,r*1.6,0,Math.PI*2);c.fill();
    if(q.p==='magnet'){c.lineCap='butt';c.strokeStyle='#ff4f9a';c.lineWidth=r*.45;c.beginPath();c.arc(p.x,p.y-r*.1,r*.6,Math.PI,0,true);c.stroke();c.fillStyle='#e8eaf5';c.fillRect(p.x-r*.6-r*.22,p.y-r*.1,r*.45,r*.35);c.fillRect(p.x+r*.6-r*.23,p.y-r*.1,r*.45,r*.35);}
    else if(q.p==='bubble'){const b=c.createRadialGradient(p.x-r*.3,p.y-r*.3,1,p.x,p.y,r);b.addColorStop(0,'rgba(255,255,255,.95)');b.addColorStop(.6,'rgba(160,220,255,.6)');b.addColorStop(1,'rgba(180,140,255,.85)');c.fillStyle=b;c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fill();}
    else{const img=I.pup_fly;if(img&&img.width){const h=r*2.1,w=h*img.width/img.height;c.drawImage(img,p.x-w/2,p.y-h/2,w,h);}}
    return;}
  if(q.k==='low'){const p=proj(x,0,q.z);if(!p)return;
    if(q.look==='uni')sprite(I.unifloat,p,1.05);
    else if(q.look==='balls'){for(let k=-1;k<=1;k++){const bp=proj(x+k*.5,0,q.z);if(!bp)continue;const r=.32*bp.s;const cols=['#ff5fa2','#ffd84a','#5bc0eb'];c.fillStyle=cols[k+1];c.beginPath();c.arc(bp.x,bp.y-r,r,0,Math.PI*2);c.fill();c.fillStyle='rgba(255,255,255,.8)';c.beginPath();c.arc(bp.x-r*.3,bp.y-r*1.35,r*.25,0,Math.PI*2);c.fill();}}
    else{sprite(I.tube,p,.48);sprite(I.tube,p,.48,.36);}
    return;}
  if(q.k==='high'){const a=proj(x-LANE*.46,0,q.z),b=proj(x+LANE*.46,0,q.z);if(!a||!b)return;const s=a.s,top=1.95,bot=1.18;
    c.fillStyle='#fff';c.fillRect(a.x-.05*s,a.y-top*s,.1*s,top*s);c.fillRect(b.x-.05*s,b.y-top*s,.1*s,top*s);
    const n=6,w=(b.x-a.x)/n;for(let k=0;k<n;k++){c.fillStyle=k%2?'#fff':q.c;c.fillRect(a.x+k*w,a.y-top*s,w+1,(top-bot)*s);}
    c.fillStyle='rgba(0,0,0,.12)';c.fillRect(a.x,a.y-bot*s,b.x-a.x,.06*s);
    for(let k=0;k<n;k++){c.fillStyle=k%2?q.c:'#ffd84a';c.beginPath();c.moveTo(a.x+k*w,a.y-bot*s);c.lineTo(a.x+(k+1)*w,a.y-bot*s);c.lineTo(a.x+(k+.5)*w,a.y-(bot-.22)*s);c.closePath();c.fill();}
    return;}
  if(q.k==='cart'){drawBox(x,q.z,q.len,2.3,q.c);const p=proj(x,2.3,q.z);if(p){const r=LANE*.55*p.s;for(let k=0;k<4;k++){c.fillStyle=k%2?'#fff':q.c;c.beginPath();c.moveTo(p.x,p.y-r*.5);c.arc(p.x,p.y+r*.05,r,Math.PI+k*Math.PI/4,Math.PI+(k+1)*Math.PI/4);c.closePath();c.fill();}}return;}
  if(q.k==='train'){for(let k=3;k>=0;k--){const z=q.z+k*2.3;const p=proj(x,0,z);if(!p)continue;sprite(I.tube,p,.75,Math.sin(t*3+q.ph+k)*.05);
      const rim=I[q.rider];if(k===0&&rim&&rim.width)sprite(rim,proj(x,.45,z),1.1);else if(k>0)sprite(I[['gator_h_front','shark_h_front','crab_h_front','gull_h_front'][(k+(q.ph*3|0))%4]],proj(x,.45,z),.95);}
    return;}
}
function drawBox(x,z,len,h,col){const c=MW.ctx,w=LANE*.44;
  const P=(xx,yy,zz)=>proj(xx,yy,zz),f=[P(x-w,0,z),P(x+w,0,z),P(x+w,1.45,z),P(x-w,1.45,z)];if(f.some(p=>!p))return;const s=f[0].s;
  // top of the cart going back
  const tp=[P(x-w,1.45,z),P(x+w,1.45,z),P(x+w,1.45,z+len),P(x-w,1.45,z+len)];c.fillStyle='#fff3d6';c.beginPath();tp.forEach((p,i)=>p&&(i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y)));c.closePath();c.fill();
  // front of the cart: colored body, white counter stripe, wheels, sign
  c.fillStyle=col;c.beginPath();f.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();
  c.fillStyle='#fff';c.fillRect(f[3].x,f[3].y,f[2].x-f[3].x,.16*s);
  c.fillStyle='#3b2a5a';for(const k of [-.62,.62]){c.beginPath();c.arc(f[0].x+(f[1].x-f[0].x)*(.5+k*.5)+(k<0?.28:-.28)*s,f[0].y,.22*s,0,Math.PI*2);c.fill();}
  const m=P(x,.78,z);if(m){c.fillStyle='#fff';c.font='700 '+Math.max(8,.4*s)+'px Fredoka,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('SNACKS',m.x,m.y);c.textBaseline='alphabetic';}
  // little posts and a striped awning with a scalloped edge
  const a1=P(x-w,2.45,z),a2=P(x+w,2.45,z);if(!a1||!a2)return;c.fillStyle='#fff';c.fillRect(f[3].x+.04*s,a1.y,.08*s,f[3].y-a1.y);c.fillRect(f[2].x-.12*s,a2.y,.08*s,f[2].y-a2.y);
  const n=6,ww=(a2.x-a1.x)/n,ah=.42*s;for(let k=0;k<n;k++){c.fillStyle=k%2?'#fff':col;c.fillRect(a1.x+k*ww,a1.y-ah,ww+1,ah);c.beginPath();c.arc(a1.x+(k+.5)*ww,a1.y,ww/2,0,Math.PI);c.fill();}
}
function drawGate(q){const c=MW.ctx,a=proj(-TW-.3,0,q.z),b=proj(TW+.3,0,q.z);if(!a||!b)return;const s=a.s,h=4.6;
  c.fillStyle='#8a5cf6';c.fillRect(a.x-.35*s,a.y-h*s,.7*s,h*s);c.fillRect(b.x-.35*s,b.y-h*s,.7*s,h*s);
  const cols=['#ff5f7a','#ffb347','#ffe066','#6bdc8b','#5bc0eb','#b388eb'],cx=(a.x+b.x)/2,rw=(b.x-a.x)/2;
  cols.forEach((col,i)=>{c.strokeStyle=col;c.lineWidth=.22*s;c.beginPath();c.ellipse(cx,a.y-h*s,rw-i*.2*s,1.6*s-i*.2*s,0,Math.PI,0);c.stroke();});
  const bw=Math.min(rw*1.5,(q.label||o.destName).length*.36*s+1.2*s),bh=.9*s,by=a.y-(h+1.9)*s;
  c.fillStyle='#fff';c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(2,.08*s);c.beginPath();c.rect(cx-bw/2,by,bw,bh);c.fill();c.stroke();
  c.fillStyle='#ff4f9a';c.font='700 '+Math.max(10,.55*s)+'px Fredoka,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(o.destName,cx,by+bh/2);c.textBaseline='alphabetic';}
function drawPlayer(){
  const c=MW.ctx,img=MW.charImg(py>.12&&boostT<=0&&MW.hasPose(MW.save.char,'jump')?'jump':'back')||MW.charImg('back');const p=proj(px,0,pz);if(!p)return;
  // shadow on the boardwalk
  c.fillStyle='rgba(30,40,90,.22)';c.beginPath();c.ellipse(p.x,p.y,.55*p.s*(1-Math.min(.5,py/6)),.12*p.s,0,0,Math.PI*2);c.fill();
  const fy=proj(px,py,pz);if(!img||!img.width||!fy)return;
  const run=py<=.01&&slideT<=0&&boostT<=0&&phase==='run',bob=run?Math.abs(Math.sin(t*11))*.09:0;
  let sy=1,sx=1,rot=lean*.16+(run?Math.sin(t*11)*.05:0);
  const sliding=slideT>0;if(sliding){rot=-.06;if(Math.random()<.6)MW.splashAt(p.x+rnd(-26,26),p.y-6,1);}
  if(py>.01&&boostT<=0){rot+=-.08;sy=1.04;}
  if(crashT>0){rot+=Math.sin(t*30)*.18;}
  const h=PH*fy.s,w=h*img.width/img.height,blink=inv>0&&crashT<=0&&Math.floor(inv*12)%2;
  if(sliding){// sliding low through the water: she sinks down (same shape, not squashed) with a big splash in front
    const dip=h*.44*Math.min(1,(.8-slideT)*8,slideT*8+.2);c.save();c.globalAlpha=blink?.45:1;c.beginPath();c.rect(fy.x-w,fy.y-h*1.2,w*2,h*1.2-h*.02);c.clip();c.translate(fy.x,fy.y+dip);c.rotate(rot);c.drawImage(img,-w/2,-h,w,h);c.restore();
    c.save();c.translate(fy.x,fy.y);c.fillStyle='rgba(255,255,255,.92)';c.strokeStyle='rgba(91,192,235,.95)';c.lineWidth=Math.max(2,w*.05);
    for(let i=-2;i<=2;i++){const sw=w*(.34-Math.abs(i)*.04),sh=h*(.22-Math.abs(i)*.04)*(1+.15*Math.sin(t*20+i));c.beginPath();c.ellipse(i*w*.2,-sh*.35,sw*.5,sh,0,Math.PI,0);c.fill();c.stroke();}
    c.restore();}
  else{c.save();c.globalAlpha=blink?.45:1;c.translate(fy.x,fy.y-bob*fy.s);c.rotate(rot);c.scale(sx,sy);c.drawImage(img,-w/2,-h,w,h);c.restore();}
  if(shield){c.strokeStyle='rgba(170,225,255,.9)';c.lineWidth=4;c.fillStyle='rgba(190,235,255,.22)';c.beginPath();c.ellipse(fy.x,fy.y-h*.5,w*.85,h*.62,0,0,Math.PI*2);c.fill();c.stroke();}
  if(magT>0){c.strokeStyle='rgba(255,79,154,'+(.4+.3*Math.sin(t*10))+')';c.lineWidth=3;c.beginPath();c.arc(fy.x,fy.y-h*.5,h*.75,0,Math.PI*2);c.stroke();}
  if(window.Sidekicks)Sidekicks.draw2d(c,dashKickDraw());
  else{const pim=boostT>0?MW.IMG.pup_fly:(pupT>0?MW.IMG.pup_toss:MW.IMG.pup_back);if(pim&&pim.width){const ph=h*(boostT>0?.5:.42),pw=ph*pim.width/pim.height;
    if(boostT>0)c.drawImage(pim,fy.x-pw/2,fy.y-h-ph*.85+Math.sin(t*6)*4,pw,ph);else c.drawImage(pim,fy.x+w*.55-pw/2,fy.y-h*1.05+Math.sin(t*3)*6,pw,ph);}}
}
function takeDashCoin(q){if(!q||q.taken)return;q.taken=true;q.gone=true;q.claim=null;coins++;MW.save.wallet++;MW.updHUD();MW.sfx.coin();}
function dashKickHome(id){
  if(id==='bob')return boostT>0?{x:px,y:py+2.15,z:pz}:{x:px-1.12,y:py+1.05+Math.sin(t*3)*.08,z:pz-.12};
  if(id==='fairy')return {x:px+.72+Math.cos(t*1.8)*.08,y:py+2.12+Math.sin(t*2.5)*.1,z:pz-.35};
  return {x:px+1.02,y:.52+Math.sin(t*3.1)*.05,z:pz-.42};}
function dashKickDraw(){return {t,water:true,face:1,mayaFace:1,
  toScreen:(x,y,z)=>proj(x,y,z==null?pz:z),
  h:(k,p)=> (k.id==='bob'?.78:k.id==='fairy'?.9:1.0)*p.s,
  img:{bob:boostT>0?'pup_fly':pupT>0?'pup_toss':'pup_back'},
  dip:true,dipAmt:.28,
  ripple:(c,p,h)=>{c.save();c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=Math.max(1.5,h*.04);c.beginPath();c.ellipse(p.x,p.y-h*.06,h*.4,h*.1,0,0,Math.PI*2);c.stroke();c.restore();}};}
function tickDashKicks(dt){if(!window.Sidekicks||phase!=='run')return;const items=[];
  for(const q of objs){if(q.gone||q.k!=='coin')continue;if(q.z<pz-1||q.z>pz+18)continue;const qx=q.mx!==undefined?q.mx:laneX(q.lane);
    items.push({x:qx,y:q.y||.6,z:q.z,kind:'coin',claim:q.claim,live:()=>!q.gone,grab:()=>takeDashCoin(q),ref:q});}
  Sidekicks.tick(dt,{t,dim:3,water:true,face:1,player:{x:px,y:py+.7,z:pz},home:id=>dashKickHome(id),items,reach:4.2,skip:.8,grabR:.55,zip:10});
  for(const it of items)if(it.ref)it.ref.claim=it.claim;}
window.SplashDash={start,update,render,down,move:moveP,up,key,special,get phase(){return phase;},get coins(){return coins;},get dist(){return dist();},
  // test hooks
  _skip(f){pz=goal?goal*f:pz+f;},_god(){inv=1e9;},_state(){return {pz:Math.round(pz),v:+v.toFixed(1),lane,py:+py.toFixed(2),slide:slideT>0,coins,bumps,phase,objs:objs.length,mag:magT>0,shield,boost:boostT>0};}};
})();
