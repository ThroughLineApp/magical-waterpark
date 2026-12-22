/* My Cabana — Ellie's home base on the beach.
   A scene she can decorate: recolor the cabana, chairs, towels and umbrella, buy decorations with coins,
   drag everything around, and visit her pets. Talks to the park only through window.MW. */
(function(){
'use strict';
const MW=window.MW,$=id=>document.getElementById(id);
const COLORS=['#ff7fbf','#ff5f7a','#ffb347','#ffd84a','#8be3b0','#4fd1c5','#5bc0eb','#b388ff','#ffffff'];
const PATS=[['solid','Plain'],['stripes','Stripes'],['dots','Dots'],['stars','Stars'],['hearts','Hearts'],['rainbow','Rainbow']];
const INK='#3b2a5a';
// everything that can go in the cabana; w = width in % of the scene
const ITEMS={
 hut:{name:'Cabana',w:34,paint:true,fixed:true},sign:{name:'Sign',w:15,fixed:true},
 chair:{name:'Beach chair',w:15,paint:true,cost:15},towel:{name:'Beach towel',w:17,paint:true,cost:6},umb:{name:'Umbrella',w:17,paint:true,cost:15},
 rug:{name:'Beach rug',w:20,paint:true,cost:12},table:{name:'Little table',w:9,paint:true,cost:12},cooler:{name:'Snack cooler',w:8,paint:true,cost:10},
 ball:{name:'Beach ball',w:6,cost:0},starfish:{name:'Starfish',w:5,cost:0},shell:{name:'Shell',w:5,cost:5,img:'shell'},bucket:{name:'Bucket and spade',w:6,cost:6},
 flowers:{name:'Flower pot',w:6,cost:8},castle:{name:'Sandcastle',w:12,cost:10},lantern:{name:'Lantern',w:4,cost:12},surf:{name:'Surfboard',w:5,cost:15},
 candy:{name:'Giant candy',w:7,cost:15,img:'candy'},palm:{name:'Little palm',w:11,cost:18},lights:{name:'String lights',w:30,cost:20},balloons:{name:'Heart balloons',w:7,cost:20},
 tube:{name:'Swim tube',w:9,cost:5,img:'tube'},flamingo:{name:'Flamingo float',w:12,cost:25},unicorn:{name:'Unicorn float',w:13,cost:30,img:'unifloat'},
 // inside the cabana (room:'in'); wall:1 hangs on the wall
 bed:{name:'Bed',w:30,paint:true,cost:25,room:'in'},rugIn:{name:'Fluffy rug',w:28,paint:true,cost:10,room:'in'},lamp:{name:'Lamp',w:7,paint:true,cost:10,room:'in'},
 shelf:{name:'Bookshelf',w:13,cost:15,room:'in'},toybox:{name:'Toy box',w:13,paint:true,cost:12,room:'in'},beanbag:{name:'Beanbag',w:12,paint:true,cost:12,room:'in'},
 plant:{name:'Plant',w:7,cost:8,room:'in'},fish:{name:'Fish tank',w:12,cost:20,room:'in'},teddy:{name:'Teddy bear',w:7,cost:8,room:'in'},plush:{name:'Unicorn plushie',w:9,cost:15,room:'in'},
 vanity:{name:'Vanity mirror',w:13,paint:true,cost:25,room:'in'},dogbed:{name:'Bed for Bob',w:12,paint:true,cost:12,room:'in'},piano:{name:'Toy piano',w:14,paint:true,cost:20,room:'in'},
 starlamp:{name:'Star night light',w:6,cost:10,room:'in'},frame:{name:'Picture frame',w:11,paint:true,cost:5,room:'in',wall:1},poster:{name:'Rainbow poster',w:9,cost:6,room:'in',wall:1},
 clock:{name:'Clock',w:7,paint:true,cost:6,room:'in',wall:1},fairy:{name:'Fairy lights',w:34,cost:15,room:'in',wall:1},curtains:{name:'Curtains',w:30,paint:true,cost:10,room:'in',wall:1},
 shelfW:{name:'Wall shelf',w:14,paint:true,cost:8,room:'in',wall:1},cactus:{name:'Potted cactus',w:8,cost:0,room:'in'},
 // prize-machine decorations (earned by spinning, not bought)
 donutfloat:{name:'Pool Float',w:12,prize:1},duck:{name:'Rubber Duck',w:7,prize:1},popsicle:{name:'Popsicle Stand',w:8,prize:1},
 prizeumb:{name:'Prize Umbrella',w:16,prize:1},prizefl:{name:'Prize Flamingo',w:13,prize:1},chest:{name:'Treasure Chest',w:10,prize:1},
 prizelights:{name:'Party Lights',w:30,prize:1},palmtree:{name:'Palm Tree',w:16,prize:1},icestand:{name:'Ice Cream Stand',w:11,prize:1},
 disco:{name:'Disco Ball',w:8,prize:1,room:'in',wall:1},prizefairy:{name:'Prize Fairy Lights',w:34,prize:1,room:'in',wall:1}};
const ART={hut:'prop_hut',sign:'prop_sign',chair:'prop_chair',towel:'prop_towel',umb:'prop_umb',rug:'prop_rug',table:'prop_table',cooler:'prop_cooler',
  ball:'prop_beach_ball',starfish:'prop_starfish',bucket:'prop_bucket',flowers:'prop_flowers',castle:'prop_sandcastle',lantern:'prop_lantern',surf:'prop_surf',
  palm:'prop_palm',lights:'prop_lights',balloons:'prop_balloons',flamingo:'prop_flamingo_float',
  bed:'prop_bed',rugIn:'prop_rugIn',lamp:'prop_lamp',shelf:'prop_shelf',toybox:'prop_toybox',beanbag:'prop_beanbag',plant:'prop_plant',fish:'prop_fish',
  teddy:'prop_teddy_bear',plush:'prop_plush',vanity:'prop_vanity',dogbed:'prop_dogbed',piano:'prop_piano',starlamp:'prop_starlamp',frame:'prop_frame',
  poster:'prop_poster',clock:'prop_clock',fairy:'prop_fairy',curtains:'prop_curtains',shelfW:'prop_shelfW',cactus:'prop_cactus',
  donutfloat:'prop_donut_float',duck:'prop_rubber_duck',popsicle:'prop_popsicle',prizeumb:'prop_umbrella',prizefl:'prop_flamingo_float',
  chest:'prop_treasure_chest',prizelights:'prop_lights',palmtree:'prop_palm_tree',icestand:'prop_icecream',prizefairy:'prop_fairy'};
const SHOP=Object.keys(ITEMS).filter(k=>ITEMS[k].cost!==undefined);
const shopHere=()=>SHOP.filter(k=>(ITEMS[k].room||'beach')===room);
const FLOORS=['#e8b87a','#c98a4b','#f6d3ea','#bfe8ff','#fff1c4','#d9c2ff','#b8ecc9'];
const WALL_Y=60;
const PETS=[['gull','gull_h_front'],['crab','crab_h_front'],['shark','shark_h_front'],['gator','gator_h_front'],['unicorn','unifloat']];
let H=null,B=null,IN=null,room='beach',deco=false,sel=null,drag=null,uid=1,built=false,panel='',bigPhoto=null;

/* ---------- saved layout ---------- */
function fresh(){return {sign:'',items:[
  {id:'hut',x:24,y:66,s:1,p:{c:'#ff7fbf',pat:'stripes'}},{id:'sign',x:47,y:70,s:1},
  {id:'umb',x:63,y:74,s:1,p:{c:'#5bc0eb',pat:'solid'}},{id:'towel',x:60,y:88,s:1,p:{c:'#b388ff',pat:'stripes'}},{id:'towel',x:80,y:92,s:1,p:{c:'#ffd84a',pat:'dots'}},
  {id:'chair',x:73,y:80,s:1,p:{c:'#ff7fbf',pat:'stripes'}},{id:'chair',x:88,y:82,s:1,p:{c:'#4fd1c5',pat:'stripes'},f:1},
  {id:'ball',x:42,y:93,s:1},{id:'starfish',x:9,y:94,s:1}],owned:{ball:1,starfish:1}};}
function freshIn(){return {wall:{c:'#ffd6ec',pat:'hearts'},floor:'#e8b87a',items:[
  {id:'bed',x:36,y:90,s:1,p:{c:'#b388ff',pat:'stars'}},{id:'rugIn',x:55,y:97,s:1,p:{c:'#ff7fbf',pat:'solid'}},{id:'lamp',x:50,y:80,s:1,p:{c:'#ffd84a',pat:'solid'}},
  {id:'toybox',x:82,y:86,s:1,p:{c:'#5bc0eb',pat:'dots'}},{id:'teddy',x:70,y:94,s:1},{id:'frame',x:48,y:42,s:1,p:{c:'#ff7fbf',pat:'solid'}},{id:'plant',x:93,y:76,s:1},
  {id:'cactus',x:88,y:92,s:1}],owned:{cactus:1}};}
function loadRoom(raw,fr){let h=fr;if(raw&&typeof raw==='object'&&Array.isArray(raw.items)){h.owned={};if(raw.owned&&typeof raw.owned==='object')for(const k in raw.owned)if(ITEMS[k])h.owned[k]=Math.max(0,Math.min(20,Math.floor(+raw.owned[k]||0)));
    h.items=raw.items.filter(it=>it&&ITEMS[it.id]&&ITEMS[it.id].room==='in').slice(0,60).map(it=>({id:it.id,x:clamp(+it.x||50,0,100),y:clamp(+it.y||80,0,100),s:clamp(+it.s||1,.5,2),f:it.f?1:0,ph:typeof it.ph==='string'?it.ph.slice(0,20):undefined,
      p:ITEMS[it.id].paint?{c:COLORS.includes(it.p&&it.p.c)?it.p.c:'#ff7fbf',pat:PATS.some(q=>q[0]===(it.p&&it.p.pat))?it.p.pat:'solid'}:undefined}));
    if(raw.wall&&COLORS.includes(raw.wall.c))h.wall={c:raw.wall.c,pat:PATS.some(q=>q[0]===raw.wall.pat)?raw.wall.pat:'solid'};if(FLOORS.includes(raw.floor))h.floor=raw.floor;}
  if(!h.owned.cactus)h.owned.cactus=1;
  h.items.forEach(i=>i.u=uid++);return h;}
function load(){
  IN=loadRoom(MW.save.homeIn,freshIn());
  const raw=MW.save.home;let h=fresh();
  if(raw&&typeof raw==='object'&&Array.isArray(raw.items)){
    h.sign=typeof raw.sign==='string'?raw.sign.slice(0,18):'';h.owned={};
    if(raw.owned&&typeof raw.owned==='object')for(const k in raw.owned)if(ITEMS[k])h.owned[k]=Math.max(0,Math.min(20,Math.floor(+raw.owned[k]||0)));
    h.items=raw.items.filter(it=>it&&ITEMS[it.id]&&!ITEMS[it.id].room).slice(0,60).map(it=>({id:it.id,x:clamp(+it.x||50,0,100),y:clamp(+it.y||80,0,100),s:clamp(+it.s||1,.5,2),f:it.f?1:0,
      p:ITEMS[it.id].paint?{c:COLORS.includes(it.p&&it.p.c)?it.p.c:'#ff7fbf',pat:PATS.some(q=>q[0]===(it.p&&it.p.pat))?it.p.pat:'solid'}:undefined}));
    if(!h.items.some(i=>i.id==='hut'))h.items.unshift(fresh().items[0]);if(!h.items.some(i=>i.id==='sign'))h.items.push(fresh().items[1]);}
  h.items.forEach(i=>i.u=uid++);B=h;H=room==='in'?IN:B;}
const packItems=h=>h.items.map(({id,x,y,s,f,p,ph})=>({id,x:+x.toFixed(1),y:+y.toFixed(1),s:+s.toFixed(2),f,p,ph}));
function save(){MW.save.home={sign:B.sign,owned:B.owned,items:packItems(B)};MW.save.homeIn={wall:IN.wall,floor:IN.floor,owned:IN.owned,items:packItems(IN)};MW.persist();}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const placed=id=>H.items.filter(i=>i.id===id).length;
const spare=id=>(H.owned[id]||0)-H.items.filter(i=>i.id===id&&!i.base).length;

/* ---------- drawings (all made here in code) ---------- */
function patInner(p){const c=p.c,lite=c==='#ffffff'?'#ffd1e8':'#ffffff';
  if(p.pat==='solid')return null;
  let inner='';
  if(p.pat==='stripes')inner=`<rect width="16" height="16" fill="${c}"/><rect width="8" height="16" fill="${lite}" opacity=".9"/>`;
  else if(p.pat==='dots')inner=`<rect width="16" height="16" fill="${c}"/><circle cx="8" cy="8" r="3.2" fill="${lite}"/>`;
  else if(p.pat==='stars')inner=`<rect width="16" height="16" fill="${c}"/><path d="M8 2.5l1.6 3.4 3.7.4-2.8 2.5.8 3.7L8 10.6l-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z" fill="${c==='#ffd84a'?'#fff':'#ffe066'}"/>`;
  else if(p.pat==='hearts')inner=`<rect width="16" height="16" fill="${c}"/><path d="M8 12.5C4 9.6 3 8 3 6.4a2.5 2.5 0 0 1 5-.6 2.5 2.5 0 0 1 5 .6C13 8 12 9.6 8 12.5z" fill="${lite}"/>`;
  else{const rb=['#ff5f7a','#ffb347','#ffe066','#6bdc8b','#5bc0eb','#b388eb'];inner=rb.map((col,i)=>`<rect y="${i*6}" width="16" height="6" fill="${col}"/>`).join('');return [16,36,inner];}
  return [16,16,inner];}
function fillDef(key,p){const q=patInner(p);if(!q)return ['',p.c];return [`<pattern id="${key}" width="${q[0]}" height="${q[1]}" patternUnits="userSpaceOnUse">${q[2]}</pattern>`,`url(#${key})`];}
function wallCss(p){const q=patInner(p);if(!q)return p.c;const tile=`<svg xmlns='http://www.w3.org/2000/svg' width='${q[0]}' height='${q[1]}'>${q[2]}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(tile)}") 0 0/${q[0]*2.6}px ${q[1]*2.6}px ${p.c}`;}
function floorCss(c){return `repeating-linear-gradient(90deg,rgba(59,42,90,.16) 0 3px,transparent 3px 12.5%),linear-gradient(rgba(0,0,0,.1),rgba(255,255,255,.12)),${c}`;}
let photos=null;function album(){try{photos=JSON.parse(localStorage.getItem('mw2_photos')||'{}')||{};}catch(e){photos={};}return photos;}
function photoSrc(id){const a=photos||album();return a&&typeof a[id]==='string'&&a[id].indexOf('data:image/')===0?a[id]:null;}
const PHOTO_NAMES={tornado:'Tornado',superslide:'Super Slide',coaster:'Coaster',castle:'Castle',waterfall:'Waterfall',heartshop:'Heart Shop',cabana:'Cabana',balloon:'Balloon',gull:'Seagull',bob:'Bob',friend:'Friend',shark:'Shark',kite:'Kite',unifloat:'Unicorn',butterfly:'Butterfly',rainbow:'Rainbow',fireworks:'Fireworks'};
function art(it){
  const im=ITEMS[it.id]&&ITEMS[it.id].img;
  if(im)return `<img src="assets/${im}.webp" alt="">`;
  if(it.id==='sign'){const t=(H.sign||(MW.charName('ellie')+"'s Cabana")).replace(/[<&>"]/g,'');
    return `<span class="hsign"><img src="assets/art/prop_sign.webp" alt=""><b>${t}</b></span>`;}
  if(it.id==='frame'){const src=it.ph&&photoSrc(it.ph);
    return `<span class="hframe"><img src="assets/art/prop_frame.webp" alt="">${src?`<img class="ph" src="${src}" alt="">`:''}</span>`;}
  if(it.id==='disco')return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="34" r="22" fill="#d9e7ff" stroke="#3b2a5a" stroke-width="3"/><path d="M14 28h36M12 36h40M16 44h32M32 12v44M22 16l20 36M42 16L22 52" stroke="#8aa0c8" stroke-width="2"/><circle cx="24" cy="26" r="3" fill="#fff"/><circle cx="40" cy="38" r="2.4" fill="#ffe9a0"/><rect x="29" y="6" width="6" height="8" rx="2" fill="#3b2a5a"/></svg>`;
  const file=ART[it.id];
  return file?`<img src="assets/art/${file}.webp" alt="">`:'';
}

/* ---------- the screen ---------- */
function build(){if(built)return;built=true;
  const st=document.createElement('style');st.textContent=`
#home{padding:0;background:linear-gradient(#5ec8ff 0,#9fe3ff 38%,#f6e2b3 38%,#f3d6a0 100%)}
#homeStage{position:absolute;z-index:1;overflow:hidden;border-radius:18px;box-shadow:0 10px 40px rgba(20,10,60,.35);touch-action:none}
#homeStage .bg{position:absolute;inset:0;background:linear-gradient(#56c2ff,#a6e6ff 34%,#45c3e6 34%,#2fb0dc 47%,#bff0ff 47.5%,#f6e2b3 49%,#f0d39a 100%)}
#homeStage .sun{position:absolute;left:78%;top:5%;width:9%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#fff6b8,#ffd84a);box-shadow:0 0 40px #ffe680}
#homeStage .inbg{position:absolute;inset:0;display:none}#home.inside #homeStage .inbg{display:block}#home.inside #homeStage .bg,#home.inside #homeStage .sun,#home.inside #homeStage .wave{display:none}
#homeStage .inbg .room{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 42%;pointer-events:none}
#homeStage .inbg .door{position:absolute;left:0;top:6%;width:24%;height:64%;background:transparent;border:0;box-shadow:none;cursor:pointer}
#homeStage .inbg .door span{position:absolute;left:50%;top:2%;transform:translateX(-50%);white-space:nowrap;font:700 clamp(10px,1.6vmin,15px)/1 Fredoka,sans-serif;background:#fff3d6;border:2px solid ${INK};border-radius:8px;padding:.2em .45em;color:${INK};box-shadow:0 3px 0 ${INK}}
.hbig img{display:block;max-width:min(80vw,520px);max-height:46vh;width:100%;border-radius:12px;border:3px solid ${INK}}
.hcell .pic img.ph{width:56px;height:42px;object-fit:cover;border-radius:6px}
#homeStage .wave{position:absolute;left:0;right:0;top:44%;height:5%;background:radial-gradient(circle at 50% 0,transparent 55%,#fff 57%,#fff 66%,transparent 68%) 0 0/6% 100% repeat-x;opacity:.7;animation:hwave 6s linear infinite}
@keyframes hwave{to{background-position:60% 0}}
.hitem{position:absolute;transform-origin:50% 100%;user-select:none;-webkit-user-select:none;touch-action:none}
.hitem svg,.hitem img,.hitem .hsign,.hitem .hframe,.hitem .lookbox,.hitem .lookbox img{display:block;width:100%;height:auto;pointer-events:none;overflow:visible}
.hitem .lookbox{position:relative}.hitem .lookbox .acc{position:absolute;left:50%;top:-6%;transform:translateX(-50%);width:62%}
.hitem img,.hitem .hsign img,.hitem .hframe img{filter:drop-shadow(0 7px 6px rgba(40,18,30,.28))}
.hitem.hpet img{filter:drop-shadow(0 4px 4px rgba(0,0,0,.18))}
.hsign,.hframe{position:relative}
.hsign b{position:absolute;left:50%;top:-.15em;transform:translate(-50%,-100%);white-space:nowrap;text-align:center;font:700 clamp(9px,1.35vw,15px)/1.1 Fredoka,sans-serif;color:#d63d86;background:#fff3d6;border:2px solid #3b2a5a;border-radius:8px;padding:.15em .4em;box-shadow:0 2px 0 #3b2a5a;pointer-events:none}
.hframe img.ph{position:absolute;left:18%;top:16%;width:64%;height:62%;object-fit:cover;border-radius:3px;filter:none}
.hitem.hfairy{pointer-events:none}
.hitem.hfairy img{filter:drop-shadow(0 0 8px rgba(255,220,255,.85));animation:fairyBob 1.6s ease-in-out infinite}
@keyframes fairyBob{50%{transform:translateY(-10%)}}
#home.deco .hitem{cursor:grab}
#home.deco .hitem.sel{outline:3px dashed #ff4f9a;outline-offset:4px;border-radius:8px;z-index:9500!important}
#home.deco .hitem.hpet,#home.deco .hitem[data-u=me],#home.deco .hitem[data-u=bob],#home.deco .hitem[data-u=fairy]{pointer-events:none;opacity:.7}
.hbar{position:absolute;left:10px;right:10px;display:flex;gap:8px;align-items:center;justify-content:space-between;z-index:5;pointer-events:none}
.hbar>*{pointer-events:auto}.hbar.top{top:10px}.hbar.bot{bottom:10px;justify-content:center;flex-wrap:wrap}
.hbar .btn{font-size:1.15em;min-height:52px;padding:.4em 1.1em}
#hpanel{position:absolute;left:50%;top:66px;transform:translateX(-50%);z-index:6;background:#fffaf5;border:3px solid ${INK};border-radius:20px;box-shadow:0 6px 0 ${INK};padding:.6em .8em;max-width:min(94vw,760px);width:max-content;max-height:52vh;overflow:auto;touch-action:pan-y}
#hpanel .xbtn{position:sticky;top:0;float:right;margin:-.15em -.25em .2em .5em;width:42px;height:42px;z-index:3}
#hMap.go{background:#ffd84a;animation:hgo 1.6s ease-in-out 3}#hMap.go svg{flex:none}@keyframes hgo{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.hitem.pop{animation:hpop .6s ease-out}@keyframes hpop{0%{scale:.2}60%{scale:1.25}100%{scale:1}}
.hhead{position:sticky;top:-.6em;z-index:2;background:#fffaf5;padding:.3em 0 .4em;margin:-.3em 0 .1em}
#hpanel h3{font:700 1.1em/1.1 Fredoka,sans-serif;margin:.1em 0 .45em;color:${INK};text-align:center}
.hrow{display:flex;gap:.4em;flex-wrap:wrap;justify-content:center;margin:.2em 0}
.sw{width:44px;height:44px;border-radius:50%;border:3px solid ${INK};padding:0;cursor:pointer}
.sw[aria-pressed=true]{box-shadow:0 0 0 3px #fff,0 0 0 6px #ff4f9a}
.hb{font:700 .95em/1 Fredoka,sans-serif;min-height:44px;padding:.35em .8em;border-radius:14px;border:3px solid ${INK};background:#fff;color:${INK};cursor:pointer;box-shadow:0 3px 0 ${INK}}
.hb[aria-pressed=true]{background:#ffe3f4}.hb.pk{background:#ff4f9a;color:#fff}.hb[disabled]{opacity:.45}
.hgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:.45em;min-width:min(86vw,640px)}
.hcell{display:flex;flex-direction:column;align-items:center;gap:.2em;background:#fff;border:3px solid ${INK};border-radius:14px;padding:.35em .2em;font:700 .8em/1.1 Fredoka,sans-serif;color:${INK};cursor:pointer;box-shadow:0 3px 0 ${INK};min-height:96px}
.hcell .pic{width:64px;height:58px;display:flex;align-items:flex-end;justify-content:center}.hcell .pic>*{max-width:64px;max-height:58px;width:auto;height:auto;object-fit:contain}.hcell .pic img,.hcell .pic .hsign img,.hcell .pic .hframe img{filter:drop-shadow(0 3px 3px rgba(40,18,30,.22));max-width:64px;max-height:58px;object-fit:contain}.hcell .pic .hsign,.hcell .pic .hframe{width:56px}.hcell .pic svg{width:56px;height:46px}
.hcell.fit .pic,.hcell.fit .pic img{width:auto;height:78px;max-width:78px;max-height:78px;object-fit:contain}.hcell[aria-pressed=true]{background:#ffe3f4;box-shadow:0 0 0 3px #fff,0 0 0 6px #ff4f9a}
.hcell small{font:800 .9em/1 Nunito,sans-serif;color:#b9772b}.hcell[disabled]{opacity:.45}
#hpanel.low{top:auto;bottom:76px}
@media (max-width:520px){#hpanel{max-height:64vh;padding:.45em .5em}.hgrid{grid-template-columns:repeat(3,minmax(0,1fr));min-width:0;width:min(88vw,360px)}.hcell{min-height:80px;font-size:.72em}.hcell .pic,.hcell .pic svg{width:48px;height:44px}.hcell .pic>*{max-width:48px;max-height:44px}}
.hstrip{display:flex;gap:.4em;overflow-x:auto;max-width:min(90vw,720px);padding:2px 2px 6px;touch-action:pan-x}.hstrip .hcell{flex:none;width:92px;min-height:84px}
#hsignIn{font:800 16px Nunito,sans-serif;padding:.4em .7em;border-radius:12px;border:3px solid ${INK};width:11em;text-align:center;-webkit-user-select:text;user-select:text}
@media (max-height:520px){.hbar .btn{min-height:44px;font-size:1em;padding:.3em .8em}#hpanel{top:58px;max-height:62vh;padding:.35em .5em}#hpanel.low{bottom:58px}#hpanel h3{font-size:.95em;margin:0 0 .3em}.sw{width:38px;height:38px}.hb{min-height:40px}.hstrip .hcell{width:80px;min-height:72px}}`;
  document.head.appendChild(st);
  const el=document.createElement('div');el.className='scr';el.id='home';
  el.innerHTML=`<div id="homeStage"><div class="bg"></div><div class="sun"></div><div class="wave"></div><div class="inbg"><img class="room" src="assets/art/cabana_backdrop.webp" alt=""><div class="door" id="hDoor"><span>To the beach</span></div></div><div id="hItems"></div></div>
  <div class="hbar top"><button class="chip go" id="hMap" type="button"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z M9 4v13.5 M15 6.5V20" fill="#bfe8ff" stroke="#3b2a5a" stroke-width="2.2" stroke-linejoin="round"/></svg>Go to the park</button><div class="chip"><img src="assets/coin.webp" alt="Coins"><b id="hCoins">0</b></div></div>
  <div class="hbar bot" id="hBar"><button class="btn pk" id="hDeco" type="button">Decorate</button><button class="btn" id="hShop" type="button">Shop</button><button class="btn bl" id="hWardrobe" type="button">Wardrobe</button><button class="btn bl" id="hPets" type="button">Pets</button><button class="btn" id="hPrizes" type="button">My Prizes</button><button class="btn bl" id="hPhotos" type="button" hidden>Photos</button><button class="btn alt" id="hRoom" type="button">Go inside</button></div>
  <div id="hpanel" class="canscroll" hidden></div>`;
  document.body.appendChild(el);
  $('hMap').addEventListener('click',()=>{close();if(MW.goPark)MW.goPark();else MW.showMap();});
  $('hDeco').addEventListener('click',()=>{deco=!deco;sel=null;panel='';render();MW.sfx.toss();});
  $('hShop').addEventListener('click',()=>{panel=panel==='shop'?'':'shop';sel=null;render();});
  $('hWardrobe').addEventListener('click',()=>{panel=panel==='wardrobe'?'':'wardrobe';sel=null;deco=false;render();MW.sfx.toss();});
  $('hPets').addEventListener('click',()=>{close();MW.showPets();});
  $('hPrizes').addEventListener('click',()=>{close();if(window.Prize)Prize.showMine('home');});
  $('hPhotos').addEventListener('click',()=>{album();panel=panel==='photos'?'':'photos';sel=null;render();});
  $('hRoom').addEventListener('click',()=>goRoom(room==='in'?'beach':'in'));
  // dragging things around while decorating; tapping pets for a hello
  const stage=$('homeStage');
  stage.addEventListener('pointerdown',e=>{const t=e.target.closest('.hitem');
    const tIt=t&&H.items.find(i=>String(i.u)===t.dataset.u);
    if(!deco){if(t&&t.classList.contains('hpet')){t.animate([{transform:t.style.transform},{transform:t.style.transform+' translateY(-18%)'},{transform:t.style.transform}],{duration:420});MW.sfx.cheer();}
      else if(t&&t.dataset.u==='me'){MW.sfx.hop();}
      else if(tIt&&tIt.id==='hut'){goRoom('in');}
      else if(tIt&&tIt.id==='frame'){album();bigPhoto=tIt.ph&&photoSrc(tIt.ph)?tIt.ph:'';panel='big';render();}
      else if(room==='in'&&!t){const d=$('hDoor').getBoundingClientRect();if(e.clientX>=d.left&&e.clientX<=d.right&&e.clientY>=d.top&&e.clientY<=d.bottom)goRoom('beach');}
      return;}
    if(!t&&room==='in'){sel=null;panel='';render();return;}
    if(!t||t.dataset.u==='me'||t.dataset.u==='bob'){sel=null;panel='';render();return;}
    e.preventDefault();const it=H.items.find(i=>String(i.u)===t.dataset.u);if(!it)return;
    sel=it.u;const r=stage.getBoundingClientRect();drag={id:e.pointerId,it,dx:(e.clientX-r.left)/r.width*100-it.x,dy:(e.clientY-r.top)/r.height*100-it.y,moved:false,x0:e.clientX,y0:e.clientY};
    try{stage.setPointerCapture(e.pointerId);}catch(_){}
    panel='item';render();});
  stage.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const r=stage.getBoundingClientRect();
    if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>6)drag.moved=true;if(!drag.moved)return;
    const it=drag.it,yr=yRange(it.id);it.x=clamp((e.clientX-r.left)/r.width*100-drag.dx,2,98);it.y=clamp((e.clientY-r.top)/r.height*100-drag.dy,yr[0],yr[1]);
    const n=document.querySelector('.hitem[data-u="'+it.u+'"]');if(n)place(n,it);});
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;if(drag.moved){save();render();}drag=null;};
  stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
  $('hpanel').addEventListener('click',onPanel);
  if(MW.swipeClose)MW.swipeClose($('hpanel'),()=>{panel='';sel=null;render();});
  $('hpanel').addEventListener('input',e=>{if(e.target.id==='hsignIn'){H.sign=e.target.value.slice(0,18);save();const s=H.items.find(i=>i.id==='sign');const n=s&&document.querySelector('.hitem[data-u="'+s.u+'"]');if(n)n.innerHTML=art(s);}});
  addEventListener('resize',()=>{if(MW.state==='home')layout();});
}
function close(){deco=false;sel=null;panel='';}
function yRange(id){const I=ITEMS[id];if(room==='in')return I.wall?[12,WALL_Y-1]:[WALL_Y+5,100];return id==='lights'||id==='prizelights'||id==='balloons'||id==='lantern'?[14,100]:[46,100];}
function goRoom(r){if(r===room)return;room=r;H=r==='in'?IN:B;close();album();MW.sfx.hop();render();
  const sv=MW.save;sv.seen=sv.seen||{};if(r==='in'&&!sv.seen.cabanaIn){sv.seen.cabanaIn=1;MW.persist();setTimeout(()=>MW.toast('Your room! Tap Decorate to move things, or Shop to buy more.'),400);}}
function layout(){const st=$('homeStage'),top=70,bot=74,aw=innerWidth-16,ah=innerHeight-top-bot,a=16/10;let w=Math.min(aw,ah*a),h=w/a;
  if(h<220&&innerHeight<500){h=innerHeight-20;w=Math.min(aw,h*a);h=w/a;}
  st.style.width=w+'px';st.style.height=h+'px';st.style.left=(innerWidth-w)/2+'px';st.style.top=Math.max(8,top+(ah-h)/2)+'px';}
function place(n,it){if(it.isNew){n.classList.add('pop');delete it.isNew;}const w=ITEMS[it.id].w*it.s;n.style.width=w+'%';n.style.left=it.x+'%';n.style.top=it.y+'%';
  n.style.transform='translate(-50%,-100%)'+(it.f?' scaleX(-1)':'');n.style.zIndex=it.id==='rug'||it.id==='towel'||it.id==='rugIn'?Math.round(it.y*2):it.id==='dogbed'?Math.round(it.y*10)-40:Math.round(it.y*10)+(it.id==='lights'||it.id==='prizelights'?2000:0);}
function render(){
  $('home').classList.toggle('deco',deco);$('home').classList.toggle('inside',room==='in');$('hDeco').textContent=deco?'Done':'Decorate';$('hCoins').textContent=MW.save.wallet;
  $('hRoom').textContent=room==='in'?'Go outside':'Go inside';$('hPets').hidden=room==='in';$('hPhotos').hidden=room!=='in';
  const box=$('hItems');let h='';
  for(const it of H.items)h+=`<div class="hitem${sel===it.u?' sel':''}" data-u="${it.u}">${art(it)}</div>`;
  // her character and Bob in front of the cabana, then the pets she has made friends with
  const mePic=MW.portraitFor?MW.portraitFor(MW.save.char):((MW.save.char==='ellie'&&MW.charPortrait)?MW.charPortrait():MW.charArt('wave'));
  if(room==='in'){const db=H.items.find(i=>i.id==='dogbed');
    h+=`<div class="hitem" data-u="me" style="width:11%;left:64%;top:97%;transform:translate(-50%,-100%);z-index:970"><span class="lookbox"><img class="lookpic" src="assets/${mePic}.webp" alt=""></span></div>`;
    h+=db?`<div class="hitem" data-u="bob" style="width:${(ITEMS.dogbed.w*db.s*.62).toFixed(1)}%;left:${db.x}%;top:${(db.y-2.5).toFixed(1)}%;transform:translate(-50%,-100%);z-index:${Math.round(db.y*10)-20}"><img src="assets/pup_front.webp" alt=""></div>`
      :`<div class="hitem" data-u="bob" style="width:7%;left:74%;top:52%;transform:translate(-50%,-100%);z-index:9000"><img src="assets/pup_fly.webp" alt=""></div>`;
    box.innerHTML=h;for(const it of H.items){const n=box.querySelector('.hitem[data-u="'+it.u+'"]');if(n)place(n,it);}renderPanel();addX();if(window.Prize)Prize.applyLooks();return;}
  h+=`<div class="hitem" data-u="me" style="width:11%;left:35%;top:88%;transform:translate(-50%,-100%);z-index:860"><span class="lookbox"><img class="lookpic" src="assets/${mePic}.webp" alt=""></span></div>`;
  h+=`<div class="hitem" data-u="bob" style="width:7%;left:27%;top:63%;transform:translate(-50%,-100%);z-index:9000"><img src="assets/pup_fly.webp" alt=""></div>`;
  h+=`<div class="hitem hfairy" data-u="fairy" style="width:8%;left:46%;top:58%;transform:translate(-50%,-100%);z-index:9100"><img src="assets/chars/fairy/jump.webp" alt="Fairy"></div>`;
  const pals=(MW.parkPals?MW.parkPals():Object.keys(MW.chars||{})).filter(id=>id!==MW.save.char);
  pals.forEach((id,k)=>{const x=[14,50,66,80,93][k]||50,y=[94,92,90,94,72][k]||90,w=id==='maya'?9:10;
    h+=`<div class="hitem" data-u="pal-${id}" style="width:${w}%;left:${x}%;top:${y}%;transform:translate(-50%,-100%);z-index:${Math.round(y*10)}"><img src="assets/${MW.charArt('wave',id)}.webp" alt="${MW.charName(id)}"></div>`;});
  const pets=MW.petsHave();PETS.forEach(([id,im],k)=>{if(!pets.includes(id))return;const x=[12,30,52,70,92][k],y=[97,99,98,97,72][k],w=id==='unicorn'?11:id==='gull'?6:7;
    h+=`<div class="hitem hpet" data-u="pet-${id}" style="width:${w}%;left:${x}%;top:${y}%;transform:translate(-50%,-100%);z-index:${Math.round(y*10)}"><img src="assets/${im}.webp" alt=""></div>`;});
  box.innerHTML=h;
  for(const it of H.items){const n=box.querySelector('.hitem[data-u="'+it.u+'"]');if(n)place(n,it);}
  renderPanel();addX();if(window.Prize)Prize.applyLooks();
}
const XB='<button class="xbtn" type="button" data-x="closeAll" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="#3b2a5a" stroke-width="3.4" stroke-linecap="round"/></svg></button>';
function renderPanel(){const p=$('hpanel'),it=H.items.find(i=>i.u===sel);p.classList.toggle('low',!!(it&&it.y<58));
  const ph=()=>Object.keys(PHOTO_NAMES).filter(k=>photoSrc(k));
  if(panel==='wall'||panel==='floor'){p.hidden=false;let h='<h3>'+(panel==='wall'?'Wallpaper':'Floor')+'</h3>';
    if(panel==='wall')h+='<div class="hrow">'+COLORS.map(c=>`<button class="sw" type="button" data-wc="${c}" style="background:${c}" aria-label="color" aria-pressed="${IN.wall.c===c}"></button>`).join('')+'</div><div class="hrow">'+PATS.map(([k,n])=>`<button class="hb" type="button" data-wp="${k}" aria-pressed="${IN.wall.pat===k}">${n}</button>`).join('')+'</div>';
    else h+='<div class="hrow">'+FLOORS.map(c=>`<button class="sw" type="button" data-fl="${c}" style="background:${c}" aria-label="floor color" aria-pressed="${IN.floor===c}"></button>`).join('')+'</div>';
    p.innerHTML=h+'<div class="hrow"><button class="hb pk" type="button" data-x="closeAll">OK</button></div>';return;}
  if(panel==='photos'){p.hidden=false;const ks=ph();p.innerHTML='<div class="hhead"><h3 style="margin:0">My photo album · '+ks.length+' of '+Object.keys(PHOTO_NAMES).length+'</h3></div>'+(ks.length?'<div class="hgrid">'+ks.map(k=>`<button class="hcell" type="button" data-big="${k}"><span class="pic"><img class="ph" src="${photoSrc(k)}" alt=""></span>${PHOTO_NAMES[k]}</button>`).join('')+'</div>'
      :'<p class="small" style="text-align:center;margin:.3em">Ride the Ferris Wheel and take pictures. They show up here!</p>');return;}
  if(panel==='big'){p.hidden=false;const src=bigPhoto&&photoSrc(bigPhoto);p.innerHTML=src?'<h3>'+PHOTO_NAMES[bigPhoto]+'</h3><div class="hbig"><img src="'+src+'" alt=""></div>':'<h3>An empty frame</h3><p class="small" style="text-align:center;margin:.3em">Take pictures on the Ferris Wheel, then tap Decorate and tap this frame to pick one.</p>';return;}
  if(panel==='shop'){p.hidden=false;
    p.innerHTML='<div class="hhead"><h3 style="margin:0">'+(room==='in'?'Room Shop':'Cabana Shop')+' · you have '+MW.save.wallet+' coins</h3></div><div class="hgrid">'+shopHere().map(id=>{const c=ITEMS[id].cost,fake={id,u:'s'+id,p:{c:'#ff7fbf',pat:'stripes'}};
      return `<button class="hcell${MW.save.wallet<c?' cant':''}" type="button" data-buy="${id}"><span class="pic">${art(fake)}</span>${ITEMS[id].name}<small>${c?c+' coins':'Free'}</small></button>`;}).join('')+'</div>';return;}
  if(panel==='wardrobe'){p.hidden=false;const list=MW.outfitsFor?MW.outfitsFor(MW.save.char):null,cur=MW.outfitIndex?MW.outfitIndex(MW.save.char):0;
    p.innerHTML='<div class="hhead"><h3 style="margin:0">'+MW.charName(MW.save.char)+"'s wardrobe</h3></div>"+(list?'<div class="hgrid">'+list.map(([n,f],i)=>`<button class="hcell fit" type="button" data-fit="${i}" aria-pressed="${cur===i}"><span class="pic"><img src="assets/${f}.webp" alt=""></span>${n}<small>Ready to wear</small></button>`).join('')+'</div>'
      :'<p class="small" style="text-align:center;margin:.3em">This friend is wearing their swim outfit. Pick Ellie or Sam to try more costumes!</p>');return;}
  if(deco&&it){p.hidden=false;const I=ITEMS[it.id];
    let h='<h3>'+I.name+'</h3>';
    if(it.id==='frame'){const ks=ph();h+=ks.length?'<div class="hstrip canscroll">'+ks.map(k=>`<button class="hcell" type="button" data-ph="${k}" aria-pressed="${it.ph===k}"><span class="pic"><img class="ph" src="${photoSrc(k)}" alt=""></span>${PHOTO_NAMES[k]}</button>`).join('')+'</div>':'<p class="small" style="text-align:center;margin:.2em">Take pictures on the Ferris Wheel to put one in this frame.</p>';}
    if(it.id==='sign')h+=`<div class="hrow"><input id="hsignIn" maxlength="18" value="${(H.sign||MW.charName('ellie')+"'s Cabana").replace(/"/g,'&quot;')}" aria-label="Sign words"></div>`;
    h+='<div class="hrow"><button class="hb" type="button" data-x="big">Bigger</button><button class="hb" type="button" data-x="small">Smaller</button><button class="hb" type="button" data-x="flip">Flip</button>'+(I.fixed?'':'<button class="hb" type="button" data-x="away">Put away</button>')+'<button class="hb pk" type="button" data-x="ok">OK</button></div>';
    p.innerHTML=h;return;}
  if(deco){const mine=Object.keys(H.owned).filter(id=>spare(id)>0);p.hidden=false;
    p.innerHTML='<h3>'+(room==='in'?'Tap anything to move it':'Tap anything to move it')+'</h3>'+(mine.length?'<div class="hstrip canscroll">'+mine.map(id=>{const fake={id,u:'m'+id,p:{c:'#ff7fbf',pat:'stripes'}};return `<button class="hcell" type="button" data-put="${id}"><span class="pic">${art(fake)}</span>${ITEMS[id].name}<small>${spare(id)} to place</small></button>`;}).join('')+'</div>':'<p class="small" style="text-align:center;margin:.2em">Buy decorations in the Shop with your coins.</p>');return;}
  p.hidden=true;p.innerHTML='';}
function addX(){const p=$('hpanel');if(!p.hidden&&!p.querySelector('.xbtn'))p.insertAdjacentHTML('afterbegin',XB);}
function onPanel(e){const b=e.target.closest('button');if(!b||b.disabled)return;const it=H.items.find(i=>i.u===sel);
  if(b.dataset.buy){const id=b.dataset.buy,c=ITEMS[id].cost;if(MW.save.wallet<c){MW.toast('You need '+(c-MW.save.wallet)+' more coins for the '+ITEMS[id].name.toLowerCase()+'. Play a ride to get more!');MW.sfx.bump();return;}MW.save.wallet-=c;H.owned[id]=(H.owned[id]||0)+1;addItem(id);MW.sfx.candy();MW.toast(ITEMS[id].name+' added! Tap Decorate to move it.');save();render();return;}
  if(b.dataset.fit!==undefined){if(MW.setOutfit)MW.setOutfit(+b.dataset.fit);MW.persist();MW.sfx.candy();render();return;}
  if(b.dataset.put){addItem(b.dataset.put);MW.sfx.toss();save();render();return;}
  if(b.dataset.wc){IN.wall.c=b.dataset.wc;MW.sfx.coin();save();render();return;}
  if(b.dataset.wp){IN.wall.pat=b.dataset.wp;MW.sfx.coin();save();render();return;}
  if(b.dataset.fl){IN.floor=b.dataset.fl;MW.sfx.coin();save();render();return;}
  if(b.dataset.big){bigPhoto=b.dataset.big;panel='big';render();return;}
  if(b.dataset.ph&&it){it.ph=b.dataset.ph;MW.sfx.candy();save();render();return;}
  if(b.dataset.c&&it){it.p.c=b.dataset.c;MW.sfx.coin();save();render();return;}
  if(b.dataset.pat&&it){it.p.pat=b.dataset.pat;MW.sfx.coin();save();render();return;}
  const x=b.dataset.x;
  if(x==='close'){panel='';render();return;}
  if(x==='closeAll'){panel='';sel=null;render();return;}
  if(x==='wall'||x==='floor'){panel=x;sel=null;render();return;}
  if(!it){if(x==='ok'){sel=null;render();}return;}
  if(x==='big')it.s=clamp(it.s+.15,.5,2);else if(x==='small')it.s=clamp(it.s-.15,.5,2);else if(x==='flip')it.f=it.f?0:1;
  else if(x==='away'){H.items=H.items.filter(i=>i!==it);sel=null;}else if(x==='ok'){sel=null;}
  save();render();}
// put new things in the emptiest open spot (measured from what's really on screen) so they never hide behind something
function freeSpot(id){if(id==='lights'||id==='prizelights')return [52+Math.random()*30,30];if(room==='in'&&id==='curtains'&&!H.items.some(i=>i.id==='curtains'))return [70,47];if(room==='in'&&(id==='fairy'||id==='prizefairy')&&!H.items.some(i=>i.id===id))return [36,20];if(room==='in'&&id==='disco'&&!H.items.some(i=>i.id==='disco'))return [62,22];
  const st=$('homeStage');if(!st)return [52+Math.random()*34,74+Math.random()*10];const R=st.getBoundingClientRect();if(!R.width)return [60,80];
  const flat=new Set(['rug','towel','rugIn']),boxes=[];
  for(const n of st.querySelectorAll('.hitem')){const o=H.items.find(i=>String(i.u)===n.dataset.u);if(o&&flat.has(o.id))continue;const r=n.getBoundingClientRect();
    boxes.push([(r.left-R.left)/R.width*100,(r.top-R.top)/R.height*100,(r.right-R.left)/R.width*100,(r.bottom-R.top)/R.height*100]);}
  // keep clear of the buttons that float over the beach (they matter most on short phone screens)
  for(const b of document.querySelectorAll('#home .hbar button')){if(b.offsetParent===null)continue;const r=b.getBoundingClientRect();const q=[(r.left-R.left)/R.width*100-2,(r.top-R.top)/R.height*100-3,(r.right-R.left)/R.width*100+2,(r.bottom-R.top)/R.height*100+3];q.w=8;boxes.push(q);}
  const w=ITEMS[id].w,h=w*R.width/R.height*.9,ground=flat.has(id),yr=room==='in'?(ITEMS[id].wall?[Math.max(14,h+6),WALL_Y-4]:[Math.max(WALL_Y+8,h+30),96]):[Math.max(58,h+42),95];let best=[66,82],bs=1e9;
  if(room==='in')for(const q of [[0,6,24,70],[72,8,98,48]])boxes.push(Object.assign(q,{w:ITEMS[id].wall?3:0}));
  for(let x=Math.max(4,w/2+1);x<=99-w/2;x+=2.5)for(let y=yr[0];y<=yr[1];y+=2.5){const b=[x-w/2,y-h,x+w/2,y];let ov=0;
      if(!ground)for(const q of boxes){const ix=Math.min(b[2],q[2])-Math.max(b[0],q[0]),iy=Math.min(b[3],q[3])-Math.max(b[1],q[1]);if(ix>0&&iy>0)ov+=ix*iy*(q.w||1);}
      const sc=ov+Math.abs(x-62)*.02+Math.random()*.3;if(sc<bs){bs=sc;best=[x,y];}}
  return best;}
function addItem(id){const I=ITEMS[id],sp=freeSpot(id),it={id,x:sp[0],y:sp[1],s:1,f:0,u:uid++,isNew:1};if(id==='frame'){const used=H.items.filter(i=>i.id==='frame').map(i=>i.ph),ks=Object.keys(PHOTO_NAMES).filter(k=>photoSrc(k));it.ph=ks.find(k=>!used.includes(k))||ks[0];}
  if(I.paint)it.p={c:COLORS[Math.random()*8|0],pat:'stripes'};H.items.push(it);if(deco)sel=it.u;}
function grant(id){if(!ITEMS[id])return false;if(!built)build();if(!H)load();
  const wantIn=ITEMS[id].room==='in',target=wantIn?IN:B;target.owned[id]=(target.owned[id]||0)+1;
  const prevH=H,prevRoom=room;H=target;room=wantIn?'in':'beach';addItem(id);H=prevH;room=prevRoom;save();
  if(MW.state==='home')render();return true;}
function show(){build();if(!H)load();album();close();MW.setState('home');MW.stopMusic();document.body.classList.remove('riding');MW.show('home');layout();render();
  const sv=MW.save;sv.seen=sv.seen||{};if(!sv.seen.cabana){sv.seen.cabana=1;MW.persist();setTimeout(()=>MW.toast('Welcome to your cabana! Tap Go to the park to ride.'),600);}}
function back(){if(panel||sel){panel='';sel=null;render();return true;}if(deco){deco=false;render();return true;}if(room==='in'){goRoom('beach');return true;}return false;}
window.Home={show,back,goRoom,grant,_state:()=>({room,items:H&&H.items.length,deco,sel,panel,owned:H&&H.owned,wall:IN&&IN.wall,floor:IN&&IN.floor,frames:IN&&IN.items.filter(i=>i.id==='frame').map(i=>i.ph||null),beach:B&&B.items.map(i=>i.id),inside:IN&&IN.items.map(i=>i.id)})};
})();
