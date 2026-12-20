/* Lazy River — the way around the park, in 3D.
   Ellie floats a big loop in her tube with her friends floating beside her, empty tubes bobbing along and prizes
   on the water. Every ride has a stop: when she floats past one, a big button pops up ("Get off at Adventure Cave").
   The high rides (Tornado Funnel, Trick Ramp, Super Slide, Ferris Wheel) are reached by geysers that blast her up.
   Drag left and right to steer. Bob's button paddles her faster for a few seconds.
   Uses GL3D for drawing; talks to the park only through window.MW (MW.riverStop(id) when she gets off). */
(function(){
'use strict';
const MW=window.MW,G=window.GL3D,V=G.V,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const HW=5.5,LANE=HW-1.1;
const CTRL=[[0,0],[34,-9],[68,-3],[90,20],[85,50],[62,70],[30,72],[3,85],[-29,78],[-55,59],[-65,29],[-53,3],[-27,-8]];
/* stops around the loop: f = how far round, side = which bank (1 right, -1 left) */
const STOPS=[
 {id:'cabana',f:0,side:-1,name:'My Cabana',kind:'dock',crop:[9,71]},
 {id:'coaster',f:.08,side:1,name:'Water Coaster',kind:'dock',crop:[50.5,15]},
 {id:'tornado',f:.165,side:-1,name:'Tornado Funnel',kind:'geyser',crop:[90,20]},
 {id:'snack1',f:.245,side:1,name:'Snack Shack',kind:'snack',crop:[14.4,77.7]},
 {id:'cave',f:.325,side:-1,name:'Adventure Cave',kind:'dock',crop:[75,45]},
 {id:'speed',f:.41,side:1,name:'Trick Ramp',kind:'geyser',crop:[28.5,21]},
 {id:'wave',f:.495,side:-1,name:'Splash Dash Beach',kind:'dock',crop:[15,52]},
 {id:'twisty',f:.58,side:1,name:'Super Slide',kind:'geyser',crop:[10,22]},
 {id:'candy',f:.66,side:-1,name:'Heart Shop',kind:'dock',crop:[77,74]},
 {id:'snack2',f:.74,side:1,name:'Pizza Pier',kind:'snack',crop:null},
 {id:'castle',f:.82,side:-1,name:'Characters',kind:'dock',crop:[47,69]},
 {id:'ferris',f:.905,side:1,name:'Ferris Wheel',kind:'geyser',crop:[74.5,12]}];
const TOWER_COL={tornado:[[1,.45,.75],[.62,.86,1]],speed:[[1,.85,.3],[1,.5,.7]],twisty:[[.62,.46,1],[.3,.85,.9]],ferris:[[1,.7,.3],[.7,.5,1]]};

/* ---------- the path ---------- */
let X=[],Z=[],L=0;
function buildPath(){const pts=[],n=CTRL.length;const cr=(a,b,c,d,t)=>{const t2=t*t,t3=t2*t;return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);};
  for(let i=0;i<n;i++){const p0=CTRL[(i-1+n)%n],p1=CTRL[i],p2=CTRL[(i+1)%n],p3=CTRL[(i+2)%n];for(let k=0;k<40;k++){const t=k/40;pts.push([cr(p0[0],p1[0],p2[0],p3[0],t),cr(p0[1],p1[1],p2[1],p3[1],t)]);}}
  const cum=[0];for(let i=1;i<=pts.length;i++){const a=pts[i-1],b=pts[i%pts.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
  L=cum[pts.length];X=[];Z=[];let j=0;for(let d=0;d<L;d+=1){while(cum[j+1]<d)j++;const a=pts[j],b=pts[(j+1)%pts.length],f=(d-cum[j])/(cum[j+1]-cum[j]||1);X.push(lerp(a[0],b[0],f));Z.push(lerp(a[1],b[1],f));}
  L=X.length;}
const wrap=d=>((d%L)+L)%L;
function at(d){d=wrap(d);const i=Math.floor(d),f=d-i,j=(i+1)%L,k=(i+2)%L;const x=lerp(X[i],X[j],f),z=lerp(Z[i],Z[j],f);
  let tx=lerp(X[j]-X[i],X[k]-X[j],f),tz=lerp(Z[j]-Z[i],Z[k]-Z[j],f);const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;return {x,z,tx,tz,rx:-tz,rz:tx};}
function world(d,lat,y){const a=at(d);return [a.x+a.rx*lat,y||0,a.z+a.rz*lat];}

/* ---------- 3D scene ---------- */
let built=false,M={},T={},posterReady=false;
function rotY(part,ang,pos){const c=Math.cos(ang),s=Math.sin(ang),v=part.v;for(let i=0;i<v.length;i+=8){const x=v[i],z=v[i+2],nx=v[i+3],nz=v[i+5];
    v[i]=x*c-z*s+pos[0];v[i+1]+=pos[1];v[i+2]=x*s+z*c+pos[2];v[i+3]=nx*c-nz*s;v[i+5]=nx*s+nz*c;}return part;}
function ribbon(l0,l1,y0,y1,step,uvScale){// a strip along the whole loop from lateral l0 to l1
  const n=Math.ceil(L/step);return G.grid(1,n,(u,j,i,jj)=>{const d=jj*step,a=at(d),lat=i?l1:l0,y=i?y1:y0;const nrm=y0===y1?[0,1,0]:V.norm([a.rx*(l0<0?1:-1),0,a.rz*(l0<0?1:-1)]);
    return [a.x+a.rx*lat,y,a.z+a.rz*lat,...nrm,d/(uvScale||8),u];});}
function build(){if(built)return;buildPath();for(const s of STOPS){s.d=s.f*L;s.glat=s.side*2.6;}
  const gl=G.gl;let cx=0,cz=0;for(let i=0;i<L;i++){cx+=X[i];cz+=Z[i];}cx/=L;cz/=L;
  M.ground=G.mesh(...Object.values(G.grid(1,1,(u,v)=>[cx+(u-.5)*900,.32,cz+(v-.5)*900,0,1,0,u,v])));
  M.water=G.mesh(...Object.values(ribbon(-HW,HW,0,0,1.5,8)));
  const sandL=ribbon(-HW-2.6,-HW,.34,.34,2),sandR=ribbon(HW,HW+2.6,.34,.34,2);M.sand=G.mesh(...Object.values(G.merge([sandL,sandR])));
  const wallL=ribbon(-HW,-HW,-.9,.34,2),wallR=ribbon(HW,HW,-.9,.34,2);
  // vertical walls: rebuild with y varying across the strip
  const wall=(lat,dir)=>{const n=Math.ceil(L/2);return G.grid(1,n,(u,j,i,jj)=>{const d=jj*2,a=at(d);return [a.x+a.rx*lat,i?.34:-.9,a.z+a.rz*lat,-a.rx*dir,0,-a.rz*dir,d/4,u];});};
  M.wall=G.mesh(...Object.values(G.merge([wall(-HW,-1),wall(HW,1)])));
  // docks, towers, geyser rings
  const wood=[],paint={},glow=[];
  for(const s of STOPS){const a=at(s.d),ang=Math.atan2(a.tz,a.tx);
    if(s.kind!=='geyser'){const p=world(s.d,s.side*(HW-.3),0);wood.push(rotY(G.box([0,.28,0],[5.5,.3,3.6],3),-ang,p));
      for(const [ox,oz] of [[-2.4,-1.5],[2.4,-1.5],[-2.4,1.5],[2.4,1.5]])wood.push(rotY(G.box([ox,-.3,oz],[.35,1.3,.35]),-ang,p));}
    else{const g=world(s.d,s.glat,.06);glow.push(G.disc(g,2.6,32));
      if(s.id!=='ferris'){const tp=world(s.d,s.side*(HW+15),0),c=TOWER_COL[s.id];const k=s.id;s.tp=tp;
        paint[k+'a']=G.merge([G.cyl(tp,2.2,22,18,1.8),G.disc([tp[0],22,tp[2]],4.4,24)]);
        const helix=[];for(let i=0;i<=90;i++){const t=i/90,an=t*TAU*2.6,r=5;helix.push([tp[0]+Math.cos(an)*r,22-t*21.2,tp[2]+Math.sin(an)*r]);}
        paint[k+'s']=G.tube(helix,1,14,false);paint[k+'c']=c;}}}
  M.wood=G.mesh(...Object.values(G.merge(wood)));M.glow=G.mesh(...Object.values(G.merge(glow)));
  M.towers=[];for(const k of ['tornado','speed','twisty']){M.towers.push({body:G.mesh(...Object.values(paint[k+'a'])),slide:G.mesh(...Object.values(paint[k+'s'])),c:paint[k+'c']});}
  // textures
  const I=n=>MW.IMG[n]&&MW.IMG[n].width?MW.IMG[n]:null;
  T.palm=G.palmTex();T.spark=G.sparkTex();if(I('coin'))T.coin=G.texFrom(I('coin'));if(I('candy'))T.candy=G.texFrom(I('candy'));if(I('tube'))T.tube=G.texFrom(I('tube'));
  if(I('pup_fly'))T.bob=G.texFrom(I('pup_fly'));
  T.gift=G.canvasTex(128,128,(x)=>{x.fillStyle='#ff6fb5';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.fillRect(18,40,92,78);x.strokeRect(18,40,92,78);x.fillStyle='#ffd84a';x.fillRect(56,40,16,78);x.strokeRect(56,40,16,78);
    x.fillStyle='#ff9fd0';x.fillRect(10,28,108,22);x.strokeRect(10,28,108,22);x.fillStyle='#ffd84a';x.beginPath();x.ellipse(48,22,18,12,-.5,0,TAU);x.ellipse(80,22,18,12,.5,0,TAU);x.fill();x.stroke();});
  T.bush=G.canvasTex(128,96,(x)=>{const c=['#46b86a','#3aa65c','#5fcf7f'];for(let i=0;i<7;i++){x.fillStyle=c[i%3];x.beginPath();x.arc(20+i*15,60-Math.sin(i)*14,24,0,TAU);x.fill();}
    x.fillStyle='#ff8fc8';for(let i=0;i<6;i++){x.beginPath();x.arc(22+i*17,44+((i*37)%20),5,0,TAU);x.fill();}});
  T.umb=G.canvasTex(128,160,(x)=>{x.strokeStyle='#8a6a4a';x.lineWidth=6;x.beginPath();x.moveTo(64,40);x.lineTo(64,158);x.stroke();for(let i=0;i<6;i++){x.fillStyle=i%2?'#fff':'#ff6fb5';x.beginPath();x.moveTo(64,14);x.arc(64,70,60,Math.PI+i*Math.PI/6,Math.PI+(i+1)*Math.PI/6);x.closePath();x.fill();}});
  // scenery along the banks, skipping the stops
  scen=[];const rnd=mulberry(7);for(let d=4;d<L;d+=7){if(STOPS.some(s=>Math.abs(((s.d-d)%L+L*1.5)%L-L/2)<9))continue;for(const side of [-1,1]){const r=rnd();
      const lat=side*(HW+3.4+rnd()*7),p=world(d+rnd()*3,lat,0);if(r<.55)scen.push({k:'palm',p:[p[0],3.6,p[2]],h:7.4+rnd()*1.5});else if(r<.85)scen.push({k:'bush',p:[p[0],1.1,p[2]],h:2.2});
      else{const q=world(d,side*(HW+3),0);scen.push({k:'umb',p:[q[0],2,q[2]],h:3.6});}}}
  buildLandmarks(cx,cz);buildWater();loadPosters();built=true;}
let scen=[];
function mulberry(a){return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function loadPosters(){const map=new Image();map.onload=()=>{for(const s of STOPS)s.tex=poster(map,s);posterReady=true;};map.src='assets/parkmap.webp';}
function poster(map,s){return G.canvasTex(320,430,(x,w)=>{x.lineJoin='round';
  // legs
  x.fillStyle='#b77b47';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.fillRect(70,300,22,128);x.strokeRect(70,300,22,128);x.fillRect(228,300,22,128);x.strokeRect(228,300,22,128);
  const r=(X0,Y0,W0,H0,R)=>{x.beginPath();x.moveTo(X0+R,Y0);x.arcTo(X0+W0,Y0,X0+W0,Y0+H0,R);x.arcTo(X0+W0,Y0+H0,X0,Y0+H0,R);x.arcTo(X0,Y0+H0,X0,Y0,R);x.arcTo(X0,Y0,X0+W0,Y0,R);x.closePath();};
  x.fillStyle='#fffaf2';r(8,8,304,300,26);x.fill();x.stroke();
  x.save();r(22,22,276,196,16);x.clip();
  if(s.crop){const cx=s.crop[0]*16,cy=s.crop[1]*9,cw=300,ch=213;x.drawImage(map,Math.max(0,Math.min(1600-cw,cx-cw/2)),Math.max(0,Math.min(900-ch,cy-ch/2)),cw,ch,22,22,276,196);}
  else{const g=x.createLinearGradient(0,22,0,218);g.addColorStop(0,'#ffe3a8');g.addColorStop(1,'#ffb36b');x.fillStyle=g;x.fillRect(22,22,276,196);// a big pizza slice
    x.save();x.translate(160,124);x.fillStyle='#f2c46b';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.beginPath();x.moveTo(-80,-60);x.lineTo(80,-60);x.lineTo(0,80);x.closePath();x.fill();x.stroke();
      x.fillStyle='#ff9a3c';x.beginPath();x.moveTo(-70,-50);x.lineTo(70,-50);x.lineTo(0,66);x.closePath();x.fill();x.fillStyle='#d9483b';for(const [a,b] of [[-30,-30],[20,-25],[0,10],[-8,-44],[34,-44]]){x.beginPath();x.arc(a,b,10,0,TAU);x.fill();}
      x.fillStyle='#e0a64a';x.fillRect(-84,-72,168,18);x.strokeRect(-84,-72,168,18);x.restore();}
  x.restore();x.lineWidth=6;r(22,22,276,196,16);x.stroke();
  const col=s.kind==='geyser'?'#5bc0eb':s.kind==='snack'?'#ffb347':'#ff6fb5';x.fillStyle=col;r(20,228,280,66,18);x.fill();x.stroke();
  x.fillStyle='#fff';const gy=s.kind==='geyser';x.font='800 '+(gy?(s.name.length>12?27:31):(s.name.length>14?30:36))+'px Fredoka, Nunito, sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='#3b2a5a';
  const label=s.name;x.strokeText(label,w/2+(gy?22:0),262);x.fillText(label,w/2+(gy?22:0),262);
  if(s.kind==='geyser'){x.fillStyle='#fff';x.strokeStyle='#3b2a5a';x.lineWidth=4;x.beginPath();x.moveTo(42,276);x.lineTo(42,256);x.lineTo(32,256);x.lineTo(50,236);x.lineTo(68,256);x.lineTo(58,256);x.lineTo(58,276);x.closePath();x.fill();x.stroke();}
  if(s.soon){x.save();x.translate(160,120);x.rotate(-.18);x.fillStyle='#ffd84a';r(-130,-28,260,56,14);x.fill();x.stroke();x.fillStyle='#3b2a5a';x.font='800 30px Fredoka, Nunito, sans-serif';x.fillText('Coming soon!',0,2);x.restore();}});}

/* ---------- the big things around the park (seen from the river and from the top of the Ferris Wheel) ---------- */
const WH={R:21,Hh:26.8,n:16,gz:3.4,ang:-Math.PI/2,hub:null,base:null,A:null,P:null,Y:[0,1,0]};
const ROOFS=[[1,.5,.75],[.66,.48,1],[.4,.8,.95],[1,.65,.3]];
let LM={mats:[],spr:[],targets:{},track:[],pool:null,center:[0,0,0]};
/* a part built facing +z: turn it to face f and move it to p */
function orient(part,p,f){const fx=f[0],fz=f[2],v=part.v;for(let i=0;i<v.length;i+=8){const x=v[i],z=v[i+2],nx=v[i+3],nz=v[i+5];
    v[i]=p[0]+x*fz+z*fx;v[i+1]+=p[1];v[i+2]=p[2]-x*fx+z*fz;v[i+3]=nx*fz+nz*fx;v[i+5]=-nx*fx+nz*fz;}return part;}
function site(id,lat,dd){const s=STOPS.find(q=>q.id===id),p=world(s.d+(dd||0),s.side*lat,0),q=world(s.d+(dd||0),0,0),f=V.norm([q[0]-p[0],0,q[2]-p[2]]);
  return {s,p,f,lw:(x,y,z)=>[p[0]+x*f[2]+z*f[0],y,p[2]-x*f[0]+z*f[2]]};}
function semi(cx,cy,cz,r,seg){const v=[cx,cy,cz,0,0,1,.5,0],ix=[];for(let i=0;i<=seg;i++){const a=i/seg*Math.PI;v.push(cx+Math.cos(a)*r,cy+Math.sin(a)*r,cz,0,0,1,i/seg,1);if(i)ix.push(0,i,i+1);}return {v,ix};}
function star(z,ro,ri){const v=[0,0,z,0,0,Math.sign(z),.5,.5],ix=[];for(let i=0;i<=10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?ri:ro;v.push(Math.cos(a)*r,Math.sin(a)*r,z,0,0,Math.sign(z),0,0);if(i)ix.push(0,i,i+1);}return {v,ix};}
function ring(r,z,n){const pts=[];for(let i=0;i<=n;i++){const a=i/n*TAU;pts.push([Math.cos(a)*r,Math.sin(a)*r,z]);}return pts;}
function buildLandmarks(cx,cz){const MAT={};
  const m=(k,mode,A,B)=>{MAT[k]={mode,A,B,parts:[]};};const put=(k,part)=>MAT[k].parts.push(part);
  m('pink',5,[1,.72,.85]);m('pinkL',5,[1,.88,.94]);m('white',5,[1,.97,.95]);m('blue',5,[.45,.62,1]);m('purple',5,[.66,.48,1]);m('yellow',5,[1,.85,.3]);m('dark',5,[.24,.15,.36]);
  m('wood',3,[.78,.55,.33],[.55,.36,.2]);m('straw',2,[1,.86,.5],[.9,.72,.4]);m('rock',4,[.55,.5,.62],[.8,.76,.84]);m('sand',2,[.98,.9,.72],[.92,.82,.62]);m('water',0,[.18,.62,.92],[.48,.86,1]);
  m('tornado',8,[1,.84,.28],[.68,.45,1]);m('awnP',8,[1,.5,.75],[1,1,1]);m('awnB',8,[.45,.75,1],[1,1,1]);m('coaster',8,[.68,.45,1],[1,.55,.8]);m('ramp',8,[1,.45,.7],[1,.85,.3]);m('leg',5,[.93,.88,1]);
  const RB=[[1,.33,.33],[1,.6,.22],[1,.88,.3],[.38,.84,.42],[.33,.62,1],[.66,.45,1]];RB.forEach((c,i)=>m('rb'+i,5,c));
  const T_=LM.targets,spr=LM.spr;
  // the castle (Characters), with a rainbow in front
  {const S=site('castle',HW+17),o=(k,part)=>put(k,orient(part,S.p,S.f));
    o('pink',G.box([0,4,0],[12,8,7]));o('pinkL',G.box([0,8.4,0],[12.8,.8,7.8]));o('dark',G.box([0,1.9,3.56],[3,3.8,.15]));
    for(const sx of [-1,1])for(const sz of [-1,1]){o('pinkL',G.cyl([sx*6.2,0,sz*3.6],1.7,11,14));o('blue',G.cyl([sx*6.2,11,sz*3.6],2.3,4.6,14,0));}
    o('pinkL',G.cyl([0,0,-1],2.5,15,16));o('purple',G.cyl([0,15,-1],3.2,6,16,0));
    RB.forEach((c,i)=>{const r=6.2-i*.6,pts=[];for(let k=0;k<=24;k++){const a=k/24*Math.PI;pts.push([Math.cos(a)*r,Math.sin(a)*r,9]);}o('rb'+i,G.tube(pts,.3,8));});
    T_.castle={p:S.lw(0,8,0),r:9};}
  // My Cabana
  {const S=site('cabana',HW+13),o=(k,part)=>put(k,orient(part,S.p,S.f));
    o('sand',G.disc([0,.36,0],9,28));o('wood',G.box([0,2.2,0],[6,4.4,5],2));o('straw',G.cyl([0,4.4,0],4.6,3.4,18,.2));o('dark',G.box([0,1.6,2.56],[1.8,3.2,.1]));
    o('pink',G.box([-3.8,.42,4.4],[1.8,.06,3.4]));o('blue',G.box([3.8,.42,4.4],[1.8,.06,3.4]));
    spr.push({k:'umb',p:S.lw(-6,2,1.5),h:3.6},{k:'umb',p:S.lw(6,2,1.5),h:3.6});T_.cabana={p:S.lw(0,3.5,0),r:6};}
  // the Heart Shop
  {const S=site('candy',HW+14),o=(k,part)=>put(k,orient(part,S.p,S.f));
    o('pink',G.box([0,3,0],[9,6,6]));o('white',G.box([0,6.3,0],[9.6,.6,6.6]));o('dark',G.box([0,1.7,3.06],[2.4,3.4,.1]));o('white',G.box([-3,3.3,3.06],[2,1.6,.1]));o('white',G.box([3,3.3,3.06],[2,1.6,.1]));
    o('awnP',G.grid(12,1,(u,v)=>[(u-.5)*9.4,5.3-v*1.3,3.1+v*2.2,0,.86,.5,u,v]));spr.push({k:'heart',p:S.lw(0,9.6,0),h:4.6});T_.heartshop={p:S.lw(0,5.5,0),r:7};}
  // snack stands
  for(const [id,aw,food] of [['snack1','awnB','icecream'],['snack2','awnP','pizza']]){const S=site(id,HW+10),o=(k,part)=>put(k,orient(part,S.p,S.f));
    o('white',G.box([0,1.6,0],[5,3.2,3.6]));o(aw,G.grid(8,1,(u,v)=>[(u-.5)*5.6,3.4-v*.9,1.8+v*1.8,0,.86,.5,u,v]));spr.push({k:food,p:S.lw(0,5.8,0),h:4.6});
    if(id==='snack1'){// the Snack Shack has a bigger spread: a second cart, giant treats, picnic umbrellas and a sign
      o('white',G.box([-6.2,1.3,-.6],[3.6,2.6,3]));o('awnP',G.grid(6,1,(u,v)=>[-6.2+(u-.5)*4,2.9-v*.7,.9+v*1.4,0,.86,.5,u,v]));o('pinkL',G.box([6,.9,1.2],[2.6,.2,2.6]));o('white',G.cyl([6,0,1.2],.18,.9,6));
      spr.push({k:'popsicle',p:S.lw(-6.2,4.6,-.6),h:3.4},{k:'cotton',p:S.lw(3.6,4.4,-1.2),h:3.6},{k:'umb',p:S.lw(6,2.4,1.2),h:4},{k:'umb',p:S.lw(-9.6,2.2,2.6),h:3.6},{k:'donut',p:S.lw(-2.8,4.4,-1.4),h:2.6});}}
  // the Water Coaster: a looping track on stilts
  {const S=site('coaster',HW+24),o=(k,part)=>put(k,orient(part,S.p,S.f)),pts=[];
    for(let k=0;k<=120;k++){const a=k/120*TAU;pts.push([16*Math.cos(a),4+7*Math.pow(Math.sin(1.5*a),2),8.5*Math.sin(a)]);}
    o('coaster',G.tube(pts,.9,12));for(let k=0;k<120;k+=8){const q=pts[k];o('white',G.cyl([q[0],0,q[2]],.25,q[1]-.6,6));}o('water',G.disc([0,.42,0],7,24));
    LM.track=pts.map(q=>{const w=S.lw(q[0],q[1],q[2]);return w;});T_.coaster={p:S.lw(0,7,0),r:13};}
  // the Tornado Funnel: a giant striped bowl
  {const S=site('tornado',HW+31,7),o=(k,part)=>put(k,orient(part,S.p,S.f));o('white',G.cyl([0,0,0],2.2,7.5,14));
    o('tornado',G.grid(32,10,(u,v)=>{const a=u*TAU,r=2.2+13.5*Math.pow(v,1.5),y=7+11*v,dr=13.5*1.5*Math.sqrt(v)/11,n=V.norm([Math.cos(a),-dr,Math.sin(a)]);return [r*Math.cos(a),y,r*Math.sin(a),...n,u,v*4];}));
    o('white',G.tube(ring(15.7,0,40).map(q=>[q[0],18,q[1]]),.45,8));T_.tornado={p:S.lw(0,13,0),r:15};}
  // the Super Slide: the drop capsule on top of its tower
  {const s=STOPS.find(q=>q.id==='twisty'),tp=s.tp;put('purple',G.cyl([tp[0],22,tp[2]],2.3,3.2,16));put('pinkL',G.cyl([tp[0],25.2,tp[2]],2.9,2.6,16,0));T_.superslide={p:[tp[0],16,tp[2]],r:10};}
  // the Trick Ramp: a rainbow ramp down from its tower
  {const s=STOPS.find(q=>q.id==='speed'),tp=s.tp,q=world(s.d,0,0),f=V.norm([q[0]-tp[0],0,q[2]-tp[2]]),o=(k,part)=>put(k,orient(part,[tp[0],0,tp[2]],f));
    o('ramp',G.grid(6,30,(u,v)=>{const y=21.5*Math.pow(1-v,1.3)+1.5*Math.pow(Math.max(0,(v-.82)/.18),2);return [(u-.5)*6,y+.3,-2.5-v*28,0,.8,-.6,u,v*20];}));o('water',G.disc([0,.42,-37],7,24));}
  // Adventure Cave: a rocky hill with a waterfall
  {const S=site('cave',HW+19),o=(k,part)=>put(k,orient(part,S.p,S.f));
    o('rock',G.grid(28,10,(u,v)=>{const a=u*TAU,e=v*Math.PI/2,n=1+.12*Math.sin(a*5+1)+.08*Math.sin(a*9)*(1-v);return [Math.cos(a)*Math.cos(e)*12*n,Math.sin(e)*10,Math.sin(a)*Math.cos(e)*9*n,...V.norm([Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)]),u*3,v];}));
    o('dark',semi(3.4,0,10.7,3.2,16));
    o('water',G.grid(1,12,(u,v)=>[-4.2+(u-.5)*3.4,lerp(8.2,.5,v),4.6+6.4*Math.pow(v,1.6),0,.3,1,v*3,u]));o('water',G.disc([-4.2,.42,11.6],3.8,20));
    spr.push({k:'crystal',p:S.lw(6.4,1.4,10.6),h:2.8},{k:'crystal',p:S.lw(.4,1.1,11.2),h:2});T_.waterfall={p:S.lw(-4.2,4.5,8.5),r:6};}
  // Splash Dash beach: the wave pool
  {const S=site('wave',HW+24),o=(k,part)=>put(k,orient(part,S.p,S.f));o('sand',G.disc([0,.36,0],19,40));o('water',G.disc([0,.44,-1],15,40));
    for(let k=0;k<7;k++){const a=Math.PI*.15+k*Math.PI*.7/6;spr.push({k:'umb',p:S.lw(Math.cos(a)*17.5,2,Math.sin(a)*17.5),h:3.6});}LM.pool=S.lw(0,.44,-1);LM.beach=S;}
  // the Ferris Wheel
  {const S=site('ferris',HW+26),p0=S.p,A=V.norm([cx-p0[0],0,cz-p0[2]]),P=[A[2],0,-A[0]];Object.assign(WH,{base:p0,A,P,hub:[p0[0],WH.Hh,p0[2]]});
    const wl=(x,y,z)=>[p0[0]+P[0]*x+A[0]*z,y,p0[2]+P[2]*x+A[2]*z],o=(k,part)=>put(k,orient(part,p0,A));
    for(const zz of [-1,1])for(const px of [-1,1]){put('leg',G.tube([wl(px*13,0,zz*8),wl(0,WH.Hh,zz*2.8)],.7,10));}
    {const f=(WH.Hh-11.5)/WH.Hh;for(const zz of [-1,1])put('leg',G.tube([wl(-13*f,11.5,zz*(2.8+5.2*f)),wl(13*f,11.5,zz*(2.8+5.2*f))],.4,8));}
    o('water',G.disc([0,.42,0],13,36));o('wood',G.box([0,1.2,0],[8,2.4,7],2));o('wood',G.box([0,.6,4.4],[3,1.2,1.8],1));
    const R=WH.R,rim=[],spoke=[];for(const zz of [-1.8,1.8]){rim.push(G.tube(ring(R,zz,72),.38,8),G.tube(ring(R*.5,zz,40),.22,6));
      for(let i=0;i<WH.n;i++){const a=i/WH.n*TAU;spoke.push(G.tube([[0,0,zz*.5],[Math.cos(a)*R,Math.sin(a)*R,zz]],.16,6));}}
    for(let i=0;i<WH.n;i++){const a=i/WH.n*TAU;rim.push(G.tube([[Math.cos(a)*R,Math.sin(a)*R,-1.8],[Math.cos(a)*R,Math.sin(a)*R,WH.gz+.2]],.22,6));}
    spoke.push(G.tube([[0,0,-2.6],[0,0,2.6]],1.5,16));
    LM.wRim=G.mesh(...Object.values(G.merge(rim)));LM.wSpoke=G.mesh(...Object.values(G.merge(spoke)));LM.wStar=G.mesh(...Object.values(G.merge([star(2.75,4.6,2),star(-2.75,4.6,2)])));
    LM.gCup=G.mesh(...Object.values(G.merge([G.cyl([0,-3.1,0],1.5,1.7,16),G.disc([0,-3.1,0],1.5,16)])));
    LM.gRoof=G.mesh(...Object.values(G.merge([G.cyl([0,-1.45,0],1.85,1.05,16,.18),G.cyl([0,-.45,0],.12,.45,6)])));
    T_.ferris={p:WH.hub.slice(),r:22};}
  LM.center=[cx,0,cz];
  LM.mats=Object.values(MAT).filter(q=>q.parts.length).map(q=>({mesh:G.mesh(...Object.values(G.merge(q.parts))),mode:q.mode,A:q.A,B:q.B}));
  // pictures for the landmarks
  const I=n=>MW.IMG[n]&&MW.IMG[n].width?MW.IMG[n]:null;if(I('heart'))T.heart=G.texFrom(I('heart'));
  T.icecream=G.canvasTex(128,192,(x)=>{x.lineJoin='round';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.fillStyle='#e8a957';x.beginPath();x.moveTo(34,92);x.lineTo(94,92);x.lineTo(64,186);x.closePath();x.fill();x.stroke();
    for(const [c,y] of [['#ffd6e8',84],['#fff4c9',56],['#c9f0ff',30]]){x.fillStyle=c;x.beginPath();x.arc(64,y,30,0,TAU);x.fill();x.stroke();}x.fillStyle='#ff4f7a';x.beginPath();x.arc(64,4+8,9,0,TAU);x.fill();x.stroke();});
  T.pizza=G.canvasTex(160,160,(x)=>{x.lineJoin='round';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.fillStyle='#e0a64a';x.beginPath();x.moveTo(14,24);x.lineTo(146,24);x.lineTo(80,154);x.closePath();x.fill();x.stroke();
    x.fillStyle='#ffcf5a';x.beginPath();x.moveTo(26,38);x.lineTo(134,38);x.lineTo(80,140);x.closePath();x.fill();x.fillStyle='#d9483b';for(const [a,b] of [[60,56],[96,58],[80,92],[72,72]]){x.beginPath();x.arc(a,b,9,0,TAU);x.fill();}});
  T.popsicle=G.canvasTex(96,192,(x)=>{x.lineJoin='round';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.fillStyle='#f3e2c0';x.fillRect(40,120,16,66);x.strokeRect(40,120,16,66);
    x.beginPath();x.roundRect?x.roundRect(14,6,68,124,34):x.rect(14,6,68,124);x.fillStyle='#ff7fbf';x.fill();x.save();x.clip();x.fillStyle='#ffd84a';x.fillRect(0,52,96,22);x.fillStyle='#7be0e8';x.fillRect(0,86,96,22);x.restore();x.stroke();});
  T.cotton=G.canvasTex(128,192,(x)=>{x.lineJoin='round';x.strokeStyle='#3b2a5a';x.lineWidth=6;x.fillStyle='#f3e2c0';x.fillRect(58,100,12,88);x.strokeRect(58,100,12,88);
    for(const [cx2,cy2,r,c] of [[44,70,34,'#ffb3d9'],[84,64,36,'#b3e0ff'],[64,94,30,'#ffc9e6'],[62,36,30,'#ffd6ec']]){x.fillStyle=c;x.beginPath();x.arc(cx2,cy2,r,0,TAU);x.fill();x.stroke();}});
  T.donut=G.canvasTex(128,128,(x)=>{x.lineWidth=6;x.strokeStyle='#3b2a5a';x.fillStyle='#e0a64a';x.beginPath();x.arc(64,64,56,0,TAU);x.fill();x.stroke();x.fillStyle='#ff8fc8';x.beginPath();x.arc(64,60,48,0,TAU);x.fill();
    x.fillStyle='#fff';x.beginPath();x.arc(64,64,18,0,TAU);x.fill();x.stroke();const cs=['#ffd84a','#5bc0eb','#fff','#7be08f'];for(let i=0;i<16;i++){const a=i*.9,r=30+(i%3)*6;x.fillStyle=cs[i%4];x.fillRect(64+Math.cos(a)*r,60+Math.sin(a)*r,9,4);}});
  T.crystal=G.canvasTex(96,128,(x)=>{x.lineJoin='round';x.strokeStyle='#3b2a5a';x.lineWidth=5;for(const [cx2,h,c] of [[30,80,'#b38cff'],[64,120,'#d6b8ff'],[78,70,'#9f7bff']]){x.fillStyle=c;x.beginPath();x.moveTo(cx2-14,126);x.lineTo(cx2-14,126-h*.7);x.lineTo(cx2,126-h);x.lineTo(cx2+14,126-h*.7);x.lineTo(cx2+14,126);x.closePath();x.fill();x.stroke();}});
  T.bulb=T.spark;}
/* the wheel turns: where gondola i hangs, and any point on the turning wheel */
function gpos(i,ang){const a=(ang??WH.ang)+i/WH.n*TAU;return [WH.hub[0]+WH.P[0]*Math.cos(a)*WH.R+WH.A[0]*WH.gz,WH.hub[1]+Math.sin(a)*WH.R,WH.hub[2]+WH.P[2]*Math.cos(a)*WH.R+WH.A[2]*WH.gz];}
function whPt(x,y,z){const c=Math.cos(WH.ang),s=Math.sin(WH.ang),X=x*c-y*s,Y=x*s+y*c;return [WH.hub[0]+WH.P[0]*X+WH.A[0]*z,WH.hub[1]+Y,WH.hub[2]+WH.P[2]*X+WH.A[2]*z];}
function trackPt(u){const n=LM.track.length-1,f=((u%1)+1)%1*n,i=Math.floor(f),k=f-i;return V.lerp(LM.track[i],LM.track[Math.min(n,i+1)],k);}
/* draw the whole park from any camera; returns the list of pictures so the caller can add its own and draw them */
function drawWorld(o,opt){opt=opt||{};G.begin(o);
  G.surf(M.ground,1,[.42,.78,.42],[.56,.86,.48]);
  G.surf(M.water,0,[.18,.62,.92],[.48,.86,1],{always:!opt.depthWater});
  G.surf(M.sand,2,[.98,.9,.72],[.92,.82,.62]);G.surf(M.wall,4,[.62,.58,.66],[.78,.74,.8]);G.surf(M.wood,3,[.78,.55,.33],[.55,.36,.2]);
  for(const tw of M.towers){G.surf(tw.body,5,[1,.96,.9]);G.surf(tw.slide,6,tw.c[0],tw.c[1]);}
  for(const q of LM.mats)G.surf(q.mesh,q.mode,q.A,q.B);
  if(LM.wRim){const md=G.xform(WH.hub,[WH.P,WH.Y,WH.A],WH.ang);G.surf(LM.wRim,5,[.66,.44,1],null,{model:md});G.surf(LM.wSpoke,5,[1,.97,1],null,{model:md});G.surf(LM.wStar,5,[1,.85,.25],null,{model:md});
    for(let i=0;i<WH.n;i++){if(i===opt.skipGondola)continue;const md2=G.xform(gpos(i),[WH.P,WH.Y,WH.A],0);G.surf(LM.gCup,5,[1,.84,.3],null,{model:md2});G.surf(LM.gRoof,5,ROOFS[i%4],null,{model:md2});}}
  if(WF)G.surf(WF.rock,4,[.55,.5,.62],[.8,.76,.84]);
  G.surf(M.glow,7,[.6,.9,1],null,{blend:true});if(WF)G.surf(WF.curtain,9,[.55,.85,1],[.88,.97,1],{blend:true});
  const list=[];const add=(tx,p,h,o2)=>{if(tx)list.push(Object.assign({tx,p,h},o2||{}));};
  for(const r of RAPIDS)for(const f of r.foam){const p=world(f.d+((t*2.2+f.ph)%1.1),f.lat,.25);add(T.spark,p,.8+.4*Math.sin(t*5+f.ph),{a:.85,tn:[1,1,1]});}
  if(WF)for(let i=0;i<10;i++){const p=world(WF.d+.8,lerp(-HW+.3,HW-.3,i/9),.35);add(T.spark,p,1.7+.5*Math.sin(t*7+i*1.3),{a:.9});}
  for(const s of scen)add(T[s.k],s.p,s.h);
  for(const s of LM.spr)add(T[s.k],s.p,s.h);
  if(posterReady)for(const s of STOPS){const p=world(s.d,s.side*(HW+4.8),0);add(s.tex,[p[0],3.1,p[2]],6.2);}
  if(LM.wRim){const tw=t*3;for(let k=0;k<32;k++){const a=k/32*TAU;for(const zz of [-1.8,1.8])add(T.spark,whPt(Math.cos(a)*WH.R,Math.sin(a)*WH.R,zz*1.05),.9,{tn:(k+(zz>0?1:0))%3===0?[1,.6,.85]:(k%3===1?[1,.95,.5]:[.7,.9,1]),a:.75+.25*Math.sin(tw+k)});}}
  if(LM.track.length&&T.tube)for(const u of [0,.5]){const q=trackPt(t*.045+u);add(T.tube,[q[0],q[1]+1.3,q[2]],2);}
  return list;}

/* ---------- state ---------- */
let phase='idle',t=0,d=0,lat=0,latT=0,y=0,speed=4.3,boostT=0,coolT=0,lap=1,near=null,act=null,actT=0,ptr=null,keyDir=0,spr=[],prizes=[],ents=[],cam=[0,10,0],look=[0,0,10],coinsHere=0,btn=null,lastTipT=0;
const BASE=4.3,SPEEDS=[['Slow',.6],['Medium',1],['Fast',1.7]];
let RAPIDS=[],WF=null,wfT=0,inRap=false,drops=[];
function buildWater(){RAPIDS=[];for(const k of [2,7]){const a=STOPS[k].d,b=STOPS[k+1].d,m=(a+b)/2;RAPIDS.push({a:m-13,b:m+13,foam:[]});}
  const rnd=mulberry(11);for(const r of RAPIDS)for(let d=r.a;d<r.b;d+=1.1)for(let i=0;i<2;i++)r.foam.push({d:d+rnd(),lat:(rnd()-.5)*2*(HW-.6),ph:rnd()*6});
  // a waterfall pours over the river just before the Adventure Cave: she floats right through it
  const cave=STOPS.find(q=>q.id==='cave');WF={d:cave.d-17};const parts=[],a=at(WF.d),ang=Math.atan2(a.tz,a.tx);
  for(const sd of [-1,1]){const p=world(WF.d,sd*(HW+1.4),0);parts.push(G.cyl([p[0],0,p[2]],1.5,8.2,12,1.2));}
  const L0=world(WF.d,-(HW+2.6),0),L1=world(WF.d,HW+2.6,0);parts.push(G.tube([[L0[0],8,L0[2]],[L1[0],8,L1[2]]],1.3,10));
  WF.rock=G.mesh(...Object.values(G.merge(parts)));
  WF.curtain=G.mesh(...Object.values(G.grid(10,8,(u,v)=>{const p=world(WF.d+Math.sin(v*1.5)*.6,lerp(-HW-.4,HW+.4,u),lerp(7.2,.1,v));return [p[0],p[1],p[2],-a.tx,0,-a.tz,u,v];})));}
const inRapids=x=>RAPIDS.find(r=>{const dd=((x-r.a)%L+L)%L;return dd<r.b-r.a;});
function makePrizes(){prizes=[];const rnd=mulberry(lap*13+5);
  for(let k=0;k<STOPS.length;k++){const a=STOPS[k].d+12,b=STOPS[(k+1)%STOPS.length].d+(k+1===STOPS.length?L:0)-12;if(b-a<8)continue;
    const mid=(a+b)/2,pat=k%3;
    for(let i=0;i<6;i++){const dd=mid-7+i*2.6;const l=pat===0?Math.sin(i*.9)*3:pat===1?(i<3?-2.6:2.6):lerp(-3.2,3.2,i/5);prizes.push({k:'coin',d:wrap(dd),lat:l,got:false});}
    if(rnd()<.6)prizes.push({k:'candy',d:wrap(a+3+rnd()*4),lat:(rnd()-.5)*6,got:false});
    if(k%4===1)prizes.push({k:'gift',d:wrap(b-4),lat:(rnd()-.5)*5,got:false});}}
function makeEnts(){ents=[];const me=MW.save.char,ids=(MW.parkPals?MW.parkPals():Object.keys(MW.chars||{ellie:1})).filter(i=>i!==me);
  ids.filter(id=>id!=='maya').forEach((id,i)=>{const side=i%2?1:-1,off=(i%2?-6:7)-Math.floor(i/2)*5;ents.push({k:'friend',id,name:MW.charName(id),off,d:d+off,lat:side*(2.3+(i%3)*.35),ph:i*1.7,hiT:0});});
  for(let i=0;i<5;i++)ents.push({k:'tube',d:wrap(d+20+i*L/5),lat:(i%2?2:-2.4),ph:i,v:BASE*.8});}
let mapBtn=null;
function ensureBtn(){if(btn)return;btn=document.createElement('button');btn.id='rvGo';btn.type='button';btn.className='rvgo';btn.hidden=true;btn.innerHTML='<i></i><span></span>';
  btn.addEventListener('click',()=>go());document.body.appendChild(btn);
  mapBtn=document.createElement('button');mapBtn.id='rvMap';mapBtn.type='button';mapBtn.className='chip rvmap';mapBtn.hidden=true;mapBtn.setAttribute('aria-label','Park map');
  mapBtn.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z M9 4v13.5 M15 6.5V20" fill="#bfe8ff" stroke="#3b2a5a" stroke-width="2.2" stroke-linejoin="round"/></svg><b>Map</b>';
  mapBtn.addEventListener('click',()=>{if(phase==='float'&&MW.openMap)MW.openMap();});document.body.appendChild(mapBtn);
  spdBtn=document.createElement('button');spdBtn.id='rvSpd';spdBtn.type='button';spdBtn.className='chip rvspd';spdBtn.hidden=true;spdBtn.innerHTML='<i></i><b></b>';
  spdBtn.addEventListener('click',()=>{MW.save.riverSpd=(spdI()+1)%3;MW.persist();spdLabel();MW.sfx.hop();MW.say(SPEEDS[spdI()][0]+'!',innerWidth/2,innerHeight*.3,'#fff3a8',30);});document.body.appendChild(spdBtn);spdLabel();}
let spdBtn=null;const spdI=()=>{const v=MW.save.riverSpd;return v===0||v===2?v:1;};
function spdLabel(){if(!spdBtn)return;const i=spdI();spdBtn.querySelector('b').textContent=SPEEDS[i][0];spdBtn.querySelector('i').textContent='>'.repeat(i+1);spdBtn.dataset.spd=i;}
function setBtn(s){ensureBtn();if(!s||phase!=='float'){btn.hidden=true;return;}const ic=s.kind==='geyser'?'⬆':'';
  const txt=s.soon?'Ferris Wheel: coming soon!':s.kind==='geyser'?'Geyser up to '+s.name:s.kind==='snack'?'Stop at the '+s.name:s.id==='cabana'?'Get off at My Cabana':'Get off at '+s.name;
  btn.querySelector('span').textContent=txt;btn.querySelector('i').className=s.kind==='geyser'?'up':s.kind==='snack'?'snack':'dock';btn.classList.toggle('soon',!!s.soon);btn.dataset.stop=s.id;btn.hidden=false;}
function enter(stopId,after){if(!G.init())return false;build();ensureBtn();mapBtn.hidden=false;spdBtn.hidden=false;spdLabel();inRap=false;drops=[];const s=STOPS.find(q=>q.id===stopId);d=s?wrap(s.d+(after?2.5:-11)):wrap(STOPS[0].d+2.5);
  lat=latT=s&&!after?0:0;y=0;phase='float';act=null;near=null;ptr=null;keyDir=0;boostT=0;spr=[];if(!prizes.length)makePrizes();for(const q of prizes)q.claim=null;makeEnts();if(window.Sidekicks)Sidekicks.reset('river');
  const a=at(d);cam=[a.x-a.tx*10,6,a.z-a.tz*10];look=world(d+7,0,.6);MW.magicCool(coolT>0);label();G.show();return true;}
function label(){MW.setLabel('Lazy River · Lap '+lap);MW.updHUD();}
function hide(){G.hide();if(btn)btn.hidden=true;if(mapBtn)mapBtn.hidden=true;if(spdBtn)spdBtn.hidden=true;}

/* controls: drag sideways to steer */
function down(e){if(phase!=='float')return;ptr={id:e.pointerId,x:e.clientX,lat0:latT,moved:false};}
function move(e){if(!ptr||e.pointerId!==ptr.id)return;const dx=e.clientX-ptr.x;if(Math.abs(dx)>6)ptr.moved=true;latT=clamp(ptr.lat0+dx/(innerWidth*.3)*LANE,-LANE,LANE);}
function up(e){if(!ptr||e.pointerId!==ptr.id)return;if(!ptr.moved){latT=clamp(latT+(e.clientX<innerWidth/2?-2.2:2.2),-LANE,LANE);}ptr=null;}
function key(c){if(c==='ArrowLeft'||c==='KeyA')keyDir=-1;else if(c==='ArrowRight'||c==='KeyD')keyDir=1;else if(c==='Enter'||c==='Space'){if(near)go();}}
function keyUp(c){if((c==='ArrowLeft'||c==='KeyA')&&keyDir<0)keyDir=0;else if((c==='ArrowRight'||c==='KeyD')&&keyDir>0)keyDir=0;}
function special(){if(phase!=='float'||coolT>0)return;boostT=4;coolT=9;MW.magicCool(true);MW.sfx.whoosh();MW.sfx.bark();MW.say(MW.pupName()+' paddles you faster!',innerWidth/2,innerHeight*.3,'#fff3a8',30);}
function go(stop){const s=stop||near;if(!s||phase!=='float')return;
  if(s.soon){MW.toast('Matt is building the Ferris Wheel ride with your friends. Coming soon!');MW.sfx.bump();return;}
  act=s;actT=0;phase=s.kind==='geyser'?'lift':'dock';setBtn(null);if(phase==='lift'){MW.sfx.whoosh();MW.sfx.splash();}else MW.sfx.candy();}

/* ---------- update ---------- */
function update(dt){if(!built)return;t+=dt;WH.ang+=dt*TAU/40;coolT=Math.max(0,coolT-dt);wfT=Math.max(0,wfT-dt);for(const q of drops)q.y+=q.v*dt;drops=drops.filter(q=>q.y<1.2);if(coolT<=0)MW.magicCool(false);
  for(const q of spr){q.life-=dt;q.vel[1]-=(q.g??7)*dt;q.p=V.add(q.p,V.mul(q.vel,dt));}spr=spr.filter(q=>q.life>0);
  // geyser spray, always
  for(const s of STOPS)if(s.kind==='geyser'&&Math.abs(((s.d-d)%L+L*1.5)%L-L/2)<70&&Math.random()<dt*14){const g=world(s.d,s.glat,0);spr.push({p:[g[0]+(Math.random()-.5),.3,g[2]+(Math.random()-.5)],vel:[(Math.random()-.5)*1.2,6+Math.random()*4+(Math.sin(t*1.3+s.d)>.7?6:0),(Math.random()-.5)*1.2],life:1.6,max:1.6,col:[.75,.92,1],h:.9});}
  if(phase==='float'){boostT=Math.max(0,boostT-dt);const rap=inRapids(d),sk=SPEEDS[spdI()][1];
    if(!!rap!==inRap){inRap=!!rap;if(inRap){MW.sfx.whoosh();MW.say('Rapids! Wheee!',innerWidth/2,innerHeight*.3,'#ffffff',30);}}
    const sp=BASE*sk*(boostT>0?2.1:1)*(rap?1.9:1)*(near&&!near.soon?.55:1);/* the water slows by each stop so there is time to tap */const od=d;d=wrap(d+sp*dt);
    if(WF){const a0=((WF.d-od)%L+L)%L,a1=((WF.d-d)%L+L)%L;if(a1>a0&&a0<5){wfT=1.4;MW.sfx.bigsplash();MW.say('Splash!',innerWidth/2,innerHeight*.32,'#bfe8ff',40);
      for(let i=0;i<40;i++)drops.push({x:Math.random(),y:-Math.random()*.3,v:.6+Math.random()*.9,r:4+Math.random()*9});const p=world(d,lat,1.5);for(let i=0;i<30;i++)spr.push({p:p.slice(),vel:[(Math.random()-.5)*5,2+Math.random()*4,(Math.random()-.5)*5],life:1,max:1,col:[.85,.96,1],h:.6});}}
    if(rap)y=Math.abs(Math.sin(t*6))*.25;else y*=.9;if(d<od-L/2){lap++;makePrizes();label();MW.say('Lap '+lap+'!',innerWidth/2,innerHeight*.3,'#ffffff',30);}
    if(keyDir)latT=clamp(latT+keyDir*dt*9,-LANE,LANE);lat+=(latT-lat)*(1-Math.exp(-dt*9));
    collect();tickRiverKicks(dt);friends(dt);
    // which stop is coming up?
    let best=null,bd=1e9;for(const s of STOPS){const dd=((s.d-d)%L+L)%L;const v=dd<13?dd:(dd>L-3?dd-L:1e9);if(v<bd&&v<13){bd=v;best=s;}}
    if(best!==near){near=best;setBtn(near);if(near&&!near.soon){if(near.kind==='geyser')MW.sfx.fountain();else MW.sfx.chime();}}
    // steering into a geyser launches her
    for(const s of STOPS)if(s.kind==='geyser'&&!s.soon){const dd=Math.abs(((s.d-d)%L+L*1.5)%L-L/2);if(dd<1.5&&Math.abs(lat-s.glat)<1.4){go(s);break;}}
    if(Math.random()<dt*8*(boostT>0?3:1)){const p=world(d-1.2,lat+(Math.random()-.5)*1.4,.2);spr.push({p,vel:[(Math.random()-.5),1.2,(Math.random()-.5)],life:.7,max:.7,col:[.9,.97,1],h:.45});}}
  else if(phase==='dock'){actT+=dt;const k=Math.min(1,dt*5);lat=lerp(lat,act.side*(HW-1.6),k);d=wrap(d+(((act.d-d)%L+L*1.5)%L-L/2)*k);if(actT>.75){phase='away';MW.riverStop(act.id);}}
  else if(phase==='lift'){actT+=dt;const k=Math.min(1,dt*6);lat=lerp(lat,act.glat,k);d=wrap(d+(((act.d-d)%L+L*1.5)%L-L/2)*k);
    y=actT<.5?0:Math.pow(actT-.5,2)*9;const g=world(act.d,act.glat,0);for(let i=0;i<4;i++)spr.push({p:[g[0]+(Math.random()-.5)*1.6,Math.random()*y,g[2]+(Math.random()-.5)*1.6],vel:[(Math.random()-.5)*2,4+Math.random()*5,(Math.random()-.5)*2],life:1,max:1,col:[.8,.95,1],h:1.2});
    if(actT>2.3){phase='away';MW.riverStop(act.id);}}
  camUpdate(dt);}
function takePrize(q){if(!q||q.got)return;q.got=true;q.claim=null;
    const n=q.k==='coin'?1:q.k==='candy'?5:10;MW.save.wallet+=n;coinsHere+=n;MW.updHUD();const p=world(q.d,q.lat,.8),sc=G.project(p);
    if(q.k==='coin')MW.sfx.coin();else{MW.sfx.candy();MW.say(q.k==='gift'?'Surprise! +10':'Yum! +5',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-30,'#ffe066',30);}
    for(let i=0;i<(n>1?14:5);i++)spr.push({p:p.slice(),vel:[(Math.random()-.5)*3,2+Math.random()*3,(Math.random()-.5)*3],life:.8,max:.8,col:[1,.88,.4],h:.5});}
function collect(){for(const q of prizes){if(q.got)continue;const dd=Math.abs(((q.d-d)%L+L*1.5)%L-L/2);if(dd<1.3&&Math.abs(q.lat-lat)<1.35)takePrize(q);}}
function riverKickHome(id){const a=at(d),p=world(d,lat,y);
  if(id==='bob')return {x:p[0]-a.tx*1.05-a.rx*1.5,y:1.28+y+Math.sin(t*4)*.08,z:p[2]-a.tz*1.05-a.rz*1.5};
  if(id==='fairy'){const o=t*1.35;return {x:p[0]+a.rx*(1.05+Math.cos(o)*.28)-a.tx*.15,y:2.72+y+Math.sin(t*2.6)*.14,z:p[2]+a.rz*(1.05+Math.cos(o)*.28)-a.tz*.15};}
  return {x:p[0]-a.tx*.2+a.rx*1.75,y:.58+y+Math.sin(t*3.1)*.05,z:p[2]-a.tz*.2+a.rz*1.75};}
function tickRiverKicks(dt){if(!window.Sidekicks||phase!=='float')return;const items=[],pl=world(d,lat,y+.8);
  for(const q of prizes){if(q.got)continue;const dd=Math.abs(((q.d-d)%L+L*1.5)%L-L/2);if(dd>8)continue;const p=world(q.d,q.lat,.8);
    items.push({x:p[0],y:p[1],z:p[2],kind:q.k==='coin'?'coin':'treat',claim:q.claim,live:()=>!q.got,grab:()=>takePrize(q),ref:q});}
  const a=at(d);Sidekicks.tick(dt,{t,dim:3,water:true,face:1,faceDir:[a.tx,a.tz],player:{x:pl[0],y:pl[1],z:pl[2]},home:id=>riverKickHome(id),items,reach:4.8,skip:1.05,grabR:.7,zip:9});
  for(const it of items)if(it.ref)it.ref.claim=it.claim;}
function friends(dt){for(const e of ents){if(e.k==='friend'){const target=d+e.off+Math.sin(t*.3+e.ph)*3;e.d=wrap(e.d+(((target-e.d)%L+L*1.5)%L-L/2)*Math.min(1,dt*.8));
      e.lat=clamp(Math.sin(t*.4+e.ph)*3.2,-LANE,LANE);e.hiT=Math.max(0,e.hiT-dt);}
    else{e.d=wrap(e.d+e.v*dt);e.lat=clamp(e.lat+Math.sin(t*.5+e.ph)*dt*.6,-LANE,LANE);if(Math.abs(((e.d-d)%L+L*1.5)%L-L/2)>90)e.d=wrap(d+60+Math.random()*30);}
    // gentle bumps
    const dd=((e.d-d)%L+L*1.5)%L-L/2;if(Math.abs(dd)<1.7&&Math.abs(e.lat-lat)<1.5){const push=lat>e.lat?1:-1;latT=clamp(latT+push*1.6,-LANE,LANE);e.lat-=push*.8;
      if(e.k==='friend'&&e.hiT<=0){e.hiT=4;const sc=G.project(world(e.d,e.lat,2.4));MW.say('Hi '+MW.charName()+'!',sc?sc.x:innerWidth/2,(sc?sc.y:innerHeight*.4)-10,'#ffb3d1',26);MW.sfx.cheer();}else if(e.k==='tube')MW.sfx.bump();}}}
function camUpdate(dt){const a=at(d),p=world(d,lat*.55,0);let ct,lk;
  if(phase==='lift'){const g=world(act.d,act.glat,0);ct=[g[0]-a.tx*13+a.rx*act.side*-4,y*.75+7,g[2]-a.tz*13+a.rz*act.side*-4];lk=[g[0],y+1.5,g[2]];}
  else{ct=[p[0]-a.tx*9.5,5.4,p[2]-a.tz*9.5];lk=world(d+7,lat*.4,.5);}
  const k=1-Math.exp(-dt*(phase==='lift'?6:5));cam=V.lerp(cam,ct,k);look=V.lerp(look,lk,k);}

/* ---------- drawing ---------- */
function render(){if(!built||!G.ok)return;const list=drawWorld({cam,look,up:[0,1,0],t,fogN:55,fogF:210,fog:[.85,.94,1],skyTop:[.36,.62,.98]});
  const add=(tx,p,h,o)=>{if(tx)list.push(Object.assign({tx,p,h},o||{}));};
  for(const q of prizes)if(!q.got){const p=world(q.d,q.lat,.75+Math.sin(t*3+q.d)*.12);add(q.k==='coin'?T.coin:q.k==='candy'?T.candy:T.gift,p,q.k==='coin'?.9:1.3,{rot:Math.sin(t*2+q.d)*.2});}
  for(const e of ents){const bob=Math.sin(t*2+e.ph)*.08,p=world(e.d,e.lat,0);if(e.k==='tube'){add(T.tube,[p[0],.55+bob,p[2]],1.3);continue;}
    const fa=at(e.d),tube=!!(MW.hasPose&&MW.hasPose(e.id,'tube_back')),bb=charBillboard(e.id,[fa.tx,fa.tz],p,tube);
    if(!tube)add(T.tube,[p[0],.55+bob,p[2]],1.35,{stand:1});
    if(bb.tx)add(bb.tx,[p[0],(tube?1.12:1.35)+bob,p[2]],tube?2.05:2.1,{flip:bb.flip,stand:1,lit:1});}
  for(const q of spr)add(T.spark,q.p,(q.h||.5)*(q.life/q.max*.7+.3),{a:Math.min(1,q.life/q.max*1.5),tn:q.col});
  if(phase!=='away'){const a=at(d),p=world(d,lat,y),bobY=Math.sin(t*2.2)*.08,tube=!!MW.charImg('tube_back');
    if(!tube)add(T.tube,[p[0],.55+y+bobY,p[2]],1.35,{stand:1});
    const bb=charBillboard(MW.save.char,[a.tx,a.tz],p,tube);
    if(bb.tx)add(bb.tx,[p[0],(tube?1.12:1.35)+y+bobY,p[2]],tube?2.15:1.9,{rot:(latT-lat)*-.08,flip:bb.flip,stand:1,lit:1});
    if(window.Sidekicks)Sidekicks.add3d(add,{t,water:true,faceDir:[a.tx,a.tz],tubeTex:T.tube,sparkTex:T.spark,waterY:.5,
      h:k=>k.id==='bob'?1.12:k.id==='fairy'?1.28:1.38,
      viewPose:(face,id)=>Sidekicks.viewArt(id,face,cam,riverKickHome(id))});
    else add(T.bob,[p[0]-a.tx*1.2-a.rx*1.4,2.6+y+Math.sin(t*4)*.15,p[2]-a.tz*1.2-a.rz*1.4],1.2,{stand:1,lit:1});}
  G.sprites(list);overlay();}
const texMemo=new Map();
function liveTex(im){if(!im||!im.width)return null;let t=texMemo.get(im);if(!t){t=G.texFrom(im);texMemo.set(im,t);}return t;}
function charBillboard(id,face,pos,tube){const vp=MW.viewPose(face,cam,pos,tube,id);return {tx:liveTex(MW.IMG[MW.charArt(vp.pose,id)]),flip:vp.flip,pose:vp.pose};}
function overlay(){const c=MW.ctx,W=innerWidth,H=innerHeight;c.clearRect(0,0,W,H);
  // name tags over friends
  c.textAlign='center';c.textBaseline='middle';c.font='800 '+Math.round(Math.max(13,Math.min(20,H*.026)))+'px Fredoka, Nunito, sans-serif';
  for(const e of ents){if(e.k!=='friend')continue;const sc=G.project(world(e.d,e.lat,3.4));if(!sc||sc.x<0||sc.x>W||sc.y<0||sc.y>H||sc.w>60)continue;
    const tw=c.measureText(e.name).width+18;c.fillStyle='rgba(255,255,255,.9)';c.strokeStyle='#3b2a5a';c.lineWidth=2.5;c.beginPath();c.roundRect?c.roundRect(sc.x-tw/2,sc.y-14,tw,28,14):c.rect(sc.x-tw/2,sc.y-14,tw,28);c.fill();c.stroke();
    c.fillStyle='#3b2a5a';c.fillText(e.name,sc.x,sc.y+1);}
  if(drops.length){c.save();for(const q of drops){c.fillStyle='rgba(200,235,255,.55)';c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=2;c.beginPath();c.ellipse(q.x*W,q.y*H,q.r*.7,q.r,0,0,TAU);c.fill();c.stroke();}c.restore();}
  if(phase==='lift'&&actT>1.2){c.save();c.globalAlpha=Math.min(1,(actT-1.2)*2);const fs=Math.round(Math.min(W,H)*.08);c.font='800 '+fs+'px Fredoka, Nunito, sans-serif';c.lineWidth=fs*.16;c.strokeStyle='#3b2a5a';c.fillStyle='#fff';
    c.strokeText('Whoosh!',W/2,H*.3);c.fillText('Whoosh!',W/2,H*.3);c.restore();}
  MW.drawParts();}

window.River={enter,update,render,down,move,up,key,keyUp,special,hide,go,STOPS,
  world:{build:()=>{if(!G.init())return false;build();return true;},draw:drawWorld,WH,LM,T,STOPS,at,world:(d,l,y)=>world(d,l,y),wrap:x=>wrap(x),gpos,whPt,trackPt,get L(){return L;},set t(v){t=v;},get t(){return t;}},
  stopName:id=>{const s=STOPS.find(q=>q.id===id);return s?s.name:'';},
  _state(){return {phase,d:+d.toFixed(1),L,lat:+lat.toFixed(2),near:near&&near.id,lap,btn:!!(btn&&!btn.hidden),spd:spdI(),rapids:inRap,wf:WF&&+WF.d.toFixed(1),splash:wfT>0,friends:ents.filter(e=>e.k==='friend').map(e=>({id:e.id,name:e.name}))};},
  _goto(id){const s=STOPS.find(q=>q.id===id);if(s){d=wrap(s.d-6);lat=latT=0;}},_at(x){d=wrap(x);lat=latT=0;},_rapids(){return RAPIDS.map(r=>[+r.a.toFixed(1),+r.b.toFixed(1)]);}};
})();
