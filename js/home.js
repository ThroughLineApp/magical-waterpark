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
 hut:{name:'Cabana',w:34,paint:true,fixed:true},sign:{name:'Sign',w:13,fixed:true},
 chair:{name:'Beach chair',w:15,paint:true,cost:15},towel:{name:'Beach towel',w:17,paint:true,cost:6},umb:{name:'Umbrella',w:17,paint:true,cost:15},
 rug:{name:'Beach rug',w:20,paint:true,cost:12},table:{name:'Little table',w:9,paint:true,cost:12},cooler:{name:'Snack cooler',w:8,paint:true,cost:10},
 ball:{name:'Beach ball',w:6,cost:0},starfish:{name:'Starfish',w:5,cost:0},shell:{name:'Shell',w:5,cost:5,img:'shell'},bucket:{name:'Bucket and spade',w:6,cost:6},
 flowers:{name:'Flower pot',w:6,cost:8},castle:{name:'Sandcastle',w:12,cost:10},lantern:{name:'Lantern',w:4,cost:12},surf:{name:'Surfboard',w:5,cost:15},
 candy:{name:'Giant candy',w:7,cost:15,img:'candy'},palm:{name:'Little palm',w:11,cost:18},lights:{name:'String lights',w:30,cost:20},balloons:{name:'Heart balloons',w:7,cost:20},
 tube:{name:'Swim tube',w:9,cost:5,img:'tube'},flamingo:{name:'Flamingo float',w:12,cost:25},unicorn:{name:'Unicorn float',w:13,cost:30,img:'unifloat'}};
const SHOP=Object.keys(ITEMS).filter(k=>ITEMS[k].cost!==undefined);
const PETS=[['gull','gull_h_front'],['crab','crab_h_front'],['shark','shark_h_front'],['gator','gator_h_front'],['unicorn','unifloat']];
let H=null,deco=false,sel=null,drag=null,uid=1,built=false,panel='';

/* ---------- saved layout ---------- */
function fresh(){return {sign:'',items:[
  {id:'hut',x:24,y:66,s:1,p:{c:'#ff7fbf',pat:'stripes'}},{id:'sign',x:47,y:70,s:1},
  {id:'umb',x:63,y:74,s:1,p:{c:'#5bc0eb',pat:'solid'}},{id:'towel',x:60,y:88,s:1,p:{c:'#b388ff',pat:'stripes'}},{id:'towel',x:80,y:92,s:1,p:{c:'#ffd84a',pat:'dots'}},
  {id:'chair',x:73,y:80,s:1,p:{c:'#ff7fbf',pat:'stripes'}},{id:'chair',x:88,y:82,s:1,p:{c:'#4fd1c5',pat:'stripes'},f:1},
  {id:'ball',x:42,y:93,s:1},{id:'starfish',x:9,y:94,s:1}],owned:{ball:1,starfish:1}};}
function load(){
  const raw=MW.save.home;let h=fresh();
  if(raw&&typeof raw==='object'&&Array.isArray(raw.items)){
    h.sign=typeof raw.sign==='string'?raw.sign.slice(0,18):'';h.owned={};
    if(raw.owned&&typeof raw.owned==='object')for(const k in raw.owned)if(ITEMS[k])h.owned[k]=Math.max(0,Math.min(20,Math.floor(+raw.owned[k]||0)));
    h.items=raw.items.filter(it=>it&&ITEMS[it.id]).slice(0,60).map(it=>({id:it.id,x:clamp(+it.x||50,0,100),y:clamp(+it.y||80,0,100),s:clamp(+it.s||1,.5,2),f:it.f?1:0,
      p:ITEMS[it.id].paint?{c:COLORS.includes(it.p&&it.p.c)?it.p.c:'#ff7fbf',pat:PATS.some(q=>q[0]===(it.p&&it.p.pat))?it.p.pat:'solid'}:undefined}));
    if(!h.items.some(i=>i.id==='hut'))h.items.unshift(fresh().items[0]);if(!h.items.some(i=>i.id==='sign'))h.items.push(fresh().items[1]);}
  h.items.forEach(i=>i.u=uid++);H=h;}
function save(){MW.save.home={sign:H.sign,owned:H.owned,items:H.items.map(({id,x,y,s,f,p})=>({id,x:+x.toFixed(1),y:+y.toFixed(1),s:+s.toFixed(2),f,p}))};MW.persist();}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const placed=id=>H.items.filter(i=>i.id===id).length;
const spare=id=>(H.owned[id]||0)-H.items.filter(i=>i.id===id&&!i.base).length;

/* ---------- drawings (all made here in code) ---------- */
function fillDef(key,p){const c=p.c,lite=c==='#ffffff'?'#ffd1e8':'#ffffff';
  if(p.pat==='solid')return ['',c];
  let inner='';
  if(p.pat==='stripes')inner=`<rect width="16" height="16" fill="${c}"/><rect width="8" height="16" fill="${lite}" opacity=".9"/>`;
  else if(p.pat==='dots')inner=`<rect width="16" height="16" fill="${c}"/><circle cx="8" cy="8" r="3.2" fill="${lite}"/>`;
  else if(p.pat==='stars')inner=`<rect width="16" height="16" fill="${c}"/><path d="M8 2.5l1.6 3.4 3.7.4-2.8 2.5.8 3.7L8 10.6l-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z" fill="${c==='#ffd84a'?'#fff':'#ffe066'}"/>`;
  else if(p.pat==='hearts')inner=`<rect width="16" height="16" fill="${c}"/><path d="M8 12.5C4 9.6 3 8 3 6.4a2.5 2.5 0 0 1 5-.6 2.5 2.5 0 0 1 5 .6C13 8 12 9.6 8 12.5z" fill="${lite}"/>`;
  else{const rb=['#ff5f7a','#ffb347','#ffe066','#6bdc8b','#5bc0eb','#b388eb'];inner=rb.map((col,i)=>`<rect y="${i*6}" width="16" height="6" fill="${col}"/>`).join('');return [`<pattern id="${key}" width="16" height="36" patternUnits="userSpaceOnUse">${inner}</pattern>`,`url(#${key})`];}
  return [`<pattern id="${key}" width="16" height="16" patternUnits="userSpaceOnUse">${inner}</pattern>`,`url(#${key})`];}
function svg(vb,body,defs){return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${defs?'<defs>'+defs+'</defs>':''}${body}</svg>`;}
function art(it){
  const k='p'+it.u,p=it.p||{c:'#ff7fbf',pat:'solid'},[d,f]=fillDef(k,p),o=`stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  switch(it.id){
  case 'hut':return svg('0 0 260 250',`<rect x="22" y="218" width="216" height="18" rx="6" fill="#e9cf8f" ${o}/>
    <rect x="40" y="92" width="180" height="128" fill="#fff8ec" ${o}/>
    <path d="M40 98 Q70 150 58 218 L40 218Z M220 98 Q190 150 202 218 L220 218Z" fill="${f}" ${o}/>
    <rect x="30" y="86" width="12" height="134" fill="#fff" ${o}/><rect x="218" y="86" width="12" height="134" fill="#fff" ${o}/>
    <path d="M14 96 L130 16 L246 96 Z" fill="${f}" ${o}/>
    <path d="M14 96 q14.5 18 29 0 q14.5 18 29 0 q14.5 18 29 0 q14.5 18 29 0 q14.5 18 29 0 q14.5 18 29 0 q14.5 18 29 0 q14.5 18 29 0" fill="${f}" ${o}/>
    <circle cx="130" cy="14" r="8" fill="#ffd84a" ${o}/><path d="M130 6 L130 -14 L150 -6 L130 2" fill="#ff5fa2" ${o}/>`,d);
  case 'sign':{const t=(H.sign||(MW.charName('ellie')+"'s Cabana")).replace(/[<&>"]/g,'');const fs=t.length>14?13:16;
    return svg('0 0 130 110',`<rect x="58" y="40" width="14" height="68" fill="#b07a45" ${o}/><rect x="6" y="8" width="118" height="44" rx="10" fill="#fff3d6" ${o}/>
    <text x="65" y="36" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="${fs}" fill="#ff4f9a">${t}</text>`);}
  case 'chair':return svg('0 0 130 100',`<path d="M30 92 L46 58 M112 92 L104 62 M60 92 L66 62" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M30 92 L46 58 M112 92 L104 62 M60 92 L66 62" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".5"/>
    <path d="M14 10 L32 8 L58 60 L40 64 Z" fill="${f}" ${o}/><path d="M40 58 L120 54 L122 68 L42 70 Z" fill="${f}" ${o}/>`,d);
  case 'towel':return svg('0 0 170 64',`<path d="M24 8 L160 8 L148 54 L10 54 Z" fill="${f}" ${o}/>
    <path d="M24 8 L10 54 M160 8 L148 54" stroke="#fff" stroke-width="7" stroke-dasharray="3 4" fill="none"/>`,d);
  case 'umb':{const c2=p.pat==='rainbow'?null:(p.c==='#ffffff'?'#ffd1e8':'#ffffff');let w='';const rb=['#ff5f7a','#ffb347','#ffe066','#6bdc8b','#5bc0eb','#b388eb'];
    for(let i=0;i<6;i++){const a0=Math.PI+i*Math.PI/6,a1=a0+Math.PI/6,x0=80+74*Math.cos(a0),y0=66+50*Math.sin(a0),x1=80+74*Math.cos(a1),y1=66+50*Math.sin(a1);
      const col=c2?(i%2?c2:(p.pat==='solid'||p.pat==='stripes'?p.c:f)):rb[i];w+=`<path d="M80 66 L${x0.toFixed(1)} ${y0.toFixed(1)} A74 50 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${col}" ${o}/>`;}
    return svg('0 0 160 180',`<path d="M80 30 L80 176" stroke="#fff" stroke-width="7"/><path d="M80 30 L80 176" stroke="${INK}" stroke-width="2" opacity=".5"/>${w}<circle cx="80" cy="16" r="6" fill="#ffd84a" ${o}/>`,d);}
  case 'rug':return svg('0 0 200 60',`<ellipse cx="100" cy="30" rx="94" ry="24" fill="${f}" ${o}/><ellipse cx="100" cy="30" rx="70" ry="15" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 6"/>`,d);
  case 'table':return svg('0 0 90 90',`<path d="M45 34 L45 86 M30 86 L60 86" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><ellipse cx="45" cy="30" rx="40" ry="12" fill="${f}" ${o}/><path d="M34 22 L34 8 M50 24 L54 6" stroke="#fff" stroke-width="4"/><circle cx="34" cy="6" r="5" fill="#ff5fa2" ${o}/><circle cx="55" cy="5" r="5" fill="#ffd84a" ${o}/>`,d);
  case 'cooler':return svg('0 0 90 80',`<rect x="8" y="26" width="74" height="48" rx="8" fill="${f}" ${o}/><rect x="4" y="16" width="82" height="16" rx="6" fill="#fff" ${o}/><path d="M32 16 Q45 2 58 16" fill="none" ${o}/>`,d);
  case 'ball':return svg('0 0 60 60',`<circle cx="30" cy="30" r="26" fill="#fff" ${o}/><path d="M30 4 A26 26 0 0 1 56 30 L30 30Z" fill="#ff5fa2"/><path d="M30 56 A26 26 0 0 1 4 30 L30 30Z" fill="#5bc0eb"/><path d="M4 30 A26 26 0 0 1 30 4 L30 30Z" fill="#ffd84a"/><circle cx="30" cy="30" r="26" fill="none" ${o}/><circle cx="30" cy="30" r="5" fill="#fff" ${o}/>`);
  case 'starfish':return svg('0 0 60 60',`<path d="M30 4 L37 22 L56 22 L41 34 L47 54 L30 42 L13 54 L19 34 L4 22 L23 22 Z" fill="#ff9a5c" ${o}/><circle cx="30" cy="20" r="2.5" fill="#fff"/><circle cx="24" cy="31" r="2.5" fill="#fff"/><circle cx="36" cy="31" r="2.5" fill="#fff"/>`);
  case 'bucket':return svg('0 0 70 70',`<path d="M12 22 L58 22 L52 66 L18 66 Z" fill="#5bc0eb" ${o}/><path d="M14 22 Q35 -6 56 22" fill="none" ${o}/><path d="M52 64 L64 30" stroke="#ffd84a" stroke-width="5" stroke-linecap="round"/><path d="M60 28 l10 -14 l4 6 z" fill="#ffd84a" ${o}/>`);
  case 'flowers':return svg('0 0 70 90',`<path d="M35 52 L24 30 M35 52 L35 24 M35 52 L48 30" stroke="#3fae5a" stroke-width="4"/><circle cx="22" cy="26" r="9" fill="#ff7fbf" ${o}/><circle cx="35" cy="18" r="9" fill="#ffd84a" ${o}/><circle cx="49" cy="26" r="9" fill="#b388ff" ${o}/><path d="M16 52 L54 52 L48 86 L22 86 Z" fill="#ff9a5c" ${o}/>`);
  case 'castle':return svg('0 0 130 110',`<path d="M10 104 L10 54 L22 54 L22 46 L34 46 L34 54 L46 54 L46 30 L58 30 L58 22 L72 22 L72 30 L84 30 L84 54 L96 54 L96 46 L108 46 L108 54 L120 54 L120 104 Z" fill="#f3d6a0" ${o}/><path d="M58 104 L58 84 Q65 72 72 84 L72 104" fill="#d9b47a" ${o}/><path d="M65 22 L65 4 L80 9 L65 14" fill="#ff5fa2" ${o}/><circle cx="28" cy="74" r="4" fill="#fff"/><circle cx="102" cy="74" r="4" fill="#fff"/>`);
  case 'lantern':return svg('0 0 40 90',`<path d="M20 2 L20 14" ${o}/><ellipse cx="20" cy="46" rx="17" ry="30" fill="#ff7fbf" ${o}/><path d="M8 26 Q20 46 8 66 M32 26 Q20 46 32 66" stroke="#fff" stroke-width="2" fill="none"/><rect x="12" y="12" width="16" height="6" rx="2" fill="#ffd84a" ${o}/><rect x="12" y="74" width="16" height="6" rx="2" fill="#ffd84a" ${o}/>`);
  case 'surf':return svg('0 0 50 160',`<path d="M25 4 C44 30 44 120 25 156 C6 120 6 30 25 4 Z" fill="#5bc0eb" ${o}/><path d="M25 10 L25 150" stroke="#fff" stroke-width="5"/><path d="M14 70 Q25 60 36 70" stroke="#ff7fbf" stroke-width="5" fill="none"/>`);
  case 'palm':return svg('0 0 120 140',`<path d="M62 132 Q58 90 66 52" stroke="#a06a3c" stroke-width="9" fill="none" stroke-linecap="round"/><g fill="#3fae5a" ${o}><path d="M66 52 Q30 30 6 52 Q36 38 66 56Z"/><path d="M66 52 Q100 26 116 48 Q92 38 66 56Z"/><path d="M66 50 Q48 12 22 14 Q52 22 64 54Z"/><path d="M66 50 Q86 10 106 16 Q82 24 68 54Z"/></g><path d="M40 106 L84 106 L78 136 L46 136 Z" fill="#ff9a5c" ${o}/>`);
  case 'lights':{let b='';const cols=['#ff5f7a','#ffd84a','#6bdc8b','#5bc0eb','#b388eb'];for(let i=0;i<9;i++){const x=10+i*35,y=10+Math.sin(i/8*Math.PI)*34;b+=`<ellipse cx="${x}" cy="${y+10}" rx="7" ry="10" fill="${cols[i%5]}" ${o}/>`;}
    return svg('0 0 300 70',`<path d="M4 6 Q150 82 296 6" fill="none" stroke="${INK}" stroke-width="3"/>${b}`);}
  case 'balloons':return svg('0 0 70 130',`<path d="M35 128 L20 56 M35 128 L36 44 M35 128 L52 58" stroke="${INK}" stroke-width="1.5" fill="none"/><g ${o}><path d="M20 58 C6 46 2 36 6 28 A9 9 0 0 1 20 26 A9 9 0 0 1 34 28 C38 36 34 46 20 58Z" fill="#ff5fa2"/><path d="M36 46 C22 34 18 24 22 16 A9 9 0 0 1 36 14 A9 9 0 0 1 50 16 C54 24 50 34 36 46Z" fill="#ff9fd0"/><path d="M52 60 C38 48 34 38 38 30 A9 9 0 0 1 52 28 A9 9 0 0 1 66 30 C70 38 66 48 52 60Z" fill="#b388ff"/></g>`);
  case 'flamingo':return svg('0 0 140 120',`<ellipse cx="70" cy="86" rx="62" ry="26" fill="#ff8fc4" ${o}/><ellipse cx="70" cy="84" rx="30" ry="11" fill="#9fe3f7" ${o}/><path d="M112 76 C130 50 126 16 104 14 C88 12 84 30 96 34" fill="none" stroke="#ff8fc4" stroke-width="13" stroke-linecap="round"/><path d="M112 76 C130 50 126 16 104 14 C88 12 84 30 96 34" fill="none" stroke="${INK}" stroke-width="2" opacity=".4"/><path d="M90 30 L80 36 L92 40Z" fill="${INK}"/><circle cx="104" cy="20" r="3" fill="${INK}"/>`);
  }
  const im=ITEMS[it.id].img;return im?`<img src="assets/${im}.webp" alt="">`:'';
}

/* ---------- the screen ---------- */
function build(){if(built)return;built=true;
  const st=document.createElement('style');st.textContent=`
#home{padding:0;background:linear-gradient(#5ec8ff 0,#9fe3ff 38%,#f6e2b3 38%,#f3d6a0 100%)}
#homeStage{position:absolute;z-index:1;overflow:hidden;border-radius:18px;box-shadow:0 10px 40px rgba(20,10,60,.35);touch-action:none}
#homeStage .bg{position:absolute;inset:0;background:linear-gradient(#56c2ff,#a6e6ff 34%,#45c3e6 34%,#2fb0dc 47%,#bff0ff 47.5%,#f6e2b3 49%,#f0d39a 100%)}
#homeStage .sun{position:absolute;left:78%;top:5%;width:9%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#fff6b8,#ffd84a);box-shadow:0 0 40px #ffe680}
#homeStage .wave{position:absolute;left:0;right:0;top:44%;height:5%;background:radial-gradient(circle at 50% 0,transparent 55%,#fff 57%,#fff 66%,transparent 68%) 0 0/6% 100% repeat-x;opacity:.7;animation:hwave 6s linear infinite}
@keyframes hwave{to{background-position:60% 0}}
.hitem{position:absolute;transform-origin:50% 100%;user-select:none;-webkit-user-select:none;touch-action:none}
.hitem svg,.hitem img{display:block;width:100%;height:auto;pointer-events:none;overflow:visible}
.hitem.hpet img{filter:drop-shadow(0 4px 4px rgba(0,0,0,.18))}
#home.deco .hitem{cursor:grab}
#home.deco .hitem.sel{outline:3px dashed #ff4f9a;outline-offset:4px;border-radius:8px;z-index:9500!important}
#home.deco .hitem.hpet,#home.deco .hitem[data-u=me],#home.deco .hitem[data-u=bob]{pointer-events:none;opacity:.7}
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
.hcell .pic{width:56px;height:46px;display:flex;align-items:flex-end;justify-content:center}.hcell .pic>*{max-width:56px;max-height:46px;width:auto}.hcell .pic svg{width:56px;height:46px}
.hcell small{font:800 .9em/1 Nunito,sans-serif;color:#b9772b}.hcell[disabled]{opacity:.45}
#hpanel.low{top:auto;bottom:76px}
@media (max-width:520px){#hpanel{max-height:64vh;padding:.45em .5em}.hgrid{grid-template-columns:repeat(3,minmax(0,1fr));min-width:0;width:min(88vw,360px)}.hcell{min-height:80px;font-size:.72em}.hcell .pic,.hcell .pic svg{width:44px;height:36px}.hcell .pic>*{max-width:44px;max-height:36px}}
.hstrip{display:flex;gap:.4em;overflow-x:auto;max-width:min(90vw,720px);padding:2px 2px 6px;touch-action:pan-x}.hstrip .hcell{flex:none;width:92px;min-height:84px}
#hsignIn{font:800 16px Nunito,sans-serif;padding:.4em .7em;border-radius:12px;border:3px solid ${INK};width:11em;text-align:center;-webkit-user-select:text;user-select:text}
@media (max-height:520px){.hbar .btn{min-height:44px;font-size:1em;padding:.3em .8em}#hpanel{top:58px;max-height:62vh;padding:.35em .5em}#hpanel.low{bottom:58px}#hpanel h3{font-size:.95em;margin:0 0 .3em}.sw{width:38px;height:38px}.hb{min-height:40px}.hstrip .hcell{width:80px;min-height:72px}}`;
  document.head.appendChild(st);
  const el=document.createElement('div');el.className='scr';el.id='home';
  el.innerHTML=`<div id="homeStage"><div class="bg"></div><div class="sun"></div><div class="wave"></div><div id="hItems"></div></div>
  <div class="hbar top"><button class="chip go" id="hMap" type="button"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z M9 4v13.5 M15 6.5V20" fill="#bfe8ff" stroke="#3b2a5a" stroke-width="2.2" stroke-linejoin="round"/></svg>Go to the park</button><div class="chip"><img src="assets/coin.webp" alt="Coins"><b id="hCoins">0</b></div></div>
  <div class="hbar bot" id="hBar"><button class="btn pk" id="hDeco" type="button">Decorate</button><button class="btn" id="hShop" type="button">Shop</button><button class="btn bl" id="hPets" type="button">Pets</button></div>
  <div id="hpanel" class="canscroll" hidden></div>`;
  document.body.appendChild(el);
  $('hMap').addEventListener('click',()=>{close();if(MW.goPark)MW.goPark();else MW.showMap();});
  $('hDeco').addEventListener('click',()=>{deco=!deco;sel=null;panel='';render();MW.sfx.toss();});
  $('hShop').addEventListener('click',()=>{panel=panel==='shop'?'':'shop';sel=null;render();});
  $('hPets').addEventListener('click',()=>{close();MW.showPets();});
  // dragging things around while decorating; tapping pets for a hello
  const stage=$('homeStage');
  stage.addEventListener('pointerdown',e=>{const t=e.target.closest('.hitem');
    if(!deco){if(t&&t.classList.contains('hpet')){t.animate([{transform:t.style.transform},{transform:t.style.transform+' translateY(-18%)'},{transform:t.style.transform}],{duration:420});MW.sfx.cheer();}
      else if(t&&t.dataset.u==='me'){MW.sfx.hop();}return;}
    if(!t||t.dataset.u==='me'||t.classList.contains('hpet')&&false){sel=null;panel='';render();return;}
    e.preventDefault();const it=H.items.find(i=>String(i.u)===t.dataset.u);if(!it)return;
    sel=it.u;const r=stage.getBoundingClientRect();drag={id:e.pointerId,it,dx:(e.clientX-r.left)/r.width*100-it.x,dy:(e.clientY-r.top)/r.height*100-it.y,moved:false,x0:e.clientX,y0:e.clientY};
    try{stage.setPointerCapture(e.pointerId);}catch(_){}
    panel=ITEMS[it.id].paint?'paint':'item';render();});
  stage.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const r=stage.getBoundingClientRect();
    if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>6)drag.moved=true;if(!drag.moved)return;
    const it=drag.it;it.x=clamp((e.clientX-r.left)/r.width*100-drag.dx,2,98);it.y=clamp((e.clientY-r.top)/r.height*100-drag.dy,it.id==='lights'||it.id==='balloons'||it.id==='lantern'?14:46,100);
    const n=document.querySelector('.hitem[data-u="'+it.u+'"]');if(n)place(n,it);});
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;if(drag.moved){save();render();}drag=null;};
  stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
  $('hpanel').addEventListener('click',onPanel);
  if(MW.swipeClose)MW.swipeClose($('hpanel'),()=>{panel='';sel=null;render();});
  $('hpanel').addEventListener('input',e=>{if(e.target.id==='hsignIn'){H.sign=e.target.value.slice(0,18);save();const s=H.items.find(i=>i.id==='sign');const n=s&&document.querySelector('.hitem[data-u="'+s.u+'"]');if(n)n.innerHTML=art(s);}});
  addEventListener('resize',()=>{if(MW.state==='home')layout();});
}
function close(){deco=false;sel=null;panel='';}
function layout(){const st=$('homeStage'),top=70,bot=74,aw=innerWidth-16,ah=innerHeight-top-bot,a=16/10;let w=Math.min(aw,ah*a),h=w/a;
  if(h<220&&innerHeight<500){h=innerHeight-20;w=Math.min(aw,h*a);h=w/a;}
  st.style.width=w+'px';st.style.height=h+'px';st.style.left=(innerWidth-w)/2+'px';st.style.top=Math.max(8,top+(ah-h)/2)+'px';}
function place(n,it){if(it.isNew){n.classList.add('pop');delete it.isNew;}const w=ITEMS[it.id].w*it.s;n.style.width=w+'%';n.style.left=it.x+'%';n.style.top=it.y+'%';
  n.style.transform='translate(-50%,-100%)'+(it.f?' scaleX(-1)':'');n.style.zIndex=it.id==='rug'||it.id==='towel'?Math.round(it.y*2):Math.round(it.y*10)+(it.id==='lights'?2000:0);}
function render(){
  $('home').classList.toggle('deco',deco);$('hDeco').textContent=deco?'Done':'Decorate';$('hCoins').textContent=MW.save.wallet;
  const box=$('hItems');let h='';
  for(const it of H.items)h+=`<div class="hitem${sel===it.u?' sel':''}" data-u="${it.u}">${art(it)}</div>`;
  // her character and Bob in front of the cabana, then the pets she has made friends with
  h+=`<div class="hitem" data-u="me" style="width:11%;left:35%;top:88%;transform:translate(-50%,-100%);z-index:860"><img src="assets/${MW.charArt('wave')}.webp" alt=""></div>`;
  h+=`<div class="hitem" data-u="bob" style="width:7%;left:27%;top:63%;transform:translate(-50%,-100%);z-index:9000"><img src="assets/pup_fly.webp" alt=""></div>`;
  const pets=MW.petsHave();PETS.forEach(([id,im],k)=>{if(!pets.includes(id))return;const x=[12,30,52,70,92][k],y=[97,99,98,97,72][k],w=id==='unicorn'?11:id==='gull'?6:7;
    h+=`<div class="hitem hpet" data-u="pet-${id}" style="width:${w}%;left:${x}%;top:${y}%;transform:translate(-50%,-100%);z-index:${Math.round(y*10)}"><img src="assets/${im}.webp" alt=""></div>`;});
  box.innerHTML=h;
  for(const it of H.items){const n=box.querySelector('.hitem[data-u="'+it.u+'"]');if(n)place(n,it);}
  renderPanel();addX();
}
const XB='<button class="xbtn" type="button" data-x="closeAll" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="#3b2a5a" stroke-width="3.4" stroke-linecap="round"/></svg></button>';
function renderPanel(){const p=$('hpanel'),it=H.items.find(i=>i.u===sel);p.classList.toggle('low',!!(it&&it.y<58));
  if(panel==='shop'){p.hidden=false;
    p.innerHTML='<div class="hhead"><h3 style="margin:0">Cabana Shop · you have '+MW.save.wallet+' coins</h3></div><div class="hgrid">'+SHOP.map(id=>{const c=ITEMS[id].cost,fake={id,u:'s'+id,p:{c:'#ff7fbf',pat:'stripes'}};
      return `<button class="hcell${MW.save.wallet<c?' cant':''}" type="button" data-buy="${id}"><span class="pic">${art(fake)}</span>${ITEMS[id].name}<small>${c?c+' coins':'Free'}</small></button>`;}).join('')+'</div>';return;}
  if(deco&&it){p.hidden=false;const I=ITEMS[it.id];
    let h='<h3>'+I.name+'</h3>';
    if(I.paint){h+='<div class="hrow">'+COLORS.map(c=>`<button class="sw" type="button" data-c="${c}" style="background:${c}" aria-label="color" aria-pressed="${it.p.c===c}"></button>`).join('')+'</div>';
      h+='<div class="hrow">'+PATS.map(([k,n])=>`<button class="hb" type="button" data-pat="${k}" aria-pressed="${it.p.pat===k}">${n}</button>`).join('')+'</div>';}
    if(it.id==='sign')h+=`<div class="hrow"><input id="hsignIn" maxlength="18" value="${(H.sign||MW.charName('ellie')+"'s Cabana").replace(/"/g,'&quot;')}" aria-label="Sign words"></div>`;
    h+='<div class="hrow"><button class="hb" type="button" data-x="big">Bigger</button><button class="hb" type="button" data-x="small">Smaller</button><button class="hb" type="button" data-x="flip">Flip</button>'+(I.fixed?'':'<button class="hb" type="button" data-x="away">Put away</button>')+'<button class="hb pk" type="button" data-x="ok">OK</button></div>';
    p.innerHTML=h;return;}
  if(deco){const mine=Object.keys(H.owned).filter(id=>spare(id)>0);p.hidden=false;
    p.innerHTML='<h3>Tap anything to move it or paint it</h3>'+(mine.length?'<div class="hstrip canscroll">'+mine.map(id=>{const fake={id,u:'m'+id,p:{c:'#ff7fbf',pat:'stripes'}};return `<button class="hcell" type="button" data-put="${id}"><span class="pic">${art(fake)}</span>${ITEMS[id].name}<small>${spare(id)} to place</small></button>`;}).join('')+'</div>':'<p class="small" style="text-align:center;margin:.2em">Buy decorations in the Shop with your coins.</p>');return;}
  p.hidden=true;p.innerHTML='';}
function addX(){const p=$('hpanel');if(!p.hidden&&!p.querySelector('.xbtn'))p.insertAdjacentHTML('afterbegin',XB);}
function onPanel(e){const b=e.target.closest('button');if(!b||b.disabled)return;const it=H.items.find(i=>i.u===sel);
  if(b.dataset.buy){const id=b.dataset.buy,c=ITEMS[id].cost;if(MW.save.wallet<c){MW.toast('You need '+(c-MW.save.wallet)+' more coins for the '+ITEMS[id].name.toLowerCase()+'. Play a ride to get more!');MW.sfx.bump();return;}MW.save.wallet-=c;H.owned[id]=(H.owned[id]||0)+1;addItem(id);MW.sfx.candy();MW.toast(ITEMS[id].name+' added! Tap Decorate to move it.');save();render();return;}
  if(b.dataset.put){addItem(b.dataset.put);MW.sfx.toss();save();render();return;}
  if(b.dataset.c&&it){it.p.c=b.dataset.c;MW.sfx.coin();save();render();return;}
  if(b.dataset.pat&&it){it.p.pat=b.dataset.pat;MW.sfx.coin();save();render();return;}
  const x=b.dataset.x;
  if(x==='close'){panel='';render();return;}
  if(x==='closeAll'){panel='';sel=null;render();return;}
  if(!it){if(x==='ok'){sel=null;render();}return;}
  if(x==='big')it.s=clamp(it.s+.15,.5,2);else if(x==='small')it.s=clamp(it.s-.15,.5,2);else if(x==='flip')it.f=it.f?0:1;
  else if(x==='away'){H.items=H.items.filter(i=>i!==it);sel=null;}else if(x==='ok'){sel=null;}
  save();render();}
// put new things in the emptiest open spot (measured from what's really on screen) so they never hide behind something
function freeSpot(id){if(id==='lights')return [52+Math.random()*30,30];
  const st=$('homeStage');if(!st)return [52+Math.random()*34,74+Math.random()*10];const R=st.getBoundingClientRect();if(!R.width)return [60,80];
  const flat=new Set(['rug','towel']),boxes=[];
  for(const n of st.querySelectorAll('.hitem')){const o=H.items.find(i=>String(i.u)===n.dataset.u);if(o&&flat.has(o.id))continue;const r=n.getBoundingClientRect();
    boxes.push([(r.left-R.left)/R.width*100,(r.top-R.top)/R.height*100,(r.right-R.left)/R.width*100,(r.bottom-R.top)/R.height*100]);}
  // keep clear of the buttons that float over the beach (they matter most on short phone screens)
  for(const b of document.querySelectorAll('#home .hbar button')){if(b.offsetParent===null)continue;const r=b.getBoundingClientRect();const q=[(r.left-R.left)/R.width*100-2,(r.top-R.top)/R.height*100-3,(r.right-R.left)/R.width*100+2,(r.bottom-R.top)/R.height*100+3];q.w=8;boxes.push(q);}
  const w=ITEMS[id].w,h=w*R.width/R.height*.9,ground=flat.has(id);let best=[66,82],bs=1e9;
  for(let x=Math.max(4,w/2+1);x<=99-w/2;x+=2.5)for(let y=Math.max(58,h+42);y<=95;y+=2.5){const b=[x-w/2,y-h,x+w/2,y];let ov=0;
      if(!ground)for(const q of boxes){const ix=Math.min(b[2],q[2])-Math.max(b[0],q[0]),iy=Math.min(b[3],q[3])-Math.max(b[1],q[1]);if(ix>0&&iy>0)ov+=ix*iy*(q.w||1);}
      const sc=ov+Math.abs(x-62)*.02+Math.random()*.3;if(sc<bs){bs=sc;best=[x,y];}}
  return best;}
function addItem(id){const I=ITEMS[id],sp=freeSpot(id),it={id,x:sp[0],y:sp[1],s:1,f:0,u:uid++,isNew:1};
  if(I.paint)it.p={c:COLORS[Math.random()*8|0],pat:'stripes'};H.items.push(it);if(deco)sel=it.u;}
function show(){build();if(!H)load();close();MW.setState('home');MW.stopMusic();document.body.classList.remove('riding');MW.show('home');layout();render();
  const sv=MW.save;sv.seen=sv.seen||{};if(!sv.seen.cabana){sv.seen.cabana=1;MW.persist();setTimeout(()=>MW.toast('Welcome to your cabana! Tap Go to the park to ride.'),600);}}
function back(){if(panel||sel){panel='';sel=null;render();return true;}if(deco){deco=false;render();return true;}return false;}
window.Home={show,back,_state:()=>({items:H&&H.items.length,deco,sel,panel,owned:H&&H.owned})};
})();
