/* Bonus Prize Machine — a kid-safe prize spinner.
   Finish a ride or activity to earn a free spin. No coins, bets, or shop.
   Talks to the park through window.MW and to the Cabana through window.Home. */
(function(){
'use strict';
const MW=window.MW,$=id=>document.getElementById(id);
const INK='#3b2a5a';

const COLORS=[
  {id:'sunshine',name:'Sunshine Glow',filter:'saturate(1.28) hue-rotate(-14deg) brightness(1.06)'},
  {id:'ocean',name:'Ocean Splash',filter:'saturate(1.18) hue-rotate(148deg)'},
  {id:'berry',name:'Berry Sparkle',filter:'saturate(1.22) hue-rotate(278deg)'},
  {id:'coral',name:'Coral Pop',filter:'saturate(1.32) hue-rotate(-28deg) brightness(1.04)'},
  {id:'mint',name:'Mint Fizz',filter:'saturate(1.16) hue-rotate(82deg)'}
];
const ACCS=[
  {id:'bow',name:'Heart Bow',svg:'<svg viewBox="0 0 64 40"><path d="M32 22c-8-16-26-14-26-2 0 10 14 12 26 4 12 8 26 6 26-4 0-12-18-14-26 2z" fill="#ff4f9a" stroke="#3b2a5a" stroke-width="3"/><circle cx="32" cy="22" r="6" fill="#ffd84a" stroke="#3b2a5a" stroke-width="3"/></svg>'},
  {id:'shades',name:'Star Shades',svg:'<svg viewBox="0 0 72 32"><path d="M6 12h24l-3 14H10zM42 12h24l-4 14H46z" fill="#5bc0eb" stroke="#3b2a5a" stroke-width="3"/><path d="M30 16h12" stroke="#3b2a5a" stroke-width="3"/><path d="M16 8l2 4 4 .4-3 2.6.8 4L16 17l-3.8 2 .8-4-3-2.6 4-.4z" fill="#ffd84a"/></svg>'},
  {id:'crown',name:'Flower Crown',svg:'<svg viewBox="0 0 72 36"><path d="M8 26c8-18 48-18 56 0" fill="none" stroke="#3fae5a" stroke-width="4"/><circle cx="18" cy="16" r="7" fill="#ff9fd0" stroke="#3b2a5a" stroke-width="2"/><circle cx="36" cy="10" r="8" fill="#ffd84a" stroke="#3b2a5a" stroke-width="2"/><circle cx="54" cy="16" r="7" fill="#b388ff" stroke="#3b2a5a" stroke-width="2"/></svg>'},
  {id:'hat',name:'Beach Hat',svg:'<svg viewBox="0 0 72 40"><ellipse cx="36" cy="28" rx="32" ry="8" fill="#ffe08a" stroke="#3b2a5a" stroke-width="3"/><path d="M18 28c2-16 34-16 36 0" fill="#ff7fbf" stroke="#3b2a5a" stroke-width="3"/><path d="M20 22h32" stroke="#5bc0eb" stroke-width="4"/></svg>'},
  {id:'ears',name:'Sparkle Clips',svg:'<svg viewBox="0 0 72 28"><path d="M14 6l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#ffd84a" stroke="#3b2a5a" stroke-width="2"/><path d="M58 6l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#ff9fd0" stroke="#3b2a5a" stroke-width="2"/></svg>'}
];
const CONES=[
  {id:'berrycone',name:'Berry Cone',top:'#ff6fa8'},
  {id:'mintcone',name:'Mint Cone',top:'#7be0c0'},
  {id:'bluecone',name:'Blueberry Cone',top:'#7eb6ff'},
  {id:'mangocone',name:'Mango Cone',top:'#ffb347'},
  {id:'choccone',name:'Cocoa Cone',top:'#c48a5a'},
  {id:'raincone',name:'Rainbow Cone',top:'#ffd84a'}
];
const DECOS=[
  {id:'donutfloat',name:'Pool Float',home:'donutfloat',tier:'small'},
  {id:'duck',name:'Rubber Duck',home:'duck',tier:'small'},
  {id:'popsicle',name:'Popsicle Stand',home:'popsicle',tier:'small'},
  {id:'prizeumb',name:'Beach Umbrella',home:'prizeumb',tier:'med'},
  {id:'prizefl',name:'Flamingo Float',home:'prizefl',tier:'med'},
  {id:'chest',name:'Treasure Chest',home:'chest',tier:'med'},
  {id:'prizelights',name:'Party Lights',home:'prizelights',tier:'med'},
  {id:'palmtree',name:'Palm Tree',home:'palmtree',tier:'jack'},
  {id:'icestand',name:'Ice Cream Stand',home:'icestand',tier:'jack'},
  {id:'disco',name:'Disco Ball',home:'disco',tier:'jack'},
  {id:'prizefairy',name:'Fairy Lights',home:'prizefairy',tier:'jack'}
];
const TRAILS=[
  {id:'icecream',name:'Ice Cream Swirl',cols:['#ff9fd0','#fff6d8','#7be0c0','#ffd84a'],tier:'med'},
  {id:'discotrail',name:'Disco Sparkle',cols:['#ffd84a','#ff4f9a','#5bc0eb','#b388ff','#fff'],tier:'med'},
  {id:'fairydust',name:'Fairy Dust',cols:['#fff','#ffd6f5','#d7c4ff','#ffe9a0'],tier:'jack'},
  {id:'tropic',name:'Tropical Splash',cols:['#3fae5a','#ffd84a','#ff7fbf','#5bc0eb'],tier:'med'},
  {id:'flamtrail',name:'Flamingo Pink',cols:['#ff7fbf','#ff4f9a','#ffd1e6','#fff'],tier:'small'}
];
const SYMS=[
  {id:'cone',label:'Cone'},{id:'star',label:'Star'},{id:'heart',label:'Heart'},
  {id:'palm',label:'Palm'},{id:'float',label:'Float'},{id:'disco',label:'Disco'},
  {id:'umb',label:'Umbrella'},{id:'flam',label:'Flamingo'}
];

const bag=()=>{
  const p=MW.save.prize||(MW.save.prize={spins:0,spun:0,wins:0,have:{},color:'',acc:'',cones:{}});
  p.have=p.have&&typeof p.have==='object'?p.have:{};
  p.cones=p.cones&&typeof p.cones==='object'?p.cones:{};
  p.spins=Math.max(0,Math.floor(+p.spins||0));
  p.spun=Math.max(0,Math.floor(+p.spun||0));
  p.wins=Math.max(0,Math.floor(+p.wins||0));
  return p;
};
const owned=id=>!!bag().have[id];
const coneSvg=(c,s)=>`<svg viewBox="0 0 64 80" width="${s||56}" height="${s?s*1.25:70}"><path d="M20 38L32 76L44 38Z" fill="#f2c46b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M24 46h16M26 56h12" stroke="#d9a24a" stroke-width="2"/><circle cx="32" cy="30" r="14" fill="${c.top}" stroke="${INK}" stroke-width="3"/><circle cx="32" cy="16" r="10" fill="#fff6fb" stroke="${INK}" stroke-width="3"/><circle cx="33" cy="6" r="4" fill="#e8344e" stroke="${INK}" stroke-width="2"/></svg>`;
const starSvg=c=>`<svg viewBox="0 0 64 64"><path d="M32 6l7.2 16.4 17.8 1.8-13.4 12 3.8 17.4L32 44.8 16.6 53.6l3.8-17.4-13.4-12 17.8-1.8z" fill="${c||'#ffd84a'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;
function symSvg(id){
  if(id==='cone')return coneSvg(CONES[0],46);
  if(id==='star')return starSvg('#ffd84a');
  if(id==='heart')return '<svg viewBox="0 0 64 64"><path d="M32 54C12 40 8 28 8 20a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 8-4 20-24 34z" fill="#ff4f9a" stroke="#3b2a5a" stroke-width="3"/></svg>';
  if(id==='palm')return '<img src="assets/art/prop_palm_tree.webp" alt="">';
  if(id==='float')return '<img src="assets/art/prop_donut_float.webp" alt="">';
  if(id==='disco')return discoSvg();
  if(id==='umb')return '<img src="assets/art/prop_umbrella.webp" alt="">';
  return '<img src="assets/art/prop_flamingo_float.webp" alt="">';
}
function discoSvg(){return '<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="22" fill="#d9e7ff" stroke="#3b2a5a" stroke-width="3"/><path d="M14 28h36M12 36h40M16 44h32M32 12v44M22 16l20 36M42 16L22 52" stroke="#8aa0c8" stroke-width="2"/><circle cx="24" cy="26" r="3" fill="#fff"/><circle cx="40" cy="38" r="2.4" fill="#ffe9a0"/><rect x="29" y="6" width="6" height="8" rx="2" fill="#3b2a5a"/></svg>';}

function pick(a){return a[Math.random()*a.length|0];}
function unowned(list){return list.filter(q=>!owned(q.id));}
function grantHome(id){if(window.Home&&Home.grant)Home.grant(id);}
function give(prize){
  const p=bag();
  if(prize.kind==='cone'){p.have[prize.id]=1;p.cones[prize.id]=(p.cones[prize.id]||0)+1;}
  else p.have[prize.id]=1;
  if(prize.kind==='deco')grantHome(prize.home);
  if(prize.kind==='trail')MW.save.trail=prize.id;
  if(prize.kind==='color')p.color=prize.id;
  if(prize.kind==='acc')p.acc=prize.id;
  MW.persist();applyLooks();
}
function choosePrize(tier){
  const pool=[];
  if(tier==='small'){
    unowned(CONES).forEach(q=>pool.push({kind:'cone',id:q.id,name:q.name,tier}));
    unowned(DECOS.filter(q=>q.tier==='small')).forEach(q=>pool.push({kind:'deco',id:q.id,name:q.name,home:q.home,tier}));
    unowned(TRAILS.filter(q=>q.tier==='small')).forEach(q=>pool.push({kind:'trail',id:q.id,name:q.name,tier}));
    unowned(COLORS).forEach(q=>pool.push({kind:'color',id:q.id,name:q.name,tier}));
  }else if(tier==='med'){
    unowned(DECOS.filter(q=>q.tier==='med')).forEach(q=>pool.push({kind:'deco',id:q.id,name:q.name,home:q.home,tier}));
    unowned(ACCS).forEach(q=>pool.push({kind:'acc',id:q.id,name:q.name,tier}));
    unowned(TRAILS.filter(q=>q.tier==='med')).forEach(q=>pool.push({kind:'trail',id:q.id,name:q.name,tier}));
    unowned(COLORS).forEach(q=>pool.push({kind:'color',id:q.id,name:q.name,tier}));
  }else{
    unowned(DECOS.filter(q=>q.tier==='jack')).forEach(q=>pool.push({kind:'deco',id:q.id,name:q.name,home:q.home,tier}));
    unowned(TRAILS.filter(q=>q.tier==='jack')).forEach(q=>pool.push({kind:'trail',id:q.id,name:q.name,tier}));
    if(!owned('raincone'))pool.push({kind:'cone',id:'raincone',name:'Rainbow Cone',tier});
  }
  if(!pool.length){
    const c=pick(CONES);return {kind:'cone',id:c.id,name:c.name,tier:'small',extra:true};
  }
  return pick(pool);
}
/* 12.5% so-close, 87.5% prizes: mostly small, some medium, rare super prizes */
let forceJack=false;
function roll(){
  if(forceJack){forceJack=false;return {win:true,tier:'jack',prize:choosePrize('jack')};}
  const r=Math.random();
  if(r<0.125)return {win:false,tier:'miss'};
  if(r<0.18)return {win:true,tier:'jack',prize:choosePrize('jack')};
  if(r<0.38)return {win:true,tier:'med',prize:choosePrize('med')};
  return {win:true,tier:'small',prize:choosePrize('small')};
}
function reelFor(result){
  if(!result.win){const a=pick(SYMS).id,b=pick(SYMS.filter(s=>s.id!==a)).id;return [a,a,b];}
  const map={cone:'cone',star:'star',heart:'heart',palm:'palm',float:'float',disco:'disco',umb:'umb',flam:'flam',
    donutfloat:'float',duck:'float',prizefl:'flam',palmtree:'palm',prizeumb:'umb',discotrail:'disco',disco:'disco',
    icestand:'cone',raincone:'cone',berrycone:'cone',mintcone:'cone',bluecone:'cone',mangocone:'cone',choccone:'cone',
    icecream:'cone',popsicle:'cone',prizefairy:'star',fairydust:'star',sunshine:'star',bow:'heart',crown:'star'};
  const id=result.prize&&(map[result.prize.id]|| (result.tier==='jack'?'star':'heart'));
  return [id,id,id];
}

let built=false,spinning=false,from='map',pending=false,last=null,anim=0,confetti=[],raf=0;
function build(){
  if(built)return;built=true;
  const st=document.createElement('style');st.textContent=`
#prizeMach,#myPrizes{align-items:center;justify-content:center;padding:10px}
#prizeMach{background:radial-gradient(120% 90% at 50% 20%,#6a3ad6,#2a1460 55%,#1a0c40);z-index:22}
.pmwrap{width:min(96vw,920px);display:flex;flex-direction:column;align-items:center;gap:10px}
.pmcab{position:relative;width:min(94vw,760px);background:linear-gradient(180deg,#ffe08a 0,#ff7ab8 14%,#ff4f9a 48%,#c43d86);border:5px solid ${INK};border-radius:36px;box-shadow:0 10px 0 ${INK},inset 0 0 0 6px #fff3c4,inset 0 18px 30px rgba(255,255,255,.28);padding:18px 56px 20px 18px}
.pmlights{position:absolute;inset:8px;border-radius:28px;pointer-events:none}
.pmlights i{position:absolute;width:14px;height:14px;border-radius:50%;background:#ffe066;border:2px solid ${INK};box-shadow:0 0 10px #ffe066;animation:pmblink 0.7s ease-in-out infinite}
.pmlights i:nth-child(odd){animation-delay:.35s;background:#7ef0ff;box-shadow:0 0 10px #7ef0ff}
@keyframes pmblink{50%{opacity:.35;transform:scale(.85)}}
.pmtitle{margin:0 0 8px;font:700 clamp(22px,4.4vw,40px)/1 Fredoka,sans-serif;color:#fff;-webkit-text-stroke:.06em ${INK};paint-order:stroke fill;text-align:center}
.pmreels{display:flex;gap:10px;justify-content:center;background:#2a1848;border:4px solid ${INK};border-radius:22px;padding:12px 10px;box-shadow:inset 0 8px 0 rgba(0,0,0,.25)}
.pmreel{width:min(22vw,150px);height:min(28vw,168px);background:linear-gradient(#fff,#ffe9f6);border:4px solid ${INK};border-radius:16px;overflow:hidden;position:relative}
.pmreel .strip{position:absolute;left:0;right:0;top:0;display:flex;flex-direction:column;align-items:center}
.pmreel .cell{height:min(28vw,168px);width:100%;display:grid;place-items:center}
.pmreel img,.pmreel svg{width:72%;height:72%;object-fit:contain}
.pmreel.spin .strip{animation:pmspin .12s linear infinite}
@keyframes pmspin{to{transform:translateY(-33.33%)}}
.pmlever{position:absolute;right:-8px;top:22%;width:72px;height:190px;cursor:pointer;touch-action:none}
.pmlever .rod{position:absolute;left:30px;top:42px;width:14px;height:128px;background:linear-gradient(#fff,#cfc6e6);border:3px solid ${INK};border-radius:8px;transform-origin:50% 100%;transition:transform .18s}
.pmlever .knob{position:absolute;left:12px;top:0;width:50px;height:50px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ffd84a 42%,#ff4f9a);border:3px solid ${INK};box-shadow:0 5px 0 ${INK};transition:transform .18s}
.pmlever.pulled .rod{transform:rotate(32deg)}
.pmlever.pulled .knob{transform:translate(28px,62px)}
.pmmsg{min-height:2.4em;margin:.45em 0 0;font:700 clamp(16px,2.6vw,24px)/1.2 Fredoka,sans-serif;color:#fff;text-align:center;text-shadow:0 2px 0 ${INK}}
.pmspins{font:700 1.05em Fredoka,sans-serif;color:#ffe9a0;text-align:center}
#pmConf{position:fixed;inset:0;pointer-events:none;z-index:24}
.pmjack{animation:pmjack .7s ease-in-out infinite}
@keyframes pmjack{50%{filter:brightness(1.12);transform:scale(1.02)}}
#myPrizes .card{max-width:52em}
.przgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:.45em;margin:.3em 0 .5em}
.przcell{display:flex;flex-direction:column;align-items:center;gap:.2em;background:#fff;border:3px solid ${INK};border-radius:16px;padding:.4em .3em;font:700 .85em/1.15 Fredoka,sans-serif;color:${INK};cursor:pointer;box-shadow:0 3px 0 ${INK};min-height:108px}
.przcell img,.przcell svg{width:56px;height:56px;object-fit:contain}
.przcell[aria-pressed=true]{background:#ffe3f4;box-shadow:0 0 0 3px #fff,0 0 0 7px #ff4f9a}
.przcell.lock{background:#ece9f5;color:#6d6790;cursor:default}
.przcell.lock img,.przcell.lock svg{filter:grayscale(1);opacity:.45}
.lookbox{position:relative;display:inline-flex;align-items:flex-end;justify-content:center}
.lookbox .acc{position:absolute;left:50%;top:-8%;transform:translateX(-50%);width:58%;pointer-events:none}
.lookprev{display:flex;align-items:flex-end;justify-content:center;gap:.6em;margin:.2em 0 .4em}
.lookprev img{height:min(18vh,140px)}
@media (max-height:620px){.pmreel{height:min(24vh,130px)}.pmreel .cell{height:min(24vh,130px)}.pmcab{padding:12px 16px}.pmtitle{font-size:1.4em}}
@media (prefers-reduced-motion:reduce){.pmreel.spin .strip,.pmlights i,.pmjack{animation:none}}
`;
  document.head.appendChild(st);
  const mach=document.createElement('div');mach.className='scr dim';mach.id='prizeMach';
  mach.innerHTML=`<canvas id="pmConf"></canvas><div class="pmwrap"><div class="pmcab" id="pmCab">
    <div class="pmlights" id="pmLights"></div>
    <h2 class="pmtitle">Bonus Prize Machine</h2>
    <div class="pmreels" id="pmReels"></div>
    <p class="pmmsg" id="pmMsg">Pull the lever for a free spin!</p>
    <p class="pmspins" id="pmSpins"></p>
    <div class="pmlever" id="pmLever" role="button" aria-label="Pull the lever" tabindex="0"><div class="knob"></div><div class="rod"></div></div>
  </div>
  <div class="btns"><button class="btn pk" id="pmSpin" type="button">Spin!</button><button class="btn" id="pmMine" type="button">My Prizes</button><button class="btn alt" id="pmLater" type="button">Maybe later</button></div></div>`;
  document.body.appendChild(mach);
  const mine=document.createElement('div');mine.className='scr dim mapbg';mine.id='myPrizes';
  mine.innerHTML=`<div class="card wide"><h2>My Prizes</h2><p class="story" id="mpS"></p>
    <div class="lookprev" id="mpLook"></div>
    <div class="tabs" id="mpTabs"></div>
    <div class="przgrid canscroll" id="mpGrid"></div>
    <div class="btns"><button class="btn pk" id="mpSpin" type="button">Spin the Prize Machine</button><button class="btn alt" id="mpBack" type="button">Back</button></div></div>`;
  document.body.appendChild(mine);
  const lights=$('pmLights');let lh='';
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;lh+=`<i style="left:calc(${50+46*Math.cos(a)}% - 7px);top:calc(${50+46*Math.sin(a)}% - 7px)"></i>`;}
  lights.innerHTML=lh;
  fillReels(['star','heart','cone']);
  $('pmSpin').addEventListener('click',spin);
  $('pmLever').addEventListener('click',spin);
  $('pmLever').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();spin();}});
  $('pmMine').addEventListener('click',()=>showMine('machine'));
  $('pmLater').addEventListener('click',closeMach);
  $('mpBack').addEventListener('click',closeMine);
  $('mpSpin').addEventListener('click',()=>{if(bag().spins>0)open('mine');else MW.toast('Finish a ride to earn a free spin!');});
  $('mpTabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(!b)return;tab=b.dataset.t;renderMine();});
  $('mpGrid').addEventListener('click',onMine);
  addEventListener('resize',()=>{if($('prizeMach').classList.contains('on'))fitConf();});
}
function fillReels(ids){
  $('pmReels').innerHTML=ids.map((id,i)=>`<div class="pmreel" data-r="${i}"><div class="strip">${[id,pick(SYMS).id,id].map(s=>`<div class="cell">${symSvg(s)}</div>`).join('')}</div></div>`).join('');
}
function setReel(i,id){const reel=$('pmReels').children[i];if(!reel)return;reel.classList.remove('spin');reel.querySelector('.strip').innerHTML=`<div class="cell">${symSvg(id)}</div>`;}
function spinsLabel(){const n=bag().spins;$('pmSpins').textContent=n?('Free spins ready: '+n):'Finish a ride to earn another spin!';$('pmSpin').disabled=spinning||n<1;$('pmSpin').textContent=n?'Spin!':'No spins yet';}

function earn(kind){
  if(kind==='caveFail'||kind==='arrive')return;
  const p=bag();p.spins++;pending=true;MW.persist();
}
function offerButtons(){
  const n=bag().spins,show=pending&&n>0;
  const a=$('clearSpin'),b=$('arSpin');
  if(a){a.hidden=!show;a.textContent=n>1?'Spin the Prize Machine! ('+n+')':'Spin the Prize Machine!';}
  if(b){b.hidden=!show;b.textContent=n>1?'Spin the Prize Machine! ('+n+')':'Spin the Prize Machine!';}
}
function open(src){
  build();from=src||from;pending=false;last=null;spinning=false;
  $('pmCab').classList.remove('pmjack');
  $('pmMsg').textContent=bag().spins?'Pull the lever for a free spin!':'Finish a ride to earn a free spin!';
  fillReels(['star','heart','cone']);spinsLabel();
  MW.setState('prize');MW.stopMusic();document.body.classList.remove('riding');
  MW.show('prizeMach');fitConf();
}
function closeMach(){
  stopConf();
  if(from==='clear')MW.show('clear');
  else if(from==='arrived')MW.show('arrived');
  else if(from==='mine')showMine('map');
  else if(from==='home'&&window.Home)Home.show();
  else MW.showMap();
}
function spin(){
  if(spinning)return;const p=bag();
  if(p.spins<1){MW.toast('Finish a ride to earn a free spin!');MW.sfx.bump();return;}
  spinning=true;p.spins--;p.spun++;MW.persist();spinsLabel();
  $('pmLever').classList.add('pulled');MW.sfx.lever&&MW.sfx.lever();
  $('pmMsg').textContent='Here we go!';
  const result=roll();last=result;const faces=reelFor(result);
  [...$('pmReels').children].forEach(r=>r.classList.add('spin'));
  let ticks=0;const tick=setInterval(()=>{MW.sfx.tick&&MW.sfx.tick();if(++ticks>16)clearInterval(tick);},90);
  const stopAt=[700,1100,1500];
  stopAt.forEach((ms,i)=>setTimeout(()=>{setReel(i,faces[i]);MW.sfx.bump();},ms));
  setTimeout(()=>{
    clearInterval(tick);$('pmLever').classList.remove('pulled');
    spinning=false;finishSpin(result);spinsLabel();
  },1750);
}
function finishSpin(result){
  const p=bag();
  if(!result.win){
    $('pmMsg').textContent='So close! Spin again next time!';
    MW.sfx.chime();return;
  }
  p.wins++;give(result.prize);
  const name=result.prize.name;
  if(result.tier==='jack'){
    $('pmCab').classList.add('pmjack');
    $('pmMsg').textContent='SUPER PRIZE! You won '+name+'!';
    MW.sfx.jackpot?MW.sfx.jackpot():MW.sfx.fanfare();
    boom(true);
  }else{
    $('pmMsg').textContent=(result.tier==='med'?'Yay! ':'Nice! ')+'You won '+name+'!';
    MW.sfx.prize?MW.sfx.prize():MW.sfx.candy();
    boom(false);
  }
  if(result.prize.kind==='deco')setTimeout(()=>MW.toast(name+' is waiting in your Cabana!'),400);
}

function fitConf(){const c=$('pmConf');if(!c)return;c.width=innerWidth;c.height=innerHeight;}
function boom(big){
  fitConf();const n=big?90:36,cols=['#ff6fa8','#b388ff','#5bc0eb','#ffd84a','#6bdc8b','#fff'];
  for(let i=0;i<n;i++)confetti.push({x:innerWidth/2,y:innerHeight*.35,vx:(Math.random()-.5)*(big?720:420),vy:-Math.random()*(big?640:380)-80,g:780,s:6+Math.random()*8,c:cols[i%cols.length],r:Math.random()*6,life:1.6+Math.random()});
  if(!raf)loopConf();
}
function loopConf(){
  const c=$('pmConf');if(!c){raf=0;return;}
  const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
  confetti=confetti.filter(q=>q.life>0);
  for(const q of confetti){q.life-=.016;q.vy+=q.g*.016;q.x+=q.vx*.016;q.y+=q.vy*.016;q.r+=.2;
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.r);ctx.fillStyle=q.c;ctx.fillRect(-q.s,-q.s*.4,q.s*2,q.s*.8);ctx.restore();}
  raf=confetti.length?requestAnimationFrame(loopConf):0;
  if(!confetti.length)ctx.clearRect(0,0,c.width,c.height);
}
function stopConf(){confetti=[];if(raf)cancelAnimationFrame(raf);raf=0;const c=$('pmConf');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height);}

let tab='looks';
function showMine(src){build();from=src||'map';MW.setState('myPrizes');MW.stopMusic();renderMine();MW.show('myPrizes');}
function closeMine(){if(from==='machine')open('map');else if(from==='home'&&window.Home)Home.show();else MW.showMap();}
function renderMine(){
  const p=bag(),have=Object.keys(p.have).filter(k=>p.have[k]).length;
  $('mpS').textContent=(p.spins?'You have '+p.spins+' free spin'+(p.spins>1?'s':'')+' ready! ':'Finish a ride to earn a free spin. ')+(have?'You have '+have+' prize'+(have>1?'s':'')+'!':'Spin to win Cabana decorations, colors, cones, and splash trails!');
  const pic=MW.charPortrait?MW.charPortrait():'ellie_front';
  $('mpLook').innerHTML=lookHtml(pic,'min(18vh,140px)');
  $('mpTabs').innerHTML=[['looks','Colors & extras'],['cabana','Cabana'],['cones','Ice cream'],['trails','Splash trails']].map(([k,n])=>`<button class="tab" type="button" data-t="${k}" aria-pressed="${tab===k}" style="--tc:#ffd84a">${n}</button>`).join('');
  $('mpSpin').hidden=false;$('mpSpin').disabled=p.spins<1;
  let cells='';
  if(tab==='looks'){
    cells+=COLORS.map(q=>cell(q.id,q.name,owned(q.id),p.color===q.id,'<span class="sw" style="display:block;width:44px;height:44px;border-radius:50%;border:3px solid #3b2a5a;background:conic-gradient(#ffd84a,#ff4f9a,#5bc0eb,#ffd84a);filter:'+q.filter+'"></span>','color')).join('');
    cells+=ACCS.map(q=>cell(q.id,q.name,owned(q.id),p.acc===q.id,q.svg,'acc')).join('');
    cells=cell('nocolor','Original colors',true,!p.color,'<span class="sw" style="display:block;width:44px;height:44px;border-radius:50%;border:3px solid #3b2a5a;background:#fff"></span>','color')
      +cell('noacc','No extra',true,!p.acc,'<span style="font-size:28px">★</span>','acc')+cells;
  }else if(tab==='cabana'){
    cells=DECOS.map(q=>cell(q.id,q.name,owned(q.id),false,decoPic(q),'deco')).join('');
  }else if(tab==='cones'){
    cells=CONES.map(q=>cell(q.id,q.name+(p.cones[q.id]?' ×'+p.cones[q.id]:''),!!p.cones[q.id],false,coneSvg(q),'cone')).join('');
  }else{
    cells=TRAILS.map(q=>cell(q.id,q.name,owned(q.id),MW.save.trail===q.id,'<span class="sw" style="display:block;width:44px;height:44px;border-radius:50%;border:3px solid #3b2a5a;background:conic-gradient('+q.cols.join(',')+','+q.cols[0]+')"></span>','trail')).join('');
  }
  $('mpGrid').innerHTML=cells;applyLooks();
}
function cell(id,name,have,on,pic,kind){return `<button class="przcell${have?'':' lock'}" type="button" data-id="${id}" data-kind="${kind}" aria-pressed="${!!on}" ${have?'':'disabled'}>${pic}<span>${name}</span></button>`;}
function decoPic(q){
  const art={donutfloat:'prop_donut_float',duck:'prop_rubber_duck',popsicle:'prop_popsicle',prizeumb:'prop_umbrella',prizefl:'prop_flamingo_float',chest:'prop_treasure_chest',prizelights:'prop_lights',palmtree:'prop_palm_tree',icestand:'prop_icecream',prizefairy:'prop_fairy'};
  if(q.id==='disco')return discoSvg();
  return '<img src="assets/art/'+art[q.id]+'.webp" alt="">';
}
function onMine(e){
  const b=e.target.closest('.przcell');if(!b||b.disabled)return;
  const p=bag(),id=b.dataset.id,kind=b.dataset.kind;
  if(kind==='color'){p.color=id==='nocolor'?'':id;MW.persist();MW.sfx.toss();applyLooks();renderMine();return;}
  if(kind==='acc'){p.acc=id==='noacc'?'':id;MW.persist();MW.sfx.toss();applyLooks();renderMine();return;}
  if(kind==='trail'){MW.save.trail=id;MW.persist();MW.sfx.toss();renderMine();return;}
  if(kind==='deco'){MW.toast(owned(id)?'This prize is in your Cabana!':'Spin to win this!');return;}
}
function lookHtml(pic,h){
  const p=bag(),col=COLORS.find(q=>q.id===p.color),acc=ACCS.find(q=>q.id===p.acc);
  return `<span class="lookbox"><img class="lookpic" src="assets/${pic}.webp" alt="" style="height:${h};${col?'filter:'+col.filter:''}">${acc?'<span class="acc">'+acc.svg+'</span>':''}</span>`;
}
function filter(){const q=COLORS.find(c=>c.id===bag().color);return q?q.filter:'';}
function applyLooks(){
  const f=filter(),acc=ACCS.find(q=>q.id===bag().acc);
  document.querySelectorAll('img.lookpic').forEach(im=>{im.style.filter=f;});
  document.querySelectorAll('.lookbox').forEach(box=>{
    let a=box.querySelector('.acc');
    if(acc){if(!a){a=document.createElement('span');a.className='acc';box.appendChild(a);}a.innerHTML=acc.svg;}
    else if(a)a.remove();
  });
}
function wrapLooks(){
  ['titleEllie','mapEllie','clearImg','arImg'].forEach(id=>{
    const im=$(id);if(!im)return;im.classList.add('lookpic');
    if(im.parentElement&&!im.parentElement.classList.contains('lookbox')){
      const box=document.createElement('span');box.className='lookbox';
      im.parentNode.insertBefore(box,im);box.appendChild(im);
    }
  });
  applyLooks();
}

function trailCols(id){const q=TRAILS.find(t=>t.id===id);return q?q.cols:null;}
function ownsTrail(id){return TRAILS.some(t=>t.id===id)&&owned(id);}

window.Prize={
  earn,offerButtons,open,showMine,applyLooks:()=>{build();wrapLooks();},
  filter,ownsTrail,trailCols,TRAILS,bag,
  grantSpin(n){bag().spins+=Math.max(1,n||1);MW.persist();if($('prizeMach')&&$('prizeMach').classList.contains('on'))spinsLabel();},
  nextJackpot(){forceJack=true;},
  force(result){last=result;},
  stats(){const p=bag();return {spins:p.spins,spun:p.spun,wins:p.wins,have:Object.assign({},p.have),cones:Object.assign({},p.cones),color:p.color,acc:p.acc,last};},
  roll
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{build();wrapLooks();});
else{build();wrapLooks();}
})();
