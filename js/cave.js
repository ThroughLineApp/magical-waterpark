/* Adventure Cave — a 2D side-scrolling cave adventure.
   Walk with the arrow buttons, tap Jump to jump, hop on grumpy crabs and bats to cheer them up,
   grab gems and star crystals, bounce on mushrooms, ride floating rocks, and find the treasure chest.
   5 caves, all open. Bob's button lights up the cave and pulls gems in for a few seconds.
   Caves are built from small hand-made pieces ("chunks") strung together.
   Talks to the park only through window.MW. */
(function(){
'use strict';
const MW=window.MW;
const ROWS=14,G_UP=38,G_DN=64,G_CUT=108,JUMP=15.8,BOUNCE=24,STOMP=12,RUN=7.8,ACC=76,AIRACC=50,FRIC=40,MAXFALL=22,PW=.34,PH=1.36,COYOTE=.12,BUFFER=.14;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- the pieces caves are made of (14 rows each) ----------
   #  rock            =  crystal ledge (jump up through it)   x  wobbly rock (falls when you stand on it)
   ~  water           o  gem            *  star crystal          C  crab         V  bat
   M  mushroom        -  floating rock (rides along the dots .)  |  floating rock (rides along the colons :)
   K  checkpoint      T  treasure chest S  start                 i  sign */
const CH={
START:["############","##  ##   ###","#           ","#           ","#           ","#           ","#           ","#           ","#           ","#      o o  ","#  S  i     ","############","############","############"],
GAP:["############","#  ##   #  #","            ","            ","            ","            ","            ","     ooo    ","    o   o   ","            ","            ","#####~~~####","#####~~~####","#####~~~####"],
STEPS_STAR:["##############","#   ##   ##  #","              ","              ","      *       ","      oo      ","              ","     ####     ","     ####     ","  o ###### o  ","  ##########  ","##############","##############","##############"],
MUSH:["##############","#             ","              ","         *    ","     =======  ","              ","              ","              ","              ","              "," i M       o  ","##############","##############","##############"],
MUSH2:["################","#               ","   o       o    ","   o       o    ","   o       o    ","   o       o    ","                ","                ","                ","                ","   M       M    ","################","################","################"],
CRAB:["################","#   ##     ##  #","                ","                ","                ","                ","                ","    ======      ","                ","   o  o  o  o   "," i       C      ","################","################","################"],
LEDGES:["################","#  ##   ##   ## ","                ","                ","                ","                ","         oooo   ","         ====   ","    oo          ","    ====        ","                ","###~~~~~~~~~~###","###~~~~~~~~~~###","###~~~~~~~~~~###"],
MOVPLAT:["##################","#   ##    ##    ##","                  ","                  ","                  ","                  ","                  ","                  ","     o   o   o    ","                  "," i -.........     ","###~~~~~~~~~~#####","###~~~~~~~~~~#####","###~~~~~~~~~~#####"],
CRUMBLE:["##############","#   ##   ##   ","              ","              ","              ","              ","              ","              ","   o o o o    ","              "," i            ","###xxxxxxxx###","###~~~~~~~~###","###~~~~~~~~###"],
VERT:["##############","#             ","    *  *      ","   ======|    ","         :    ","         :    ","         :    ","         :    ","         :    ","              "," i            ","##############","##############","##############"],
BATS:["################","#   ##     ##   ","                ","                ","                ","                ","     V     V    ","                ","                "," o  o  o  o  o  "," i              ","################","################","################"],
TUNNEL:["################","################","################","################","################","################","################","  ##   ##   ##  ","                ","   o  o  o  o   ","        C       ","################","################","################"],
STARHIGH:["############","#   ##   ## ","            ","            ","            ","     *      ","            ","            ","    ###     "," == ###   o ","    ###  o o","############","############","############"],
CHECK:["########","#  ##   ","        ","        ","        ","        ","        ","        ","        ","        ","   K    ","########","########","########"],
END:["##############","#   ##   ##  #","            ##","            ##","            ##","            ##","            ##","            ##","     o o    ##","            ##","      T     ##","##############","##############","##############"]};
const TIPS={MUSH:'Bounce on the mushroom to reach the high ledge!',CRAB:'Hop on grumpy crabs to cheer them up!',MOVPLAT:'Hop on the floating rock and ride it across!',
  CRUMBLE:'Wobbly rocks fall! Keep moving!',VERT:'Ride the floating rock up to find star crystals!',BATS:'Hop on bats to cheer them up too!'};
const THEMES=[
 {bg:['#2a1846','#4f2c78'],rock:'#5f4d80',dark:'#3f3158',top:'#d39bff',a:'#ff8fd0',b:'#9fd8ff'},
 {bg:['#10302a','#255a4c'],rock:'#4f5e4c',dark:'#36422f',top:'#86e8a6',a:'#ffb347',b:'#ff7fbf'},
 {bg:['#0d2747','#1f5482'],rock:'#4a5a76',dark:'#323f55',top:'#86dcff',a:'#bfefff',b:'#7fffd4',falls:true},
 {bg:['#0a0f24','#16224a'],rock:'#3d4364',dark:'#272b44',top:'#5fe0c8',a:'#9ffff0',b:'#d6ffa8',dark_:true},
 {bg:['#2e1a10','#62391b'],rock:'#71503a',dark:'#4b3424',top:'#ffd84a',a:'#ffd84a',b:'#ff9f4a',gold:true}];
const CAVES=[
 {name:'Crystal Path',intro:'Hold the arrows to walk. Tap Jump to jump!',parts:['START','GAP','STEPS_STAR','CHECK','MUSH','CRAB','CHECK','STARHIGH','LEDGES','END']},
 {name:'Mushroom Hollow',intro:'Mushrooms bounce you super high!',parts:['START','MUSH','BATS','CHECK','MUSH2','CRAB','TUNNEL','CHECK','STARHIGH','MUSH','END']},
 {name:'Waterfall Cave',intro:'Watch out for the water. Ride the floating rocks!',parts:['START','GAP','MOVPLAT','CHECK','LEDGES','VERT','CHECK','MOVPLAT','STARHIGH','END']},
 {name:'Glow Worm Grotto',intro:"It's dark in here! Press the Bob button to light up the cave.",parts:['START','CRUMBLE','BATS','CHECK','TUNNEL','MUSH','CRUMBLE','CHECK','STEPS_STAR','STARHIGH','END']},
 {name:'Treasure Vault',intro:'The biggest treasure is at the very end. You can do it!',parts:['START','CRAB','MOVPLAT','CHECK','BATS','MUSH','CRUMBLE','CHECK','VERT','LEDGES','TUNNEL','CHECK','GAP','END']}];

/* ---------- images this game needs on top of the park's ---------- */
const IM={};for(const n of ['crab_g_side','crab_h_side'])(IM[n]=new Image()).src='assets/'+n+'.webp';

/* ---------- state ---------- */
let L=null,n=0,th=THEMES[0],phase='play',t=0,endT=0,p=null,cam={x:0,y:0},inp={l:false,r:false,jump:false},jumpPress=false,ptrs=new Map(),
  hearts=3,gems=0,stars=0,coinsGot=0,glowT=0,coolT=0,god=false,auto=false,lastUpd=0,bob={x:0,y:0},signNow=null,ts=40,cache=null,cacheTs=0,bgCv=null,bgKey='',darkCv=null;

function build(i){const c=CAVES[i],rows=Array.from({length:ROWS},()=>''),owner=[];
  for(const name of c.parts){const ch=CH[name],w=ch[0].length;for(let r=0;r<ROWS;r++){if(ch[r].length!==w)console.error('cave piece',name,'row',r,'is',ch[r].length,'wide, not',w);rows[r]+=ch[r];}for(let k=0;k<w;k++)owner.push(name);}
  const W=rows[0].length,g=new Uint8Array(W*ROWS),lv={w:W,g,gems:[],stars:[],crabs:[],bats:[],mush:[],plats:[],checks:[],signs:[],chest:null,start:{x:2.5,y:11},crumb:new Map(),dark:!!THEMES[i].dark_,glow:[]};
  const at=(x,y)=>(y>=0&&y<ROWS&&x>=0&&x<W)?rows[y][x]:'#',seen=new Set();
  for(let y=0;y<ROWS;y++)for(let x=0;x<W;x++){const ch=rows[y][x];let code=0;
    if(ch==='#')code=1;else if(ch==='=')code=2;else if(ch==='x')code=3;else if(ch==='~')code=4;
    else if(ch==='o')lv.gems.push({x:x+.5,y:y+.5,got:false,ph:Math.random()*6});
    else if(ch==='*')lv.stars.push({x:x+.5,y:y+.5,got:false});
    else if(ch==='C')lv.crabs.push({x:x+.5,y:y+1,dir:-1,happy:false,ht:0,gone:false});
    else if(ch==='V')lv.bats.push({x0:x+.5,y0:y+.5,x:x+.5,y:y+.5,ph:Math.random()*6,happy:false,ht:0,gone:false});
    else if(ch==='M')lv.mush.push({x,y,top:y+.55,sq:0});
    else if(ch==='-'){let e=x;while(at(e+1,y)==='.')e++;lv.plats.push({k:'h',a:x,b:Math.max(x,e-2),x,top:y+1,w:3,t:0,dx:0,dy:0});}
    else if(ch==='|'){let e=y;while(at(x,e+1)===':')e++;lv.plats.push({k:'v',a:y+1,b:e+1,x,top:y+1,w:3,t:0,dx:0,dy:0});}
    else if(ch==='K')lv.checks.push({x:x+.5,y:y+1,lit:false});
    else if(ch==='T')lv.chest={x:x+.5,y:y+1,open:false};
    else if(ch==='S')lv.start={x:x+.5,y:y+1};
    else if(ch==='i'){const tip=owner[x]==='START'?c.intro:TIPS[owner[x]];if(tip&&!seen.has(tip)){seen.add(tip);lv.signs.push({x:x+.5,y:y+1,tip});}}
    g[y*W+x]=code;}
  for(const q of lv.plats){const span=Math.abs(q.b-q.a);q.om=span>0?2.2*Math.PI/span:0;if(q.k==='v')q.top=q.b;}
  // glow worms hang from cave ceilings in the dark grotto
  if(lv.dark)for(let x=0;x<W;x+=2)for(let y=1;y<9;y++)if(g[y*W+x]===1&&g[(y+1)*W+x]===0){if(Math.random()<.55)lv.glow.push({x:x+Math.random(),y:y+1+Math.random()*.3,ph:Math.random()*6});break;}
  lv.starsTotal=lv.stars.length;lv.gemsTotal=lv.gems.length;
  // far-off rock shapes for the background (they slide slower than the cave)
  lv.far=[];for(let x=-4;x<W*.45+30;x+=2.2+Math.random()*2.6)lv.far.push({x,h:2+Math.random()*5,w:1.2+Math.random()*2,up:Math.random()<.5,c:Math.random()<.3});
  return lv;}
const code=(x,y)=>{if(x<0||x>=L.w)return 1;if(y<0)return 1;if(y>=ROWS)return 0;return L.g[y*L.w+x];};
function solid(x,y){const c=code(x,y);if(c===1)return true;if(c===3){const s=L.crumb.get(y*L.w+x);return !s||s.st<2;}return false;}
const oneway=(x,y)=>code(x,y)===2;
const water=(x,y)=>code(x,y)===4;

/* ---------- start / reset ---------- */
function start(i){n=clamp(i|0,0,CAVES.length-1);th=THEMES[n];L=build(n);phase='play';t=0;endT=0;hearts=3;gems=0;stars=0;coinsGot=0;glowT=0;coolT=0;signNow=null;
  p={x:L.start.x,y:L.start.y,vx:0,vy:0,ground:true,face:1,coy:0,buf:0,inv:0,plat:null,cp:{x:L.start.x,y:L.start.y},anim:0,idle:0,squash:0,jumping:false};
  bob.x=p.x-1.2;bob.y=p.y-2;if(window.Sidekicks)Sidekicks.reset('cave');resetInput();snapCam();MW.magicCool(false);hud();lastUpd=performance.now();}
function resetInput(){inp.l=inp.r=inp.jump=false;jumpPress=false;ptrs.clear();}
function hud(){MW.setLabel(CAVES[n].name+' · '+stars+' of '+L.starsTotal+' stars');MW.setHearts(hearts);MW.updHUD();}

/* ---------- controls: arrow buttons on the left, a big Jump button on the right ---------- */
function btns(){const W=MW.W,H=MW.H,r=clamp(Math.min(W,H)*.11,40,78),m=Math.max(14,r*.32);
  return {r,L:{x:m+r,y:H-m-r},R:{x:m+r*3.3,y:H-m-r},J:{x:W-m-r*1.2,y:H-m-r*1.2,r:r*1.2},split:W*.44};}
function roleAt(x){const b=btns();if(x<b.split)return x<(b.L.x+b.R.x)/2?'L':'R';return 'J';}
function syncInput(){let l=false,r=false,j=false;for(const v of ptrs.values()){if(v==='L')l=true;else if(v==='R')r=true;else if(v==='J')j=true;}
  inp.l=l||keys.l;inp.r=r||keys.r;inp.jump=j||keys.j;}
const keys={l:false,r:false,j:false};
function down(e){if(phase!=='play')return;const role=roleAt(e.clientX);ptrs.set(e.pointerId,role);if(role==='J')jumpPress=true;syncInput();}
function move(e){if(!ptrs.has(e.pointerId))return;const old=ptrs.get(e.pointerId);if(old==='J')return;const role=roleAt(e.clientX);ptrs.set(e.pointerId,role==='J'?old:role);syncInput();}
function up(e){ptrs.delete(e.pointerId);syncInput();}
function key(c){if(c==='ArrowLeft'||c==='KeyA')keys.l=true;else if(c==='ArrowRight'||c==='KeyD')keys.r=true;else if(c==='Space'||c==='ArrowUp'||c==='KeyW'){keys.j=true;jumpPress=true;}syncInput();}
function keyUp(c){if(c==='ArrowLeft'||c==='KeyA')keys.l=false;else if(c==='ArrowRight'||c==='KeyD')keys.r=false;else if(c==='Space'||c==='ArrowUp'||c==='KeyW')keys.j=false;syncInput();}
function special(){if(phase!=='play'||coolT>0)return;glowT=6;coolT=13;MW.magicCool(true);MW.sfx.magnet();const s=toScreen(bob.x,bob.y);MW.burst(s.x,s.y,16,['#fff3a8','#ffffff',th.a],260);MW.say(MW.pupName()+' lights the way!',MW.W/2,MW.H*.3,'#fff3a8',30);}

/* ---------- camera ---------- */
function viewTiles(){return {w:MW.W/ts,h:MW.H/ts};}
function camTarget(){const v=viewTiles(),b=btns();let x=p.x-v.w*.38+p.face*1.15+clamp(p.vx*.1,-1.1,1.1),y;
  x=v.w>=L.w?(L.w-v.w)/2:clamp(x,0,L.w-v.w);
  if(v.h>=ROWS){const ctl=b.r*2.6/ts;y=Math.min(ctl-(v.h-ROWS),1.5);}// tall screens: whole cave fits, sit it just above the buttons
  else y=clamp(p.y-v.h*.62,0,ROWS-v.h);
  return {x,y};}
function snapCam(){ts=tileSize();const c=camTarget();cam.x=c.x;cam.y=c.y;}
function tileSize(){return Math.max(18,Math.min(MW.H/11.5,MW.W/13));}
function toScreen(x,y){return {x:(x-cam.x)*ts,y:(y-cam.y)*ts};}

/* ---------- physics ---------- */
function overlapsSolid(x,y){const x0=Math.floor(x-PW),x1=Math.floor(x+PW-1e-4),y0=Math.floor(y-PH),y1=Math.floor(y-1e-4);
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(solid(tx,ty))return {tx,ty};return null;}
function moveX(dx){if(!dx)return;p.x+=dx;const hit=overlapsSolid(p.x,p.y);if(hit){if(dx>0)p.x=hit.tx-PW-1e-3;else p.x=hit.tx+1+PW+1e-3;p.vx=0;}}
function moveY(dy){const prev=p.y;p.y+=dy;
  if(dy>0){// landing on rock, ledges, wobbly rocks, floating rocks, mushrooms
    const x0=Math.floor(p.x-PW),x1=Math.floor(p.x+PW-1e-4),row0=Math.floor(prev-1e-4),row1=Math.floor(p.y);
    for(let ty=row0;ty<=row1;ty++){if(ty<0||ty>=ROWS)continue;if(prev>ty+1e-3)continue;if(p.y<ty)continue;
      for(let tx=x0;tx<=x1;tx++){const c=code(tx,ty);if(solid(tx,ty)||c===2){land(ty);if(c===3)wobble(tx,ty);return;}}}
    for(const q of L.plats)if(p.x+PW>q.x&&p.x-PW<q.x+q.w&&prev<=q.top+.03&&p.y>=q.top){land(q.top);p.plat=q;return;}
  }else if(dy<0){const hit=overlapsSolid(p.x,p.y);if(hit){p.y=hit.ty+1+PH+1e-3;p.vy=Math.max(0,p.vy);}}}
function land(y){if(!p.ground&&p.vy>8)p.squash=.18;p.y=y;p.vy=0;p.ground=true;p.plat=null;}
function wobble(tx,ty){const k=ty*L.w+tx;if(!L.crumb.has(k)){L.crumb.set(k,{tx,ty,st:1,t:.45});}}
function supportAt(x,y){// is there something to stand on right under (x,y)?
  const tx=Math.floor(x),ty=Math.floor(y+.05);if(solid(tx,ty)||oneway(tx,ty))return true;
  for(const q of L.plats)if(x>q.x&&x<q.x+q.w&&Math.abs(q.top-y)<.15)return true;return false;}

function update(dt){if(!L)return;const now=performance.now();if(now-lastUpd>250)resetInput();lastUpd=now;
  dt=Math.min(Math.max(0,dt),.1);t+=dt;const nts=tileSize();if(Math.abs(nts-ts)>.5){ts=nts;}
  // floating rocks
  for(const q of L.plats){if(!q.om)continue;q.t+=dt;const u=.5-.5*Math.cos(q.t*q.om);if(q.k==='h'){const nx=q.a+(q.b-q.a)*u;q.dx=nx-q.x;q.dy=0;q.x=nx;}else{const ny=q.b+(q.a-q.b)*u;q.dy=ny-q.top;q.dx=0;q.top=ny;}}
  // wobbly rocks
  for(const [k,s] of L.crumb){s.t-=dt;if(s.st===1&&s.t<=0){s.st=2;s.t=3.5;const sc=toScreen(s.tx+.5,s.ty+.5);MW.burst(sc.x,sc.y,8,[th.rock,th.dark,th.top],160);MW.sfx.bump();}
    else if(s.st===2&&s.t<=0){const inside=p.x+PW>s.tx&&p.x-PW<s.tx+1&&p.y>s.ty&&p.y-PH<s.ty+1;if(!inside)L.crumb.delete(k);else s.t=.3;}}
  for(const m of L.mush)m.sq=Math.max(0,m.sq-dt*3);
  glowT=Math.max(0,glowT-dt);if(coolT>0){coolT-=dt;if(coolT<=0)MW.magicCool(false);}
  if(phase==='play'){if(auto)autopilot();player(dt);critters(dt);pickups(dt);}
  else{endT+=dt;if(phase==='win'&&endT>1.9){phase='done';finishWin();}else if(phase==='fail'&&endT>1.3){phase='done';MW.done({kind:'caveFail',cave:n,name:CAVES[n].name});}
    critters(dt);}
  tickCaveKicks(dt);
  const kb=window.Sidekicks&&Sidekicks.get('bob');if(kb){bob.x=kb.x;bob.y=kb.y;}
  else{const bx=p.x-p.face*1.15,by=p.y-2.1+Math.sin(t*3)*.15;bob.x=lerp(bob.x,bx,Math.min(1,dt*5));bob.y=lerp(bob.y,by,Math.min(1,dt*5));}
  const c=camTarget();cam.x=lerp(cam.x,c.x,1-Math.exp(-dt*10));cam.y=lerp(cam.y,c.y,1-Math.exp(-dt*8));
  signNow=null;for(const s of L.signs)if(Math.abs(s.x-p.x)<2.2&&Math.abs(s.y-p.y)<2.5){signNow=s;break;}}
function player(dt){const ax=(inp.r?1:0)-(inp.l?1:0);
  if(p.plat){const q=p.plat;p.x+=q.dx;if(p.vy>=0)p.y=q.top;if(!(p.x+PW>q.x&&p.x-PW<q.x+q.w)){p.plat=null;p.ground=false;}}
  if(ax){p.vx+=ax*(p.ground?ACC:AIRACC)*dt;if(Math.sign(p.vx)!==ax&&p.ground)p.vx+=ax*FRIC*dt;p.face=ax;}
  else if(p.ground){const f=FRIC*dt;p.vx=Math.abs(p.vx)<=f?0:p.vx-Math.sign(p.vx)*f;}
  p.vx=clamp(p.vx,-RUN,RUN);
  if(p.ground)p.coy=COYOTE;else p.coy-=dt;
  if(jumpPress){p.buf=BUFFER;jumpPress=false;}else p.buf-=dt;
  if(p.buf>0&&p.coy>0){p.vy=-JUMP;p.buf=0;p.coy=0;p.ground=false;p.plat=null;p.jumping=true;MW.sfx.hop();}
  if(p.vy>=0)p.jumping=false;
  const g=p.jumping?(inp.jump||auto?G_UP:G_CUT):G_DN;
  p.vy=Math.min(p.vy+g*dt,MAXFALL);const wasGround=p.ground;p.ground=false;
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(p.vx),Math.abs(p.vy))*dt/.3));
  for(let s=0;s<steps;s++){moveX(p.vx*dt/steps);moveY(p.vy*dt/steps);}
  if(!p.ground&&wasGround&&p.vy>=0&&!p.plat){// walking onto a floating rock that is level with the ground
    for(const q of L.plats)if(p.x+PW>q.x&&p.x-PW<q.x+q.w&&Math.abs(q.top-p.y)<.12){land(q.top);p.plat=q;break;}}
  // mushrooms bounce you whether you land on them or walk into them
  for(const m of L.mush)if(p.vy>=0&&p.x+PW>m.x+.15&&p.x-PW<m.x+.85&&p.y>=m.top-.05&&p.y<=m.y+1.01){p.y=Math.min(p.y,m.y+1);p.vy=-BOUNCE;p.ground=false;p.plat=null;m.sq=1;p.squash=.25;MW.sfx.whoosh();break;}
  p.inv=Math.max(0,p.inv-dt);p.squash=Math.max(0,p.squash-dt);
  if(Math.abs(p.vx)>.3&&p.ground){p.anim+=dt*Math.abs(p.vx)*1.6;p.idle=0;}else p.idle+=dt;
  // water and falling out of the cave
  const fx=Math.floor(p.x),fy=Math.floor(p.y-.3);if(water(fx,fy)||p.y>ROWS+1.5)splash();
  // checkpoints and treasure
  for(const k of L.checks)if(!k.lit&&Math.abs(k.x-p.x)<.9&&Math.abs(k.y-p.y)<2){k.lit=true;p.cp={x:k.x,y:k.y};MW.sfx.candy();const s=toScreen(k.x,k.y-1.2);MW.burst(s.x,s.y,14,['#ffe066','#fff','#ffb347'],220);MW.say('Checkpoint!',s.x,s.y-30,'#ffe066',28);MW.persist();}
  const c=L.chest;if(c&&!c.open&&Math.abs(c.x-p.x)<1.2&&Math.abs(c.y-p.y)<1.6)openChest();}
function splash(){const s=toScreen(p.x,p.y-.4);MW.sfx.splash();MW.burst(s.x,s.y,18,['#bfefff','#7fd8ff','#ffffff'],300);
  if(!god){hearts--;MW.setHearts(Math.max(0,hearts));}
  if(hearts<=0){fail();return;}
  p.x=p.cp.x;p.y=p.cp.y;p.vx=p.vy=0;p.plat=null;p.ground=true;p.inv=1.6;resetInput();snapCam();MW.say('Splash! Try again',MW.W/2,MW.H*.32,'#ffffff',30);}
function hurt(dir){if(p.inv>0||god||phase!=='play')return;hearts--;MW.setHearts(Math.max(0,hearts));p.inv=1.6;p.vx=-dir*6;p.vy=-8;p.ground=false;p.plat=null;MW.sfx.hurt();
  const s=toScreen(p.x,p.y-.8);MW.burst(s.x,s.y,10,['#ff9fd0','#fff'],200);if(hearts<=0)fail();}
function fail(){phase='fail';endT=0;MW.sfx.sad();MW.persist();resetInput();}
function openChest(){const c=L.chest;c.open=true;phase='win';endT=0;resetInput();MW.sfx.fanfare();coinsGot+=10;MW.save.wallet+=10;MW.updHUD();
  const s=toScreen(c.x,c.y-1);for(let i=0;i<3;i++)setTimeout(()=>MW.burst(s.x,s.y-20,26,['#ffd84a','#ff8fd0','#9fd8ff','#ffffff','#7fffd4'],420),i*260);MW.say('Treasure!',s.x,s.y-60,'#ffe066',44);}
function finishWin(){const sv=MW.save;sv.caves=sv.caves||{};const old=sv.caves[n+1]||{done:0,stars:0},first=!old.done;sv.caves[n+1]={done:1,stars:Math.max(old.stars,stars)};MW.persist();
  MW.done({kind:'cave',cave:n,name:CAVES[n].name,gems,gemsTotal:L.gemsTotal,stars,starsTotal:L.starsTotal,coins:coinsGot,first,last:n===CAVES.length-1});}

/* ---------- crabs and bats ---------- */
function critters(dt){
  for(const c of L.crabs){if(c.gone)continue;if(c.happy){c.ht+=dt;c.y-=dt*(2.6-c.ht*5);c.x+=c.dir*dt*1.5;if(c.ht>1.4)c.gone=true;continue;}
    const nx=c.x+c.dir*1.25*dt,ahead=c.x+c.dir*.6;
    if(solid(Math.floor(ahead),Math.floor(c.y-.4))||!(solid(Math.floor(ahead),Math.floor(c.y+.05))||oneway(Math.floor(ahead),Math.floor(c.y+.05))))c.dir=-c.dir;else c.x=nx;
    if(phase==='play')touch(c,c.x,c.y-.4,.5,.4,'crab');}
  for(const b of L.bats){if(b.gone)continue;b.ph+=dt;if(b.happy){b.ht+=dt;b.y-=dt*3;b.x+=dt*2;if(b.ht>1.6)b.gone=true;continue;}
    b.x=b.x0+Math.sin(b.ph*.7)*2.4;b.y=b.y0+Math.sin(b.ph*2.2)*1.1;if(phase==='play')touch(b,b.x,b.y,.45,.35,'bat');}}
function touch(o,cx,cy,hw,hh,kind){if(Math.abs(p.x-cx)>hw+PW||p.y<cy-hh||p.y-PH>cy+hh)return;
  if(p.vy>0&&p.y<=cy-hh+.55){cheer(o,kind);p.vy=-STOMP;p.ground=false;p.plat=null;return;}
  hurt(cx>p.x?1:-1);}
function cheer(o,kind){o.happy=true;o.ht=0;o.dir=o.dir||1;MW.sfx.cheer();const s=toScreen(o.x,o.y-.5);MW.heartBurst(s.x,s.y,7);MW.say(kind==='crab'?'Happy crab!':'Happy bat!',s.x,s.y-30,'#ffb3d1',26);
  if(kind==='crab'&&MW.save.pets&&MW.save.pets.crab!==undefined){MW.save.pets.crab++;if(MW.save.pets.crab===3)setTimeout(()=>{MW.say('Pinchy the Crab joined your cabana!',MW.W/2,MW.H*.3,'#ffe066',32);MW.sfx.fanfare();},500);MW.persist();}}

/* ---------- gems and star crystals ---------- */
function pickups(dt){const mag=glowT>0,cy=p.y-PH/2;
  for(const g of L.gems){if(g.got)continue;
    if(mag){const dx=p.x-g.x,dy=cy-g.y,d=Math.hypot(dx,dy);if(d<5&&d>.01){const sp=Math.min(d,dt*12);g.x+=dx/d*sp;g.y+=dy/d*sp;}}
    if(Math.abs(g.x-p.x)<.62&&g.y>p.y-PH-.35&&g.y<p.y+.2)takeCaveGem(g);}
  for(const s of L.stars){if(s.got)continue;if(Math.abs(s.x-p.x)<.7&&s.y>p.y-PH-.4&&s.y<p.y+.2)takeCaveStar(s);}}
function takeCaveGem(g){if(!g||g.got)return;g.got=true;g.claim=null;gems++;coinsGot++;MW.save.wallet++;MW.updHUD();MW.sfx.coin();const s=toScreen(g.x,g.y);MW.burst(s.x,s.y,5,[th.a,th.b,'#fff'],150);}
function takeCaveStar(s){if(!s||s.got)return;s.got=true;s.claim=null;stars++;coinsGot+=5;MW.save.wallet+=5;MW.updHUD();MW.sfx.candy();
  const q=toScreen(s.x,s.y);MW.burst(q.x,q.y,18,['#ffe066','#fff','#ffb347'],280);MW.say('Star crystal! '+stars+' of '+L.starsTotal,q.x,q.y-34,'#ffe066',30);hud();}
function tickCaveKicks(dt){if(!window.Sidekicks||!p)return;const items=[];
  for(const g of L.gems)if(!g.got)items.push({x:g.x,y:g.y,kind:'coin',claim:g.claim,live:()=>!g.got,grab:()=>takeCaveGem(g),ref:g});
  for(const s of L.stars)if(!s.got)items.push({x:s.x,y:s.y,kind:'star',claim:s.claim,live:()=>!s.got,grab:()=>takeCaveStar(s),ref:s});
  Sidekicks.tick(dt,{t,dim:2,water:false,face:p.face,player:{x:p.x,y:p.y-PH/2},home:(id)=>{
    if(id==='bob')return {x:p.x-p.face*1.15,y:p.y-2.05+Math.sin(t*3)*.12};
    if(id==='fairy')return {x:p.x+p.face*1.05+Math.cos(t*1.8)*.18,y:p.y-2.55+Math.sin(t*2.6)*.16};
    return {x:p.x+p.face*1.4,y:p.y-.4};},items,reach:3.4,skip:.7,grabR:.38,zip:7.5});
  for(const it of items)if(it.ref)it.ref.claim=it.claim;}

/* ---------- autopilot (for testing that every cave can be finished) ---------- */
function autopilot(){inp.l=false;inp.r=true;if(!p.ground&&!p.plat)return;
  const front=p.x+PW+.45;
  if(p.plat){if(!supportAt(front,p.y))inp.r=false;return;}// riding: wait until there is ground ahead
  if(solid(Math.floor(p.x+PW+.2),Math.floor(p.y-.5))||solid(Math.floor(p.x+PW+.2),Math.floor(p.y-1.2))){jumpPress=true;return;}
  if(supportAt(front,p.y))return;
  if(L.plats.some(q=>Math.abs(q.top-p.y)<.15&&q.x<=front&&q.x+q.w>front+.3))return;// a floating rock is right here
  const c0=Math.floor(front);
  for(let cx=c0;cx<=c0+4;cx++)for(let dy=-3;dy<=ROWS;dy++){const y=Math.round(p.y)+dy;if(y<1||y>ROWS)continue;
    if(supportAt(cx+.5,y)&&!solid(cx,y-1)&&!solid(cx,y-2)){if(dy>0&&cx-c0<=1)return;jumpPress=true;return;}}
  inp.r=false;}// wait at the edge for a floating rock
/* ---------- drawing ---------- */
function tiles(){// pre-drawn rock pieces at the current size
  const S=Math.ceil(ts)+1,mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;},v={};
  for(let top=0;top<2;top++)for(let bot=0;bot<2;bot++)for(let sp=0;sp<2;sp++)v[top+''+bot+sp]=mk(S,S,(x,w,h)=>{x.fillStyle=th.rock;x.fillRect(0,0,w,h);
    x.fillStyle=th.dark;for(let i=0;i<4;i++){const px=((i*37+sp*53)%97)/97*w,py=((i*61+sp*29)%89)/89*h;x.beginPath();x.arc(px,py,w*(.05+.03*((i+sp)%2)),0,7);x.fill();}
    if(bot){x.fillStyle=th.dark;x.fillRect(0,h*.82,w,h*.18);x.beginPath();x.moveTo(w*.3,h);x.lineTo(w*.4,h*1.0);x.lineTo(w*.35,h*.82);x.fill();}
    if(top){const gr=x.createLinearGradient(0,0,0,h*.3);gr.addColorStop(0,th.top);gr.addColorStop(1,th.rock);x.fillStyle=gr;x.fillRect(0,0,w,h*.3);
      x.fillStyle=th.top;for(let i=0;i<4;i++){const cx=(i+.5)/4*w+(sp?w*.06:0);x.beginPath();x.moveTo(cx-w*.07,h*.02);x.lineTo(cx,-h*.12+(i%2)*h*.06);x.lineTo(cx+w*.07,h*.02);x.fill();}
      x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,0,w,h*.05);}});
  v.ledge=mk(S,Math.ceil(S*.36),(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffffff');gr.addColorStop(.25,th.a);gr.addColorStop(1,th.b);x.fillStyle=gr;
    x.beginPath();x.moveTo(0,h*.15);x.lineTo(w*.5,0);x.lineTo(w,h*.15);x.lineTo(w*.92,h);x.lineTo(w*.08,h);x.closePath();x.fill();x.strokeStyle='rgba(59,42,90,.55)';x.lineWidth=Math.max(1,w*.04);x.stroke();});
  v.crumb=mk(S,S,(x,w,h)=>{x.fillStyle='#8a7a6a';x.fillRect(0,0,w,h);x.fillStyle='#a8977f';x.fillRect(0,0,w,h*.2);x.strokeStyle='#5a4a3c';x.lineWidth=Math.max(1.5,w*.05);
    x.beginPath();x.moveTo(w*.2,0);x.lineTo(w*.4,h*.45);x.lineTo(w*.25,h);x.moveTo(w*.4,h*.45);x.lineTo(w*.8,h*.6);x.moveTo(w*.7,0);x.lineTo(w*.6,h*.3);x.stroke();
    x.strokeStyle='#3b2a5a';x.lineWidth=Math.max(1,w*.04);x.strokeRect(1,1,w-2,h-2);});
  return v;}
function background(W,H){const key=n+':'+W+'x'+H;if(bgKey===key&&bgCv)return bgCv;bgKey=key;bgCv=document.createElement('canvas');bgCv.width=W;bgCv.height=H;const x=bgCv.getContext('2d');
  const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,th.bg[0]);gr.addColorStop(1,th.bg[1]);x.fillStyle=gr;x.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){x.fillStyle=i%3?'rgba(255,255,255,.08)':th.a+'55';const r=Math.random()*2.2+.6;x.beginPath();x.arc(Math.random()*W,Math.random()*H,r,0,7);x.fill();}
  return bgCv;}
function render(){if(!L)return;const c=MW.ctx,W=MW.W,H=MW.H;ts=tileSize();
  if(!cache||cacheTs!==Math.round(ts*10)||cache.n!==n){cache=tiles();cache.n=n;cacheTs=Math.round(ts*10);}
  c.drawImage(background(W,H),0,0,W,H);
  // far-off rock shapes slide slowly behind the cave
  const par=.45;c.save();for(const f of L.far){const sx=(f.x-cam.x*par)*ts,sw=f.w*ts;if(sx+sw<-10||sx-sw>W+10)continue;
    c.fillStyle=f.c?th.a+'33':th.dark+'aa';c.beginPath();if(f.up){const by=(ROWS-cam.y*par-1.5)*ts;c.moveTo(sx-sw,by);c.lineTo(sx,by-f.h*ts);c.lineTo(sx+sw,by);}
    else{const by=(1-cam.y*par)*ts;c.moveTo(sx-sw*.7,by);c.lineTo(sx,by+f.h*ts*.8);c.lineTo(sx+sw*.7,by);}c.fill();}
  if(th.falls){for(let i=0;i<5;i++){const fx=((i*23+7)-cam.x*.6)*ts;const wrap=((fx%(W+200))+W+200)%(W+200)-100,w=ts*1.4;const gr=c.createLinearGradient(0,0,0,H);
      gr.addColorStop(0,'rgba(190,240,255,.05)');gr.addColorStop(1,'rgba(190,240,255,.28)');c.fillStyle=gr;c.fillRect(wrap,0,w,H);
      c.fillStyle='rgba(255,255,255,.25)';for(let k=0;k<6;k++){const yy=((t*240+k*H/6+i*40)%H);c.fillRect(wrap+w*.2,yy,w*.15,ts*.5);c.fillRect(wrap+w*.6,(yy+H/3)%H,w*.12,ts*.4);}}}
  c.restore();
  c.save();c.translate(Math.round(-cam.x*ts),Math.round(-cam.y*ts));
  const x0=Math.max(-1,Math.floor(cam.x)-1),x1=Math.min(L.w,Math.ceil(cam.x+W/ts)+1),y0=Math.floor(cam.y)-1,y1=Math.ceil(cam.y+H/ts)+1,S=Math.ceil(ts)+1;
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const cd=(ty<0||ty>=ROWS)?(ty<0?1:1):code(tx,ty),px=Math.floor(tx*ts),py=Math.floor(ty*ts);
    if(cd===1){const top=code(tx,ty-1)!==1&&ty>0?1:0,bot=ty+1<ROWS&&code(tx,ty+1)!==1?1:0;c.drawImage(cache[top+''+bot+(((tx*7+ty*3)%2+2)%2)],px,py,S,S);}
    else if(cd===2)c.drawImage(cache.ledge,px,py,S,cache.ledge.height);
    else if(cd===3){const s=L.crumb.get(ty*L.w+tx);if(s&&s.st===2)continue;const sh=s&&s.st===1?Math.sin(t*60)*ts*.05:0;c.drawImage(cache.crumb,px+sh,py,S,S);}
    else if(cd===4){const surf=code(tx,ty-1)!==4;c.fillStyle='rgba(70,170,255,.78)';c.fillRect(px,py+(surf?ts*.25:0),S,S-(surf?ts*.25:0));
      if(surf){c.fillStyle='rgba(220,248,255,.85)';for(let k=0;k<2;k++){const wx=px+((t*1.4+k*.5+tx*.3)%1)*ts;c.fillRect(wx,py+ts*.22+Math.sin(t*4+tx+k)*ts*.04,ts*.28,ts*.07);}}}}
  for(const m of L.mush)drawMush(c,m);
  for(const q of L.plats)drawPlat(c,q);
  for(const k of L.checks)drawCheck(c,k);
  for(const s of L.signs)drawSign(c,s);
  if(L.chest)drawChest(c,L.chest);
  for(const g of L.gems)if(!g.got)drawGem(c,g);
  for(const s of L.stars)if(!s.got)drawStar(c,s.x*ts,s.y*ts,ts*.42,t);
  for(const cr of L.crabs)if(!cr.gone)drawCrab(c,cr);
  for(const b of L.bats)if(!b.gone)drawBat(c,b);
  drawKicks(c);drawPlayer(c);
  c.restore();
  if(L.dark)drawDark(c,W,H);
  if(signNow&&phase==='play')drawBubble(c,signNow);
  if(phase==='play')drawButtons(c);
  MW.drawParts();}
function drawMush(c,m){const x=(m.x+.5)*ts,y=(m.y+1)*ts,sq=m.sq,w=ts*(.9+sq*.25),h=ts*(.45-sq*.15);
  c.fillStyle='#fff1d6';c.fillRect(x-ts*.14,y-ts*.32,ts*.28,ts*.32);c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(1.5,ts*.05);c.strokeRect(x-ts*.14,y-ts*.32,ts*.28,ts*.32);
  c.fillStyle='#ff5fa2';c.beginPath();c.ellipse(x,y-ts*.32,w/2,h,0,Math.PI,0);c.closePath();c.fill();c.stroke();
  c.fillStyle='#fff';for(const [dx,dy,r] of [[-.22,-.12,.08],[.12,-.2,.07],[.28,-.06,.05]]){c.beginPath();c.arc(x+dx*w,y-ts*.32+dy*ts*(1-sq*.4),r*ts,0,7);c.fill();}}
function drawPlat(c,q){const x=q.x*ts,y=q.top*ts,w=q.w*ts,h=ts*.45;c.fillStyle=th.rock;c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(1.5,ts*.05);
  c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w*.85,y+h);c.lineTo(x+w*.15,y+h);c.closePath();c.fill();c.stroke();c.fillStyle=th.top;c.fillRect(x+2,y,w-4,h*.25);
  c.fillStyle='rgba(255,255,255,.5)';const gl=Math.sin(t*3)*.5+.5;c.globalAlpha=.3+gl*.4;c.beginPath();c.arc(x+w/2,y+h*.62,ts*.09,0,7);c.fill();c.globalAlpha=1;}
function drawCheck(c,k){const x=k.x*ts,y=k.y*ts;c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(2,ts*.07);c.beginPath();c.moveTo(x,y);c.lineTo(x,y-ts*1.5);c.stroke();
  const ly=y-ts*1.6;if(k.lit){const g=c.createRadialGradient(x,ly,0,x,ly,ts*1.4);g.addColorStop(0,'rgba(255,230,120,.55)');g.addColorStop(1,'rgba(255,230,120,0)');c.fillStyle=g;c.beginPath();c.arc(x,ly,ts*1.4,0,7);c.fill();}
  c.fillStyle=k.lit?'#ffe066':'#9a8fb4';c.beginPath();c.roundRect?c.roundRect(x-ts*.22,ly-ts*.28,ts*.44,ts*.5,ts*.1):c.rect(x-ts*.22,ly-ts*.28,ts*.44,ts*.5);c.fill();c.stroke();
  c.fillStyle=k.lit?'#fff':'#c9c0dd';c.beginPath();c.arc(x,ly,ts*.09,0,7);c.fill();}
function drawSign(c,s){const x=s.x*ts,y=s.y*ts;c.fillStyle='#b77b47';c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(1.5,ts*.05);c.fillRect(x-ts*.06,y-ts*.9,ts*.12,ts*.9);
  c.fillStyle='#e6b27a';c.fillRect(x-ts*.42,y-ts*1.25,ts*.84,ts*.5);c.strokeRect(x-ts*.42,y-ts*1.25,ts*.84,ts*.5);c.fillStyle='#3b2a5a';c.font='800 '+Math.round(ts*.4)+'px Fredoka, Nunito, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('!',x,y-ts*1.0);}
function drawChest(c,ch){const x=ch.x*ts,y=ch.y*ts,w=ts*1.5,h=ts*.95;
  if(ch.open){const g=c.createRadialGradient(x,y-h,0,x,y-h,ts*2.4);g.addColorStop(0,'rgba(255,230,120,.8)');g.addColorStop(1,'rgba(255,230,120,0)');c.fillStyle=g;c.beginPath();c.arc(x,y-h,ts*2.4,0,7);c.fill();}
  else{const g=c.createRadialGradient(x,y-h*.6,0,x,y-h*.6,ts*1.3);g.addColorStop(0,'rgba(255,230,120,'+(.25+.15*Math.sin(t*3))+')');g.addColorStop(1,'rgba(255,230,120,0)');c.fillStyle=g;c.beginPath();c.arc(x,y-h*.6,ts*1.3,0,7);c.fill();}
  c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(2,ts*.06);c.fillStyle='#b8692e';c.fillRect(x-w/2,y-h,w,h);c.strokeRect(x-w/2,y-h,w,h);
  c.fillStyle='#ffd84a';c.fillRect(x-w/2,y-h*.62,w,h*.14);c.fillRect(x-w*.08,y-h*.8,w*.16,h*.36);
  c.save();c.translate(x-w/2,y-h);if(ch.open)c.rotate(-1.0);c.fillStyle='#d27a36';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(w/2,-h*.7,w,0);c.closePath();c.fill();c.stroke();c.restore();
  if(ch.open){c.fillStyle='#ffe066';for(let i=0;i<5;i++){c.beginPath();c.arc(x-w*.3+i*w*.15,y-h-ts*.05-Math.abs(Math.sin(t*4+i))*ts*.2,ts*.12,0,7);c.fill();}}}
function drawGem(c,g){const x=g.x*ts,y=(g.y+Math.sin(t*3+g.ph)*.08)*ts,r=ts*.26,col=[th.a,th.b,'#ff9fd0'][Math.floor(g.ph)%3];
  c.fillStyle=col;c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(1.2,ts*.04);c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.8,y-r*.2);c.lineTo(x,y+r);c.lineTo(x-r*.8,y-r*.2);c.closePath();c.fill();c.stroke();
  c.fillStyle='rgba(255,255,255,.75)';c.beginPath();c.moveTo(x-r*.3,y-r*.45);c.lineTo(x,y-r*.75);c.lineTo(x+r*.1,y-r*.3);c.closePath();c.fill();}
function drawStar(c,x,y,r,tt){const k=1+Math.sin(tt*4)*.08;c.save();c.translate(x,y);c.scale(k,k);const g=c.createRadialGradient(0,0,0,0,0,r*2);g.addColorStop(0,'rgba(255,240,140,.6)');g.addColorStop(1,'rgba(255,240,140,0)');
  c.fillStyle=g;c.beginPath();c.arc(0,0,r*2,0,7);c.fill();c.fillStyle='#ffe066';c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(1.5,r*.12);c.beginPath();
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();c.fill();c.stroke();c.restore();}
function drawCrab(c,cr){const im=cr.happy?IM.crab_h_side:IM.crab_g_side,x=cr.x*ts,y=cr.y*ts,h=ts*.95;
  if(im&&im.complete&&im.width){const w=h*im.width/im.height;c.save();c.translate(x,y);if(cr.dir>0)c.scale(-1,1);if(cr.happy)c.globalAlpha=Math.max(0,1-cr.ht/1.4);c.drawImage(im,-w/2,-h+ts*.05,w,h);c.restore();}
  else{c.fillStyle='#ff6f5a';c.beginPath();c.ellipse(x,y-h*.35,h*.5,h*.32,0,0,7);c.fill();}}
function drawBat(c,b){const x=b.x*ts,y=b.y*ts,s=ts*.5,fl=Math.sin(b.ph*14)*.5+.5;c.save();c.translate(x,y);if(b.happy)c.globalAlpha=Math.max(0,1-b.ht/1.6);
  c.fillStyle=b.happy?'#ff9fd0':'#7a5aa8';c.strokeStyle='#3b2a5a';c.lineWidth=Math.max(1.2,ts*.04);
  for(const sd of [-1,1]){c.beginPath();c.moveTo(sd*s*.3,0);c.quadraticCurveTo(sd*s*1.1,-s*(.9*fl+.1),sd*s*1.5,-s*.1*fl);c.quadraticCurveTo(sd*s*1.1,s*.25,sd*s*.3,s*.25);c.closePath();c.fill();c.stroke();}
  c.beginPath();c.arc(0,0,s*.55,0,7);c.fill();c.stroke();c.beginPath();c.moveTo(-s*.4,-s*.35);c.lineTo(-s*.25,-s*.8);c.lineTo(-s*.08,-s*.45);c.moveTo(s*.4,-s*.35);c.lineTo(s*.25,-s*.8);c.lineTo(s*.08,-s*.45);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(-s*.2,-s*.08,s*.17,0,7);c.arc(s*.2,-s*.08,s*.17,0,7);c.fill();c.fillStyle='#3b2a5a';c.beginPath();c.arc(-s*.18,-s*.06,s*.08,0,7);c.arc(s*.18,-s*.06,s*.08,0,7);c.fill();
  if(b.happy){c.strokeStyle='#3b2a5a';c.beginPath();c.arc(0,s*.12,s*.18,0,Math.PI);c.stroke();}else{c.beginPath();c.moveTo(-s*.15,s*.25);c.lineTo(s*.15,s*.25);c.stroke();}
  c.restore();}
function drawBob(c){const im=MW.IMG.pup_fly;if(!im||!im.width)return;const h=ts*1.15,w=h*im.width/im.height,x=bob.x*ts,y=bob.y*ts;
  if(glowT>0){const g=c.createRadialGradient(x,y,0,x,y,ts*1.6);g.addColorStop(0,'rgba(255,245,170,.7)');g.addColorStop(1,'rgba(255,245,170,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,ts*1.6,0,7);c.fill();}
  c.save();c.translate(x,y);if(p.face<0)c.scale(-1,1);c.drawImage(im,-w/2,-h/2,w,h);c.restore();}
function drawKicks(c){if(!window.Sidekicks){drawBob(c);return;}
  if(glowT>0){const x=bob.x*ts,y=bob.y*ts,g=c.createRadialGradient(x,y,0,x,y,ts*1.6);g.addColorStop(0,'rgba(255,245,170,.7)');g.addColorStop(1,'rgba(255,245,170,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,ts*1.6,0,7);c.fill();}
  Sidekicks.draw2d(c,{t,water:false,face:p.face,toScreen:(x,y)=>({x:x*ts,y:y*ts,s:1}),h:k=>ts*(k.id==='bob'?1.12:1.22)});}
function drawPlayer(c){const air=!p.ground&&!p.plat,moving=Math.abs(p.vx)>.3;let pose=air?'jump':moving?'side':(p.idle>.35?'front':'side');
  const im=MW.charImg(pose)||MW.charImg('side')||MW.charImg('front');if(!im||!im.width)return;
  if(p.inv>0&&Math.floor(p.inv*10)%2===0&&phase==='play')c.globalAlpha=.45;
  const h=ts*1.95,w=h*im.width/im.height,x=p.x*ts,y=p.y*ts,bobY=moving&&!air?Math.abs(Math.sin(p.anim*Math.PI))*ts*.08:0,sq=p.squash>0?Math.sin(p.squash/.25*Math.PI)*.12:0;
  c.save();c.translate(x,y-bobY);if(p.face<0&&pose!=='front')c.scale(-1,1);c.scale(1+sq,1-sq);if(moving&&!air)c.rotate(Math.sin(p.anim*Math.PI*2)*.04);c.drawImage(im,-w/2,-h+ts*.08,w,h);c.restore();c.globalAlpha=1;}
function drawDark(c,W,H){if(!darkCv||darkCv.width!==W||darkCv.height!==H){darkCv=document.createElement('canvas');darkCv.width=W;darkCv.height=H;}
  const d=darkCv.getContext('2d');d.globalCompositeOperation='source-over';d.clearRect(0,0,W,H);d.fillStyle='rgba(4,6,20,.9)';d.fillRect(0,0,W,H);d.globalCompositeOperation='destination-out';
  const hole=(x,y,r)=>{const g=d.createRadialGradient(x,y,r*.25,x,y,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');d.fillStyle=g;d.beginPath();d.arc(x,y,r,0,7);d.fill();};
  const ps=toScreen(p.x,p.y-.8);hole(ps.x,ps.y,ts*(glowT>0?8.5:3.4));
  for(const k of L.checks)if(k.lit){const s=toScreen(k.x,k.y-1.6);hole(s.x,s.y,ts*2.6);}
  if(L.chest){const s=toScreen(L.chest.x,L.chest.y-.6);hole(s.x,s.y,ts*1.8);}
  c.drawImage(darkCv,0,0);
  // glowing things you can still see in the dark
  for(const g of L.glow){const s=toScreen(g.x,g.y);if(s.x<-10||s.x>W+10)continue;const a=.55+.45*Math.sin(t*2+g.ph);c.fillStyle='rgba(160,255,230,'+a+')';c.beginPath();c.arc(s.x,s.y,ts*.07,0,7);c.fill();
    c.strokeStyle='rgba(160,255,230,.25)';c.lineWidth=1;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x,s.y-ts*.3);c.stroke();}
  c.globalAlpha=.55;for(const g of L.gems)if(!g.got){const s=toScreen(g.x,g.y);if(s.x>-20&&s.x<W+20){c.fillStyle=th.a;c.beginPath();c.arc(s.x,s.y,ts*.09+Math.sin(t*5+g.ph)*ts*.03,0,7);c.fill();}}
  for(const s of L.stars)if(!s.got){const q=toScreen(s.x,s.y);drawStar(c,q.x,q.y,ts*.3,t);}c.globalAlpha=1;}
function drawBubble(c,s){const W=MW.W,fs=Math.round(clamp(ts*.42,15,26)),pad=fs*.7;c.font='700 '+fs+'px Fredoka, Nunito, sans-serif';
  const maxW=Math.min(W*.8,fs*20),words=s.tip.split(' '),lines=[];let cur='';for(const w of words){const tt=cur?cur+' '+w:w;if(c.measureText(tt).width>maxW&&cur){lines.push(cur);cur=w;}else cur=tt;}if(cur)lines.push(cur);
  const bw=Math.max(...lines.map(l=>c.measureText(l).width))+pad*2,bh=lines.length*fs*1.25+pad*1.2,sp=toScreen(s.x,s.y-1.4);
  let bx=clamp(sp.x-bw/2,10,W-bw-10),by=Math.max(MW.H*.14,sp.y-bh-ts*.4);
  c.fillStyle='rgba(255,255,255,.96)';c.strokeStyle='#3b2a5a';c.lineWidth=3;c.beginPath();c.roundRect?c.roundRect(bx,by,bw,bh,fs*.6):c.rect(bx,by,bw,bh);c.fill();c.stroke();
  c.fillStyle='#3b2a5a';c.textAlign='center';c.textBaseline='top';lines.forEach((l,i)=>c.fillText(l,bx+bw/2,by+pad*.6+i*fs*1.25));}
function drawButtons(c){const b=btns(),r=b.r;c.save();c.lineWidth=Math.max(3,r*.08);
  const circ=(x,y,rr,on)=>{c.fillStyle=on?'rgba(255,127,191,.85)':'rgba(255,255,255,.55)';c.strokeStyle='#3b2a5a';c.beginPath();c.arc(x,y,rr,0,7);c.fill();c.stroke();};
  const arrow=(x,y,dir)=>{c.fillStyle='#3b2a5a';c.beginPath();c.moveTo(x+dir*r*.42,y);c.lineTo(x-dir*r*.25,y-r*.4);c.lineTo(x-dir*r*.25,y+r*.4);c.closePath();c.fill();};
  circ(b.L.x,b.L.y,r,inp.l);arrow(b.L.x,b.L.y,-1);circ(b.R.x,b.R.y,r,inp.r);arrow(b.R.x,b.R.y,1);
  circ(b.J.x,b.J.y,b.J.r,inp.jump);c.fillStyle='#3b2a5a';c.beginPath();c.moveTo(b.J.x,b.J.y-b.J.r*.55);c.lineTo(b.J.x-b.J.r*.36,b.J.y-b.J.r*.08);c.lineTo(b.J.x+b.J.r*.36,b.J.y-b.J.r*.08);c.closePath();c.fill();
  c.font='800 '+Math.round(b.J.r*.32)+'px Fredoka, Nunito, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Jump',b.J.x,b.J.y+b.J.r*.35);c.restore();}

window.Cave={start,update,render,down,move,up,key,keyUp,special,CAVES,
  _state(){return {n,phase,x:+p.x.toFixed(2),y:+p.y.toFixed(2),ground:p.ground,hearts,gems,stars,gemsTotal:L.gemsTotal,starsTotal:L.starsTotal,w:L.w,chest:!!(L.chest&&L.chest.open),inp:{...inp},cp:p.cp,plat:!!p.plat};},
  _warp(x,y){p.x=x;p.y=y;p.vx=p.vy=0;p.plat=null;snapCam();},_god(v){god=v!==false;},_auto(v){auto=v!==false;},_parts(){const o={};for(const k in CH)o[k]=CH[k].map(r=>r.length);return o;}};
})();
