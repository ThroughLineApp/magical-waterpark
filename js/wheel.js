/* Ferris Wheel — a photo hunt from high above the park, in 3D.
   Ellie picks a friend to ride with. The wheel carries their gondola up over the whole park twice. Each ride gives
   her 5 things to find (a hot air balloon, a seagull, Bob, the castle...). Drag to look around, tap a thing to take
   its picture. At the very top the wheel stops for a surprise: a rainbow the first time, sunset fireworks the second.
   Every picture goes into her photo album. Bob's button points at something she still needs to find.
   Draws the park with the Lazy River's 3D world (River.world); talks to the park only through window.MW. */
(function(){
'use strict';
const MW=window.MW,G=window.GL3D,V=G.V,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const TURN=34,STOP=5.5,LIST_N=5,PER=4,ALL_BONUS=10,SURPRISE=5;
const LANDMARKS=['tornado','superslide','coaster','castle','waterfall','heartshop','cabana'];
const OTHERS=['balloon','gull','friend','shark','kite','unifloat'];
const EASY=['bob','butterfly'];
const ALBUM=['tornado','superslide','coaster','castle','waterfall','heartshop','cabana','balloon','gull','bob','friend','shark','kite','unifloat','butterfly','rainbow','fireworks'];
const NAMES={tornado:'the Tornado Funnel',superslide:'the Super Slide',coaster:'the Water Coaster',castle:'the Castle',waterfall:'the Cave Waterfall',heartshop:'the Heart Shop',cabana:'your Cabana',
  balloon:'a hot air balloon',gull:'a seagull',shark:'a friendly shark',kite:'a kite',unifloat:'a unicorn floatie',butterfly:'a butterfly',rainbow:'the rainbow',fireworks:'the fireworks'};
const SHORT={tornado:'Tornado',superslide:'Super Slide',coaster:'Coaster',castle:'Castle',waterfall:'Waterfall',heartshop:'Heart Shop',cabana:'Cabana',balloon:'Balloon',gull:'Seagull',
  shark:'Shark',kite:'Kite',unifloat:'Unicorn',butterfly:'Butterfly',rainbow:'Rainbow',fireworks:'Fireworks'};
const CROP={tornado:[90,20],superslide:[10,22],coaster:[50.5,15],castle:[47,69],waterfall:[75,45],heartshop:[77,74],cabana:[9,71]};
const PRAISE=['Great picture!','Wow, nice one!','Say cheese!','So pretty!','You got it!','Click! Perfect!'];
const nameOf=id=>id==='bob'?MW.pupName():id==='friend'?(other?MW.charName(other)+' on the river':'a friend'):NAMES[id];
const shortOf=id=>id==='bob'?MW.pupName():id==='friend'?(other?MW.charName(other):'Friend'):SHORT[id];

/* ---------- photo album (kept apart from the main save so saving coins stays quick) ---------- */
let album=null;
function loadAlbum(){if(album)return album;try{album=JSON.parse(localStorage.getItem('mw2_photos')||'{}')||{};}catch(e){album={};}return album;}
function keepPhoto(id,url){loadAlbum();album[id]=url;try{localStorage.setItem('mw2_photos',JSON.stringify(album));}catch(e){/* full: keep it for this visit */}}

/* ---------- pictures ---------- */
let T={},W_=null,mapImg=null,rb=null;
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;}
const CAN={};
function makeArt(){if(CAN.balloon)return;
  CAN.balloon=canvas(160,220,(x)=>{x.lineJoin='round';x.strokeStyle='#3b2a5a';x.lineWidth=6;const cols=['#ff6fb5','#ffd84a','#5bc0eb','#b388ff','#7be08f'];
    x.save();x.beginPath();x.ellipse(80,72,66,70,0,0,TAU);x.clip();for(let i=0;i<5;i++){x.fillStyle=cols[i];x.fillRect(14+i*26.4,0,26.4,160);}x.restore();
    x.beginPath();x.ellipse(80,72,66,70,0,0,TAU);x.stroke();x.beginPath();x.moveTo(30,122);x.lineTo(62,176);x.moveTo(130,122);x.lineTo(98,176);x.stroke();
    x.fillStyle='#c98a4b';x.fillRect(58,172,44,36);x.strokeRect(58,172,44,36);x.fillStyle='#a06a35';x.fillRect(58,172,44,8);});
  CAN.kite=canvas(140,220,(x)=>{x.lineJoin='round';x.strokeStyle='#3b2a5a';x.lineWidth=5;x.fillStyle='#ff6fb5';x.beginPath();x.moveTo(70,6);x.lineTo(130,64);x.lineTo(70,140);x.lineTo(10,64);x.closePath();x.fill();
    x.fillStyle='#ffd84a';x.beginPath();x.moveTo(70,6);x.lineTo(130,64);x.lineTo(70,64);x.closePath();x.fill();x.beginPath();x.moveTo(70,140);x.lineTo(10,64);x.lineTo(70,64);x.closePath();x.fill();
    x.beginPath();x.moveTo(70,6);x.lineTo(130,64);x.lineTo(70,140);x.lineTo(10,64);x.closePath();x.stroke();x.beginPath();x.moveTo(70,140);x.bezierCurveTo(40,170,100,185,70,216);x.stroke();
    for(const [bx,by,c] of [[58,166,'#5bc0eb'],[84,186,'#b388ff'],[64,204,'#7be08f']]){x.fillStyle=c;x.beginPath();x.moveTo(bx,by);x.lineTo(bx+12,by-8);x.lineTo(bx+12,by+8);x.closePath();x.fill();x.stroke();}});
  CAN.butterfly=canvas(128,110,(x)=>{x.lineJoin='round';x.strokeStyle='#3b2a5a';x.lineWidth=5;for(const s of [-1,1]){x.fillStyle='#b388ff';x.beginPath();x.ellipse(64+s*30,36,30,28,s*.4,0,TAU);x.fill();x.stroke();
      x.fillStyle='#ff9fd0';x.beginPath();x.ellipse(64+s*24,76,20,18,-s*.4,0,TAU);x.fill();x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(64+s*32,34,8,0,TAU);x.fill();}
    x.fillStyle='#3b2a5a';x.beginPath();x.ellipse(64,56,7,34,0,0,TAU);x.fill();x.lineWidth=3;x.beginPath();x.moveTo(62,24);x.quadraticCurveTo(52,6,44,8);x.moveTo(66,24);x.quadraticCurveTo(76,6,84,8);x.stroke();});}
const OWN={};
function img(n){const i=MW.IMG[n]&&MW.IMG[n].width?MW.IMG[n]:OWN[n];return i&&i.width?i:null;}
function ownImg(n,cb){const have=img(n);if(have){cb(have);return;}if(!OWN[n]){OWN[n]=new Image();OWN[n].src='assets/'+n+'.webp';}OWN[n].addEventListener('load',()=>cb(OWN[n]),{once:true});}
function makeTex(){makeArt();if(T.ok)return;T.balloon=G.texFrom(CAN.balloon);T.kite=G.texFrom(CAN.kite);T.butterfly=G.texFrom(CAN.butterfly);
  for(const [k,n] of [['gull','gull_h_side'],['bob','pup_fly'],['shark','shark_h_side'],['unifloat','unifloat']])ownImg(n,im=>{if(!T[k])T[k]=G.texFrom(im);});
  T.spark=W_.T.spark;T.tube=W_.T.tube;T.ok=true;
  if(!mapImg){mapImg=new Image();mapImg.src='assets/parkmap.webp';}
  // the rainbow that appears at the top
  const RB=[[1,.33,.33],[1,.6,.22],[1,.88,.3],[.38,.84,.42],[.33,.62,1],[.66,.45,1]];rb=RB.map((c,i)=>{const r=1-i*.05,pts=[];for(let k=0;k<=40;k++){const a=k/40*Math.PI;pts.push([Math.cos(a)*r,Math.sin(a)*r,0]);}
    return {m:G.mesh(...Object.values(G.tube(pts,.03,8))),c};});}
let friendTex={};
function friendTx(id){if(friendTex[id])return friendTex[id];const im=img(MW.charArt('wave',id))||img(MW.charArt('front',id));return friendTex[id]=im?G.texFrom(im):null;}

/* ---------- state ---------- */
let phase='idle',t=0,prog=0,tops=0,stopT=0,boardT=0,endT=0,yaw=0,pitch=-.22,ptr=null,keys={},buddy=null,other=null,list=[],found={},coins=0,shotIds=[],flash=0,pol=null,
  said=null,saidT=0,hintId=null,hintT=0,coolT=0,lastFind=0,nextHint=14,sunset=0,fw=[],fwNext=0,rbK=0,rbOn=false,surprises={},snapReq=null,ui=null,cam=[0,0,0],look=[0,0,1],camUp=[0,1,0],
  pickCam=null,pickLook=null,layout=null,layoutT=0,allDone=false;
function ensureUI(){if(ui)return;ui=document.createElement('div');ui.id='whPick';ui.className='whpick';ui.hidden=true;
  ui.innerHTML='<h3>Who’s riding with you?</h3><div class="whf"></div>';document.body.appendChild(ui);
  ui.addEventListener('click',e=>{const b=e.target.closest('button[data-id]');if(b)choose(b.dataset.id);});}
function pickList(){const me=MW.save.char,ids=Object.keys(MW.chars||{}).filter(i=>i!==me);return ids.length?ids:Object.keys(MW.chars||{});}
function start(){if(!window.River||!River.world||!River.world.build())return false;W_=River.world;makeTex();loadAlbum();ensureUI();
  phase='pick';t=0;prog=0;tops=0;stopT=0;boardT=0;endT=0;yaw=0;pitch=-.22;ptr=null;keys={};found={};coins=0;shotIds=[];flash=0;pol=null;said=null;hintId=null;hintT=0;coolT=0;lastFind=0;nextHint=14;
  sunset=0;fw=[];fwNext=0;rbK=0;rbOn=false;surprises={};snapReq=null;allDone=false;buddy=null;
  const fr=pickList();ui.querySelector('.whf').innerHTML=fr.map(id=>'<button type="button" class="whb" data-id="'+id+'"><img src="assets/'+MW.charArt('front',id)+'.webp" alt=""><b>'+MW.charName(id)+'</b></button>').join('');
  other=null;makeList();W_.WH.ang=-Math.PI/2;
  const WH=W_.WH;pickCam=V.add(V.add(WH.base,V.mul(WH.A,36)),[WH.P[0]*-9,10,WH.P[2]*-9]);pickLook=V.add(WH.hub,[0,-5,0]);cam=pickCam.slice();look=pickLook.slice();camUp=[0,1,0];
  MW.magicCool(false);MW.setLabel('Ferris Wheel');MW.updHUD();G.show();return true;}
function makeList(){const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  list=[...sh(LANDMARKS).slice(0,2),sh(EASY)[0],...sh(OTHERS).slice(0,2)];list=sh(list);}
function choose(id){if(phase!=='pick')return;buddy=id;const fr=pickList();other=fr.find(i=>i!==buddy)||null;
  if(list.includes('friend')&&!other){list[list.indexOf('friend')]=OTHERS.find(q=>q!=='friend'&&!list.includes(q));}
  phase='board';boardT=0;ui.hidden=true;MW.sfx.cheer();speak(['Yay! Let’s find everything!','I love the Ferris Wheel!','This is going to be so fun!'][Math.floor(Math.random()*3)]);label();}
function label(){const n=list.filter(i=>found[i]).length;MW.setLabel(phase==='pick'?'Ferris Wheel':'Ferris Wheel · '+n+' of '+list.length+' found');MW.updHUD();}
function hide(){G.hide();if(ui)ui.hidden=true;}
function speak(s,sec){said=s;saidT=sec||3.6;}

/* ---------- where things are ---------- */
function eye(){return V.add(W_.gpos(0),[Math.sin(t*.9)*.05,-1.75,0]);}
function stopById(id){return W_.STOPS.find(q=>q.id===id);}
function tpos(id){const WH=W_.WH,LM=W_.LM,A=WH.A,P=WH.P;
  if(LM.targets[id])return {p:LM.targets[id].p,r:LM.targets[id].r,vis:true};
  if(id==='balloon')return {p:V.add(V.add(WH.hub,V.mul(A,115)),[P[0]*(-50+t*1.15),20+4*Math.sin(t*.3),P[2]*(-50+t*1.15)]),r:8,h:15,vis:true};
  if(id==='gull'){const a=t*.42,c=V.add(WH.hub,V.mul(A,16));return {p:[c[0]+P[0]*Math.cos(a)*15+A[0]*Math.sin(a)*9,32+6*Math.sin(t*.6),c[2]+P[2]*Math.cos(a)*15+A[2]*Math.sin(a)*9],r:2.4,h:3.4,vis:true,flip:Math.sin(a)>0?1:0};}
  if(id==='bob'){const a=t*.55,g=W_.gpos(0);return {p:V.add(g,[A[0]*7*Math.cos(a)+P[0]*7*Math.sin(a),-1.4+1.1*Math.sin(a*2),A[2]*7*Math.cos(a)+P[2]*7*Math.sin(a)]),r:1.6,h:2.6,vis:true,flip:Math.cos(a)>0?1:0};}
  if(id==='butterfly'){const a=t*.85+2.4,g=W_.gpos(0);return {p:V.add(g,[A[0]*3.8*Math.cos(a)+P[0]*3.8*Math.sin(a),-1.3+.8*Math.sin(t*1.7),A[2]*3.8*Math.cos(a)+P[2]*3.8*Math.sin(a)]),r:.9,h:1.15,vis:true};}
  if(id==='friend'){const s=stopById('ferris'),d=s.d-8+16*Math.sin(t*.07),p=W_.world(d,1.2,1.9);return {p,r:2.3,h:3.6,vis:!!other};}
  if(id==='unifloat'){const s=stopById('ferris'),d=s.d-34+((t*1.6)%70),p=W_.world(d,-2,.9);return {p,r:1.8,h:2.8,vis:true};}
  if(id==='shark'){const c=LM.pool,ph=(t%5.2)/1.8;if(!c)return {p:[0,-50,0],r:1,vis:false};return {p:[c[0]+P[0]*lerp(-6,6,Math.min(1,ph)),.6+7*Math.sin(Math.min(1,ph)*Math.PI),c[2]+P[2]*lerp(-6,6,Math.min(1,ph))],r:3,h:4.4,vis:ph<1,rot:-Math.cos(Math.min(1,ph)*Math.PI)*.8};}
  if(id==='kite'){const S=LM.beach;if(!S)return {p:[0,-50,0],r:1,vis:false};const b=S.lw(Math.sin(t*.45)*4,0,-4);return {p:[b[0],24+2.2*Math.sin(t*.8),b[2]],r:3,h:6,vis:true,ground:S.lw(2,.5,6),rot:Math.sin(t*.9)*.25};}
  if(id==='rainbow'){const c=rainbowAt();return {p:[c[0],c[1]+58*rbK,c[2]],r:48*rbK,vis:rbOn&&rbK>.6};}
  if(id==='fireworks'){const b=fw.filter(q=>q.boom&&q.life>.5).pop();return b?{p:b.c,r:9,vis:true}:{p:[0,-50,0],r:1,vis:false};}
  return null;}
function rainbowAt(){const WH=W_.WH;return V.add(WH.hub,V.add(V.mul(WH.A,175),[0,-WH.Hh,0]));}

/* ---------- controls: drag to look around, tap to take a picture ---------- */
function down(e){if(phase==='pick'||phase==='idle')return;ptr={id:e.pointerId,x:e.clientX,y:e.clientY,yaw0:yaw,p0:pitch,moved:false};}
function move(e){if(!ptr||e.pointerId!==ptr.id)return;const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;if(Math.hypot(dx,dy)>11)ptr.moved=true;
  if(ptr.moved){yaw=ptr.yaw0-dx/innerWidth*1.9;pitch=clamp(ptr.p0+dy/innerHeight*1.25,-1.15,.5);}}
function up(e){if(!ptr||e.pointerId!==ptr.id)return;const tap=!ptr.moved;ptr=null;if(tap&&(phase==='ride'||phase==='top'||phase==='board'&&boardT>1))snapAt(e.clientX,e.clientY);}
function key(c){keys[c]=1;if(phase==='pick'){const fr=pickList();if(c==='Digit1'||c==='Enter'||c==='Space')choose(fr[0]);else if(c==='Digit2'&&fr[1])choose(fr[1]);return;}
  if(c==='Enter'||c==='Space')snapAt(innerWidth/2,innerHeight/2);}
function keyUp(c){delete keys[c];}
function special(){if(!(phase==='ride'||phase==='top')||coolT>0)return;const need=list.filter(i=>!found[i]&&tpos(i).vis);if(!need.length){speak('We found everything already!');return;}
  const fw0=V.norm(V.sub(look,cam));let best=need[0],bd=-9;for(const id of need){const v=V.norm(V.sub(tpos(id).p,cam)),dd=V.dot(v,fw0);if(dd>bd){bd=dd;best=id;}}
  hintId=best;hintT=7;coolT=8;MW.magicCool(true);MW.sfx.bark();speak(best==='bob'?MW.pupName()+' says: Here I am! Take my picture!':MW.pupName()+' found '+nameOf(best)+'! Follow the arrow!');}
function dirWords(id){const q=tpos(id);if(!q)return '';const v=V.sub(q.p,cam),fw0=V.norm(V.sub(look,cam)),sc=G.project(q.p);
  if(sc&&sc.x>0&&sc.x<innerWidth&&sc.y>0&&sc.y<innerHeight)return 'It’s right there!';
  const h=V.norm([v[0],0,v[2]]),f=V.norm([fw0[0],0,fw0[2]]),cr=f[0]*h[2]-f[2]*h[0],dt2=f[0]*h[0]+f[2]*h[2];
  const el=Math.atan2(v[1],Math.hypot(v[0],v[2]));if(dt2>.6)return el>pitch+.35?'Look up!':'Look down!';if(dt2<-.5)return 'Look behind us!';return cr>0?'Look to the right!':'Look to the left!';}

/* ---------- taking pictures ---------- */
function snapAt(x,y){let best=null,bs=1e9;const ids=[...new Set([...list,...ALBUM])];
  for(const id of ids){const q=tpos(id);if(!q||!q.vis)continue;const sc=G.project(q.p);if(!sc)continue;const rpx=q.r*G.st.proj[5]*innerHeight/2/sc.w;const d=Math.hypot(sc.x-x,sc.y-y);
    const lim=Math.max(rpx*1.05,30)+40;if(d<lim){const score=d/lim-(list.includes(id)&&!found[id]?.6:0);if(score<bs){bs=score;best={id,sc,rpx};}}}
  flash=1;MW.sfx.snap?MW.sfx.snap():MW.sfx.hop();
  const sx=best?best.sc.x:x,sy=best?best.sc.y:y,size=best?clamp(best.rpx*3,110,Math.min(innerWidth,innerHeight)*.75):Math.min(innerWidth,innerHeight)*.6;snapReq={x:sx,y:sy,w:size,id:best&&best.id};}
function grabPhoto(r){const src=G.canvas;if(!src)return null;const k=src.width/innerWidth,w=r.w*k,h=w*.75;let sx=r.x*k-w/2,sy=r.y*k-h/2;sx=clamp(sx,0,Math.max(0,src.width-w));sy=clamp(sy,0,Math.max(0,src.height-h));
  try{return canvas(200,150,(x)=>{x.fillStyle='#bfe8ff';x.fillRect(0,0,200,150);x.drawImage(src,sx,sy,w,h,0,0,200,150);});}catch(e){return null;}}
function afterSnap(r,pic){const id=r.id;let msg=null,dest=-1;
  if(id&&list.includes(id)&&!found[id]){found[id]=true;lastFind=t;nextHint=t+16;MW.save.wallet+=PER;coins+=PER;MW.updHUD();MW.sfx.coin();msg=PRAISE[Math.floor(Math.random()*PRAISE.length)];dest=list.indexOf(id);
    if(hintId===id){hintId=null;hintT=0;}MW.say('+'+PER,r.x,r.y-30,'#ffe066',32);
    if(list.every(i=>found[i])&&!allDone){allDone=true;MW.save.wallet+=ALL_BONUS;coins+=ALL_BONUS;MW.updHUD();setTimeout(()=>{MW.sfx.fanfare();speak('We found them all! Hooray! +'+ALL_BONUS+' coins!',4.5);MW.say('All found! +'+ALL_BONUS,innerWidth/2,innerHeight*.35,'#ffe066',40);},700);}
    label();}
  else if(id&&(id==='rainbow'||id==='fireworks')&&!surprises[id]){surprises[id]=1;MW.save.wallet+=SURPRISE;coins+=SURPRISE;MW.updHUD();MW.sfx.candy();msg='A surprise picture! +'+SURPRISE;MW.say('+'+SURPRISE,r.x,r.y-30,'#ffe066',32);}
  else if(id&&list.includes(id))msg='We already got '+nameOf(id)+'!';
  else if(id)msg='Ooh, '+nameOf(id)+'! That goes in the album.';
  else{const need=list.find(i=>!found[i]);msg=need?'Pretty view! Now let’s find '+nameOf(need)+'.':'Pretty view!';}
  if(pic&&id){try{keepPhoto(id,pic.toDataURL('image/jpeg',.72));}catch(e){}if(!shotIds.includes(id))shotIds.push(id);}
  pol={pic,x:r.x,y:r.y,t:0,dest};speak(msg,3.2);MW.persist();}

/* ---------- update ---------- */
function update(dt){if(!W_)return;t+=dt;W_.t=W_.t+dt;coolT=Math.max(0,coolT-dt);if(coolT<=0)MW.magicCool(false);hintT=Math.max(0,hintT-dt);if(hintT<=0)hintId=null;
  saidT=Math.max(0,saidT-dt);flash=Math.max(0,flash-dt*3.2);if(pol){pol.t+=dt;if(pol.t>1.9)pol=null;}
  if(keys.ArrowLeft||keys.KeyA)yaw-=dt*1.3;if(keys.ArrowRight||keys.KeyD)yaw+=dt*1.3;if(keys.ArrowUp||keys.KeyW)pitch=clamp(pitch+dt*.9,-1.15,.5);if(keys.ArrowDown||keys.KeyS)pitch=clamp(pitch-dt*.9,-1.15,.5);
  const WH=W_.WH;
  if(phase==='board'){boardT+=dt;if(boardT>2.2){phase='ride';lastFind=t;nextHint=t+15;}}
  else if(phase==='ride'){const nextTop=tops===0?Math.PI:3*Math.PI,far=nextTop-prog,spd=clamp(far/.45,.3,1);
    prog+=dt*TAU/TURN*(tops<2?spd:1);
    if(tops<2&&prog>=nextTop){prog=nextTop;phase='top';stopT=0;tops++;MW.sfx.cheer();
      if(tops===1){rbOn=true;speak('We’re at the very top! Look, a rainbow!',4);}else{speak('Fireworks! Take a picture!',4);fwNext=0;}}
    if(prog>=TAU*2){prog=TAU*2;phase='end';endT=0;speak('That was the best ride!',3);}}
  else if(phase==='top'){stopT+=dt;if(stopT>STOP){phase='ride';}}
  else if(phase==='end'){endT+=dt;if(endT>1.6&&endT-dt<=1.6)finish();}
  WH.ang=-Math.PI/2+prog;
  if(rbOn)rbK=Math.min(1,rbK+dt*.6);
  if(tops>=2)sunset=Math.min(1,sunset+dt*.25);
  // fireworks at the second stop at the top
  if(tops===2&&(phase==='top'||prog<3*Math.PI+.9)){fwNext-=dt;if(fwNext<=0){fwNext=.5+Math.random()*.35;const c=V.add(V.add(WH.hub,V.mul(WH.A,56)),[WH.P[0]*(Math.random()-.5)*48,33+Math.random()*9,WH.P[2]*(Math.random()-.5)*48]);
      fw.push({c,boom:false,life:.7,y0:WH.hub[1]+2});}}
  for(const q of fw){q.life-=dt;if(!q.boom&&q.life<=0){q.boom=true;q.life=1.7;MW.sfx.pop?MW.sfx.pop():MW.sfx.splash();const col=['#ff5fa8','#ffe14d','#6fd3ff','#c08bff','#7dff9a','#ff9a3d'][Math.floor(Math.random()*6)];
      q.parts=[];for(let i=0;i<40;i++){const a=Math.random()*TAU,b=Math.acos(Math.random()*2-1);q.parts.push({v:[Math.sin(b)*Math.cos(a)*9,Math.cos(b)*9,Math.sin(b)*Math.sin(a)*9],col});}}}
  fw=fw.filter(q=>!(q.boom&&q.life<=0));
  // the friend gives a hint when nothing has been found for a while
  if((phase==='ride'||phase==='top')&&t>nextHint&&saidT<=0){const need=list.filter(i=>!found[i]&&tpos(i).vis);if(need.length){const id=need[Math.floor(Math.random()*need.length)];speak('I see '+nameOf(id)+'! '+dirWords(id),4.2);}nextHint=t+14;}
  camUpdate(dt);}
function viewDir(){const A=W_.WH.A,P=W_.WH.P,c=Math.cos(yaw),s=Math.sin(yaw),h=[A[0]*c-P[0]*s,0,A[2]*c-P[2]*s];return [h[0]*Math.cos(pitch),Math.sin(pitch),h[2]*Math.cos(pitch)];}
function camUpdate(dt){if(phase==='pick'){cam=pickCam.slice();look=pickLook.slice();return;}
  const e=eye(),d=viewDir(),lk=V.add(e,V.mul(d,10));
  if(phase==='board'){const k=ease(boardT/1.8);cam=V.lerp(pickCam,e,k);look=V.lerp(pickLook,lk,k);return;}
  cam=e;look=lk;}
function finish(){const sv=MW.save,n=list.filter(i=>found[i]).length;sv.wheelRides=(sv.wheelRides||0)+1;sv.wheelBest=Math.max(sv.wheelBest||0,n);MW.persist();
  MW.done({kind:'wheel',found:n,total:list.length,coins,all:n===list.length,shots:shotIds.slice(),album:albumCount(),albumTotal:ALBUM.length});}
function albumCount(){loadAlbum();return ALBUM.filter(i=>album[i]).length;}

/* ---------- drawing ---------- */
function render(){if(ui)ui.hidden=!(phase==='pick'&&MW.state==='ride');if(!W_||!G.ok)return;const k=sunset,mix3=(a,b)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];
  const inside=phase!=='pick'&&!(phase==='board'&&boardT<1.1);
  const list3=W_.draw({cam,look,up:camUp,t:W_.t,fogN:70,fogF:380,fog:mix3([.85,.94,1],[.98,.66,.6]),skyTop:mix3([.36,.62,.98],[.24,.19,.52]),fov:1.12},{skipGondola:inside?0:-1,depthWater:false});
  if(rbOn&&rb){const c=rainbowAt(),WH=W_.WH,md=G.xform(c,[WH.P,WH.Y,WH.A],0,70*rbK);for(const q of rb)G.surf(q.m,5,q.c,null,{model:md});}
  const add=(tx,p,h,o)=>{if(tx)list3.push(Object.assign({tx,p,h},o||{}));};
  for(const id of ['balloon','gull','bob','butterfly','friend','unifloat','shark','kite']){const q=tpos(id);if(!q||!q.vis)continue;
    if(id==='friend'){add(T.tube,[q.p[0],.6,q.p[2]],1.9,{stand:1});add(friendTx(other),q.p,q.h,{stand:1,lit:1});continue;}
    if(id==='butterfly'){add(T.butterfly,q.p,q.h,{w:q.h*1.16*(.35+.65*Math.abs(Math.sin(t*14)))});continue;}
    const who=id==='bob'||id==='gull'||id==='shark';
    add(T[id],q.p,q.h,{flip:q.flip||0,rot:q.rot||0,stand:who?1:0,lit:who?1:0});}
  for(const q of fw)if(q.boom&&1.7-q.life<.3)add(T.spark,q.c,18*(1-(1.7-q.life)/.3)+3,{tn:[1,1,.9]});
  G.sprites(list3);
  if(snapReq){const r=snapReq;snapReq=null;afterSnap(r,grabPhoto(r));}
  overlay(inside);}
function rr(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);}
function hudBox(){if(layout&&t-layoutT<1&&layout.W===innerWidth&&layout.H===innerHeight)return layout;const a=document.querySelector('#hud .hl'),b=document.querySelector('#hud .ibs');
  const ra=a?a.getBoundingClientRect():{right:0,bottom:60},rb2=b?b.getBoundingClientRect():{left:innerWidth,bottom:60};layoutT=t;return layout={W:innerWidth,H:innerHeight,l:ra.right,r:rb2.left,b:Math.max(ra.bottom,rb2.bottom)};}
function overlay(inside){const c=MW.ctx,W=innerWidth,H=innerHeight;c.clearRect(0,0,W,H);const ink='#3b2a5a',fs=s=>'800 '+Math.round(s)+'px Fredoka, Nunito, sans-serif';
  // name tag over the friend on the river
  if(other){const q=tpos('friend'),sc=G.project(V.add(q.p,[0,2.6,0]));if(sc&&sc.x>0&&sc.x<W&&sc.y>0&&sc.y<H){c.font=fs(15);const nm=MW.charName(other),tw=c.measureText(nm).width+16;c.fillStyle='rgba(255,255,255,.92)';c.strokeStyle=ink;c.lineWidth=2.5;rr(c,sc.x-tw/2,sc.y-13,tw,26,13);c.fill();c.stroke();
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(nm,sc.x,sc.y+1);}}
  // the kite string
  {const q=tpos('kite');if(q&&q.vis){const a=G.project(V.add(q.p,[0,-2.6,0])),b=G.project(q.ground);if(a&&b){c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.5;c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)/2+20,(a.y+b.y)/2+30,b.x,b.y);c.stroke();}}}
  fireworks(c);
  // the gondola around her: a striped roof edge and the front rail
  if(inside){const ch=clamp(H*.035,12,28),sw=44;c.save();for(let x=0,i=0;x<W;x+=sw,i++){c.fillStyle=i%2?'#ffffff':'#ff8fc8';c.fillRect(x,0,sw,ch);c.beginPath();c.arc(x+sw/2,ch,sw/2,0,Math.PI);c.fill();}
    c.strokeStyle=ink;c.lineWidth=3;c.beginPath();for(let x=0;x<W;x+=sw){c.moveTo(x,ch);c.arc(x+sw/2,ch,sw/2,Math.PI,0,true);}c.stroke();c.restore();}
  // her friend sits next to her
  const wh=clamp(H*.1,30,72);let fx=12,fyTop=H,fw2=0;
  if(inside&&buddy){const im=img(MW.charArt('front',buddy));if(im){const fh=clamp(Math.min(H*.36,W*.42),110,320),w=fh*im.width/im.height;fw2=w;fyTop=H-wh*.35-fh+Math.sin(t*2)*2;c.drawImage(im,fx,fyTop,w,fh);}}
  if(inside){c.fillStyle='#ffd84a';c.strokeStyle=ink;c.lineWidth=4;rr(c,-10,H-wh,W+20,wh+20,18);c.fill();c.stroke();c.fillStyle='#ffe98a';rr(c,-10,H-wh,W+20,10,6);c.fill();
    c.fillStyle='#ff8fc8';for(let x=40;x<W;x+=120){c.beginPath();c.arc(x,H-wh*.45,Math.min(10,wh*.18),0,TAU);c.fill();}}
  // what the friend says
  if(said&&saidT>0&&(inside||phase==='pick')){c.save();c.globalAlpha=Math.min(1,saidT*3);c.font=fs(clamp(Math.min(W,H)*.042,15,24));const maxW=Math.min(W*.55,400),words=said.split(' '),lines=[];let cur='';
    for(const w of words){const tt=cur?cur+' '+w:w;if(c.measureText(tt).width>maxW&&cur){lines.push(cur);cur=w;}else cur=tt;}if(cur)lines.push(cur);
    const lh=clamp(Math.min(W,H)*.052,19,30),bw=Math.max(...lines.map(l=>c.measureText(l).width))+28,bh=lines.length*lh+18;let bx=fx+(fw2?fw2*.8:0),by=(fyTop<H?fyTop:H-wh)-bh-6;
    bx=clamp(bx,8,W-bw-8);by=clamp(by,hudBox().b+70,H-bh-wh-6);c.fillStyle='#fff';c.strokeStyle=ink;c.lineWidth=3;rr(c,bx,by,bw,bh,16);c.fill();c.stroke();
    c.fillStyle=ink;c.textAlign='left';c.textBaseline='middle';lines.forEach((l,i)=>c.fillText(l,bx+14,by+9+lh*(i+.5)));c.restore();}
  // the 5 things to find
  if(phase!=='pick'&&phase!=='idle')tiles(c);
  // Bob's help: a ring around the thing, or an arrow pointing to it
  if(hintId){const q=tpos(hintId),sc=q&&G.project(q.p);const pulse=1+.12*Math.sin(t*8);
    if(sc&&sc.x>20&&sc.x<W-20&&sc.y>20&&sc.y<H-20){const rp=Math.max(36,q.r*G.st.proj[5]*H/2/sc.w*1.1)*pulse;c.strokeStyle='#ffe066';c.lineWidth=6;c.setLineDash([14,10]);c.beginPath();c.arc(sc.x,sc.y,rp,0,TAU);c.stroke();c.setLineDash([]);}
    else if(q){const v=V.sub(q.p,cam),vw=G.st.view,xr=vw[0]*v[0]+vw[4]*v[1]+vw[8]*v[2],yu=vw[1]*v[0]+vw[5]*v[1]+vw[9]*v[2];let a=Math.atan2(-yu,xr);
      const cx=W/2+Math.cos(a)*Math.min(W,H)*.36,cy=H/2+Math.sin(a)*Math.min(W,H)*.32;c.save();c.translate(cx,cy);c.rotate(a);c.fillStyle='#ffe066';c.strokeStyle=ink;c.lineWidth=4;
      c.beginPath();c.moveTo(34*pulse,0);c.lineTo(-10,-24);c.lineTo(-4,-8);c.lineTo(-30,-8);c.lineTo(-30,8);c.lineTo(-4,8);c.lineTo(-10,24);c.closePath();c.fill();c.stroke();c.restore();
      const bob=img('pup_fly');if(bob)c.drawImage(bob,cx-Math.cos(a)*48-22,cy-Math.sin(a)*48-22,44,42);}}
  // "Top of the wheel!"
  if(phase==='top'&&stopT<2.4){c.save();c.globalAlpha=Math.min(1,stopT*3,(2.4-stopT)*2);const f=Math.round(Math.min(W,H)*.075);c.font=fs(f);c.textAlign='center';c.textBaseline='middle';c.lineWidth=f*.16;c.strokeStyle=ink;c.fillStyle='#fff';
    const tr=tileRect(0),y=Math.max(H*.28,tr.y+tr.s+22+f*.7);c.strokeText('Top of the wheel!',W/2,y);c.fillText('Top of the wheel!',W/2,y);c.restore();}
  if(phase==='board'&&boardT<1.2){c.save();c.globalAlpha=Math.min(1,(1.2-boardT)*2);const f=Math.round(Math.min(W,H)*.075);c.font=fs(f);c.textAlign='center';c.textBaseline='middle';c.lineWidth=f*.16;c.strokeStyle=ink;c.fillStyle='#fff';
    c.strokeText('All aboard!',W/2,H*.4);c.fillText('All aboard!',W/2,H*.4);c.restore();}
  // the camera flash and the picture flying to its spot
  if(flash>0){c.fillStyle='rgba(255,255,255,'+(flash*.85)+')';c.fillRect(0,0,W,H);}
  if(pol&&pol.pic){const k=pol.t,pw=clamp(Math.min(W,H)*.34,140,260),ph=pw*.75;let x,y,s;const tl=pol.dest>=0?tileRect(pol.dest):null;
    if(k<.9){const e=ease(k/.35);x=lerp(pol.x,W/2,e);y=lerp(pol.y,H*.45,e);s=lerp(.3,1,e);}else{const e=ease((k-.9)/.9);x=lerp(W/2,tl?tl.x+tl.s/2:W/2,e);y=lerp(H*.45,tl?tl.y+tl.s/2:-ph,e);s=lerp(1,tl?tl.s/pw:.6,e);}
    c.save();c.translate(x,y);c.rotate(-.06+Math.sin(k*3)*.03);c.scale(s,s);c.fillStyle='#fff';c.strokeStyle=ink;c.lineWidth=3;rr(c,-pw/2-10,-ph/2-10,pw+20,ph+38,8);c.fill();c.stroke();
    c.drawImage(pol.pic,-pw/2,-ph/2,pw,ph);c.restore();}
  MW.drawParts();}
function fireworks(c){const at=(q,s,g)=>G.project([q.c[0]+s.v[0]*g,q.c[1]+s.v[1]*g-2*g*g,q.c[2]+s.v[2]*g]);c.save();c.lineCap='round';
  for(const q of fw){if(!q.boom){const sc=G.project([q.c[0],lerp(q.y0,q.c[1],1-q.life/.7),q.c[2]]);if(sc){c.fillStyle='#fff6c8';c.beginPath();c.arc(sc.x,sc.y,4,0,TAU);c.fill();}continue;}
    const g=1.7-q.life,a=Math.min(1,q.life*1.3);c.globalAlpha=a;c.strokeStyle=q.parts[0].col;c.fillStyle='#fff';const w=Math.max(3,Math.min(7,170/(G.project(q.c)||{w:40}).w));c.lineWidth=w;
    for(const s of q.parts){const p1=at(q,s,g),p0=at(q,s,Math.max(0,g-.22));if(!p1||!p0)continue;c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke();c.beginPath();c.arc(p1.x,p1.y,w*.6,0,TAU);c.fill();}}
  c.restore();}
function tileSize(){const W=innerWidth,H=innerHeight;return clamp(Math.min(W,H)*.11,42,70);}
function tileRect(i){const s=tileSize(),gap=8,n=list.length,tot=n*s+(n-1)*gap,hb=hudBox();let x0,y;
  if(hb.r-hb.l-16>=tot){x0=(hb.l+hb.r)/2-tot/2;y=10;}else{x0=innerWidth/2-tot/2;y=hb.b+6;}return {x:x0+i*(s+gap),y,s};}
function tiles(c){const ink='#3b2a5a';list.forEach((id,i)=>{const r=tileRect(i),s=r.s,got=found[id];c.save();c.fillStyle=got?'#e6ffe9':'#ffffff';c.strokeStyle=hintId===id?'#ffb300':ink;c.lineWidth=hintId===id?5:3;
    rr(c,r.x,r.y,s,s,12);c.fill();c.stroke();c.save();rr(c,r.x+3,r.y+3,s-6,s-6,9);c.clip();
    iconFor(c,id,r.x+5,r.y+5,s-10);c.restore();
    if(got){c.fillStyle='#3ccf6e';c.beginPath();c.arc(r.x+s-6,r.y+6,11,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(r.x+s-11,r.y+6);c.lineTo(r.x+s-7,r.y+10);c.lineTo(r.x+s-1,r.y+1);c.stroke();}
    const lb=shortOf(id);let f=Math.round(clamp(s*.21,11,14));c.font='800 '+f+'px Fredoka, Nunito, sans-serif';const lw=c.measureText(lb).width;if(lw>s+4){f=Math.max(8,Math.floor(f*(s+4)/lw));c.font='800 '+f+'px Fredoka, Nunito, sans-serif';}c.textAlign='center';c.textBaseline='top';c.lineWidth=3.5;c.strokeStyle='#fff';c.strokeText(lb,r.x+s/2,r.y+s+2);c.fillStyle=ink;c.fillText(lb,r.x+s/2,r.y+s+2);c.restore();});}
function iconFor(c,id,x,y,s){if(CROP[id]&&mapImg&&mapImg.complete&&mapImg.width){const cx=CROP[id][0]*16,cy=CROP[id][1]*9,cw=190;c.drawImage(mapImg,clamp(cx-cw/2,0,1600-cw),clamp(cy-cw/2,0,900-cw),cw,cw,x-2,y-2,s+4,s+4);return;}
  const src=id==='balloon'?CAN.balloon:id==='kite'?CAN.kite:id==='butterfly'?CAN.butterfly:id==='gull'?img('gull_h_side'):id==='bob'?img('pup_fly'):id==='shark'?img('shark_h_side'):id==='unifloat'?img('unifloat'):id==='friend'&&other?img(MW.charArt('front',other)):null;
  if(!src)return;const a=src.width/src.height;let w=s,h=s;if(a>1)h=s/a;else w=s*a;c.drawImage(src,x+(s-w)/2,y+(s-h)/2,w,h);}

window.Wheel={start,update,render,down,move,up,key,keyUp,special,hide,choose,
  album(){loadAlbum();return ALBUM.map(id=>({id,name:id==='bob'?MW.pupName():id==='friend'?'Friend':(SHORT[id]||id),src:album[id]||null,isNew:shotIds.includes(id)}));},
  _state(){return {phase,prog:+prog.toFixed(2),tops,list:list.slice(),found:Object.keys(found),coins,yaw:+yaw.toFixed(2),pitch:+pitch.toFixed(2),buddy,other,hint:hintId,said:saidT>0?said:null,shots:shotIds.slice()};},
  _where(id){const q=tpos(id);if(!q)return null;const sc=G.project(q.p);return {vis:q.vis,x:sc?sc.x:null,y:sc?sc.y:null,on:!!(sc&&sc.x>0&&sc.x<innerWidth&&sc.y>0&&sc.y<innerHeight)};},
  _aim(id){const q=tpos(id);if(!q)return;const v=V.sub(q.p,eye()),A=W_.WH.A,P=W_.WH.P,a=v[0]*A[0]+v[2]*A[2],p=v[0]*P[0]+v[2]*P[2];yaw=Math.atan2(-p,a);pitch=clamp(Math.atan2(v[1],Math.hypot(v[0],v[2])),-1.15,.5);camUpdate(0);},
  _skip(to){prog=to;},_end(){prog=TAU*2-.01;tops=2;phase='ride';}};
})();
