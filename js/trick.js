/* Trick Ramp — slide down the tower, launch off the ramp, do tricks in the air, splash into the pool.
   5 jumps a round. Swipe up = backflip, swipe down = front flip, swipe left/right = spin, tap = star pose.
   Tap right at the glowing lip for a super launch. Bob's button = float a little longer (once a jump).
   Talks to the park only through window.MW. */
(function(){
'use strict';
const MW=window.MW;
const G=12,ROUNDS=5,POOL0=33,POOL1=92,LIP={x:30,y:5},ANG=42*Math.PI/180,TRICK_T=.5;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v;
// the slide: a curve from the tower top down and up the ramp, sampled into points with distances
const PATH=(()=>{const pts=[],bez=(p0,p1,p2,p3,t)=>{const u=1-t;return {x:u*u*u*p0.x+3*u*u*t*p1.x+3*u*t*t*p2.x+t*t*t*p3.x,y:u*u*u*p0.y+3*u*u*t*p1.y+3*u*t*t*p2.y+t*t*t*p3.y};};
  for(let i=0;i<=60;i++)pts.push(bez({x:3,y:22},{x:10,y:22},{x:14,y:2.6},{x:24,y:2.2},i/60));
  for(let i=1;i<=20;i++){const t=i/20,u=1-t;pts.push({x:u*u*24+2*u*t*27.4+t*t*LIP.x,y:u*u*2.2+2*u*t*2.4+t*t*LIP.y});}
  let d=0;pts[0].d=0;for(let i=1;i<pts.length;i++){d+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);pts[i].d=d;}
  return pts;})();
const LEN=PATH[PATH.length-1].d;
function along(s){s=clamp(s,0,LEN);let i=1;while(i<PATH.length-1&&PATH[i].d<s)i++;const a=PATH[i-1],b=PATH[i],t=(s-a.d)/Math.max(1e-6,b.d-a.d);
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,ang:Math.atan2(b.y-a.y,b.x-a.x)};}

let done={},phase='ready',round=0,score=0,jumpScore=0,t=0,ph=0,s=0,sv=0,px=3,py=22,vx=0,vy=0,rot=0,spinX=1,trick=null,tq=[],used={},great=false,floatT=0,floated=false,
  camX=0,camY=0,sw=null,splashT=0,best=0,coinsGot=0,pupT=0,started=false,shake=0,lipFx=0;
function start(){phase='ready';round=0;score=0;coinsGot=0;t=0;best=MW.save.trickBest||0;started=true;if(window.Sidekicks)Sidekicks.reset('trick');resetJump();hud();}
function resetJump(){phase='ready';ph=0;s=0;sv=0;const a=along(0);px=a.x;py=a.y;vx=vy=0;rot=0;spinX=1;trick=null;tq=[];used={};done={};great=false;floatT=0;floated=false;jumpScore=0;splashT=0;MW.magicCool(false);}
function hud(){MW.setLabel('Trick Ramp · Jump '+Math.min(ROUNDS,round+1)+' of '+ROUNDS+' · '+score+' points');}

/* ---------- controls ---------- */
function tap(){
  if(phase==='ready'){phase='slide';ph=0;sv=0;MW.sfx.whoosh();MW.hideHint();return;}
  if(phase==='slide'){const u=s/LEN;if(u>.8&&!great){great=true;lipFx=1;MW.sfx.candy();MW.say('Super launch!',MW.W/2,MW.H*.3,'#ffe066',40);}return;}
  if(phase==='air')doTrick('star');}
function doTrick(k){if(phase!=='air')return;if(trick){if(tq.length<1)tq.push(k);return;}trick={k,t:0};used[k]=1;MW.sfx.hop();}
function down(e){sw={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),acted:false};}
function moveP(e){if(!sw||e.pointerId!==sw.id||sw.acted)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y,th=Math.max(24,Math.min(MW.W,MW.H)*.04);
  if(Math.abs(dx)<th&&Math.abs(dy)<th)return;
  if(phase==='air'){if(Math.abs(dx)>Math.abs(dy))doTrick('spin');else doTrick(dy<0?'back':'front');}
  else tap();
  sw.acted=true;sw.x=e.clientX;sw.y=e.clientY;}
function up(e){if(!sw||e.pointerId!==sw.id)return;if(!sw.acted)tap();sw=null;}
function key(code){if(code==='Space'||code==='Enter')tap();else if(code==='ArrowUp'||code==='KeyW')phase==='air'?doTrick('back'):tap();
  else if(code==='ArrowDown'||code==='KeyS')phase==='air'?doTrick('front'):tap();else if(code==='ArrowLeft'||code==='ArrowRight'||code==='KeyA'||code==='KeyD')phase==='air'?doTrick('spin'):tap();
  else if(code==='KeyX'||code==='KeyJ')special();}
function special(){if(phase!=='air'||floated)return;floated=true;floatT=1.1;pupT=1.1;MW.magicCool(true);MW.sfx.toss();MW.say(MW.pupName()+' holds you up!',MW.W/2,MW.H*.28,'#ffe066',32);}

/* ---------- each frame ---------- */
const PTS={spin:100,back:150,front:150,star:50},NAMES={spin:'Spin!',back:'Backflip!',front:'Front flip!',star:'Star pose!'};
function update(dt){if(!started)return;t+=dt;ph+=dt;shake=Math.max(0,shake-dt);lipFx=Math.max(0,lipFx-dt);pupT=Math.max(0,pupT-dt);
  if(phase==='slide'){sv+=(4.5+9*Math.max(0,Math.sin(-along(s).ang)))*dt;s+=sv*dt;
    const a=along(s);px=a.x;py=a.y;rot=-a.ang;if(Math.random()<.5)MW.splashAt(...toScr(px,py),1);
    if(s>=LEN){phase='air';ph=0;const v=(13.5+round*.7)*(great?1.3:1);vx=v*Math.cos(ANG);vy=v*Math.sin(ANG);rot=-ANG*.6;MW.sfx.whoosh();shake=.15;
      if(great)MW.burst(...toScr(px,py),30,['#ffe066','#ff6fa8','#5bc0eb','#fff'],420);}}
  else if(phase==='air'){const g=floatT>0?G*.35:G;floatT=Math.max(0,floatT-dt);if(floatT<=0&&floated)MW.magicCool(true);
    vy-=g*dt;px+=vx*dt;py+=vy*dt;
    if(trick){trick.t+=dt;const f=clamp(trick.t/TRICK_T,0,1);
      if(trick.k==='back')rot=-f*Math.PI*2;else if(trick.k==='front')rot=f*Math.PI*2;else if(trick.k==='spin')spinX=Math.cos(f*Math.PI*2);
      if(f>=1){jumpScore+=PTS[trick.k];done[trick.k]=1;const p=toScr(px,py);MW.say(NAMES[trick.k]+' +'+PTS[trick.k],p[0],p[1]-MW.H*.12,'#fff',30);MW.sfx.coin();rot=0;spinX=1;trick=tq.length?{k:tq.shift(),t:0}:null;if(trick)used[trick.k]=1;}}
    else{rot+=(0-rot)*Math.min(1,dt*3);}
    const water=px>POOL0&&px<POOL1?0:.6;
    if(py<=water+.2){splash(px>POOL0&&px<POOL1);}}
  else if(phase==='splash'){splashT+=dt;py=Math.max(-1.1,py-dt*2);if(splashT>1.6){round++;if(round>=ROUNDS){phase='done';finish();}else resetJump();}}
  // camera follows her
  const k=scale(),vw=MW.W/k,vh=MW.H/k;camX+=(clamp(px-vw*.38,-2,POOL1+6-vw)-camX)*(1-Math.exp(-dt*(phase==='air'?7:4.5)));
  camY+=(Math.max(0,py-vh*.45)-camY)*(1-Math.exp(-dt*6));
  tickTrickKicks(dt);hud();}
function tickTrickKicks(dt){if(!window.Sidekicks||!started)return;Sidekicks.tick(dt,{t,dim:2,water:phase==='splash'||py<.4,face:1,player:{x:px,y:py},home:id=>{
  if(id==='bob')return {x:px-(pupT>0?0:.95),y:py+(pupT>0?1.55:1.15)+Math.sin(t*5)*.08};
  if(id==='fairy')return {x:px+.95+Math.cos(t*1.8)*.1,y:py+1.7+Math.sin(t*2.4)*.1};
  return {x:px+1.35,y:Math.min(py,.15)};},items:[],reach:2,skip:.4,grabR:.3,zip:6});}
function splash(inPool){const p=toScr(px,inPool?0:.6),mid=!!trick;
  const combo=Object.keys(done).length,trickPts=jumpScore;let bonus=0,msg;
  if(!inPool)msg='Missed the pool!';
  else if(mid){msg='Belly flop!';MW.sfx.bump();}
  else{bonus=trickPts?100:50;msg=trickPts?'Perfect splash!':'Splash!';}
  jumpScore=trickPts*Math.max(1,combo)+bonus;score+=jumpScore;
  const c=Math.round(jumpScore/100);if(c){MW.save.wallet+=c;coinsGot+=c;MW.updHUD();}
  MW.sfx.splash();MW.splashAt(p[0],p[1],inPool?50:15);shake=.3;
  MW.say(msg,MW.W/2,MW.H*.24,mid?'#ffc2dc':'#bff0ff',44);
  if(jumpScore)MW.say('+'+jumpScore+(combo>1?'  ('+combo+' tricks x'+combo+')':''),MW.W/2,MW.H*.33,'#ffe066',34);
  if(mid)MW.say('Finish your trick before you hit the water!',MW.W/2,MW.H*.42,'#fff',22);
  phase='splash';splashT=0;trick=null;tq=[];rot=0;spinX=1;MW.magicCool(false);}
function finish(){const nb=score>best;if(nb){MW.save.trickBest=score;}MW.persist();MW.done({kind:'tricks',score,best:Math.max(best,score),newBest:nb,coins:coinsGot});}

/* ---------- drawing ---------- */
const scale=()=>Math.min(MW.H/15,MW.W/11);
function toScr(x,y){const k=scale();return [(x-camX)*k,MW.H*.9-(y-camY)*k];}
function render(){const c=MW.ctx,W=MW.W,H=MW.H,k=scale();
  c.save();if(shake>0)c.translate(rnd(-1,1)*shake*12,rnd(-1,1)*shake*12);
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2f9cf5');g.addColorStop(.6,'#9fdcff');g.addColorStop(1,'#d9f3ff');c.fillStyle=g;c.fillRect(0,0,W,H);
  // the park far away (moves slowly)
  const im=MW.IMG.horizon;const gy=toScr(0,0)[1];if(im&&im.width){const hh=Math.min(H*.32,W*.25),hw=hh*im.width/im.height,off=((camX*k*.15%hw)+hw)%hw;for(let x=-off-hw;x<W;x+=hw)c.drawImage(im,x,gy-hh-6*k*0+2,hw+1,hh);}
  // deck
  c.fillStyle='#efdcb6';c.fillRect(0,gy,W,H-gy);c.fillStyle='rgba(255,255,255,.35)';for(let x=Math.floor(camX/2)*2;x<camX+W/k+2;x+=2){const sx=toScr(x,0)[0];c.fillRect(sx,gy,2,H-gy);}
  drawPool(c,k);drawTower(c,k);drawSlide(c,k);drawCrowd(c,k);drawPlayer(c,k);
  if(phase==='ready'){big('Tap to slide!',H*.74);small('Jump '+(round+1)+' of '+ROUNDS,H*.82);}
  if(phase==='slide'&&s/LEN>.72&&!great){const p=toScr(LIP.x,LIP.y);c.strokeStyle='rgba(255,224,102,'+(.5+.5*Math.sin(t*14))+')';c.lineWidth=6;c.beginPath();c.arc(p[0],p[1],1.6*k,0,Math.PI*2);c.stroke();big('Tap now!',H*.74);}
  MW.drawParts();
  c.restore();}
function big(txt,y){const c=MW.ctx;c.font='700 '+Math.round(Math.min(MW.W,MW.H)*.085)+'px Fredoka,sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=8;c.strokeStyle='#3b2a5a';c.strokeText(txt,MW.W/2,y);c.fillStyle='#fff';c.fillText(txt,MW.W/2,y);}
function small(txt,y){const c=MW.ctx;c.font='700 '+Math.round(Math.min(MW.W,MW.H)*.045)+'px Fredoka,sans-serif';c.textAlign='center';c.lineWidth=6;c.strokeStyle='#3b2a5a';c.strokeText(txt,MW.W/2,y);c.fillStyle='#ffe066';c.fillText(txt,MW.W/2,y);}
function drawPool(c,k){const a=toScr(POOL0,0),b=toScr(POOL1,0),depth=2.6*k;
  c.fillStyle='#ffffff';c.fillRect(a[0]-.6*k,a[1]-.6*k,.6*k,depth+.6*k);c.fillRect(b[0],b[1]-.6*k,.6*k,depth+.6*k);
  const wg=c.createLinearGradient(0,a[1],0,a[1]+depth);wg.addColorStop(0,'#46c3f3');wg.addColorStop(1,'#1f8fd0');c.fillStyle=wg;c.fillRect(a[0],a[1]-.25*k,b[0]-a[0],depth+.25*k);
  c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=Math.max(2,.12*k);c.beginPath();for(let x=a[0];x<=b[0];x+=6){const y=a[1]-.25*k+Math.sin(x*.05+t*3)*.08*k;x===a[0]?c.moveTo(x,y):c.lineTo(x,y);}c.stroke();
  for(let lx=POOL0+6;lx<POOL1;lx+=1.2){const p=toScr(lx,0);c.fillStyle=Math.floor(lx)%2?'#ff5fa2':'#fff';c.beginPath();c.arc(p[0],p[1]-.2*k+Math.sin(t*2+lx)*.05*k,.18*k,0,Math.PI*2);c.fill();}}
function drawTower(c,k){const base=toScr(0,0),top=toScr(0,22);
  c.strokeStyle='#ffffff';c.lineWidth=Math.max(3,.35*k);c.lineCap='round';
  for(const x of [.6,4]){const a=toScr(x,0),b=toScr(x,22.4);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();}
  c.strokeStyle='rgba(179,136,255,.9)';c.lineWidth=Math.max(2,.18*k);for(let y=2;y<22;y+=3){const a=toScr(.6,y),b=toScr(4,y+3);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();const d=toScr(.6,y+3),e=toScr(4,y);c.beginPath();c.moveTo(d[0],d[1]);c.lineTo(e[0],e[1]);c.stroke();}
  const p=toScr(-.4,22.4),q=toScr(4.8,22.4);c.fillStyle='#ff7fbf';c.fillRect(p[0],p[1],q[0]-p[0],.6*k);c.strokeStyle='#3b2a5a';c.lineWidth=2;c.strokeRect(p[0],p[1],q[0]-p[0],.6*k);
  const f=toScr(1.2,26.5),fp=toScr(1.2,22.6);c.strokeStyle='#fff';c.lineWidth=Math.max(2,.12*k);c.beginPath();c.moveTo(fp[0],fp[1]);c.lineTo(f[0],f[1]);c.stroke();
  c.fillStyle='#ffd84a';c.beginPath();c.moveTo(f[0],f[1]);c.lineTo(f[0]+1.6*k,f[1]+.5*k+Math.sin(t*4)*.1*k);c.lineTo(f[0],f[1]+1*k);c.closePath();c.fill();}
function drawSlide(c,k){
  // ramp body under the last part of the slide
  const r0=toScr(22,0),rl=toScr(LIP.x,LIP.y),rb=toScr(LIP.x,0);c.fillStyle='#8a5cf6';c.beginPath();c.moveTo(r0[0],r0[1]);
  for(const p of PATH)if(p.x>=22){const q=toScr(p.x,p.y);c.lineTo(q[0],q[1]);}c.lineTo(rb[0],rb[1]);c.closePath();c.fill();
  c.fillStyle='#fff';c.font='700 '+Math.max(9,.7*k)+'px Fredoka,sans-serif';c.textAlign='center';const tl=toScr(27.3,1.1);c.fillText('TRICK RAMP',tl[0],tl[1]);
  // supports under the slide
  c.strokeStyle='#ffffff';c.lineWidth=Math.max(2,.2*k);for(let d=4;d<LEN-6;d+=5){const a=along(d),p=toScr(a.x,a.y),b=toScr(a.x,0);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(b[0],b[1]);c.stroke();}
  const line=w=>{c.beginPath();PATH.forEach((p,i)=>{const q=toScr(p.x,p.y);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);});c.lineWidth=w;c.stroke();};
  c.lineCap='round';c.lineJoin='round';c.strokeStyle='#3b2a5a';line(1.15*k+4);c.strokeStyle='#ff7fbf';line(1.15*k);c.strokeStyle='#ffc2e2';line(.45*k);
  c.strokeStyle='rgba(255,255,255,.9)';c.setLineDash([.6*k,1.4*k]);c.lineDashOffset=-t*k*8;line(.18*k);c.setLineDash([]);
  if(lipFx>0){const p=toScr(LIP.x,LIP.y),r=k*(.6+(1-lipFx)*2.4);c.strokeStyle='rgba(255,224,102,'+lipFx+')';c.lineWidth=Math.max(3,.25*k*lipFx);c.beginPath();c.arc(p[0],p[1],r,0,Math.PI*2);c.stroke();
    c.strokeStyle='rgba(255,255,255,'+lipFx*.8+')';c.lineWidth=2;for(let i=0;i<10;i++){const a=i/10*Math.PI*2;c.beginPath();c.moveTo(p[0]+Math.cos(a)*r*.8,p[1]+Math.sin(a)*r*.8);c.lineTo(p[0]+Math.cos(a)*r*1.25,p[1]+Math.sin(a)*r*1.25);c.stroke();}}}
function drawCrowd(c,k){const I=MW.IMG;const put=(im,x,y,h,bob)=>{if(!im||!im.width)return;const p=toScr(x,y),hh=h*k,ww=hh*im.width/im.height;c.drawImage(im,p[0]-ww/2,p[1]-hh+Math.sin(t*3+x)*(bob||0)*k,ww,hh);};
  put(I.gull_h_front,31.6,.6,1.6,.1);put(I.crab_h_front,94.5,.6,1.3,.06);put(I.gator_h_front,97,.6,2.2,.05);put(I.shark_h_front,86,-.3,1.8,.15);}
function drawPlayer(c,k){if(phase==='splash'&&splashT>.15&&splashT<1.2&&py<-.5)return;
  const onSlide=phase==='ready'||phase==='slide';
  const pose=phase==='air'?(trick&&trick.k==='star'?'wave':'jump'):(onSlide?'back':'side'),img=MW.charImg(pose)||MW.charImg(onSlide?'back':'side')||MW.charImg('front');if(!img||!img.width)return;
  const p=toScr(px,py),h=(phase==='air'?1.9:onSlide?2.35:2.1)*k,w=h*img.width/img.height;
  c.save();c.translate(p[0],p[1]-(phase==='air'?h*.5:0));
  if(onSlide){const a=along(s),p2=toScr(px+Math.cos(a.ang),py+Math.sin(a.ang)),travel=Math.atan2(p2[1]-p[1],p2[0]-p[0]);
    c.rotate(travel-Math.PI/2);c.drawImage(img,-w/2,-h*.58,w,h);}
  else{c.rotate(rot);c.scale(spinX,1);if(phase==='air')c.drawImage(img,-w/2,-h/2,w,h);else c.drawImage(img,-w/2,-h,w,h);}
  c.restore();
  if(phase==='air'&&trick&&trick.k==='star'&&Math.random()<.5)MW.burst(p[0],p[1]-h*.5,2,['#ffe066','#fff','#ff9fd0'],160);
  if(window.Sidekicks)Sidekicks.draw2d(c,{t,water:phase==='splash'||py<.4,face:1,mayaFace:1,toScreen:(x,y)=>{const q=toScr(x,y);return {x:q[0],y:q[1],s:1};},
    h:kk=>k*(kk.id==='bob'?.95:kk.id==='fairy'?1.05:1.12),img:{bob:pupT>0?'pup_fly':'pup_front'},dip:true,dipAmt:.24,
    ripple:(c2,p2,hh)=>{c2.save();c2.strokeStyle='rgba(255,255,255,.7)';c2.lineWidth=2;c2.beginPath();c2.ellipse(p2.x,p2.y-hh*.06,hh*.38,hh*.09,0,0,Math.PI*2);c2.stroke();c2.restore();}});
  else{const pim=pupT>0?MW.IMG.pup_fly:MW.IMG.pup_front;if(pim&&pim.width){const ph2=h*.5,pw=ph2*pim.width/pim.height,bx=p[0]-(pupT>0?0:w*.9),by=p[1]-h*(pupT>0?1.5:1.15)+Math.sin(t*5)*4;c.drawImage(pim,bx-pw/2,by,pw,ph2);}}}
window.TrickRamp={start,update,render,down,move:moveP,up,key,special,
  _state(){return {phase,round,score,jumpScore,px:+px.toFixed(1),py:+py.toFixed(1),trick:trick&&trick.k,used:Object.keys(used),done:Object.keys(done),great};},_tap:tap,_trick:doTrick};
})();
