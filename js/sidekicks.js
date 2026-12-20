/* Sidekicks — Bob the puppy, a flying fairy, and Maya the mermaid stay beside the player.
   They zip or swoop to nearby coins, stars and treats, then bring the prize in with a sparkle.
   Each ride feeds a small world adapter (home spots, collectibles, grab). Talks to the park through window.MW. */
(function(){
'use strict';
const MW=window.MW;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const KICKS=[
  {id:'bob',reach:4.4,skip:.85,cool:1.15,zip:11,grab:.62,h:1.15},
  {id:'fairy',reach:5.1,skip:.95,cool:1.35,zip:9.2,grab:.7,h:1.28},
  {id:'maya',reach:4.6,skip:.9,cool:1.25,zip:8.4,grab:.66,h:1.32,water:true}];
let mode='',t=0,live=[],sparks=[],texMemo=new Map();
function img(n){const im=MW.IMG[n];return im&&im.width?im:null;}
function fairyPose(k){if(k.job&&k.job.phase==='seek')return 'jump';return (Math.sin(t*2.2+k.ph)>.15)?'front':'side';}
function mayaPose(k){if(k.job&&k.job.phase==='seek')return 'side';return '34';}
function bobImg(k,hint){if(hint)return img(hint);if(k.job)return img('pup_fly');return img('pup_fly')||img('pup_back');}
function kickImg(k,hint){
  if(k.id==='bob')return bobImg(k,hint&&hint.bob);
  if(k.id==='fairy')return img('chars/fairy/'+fairyPose(k))||img('chars/fairy/front');
  return img('chars/mermaid/'+mayaPose(k))||img('chars/mermaid/front');}
function liveTex(im){if(!im||!im.width||!window.GL3D)return null;let x=texMemo.get(im);if(!x){x=GL3D.texFrom(im);texMemo.set(im,x);}return x;}
function dist(a,b,dim){const dx=(a.x||0)-(b.x||0),dy=(a.y||0)-(b.y||0),dz=dim===3?(a.z||0)-(b.z||0):0;return Math.hypot(dx,dy,dz);}
function copy(p){return {x:p.x||0,y:p.y||0,z:p.z||0};}
function moveTo(k,tgt,dt,spd){const d=dist(k,tgt,k.dim);if(d<1e-4){k.x=tgt.x;k.y=tgt.y;k.z=tgt.z||0;return 0;}
  const step=Math.min(d,spd*dt),u=step/d;k.x+=(tgt.x-k.x)*u;k.y+=(tgt.y-k.y)*u;k.z+=((tgt.z||0)-(k.z||0))*u;return d-step;}
function follow(k,home,dt,rate){const u=1-Math.exp(-dt*(rate||6));k.x=lerp(k.x,home.x,u);k.y=lerp(k.y,home.y,u);k.z=lerp(k.z||0,home.z||0,u);}
function sparkAt(p,kind){const n=kind==='star'||kind==='treat'?12:7,cols=kind==='star'?['#ffe066','#fff','#ffb347']:kind==='treat'?['#ff9fd0','#ffe066','#fff']:['#ffd23f','#fff6b8','#fff'];
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=.6+Math.random()*1.8;sparks.push({x:p.x,y:p.y,z:p.z||0,vx:Math.cos(a)*s,vy:.8+Math.random()*1.6,vz:Math.sin(a)*s,life:.55+Math.random()*.25,max:.7,c:cols[i%cols.length]});}
  if(sparks.length>80)sparks.splice(0,sparks.length-80);}
function reset(next){mode=next||'';t=0;sparks=[];live=KICKS.map((d,i)=>({id:d.id,x:0,y:0,z:0,ph:i*2.1,cool:.4+i*.2,job:null,dim:2,reach:d.reach,skip:d.skip,coolMax:d.cool,zip:d.zip,grab:d.grab,h:d.h,water:!!d.water,face:1}));}
function active(w){return live.filter(k=>!k.water||w.water);}
function itemPos(it){return {x:it.x,y:it.y,z:it.z||0};}
function tryClaim(k,w){let best=null,bd=1e9;const pl=w.player;
  for(const it of w.items||[]){if(!it||!it.live||!it.live()||it.claim)continue;
    const ip=itemPos(it),dP=dist(pl,ip,w.dim||2);if(dP>(w.reach||k.reach)||dP<(w.skip||k.skip))continue;
    const dK=dist(k,ip,w.dim||2);if(dK<bd){bd=dK;best=it;}}
  if(!best)return;best.claim=k.id;k.job={item:best,phase:'seek'};}
function tick(dt,w){if(!w||!live.length)return;t=w.t||t+dt;const dim=w.dim||2;
  for(const q of sparks){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=(q.vz||0)*dt;q.vy-=(dim===3?2.4:18)*dt;}
  sparks=sparks.filter(q=>q.life>0);
  for(const k of live){k.dim=dim;k.face=w.face||k.face||1;
    const on=!k.water||w.water;if(!on){k.job=null;continue;}
    const home=w.home(k.id,t,k);if(!home)continue;
    if(k.x===0&&k.y===0&&k.z===0){k.x=home.x;k.y=home.y;k.z=home.z||0;}
    if(k.job){const it=k.job.item;if(!it.live||!it.live()){if(it)it.claim=null;k.job=null;k.cool=.2;follow(k,home,dt,7);continue;}
      if(k.job.phase==='seek'){const left=moveTo(k,itemPos(it),dt,w.zip||k.zip);
        if(left<=(w.grabR||k.grab)){it.claim=null;try{it.grab();}catch(e){}sparkAt(itemPos(it),it.kind);k.job.phase='back';k.hold=.18;}}
      else{k.hold=Math.max(0,(k.hold||0)-dt);if(k.hold>0)continue;moveTo(k,home,dt,(w.zip||k.zip)*.92);
        if(dist(k,home,dim)<.28){k.job=null;k.cool=k.coolMax;}}}
    else{k.cool=Math.max(0,k.cool-dt);follow(k,home,dt,k.id==='fairy'?5.2:6.4);if(k.cool<=0)tryClaim(k,w);}}}
function poseFlip(k,w){if(k.id==='bob')return (w.face||1)<0?1:0;
  if(k.id==='fairy')return fairyPose(k)==='side'&&(k.job?((k.job.item.x||0)<k.x): (w.face||1)<0)?1:0;
  return mayaPose(k)==='side'&&((k.job&&(k.job.item.x||0)<k.x)||(!k.job&&(w.mayaFace||1)<0))?1:0;}
function draw2d(c,w){if(!c||!w)return;const to=w.toScreen||((x,y)=>({x,y,s:1}));
  for(const k of active(w)){const im=kickImg(k,w.img);if(!im)continue;const p=to(k.x,k.y,k.z);if(!p)continue;
    const h=(w.h?w.h(k,p):k.h*(p.s||1)),ww=h*im.width/im.height,bob=k.id==='fairy'?Math.sin(t*5+k.ph)*h*.06:k.id==='maya'?Math.sin(t*3.4+k.ph)*h*.05:Math.sin(t*4+k.ph)*h*.04;
    if(k.id==='maya'&&w.ripple)w.ripple(c,p,h);
    if(k.id==='bob'&&w.water&&w.floatBob)w.floatBob(c,p,h);
    if(k.id==='fairy'){c.save();c.globalAlpha=.55;for(let i=0;i<3;i++){const a=t*3+i*2.1+k.ph;c.fillStyle=i%2?'#ffe9ff':'#fff6b8';c.beginPath();c.arc(p.x+Math.cos(a)*h*.42,p.y-h*.55+Math.sin(a*1.3)*h*.18,Math.max(1.4,h*.045),0,Math.PI*2);c.fill();}c.restore();}
    c.save();c.translate(p.x,p.y-bob);if(poseFlip(k,w))c.scale(-1,1);
    if(k.id==='maya'&&w.dip){c.beginPath();c.rect(-ww,-h,ww*2,h*(1-(w.dipAmt||.22)));c.clip();}
    c.drawImage(im,-ww/2,-h,ww,h);c.restore();}
  drawSparks2d(c,w);}
function drawSparks2d(c,w){const to=w.toScreen||((x,y)=>({x,y,s:1}));
  for(const q of sparks){const p=to(q.x,q.y,q.z);if(!p)continue;const a=clamp(q.life/q.max,0,1),r=Math.max(2,(p.s||1)*5)*(.6+a);
    c.save();c.globalAlpha=a;c.fillStyle=q.c;c.beginPath();c.moveTo(p.x,p.y-r);c.quadraticCurveTo(p.x,p.y,p.x+r,p.y);c.quadraticCurveTo(p.x,p.y,p.x,p.y+r);c.quadraticCurveTo(p.x,p.y,p.x-r,p.y);c.quadraticCurveTo(p.x,p.y,p.x,p.y-r);c.fill();c.restore();}}
function add3d(add,w){if(!add||!w)return;
  for(const k of active(w)){const im=kickImg(k,w.img);const tx=liveTex(im);if(!tx)continue;
    const h=w.h?w.h(k):k.h,bob=k.id==='fairy'?Math.sin(t*4.4+k.ph)*.12:k.id==='maya'?Math.sin(t*3.2+k.ph)*.06:Math.sin(t*4+k.ph)*.08;
    if(k.id==='bob'&&w.water&&w.tubeTex)add(w.tubeTex,[k.x,Math.max(.42,(w.waterY||.5)+bob*.3),k.z],.72,{stand:1});
    if(k.id==='maya'&&w.sparkTex){add(w.sparkTex,[k.x,.28,k.z],.7,{a:.55,tn:[.75,.92,1]});add(w.sparkTex,[k.x-.25,.22,k.z+.2],.45,{a:.4,tn:[.85,.96,1]});}
    if(k.id==='fairy'&&w.sparkTex)for(let i=0;i<3;i++){const a=t*2.6+i*2.1+k.ph;add(w.sparkTex,[k.x+Math.cos(a)*.38,k.y+.15+Math.sin(a*1.4)*.12,k.z+Math.sin(a)*.38],.28,{a:.7,tn:i%2?[1,.85,1]:[1,.95,.6]});}
    let flip=0,poseIm=im;
    if(k.id!=='bob'&&w.viewPose){const face=w.faceDir||[0,1],vp=w.viewPose(face,k.id==='fairy'?'fairy':'maya');if(vp){flip=vp.flip||0;const nim=img(vp.art);if(nim){poseIm=nim;}}}
    const ntx=poseIm===im?tx:liveTex(poseIm)||tx;
    add(ntx,[k.x,k.y+bob,k.z],h,{flip,stand:1,lit:1,rot:k.id==='fairy'?Math.sin(t*2+k.ph)*.08:0});}
  if(w.sparkTex)for(const q of sparks)add(w.sparkTex,[q.x,q.y,q.z],.32*(q.life/q.max+.3),{a:Math.min(1,q.life/q.max*1.4),tn:q.c==='#ffe066'?[1,.9,.4]:[1,.95,.7]});}
function get(id){return live.find(k=>k.id===id)||null;}
function viewArt(id,face,cam,pos){const pack=id==='fairy'?{back:'chars/fairy/back',front:'chars/fairy/front',side:'chars/fairy/side',jump:'chars/fairy/jump'}:{back:'chars/mermaid/back',front:'chars/mermaid/front',side:'chars/mermaid/side'};
  if(!cam||!pos)return {art:pack.front,flip:0};
  let fx=face[0]||0,fz=face[1]||0,fl=Math.hypot(fx,fz)||1;fx/=fl;fz/=fl;
  let cx=cam[0]-pos[0],cz=cam[2]-pos[2],cl=Math.hypot(cx,cz);if(cl<1e-3)return {art:pack.back,flip:0};
  cx/=cl;cz/=cl;const dot=fx*cx+fz*cz,onRight=(-fz*cx+fx*cz)>0;
  let art;if(dot>.42)art=pack.front;else if(dot<-.42)art=pack.back;else art=pack.side;
  return {art,flip:art===pack.side&&onRight?1:0};}
window.Sidekicks={reset,tick,draw2d,add3d,get,viewArt,sparkAt,
  get sparks(){return sparks;},
  _state(){return {mode,kicks:live.map(k=>({id:k.id,x:+k.x.toFixed(2),y:+k.y.toFixed(2),z:+(k.z||0).toFixed(2),job:k.job&&k.job.phase,cool:+k.cool.toFixed(2)}))};}};
})();
