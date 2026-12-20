/* Doll — a real 3D version of each character, built from simple rounded shapes in her colors
   (big head, hair, face, outfit, arms that move). Used where she needs to look solid, like lying down
   on the Super Slide. Drawn with GL3D; arms swing around the shoulders. */
(function(){
'use strict';
const G=window.GL3D,V=G.V,TAU=Math.PI*2;
// colors picked from each character's picture
const LOOK={
 ellie:{skin:[1,.85,.76],hair:[1,.55,.78],hair2:[1,.72,.88],top:[.45,.83,.86],skirt:[.76,.62,.96],shoe:[.55,.82,.9],eye:[.36,.22,.5],acc:'unicorn',style:'long'},
 sam:{skin:[1,.84,.74],hair:[.55,.38,.24],hair2:[.68,.5,.32],top:[.42,.76,.94],skirt:[.4,.78,.9],shoe:[.55,.82,.95],eye:[.28,.32,.62],acc:'',style:'short'},
 eden:{skin:[1,.86,.76],hair:[.72,.5,.3],hair2:[.82,.62,.4],top:[1,.52,.58],skirt:[.55,.86,.76],shoe:[.55,.86,.78],eye:[.42,.28,.55],acc:'stars',style:'long'},
 ash:{skin:[1,.85,.76],hair:[.52,.3,.22],hair2:[.64,.4,.28],top:[.62,.45,.88],skirt:[.32,.76,.76],shoe:[.62,.48,.86],eye:[.38,.26,.52],acc:'goggles',style:'long'},
 calvin:{skin:[.86,.64,.48],hair:[.28,.18,.12],hair2:[.4,.26,.16],top:[1,.86,.28],skirt:[.32,.62,.88],shoe:[.55,.8,.95],eye:[.28,.2,.16],acc:'',style:'curly'},
 fairy:{skin:[.72,.5,.38],hair:[.56,.32,.84],hair2:[.3,.8,.82],top:[1,.33,.6],skirt:[.28,.8,.8],shoe:[1,.3,.56],eye:[.3,.18,.12],acc:'stars',style:'pigtails',wings:[1,.8,.95]},
 mermaid:{skin:[.66,.45,.34],hair:[.48,.88,.78],hair2:[.72,.96,.9],top:[1,.56,.56],skirt:[.76,.7,.96],shoe:[.86,.8,1],eye:[.3,.18,.12],acc:'shell',style:'braid',tail:true},
 maya:{skin:[.66,.45,.34],hair:[.48,.88,.78],hair2:[.72,.96,.9],top:[1,.56,.56],skirt:[.76,.7,.96],shoe:[.86,.8,1],eye:[.3,.18,.12],acc:'shell',style:'braid',tail:true},
 _:{skin:[.95,.8,.7],hair:[.5,.34,.2],hair2:[.6,.42,.26],top:[.4,.62,1],skirt:[.3,.42,.9],shoe:[1,1,1],eye:[.3,.2,.15],acc:'',style:'short'}};
// Ellie's Super Slide doll follows the outfit she picked in the castle
const ELLIE_OUTFIT={
 princess:LOOK.ellie,
 pop:{skin:[1,.85,.76],hair:[1,.55,.78],hair2:[1,.72,.88],top:[.7,.38,.92],skirt:[.52,.78,.98],shoe:[1,.42,.78],eye:[.36,.22,.5],acc:'stars',style:'long'},
 fairy:{skin:[1,.85,.76],hair:[1,.55,.78],hair2:[1,.72,.88],top:[.78,.52,.98],skirt:[.62,.42,.92],shoe:[.86,.62,.98],eye:[.36,.22,.5],acc:'stars',style:'long',wings:[.86,.72,1]},
 mermaid:{skin:[1,.85,.76],hair:[1,.55,.78],hair2:[1,.72,.88],top:[1,.62,.82],skirt:[.42,.82,.9],shoe:[.7,.86,1],eye:[.36,.22,.5],acc:'shell',style:'long',tail:true},
 chef:{skin:[1,.85,.76],hair:[1,.55,.78],hair2:[1,.72,.88],top:[.72,.86,1],skirt:[1,.62,.82],shoe:[1,.55,.78],eye:[.36,.22,.5],acc:'bow',style:'long'},
 astro:{skin:[1,.85,.76],hair:[1,.55,.78],hair2:[1,.72,.88],top:[.92,.94,1],skirt:[.7,.62,.95],shoe:[.62,.78,.98],eye:[.36,.22,.5],acc:'goggles',style:'long'},
 unicorn:{skin:[1,.85,.76],hair:[1,.55,.78],hair2:[.78,.9,1],top:[.78,.9,.98],skirt:[1,.74,.88],shoe:[.95,.78,.92],eye:[.36,.22,.5],acc:'unicorn',ears:true,style:'long'},
 candy:{skin:[1,.85,.76],hair:[1,.55,.78],hair2:[1,.78,.9],top:[.52,.9,.82],skirt:[1,.62,.84],shoe:[.55,.82,.96],eye:[.36,.22,.5],acc:'bow',style:'long'}};
function ellieLook(){
  let oid='princess';
  try{if(window.MW&&typeof MW.outfitId==='function')oid=MW.outfitId()||'princess';
    else if(window.MW&&MW.save&&Number.isInteger(MW.save.outfit))oid=['princess','pop','fairy','mermaid','chef','astro','unicorn','candy'][MW.save.outfit]||'princess';}catch(e){}
  return {key:'ellie:'+oid,L:ELLIE_OUTFIT[oid]||LOOK.ellie};}
const HIP=.62;
function ell(c,r,nu,nv,fn){nu=nu||16;nv=nv||10;return G.grid(nu,nv,(u,v)=>{const a=u*TAU,b=(v-.5)*Math.PI;let d=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)],k=1;if(fn)k=fn(d);
  return [c[0]+d[0]*r[0]*k,c[1]+d[1]*r[1]*k-HIP,c[2]+d[2]*r[2]*k,...V.norm([d[0]/r[0],d[1]/r[1],d[2]/r[2]]),u,v];});}
function cone(c,r0,h,r1,seg){return G.cyl([c[0],c[1]-HIP,c[2]],r0,h,seg||16,r1);}
function caps(a,b,r){const A=[a[0],a[1]-HIP,a[2]],B=[b[0],b[1]-HIP,b[2]];return G.merge([G.tube([A,B],r,10),ell(a,[r,r,r],10,6),ell(b,[r,r,r],10,6)]);}
function spin(part,axis,ang,about){const c=Math.cos(ang),s=Math.sin(ang),v=part.v,o=[about[0],about[1]-HIP,about[2]];
  for(let i=0;i<v.length;i+=8)for(const off of [0,3]){const x=v[i+off]-(off?0:o[0]),y=v[i+off+1]-(off?0:o[1]),z=v[i+off+2]-(off?0:o[2]);let X=x,Y=y,Z=z;
    if(axis==='z'){X=x*c-y*s;Y=x*s+y*c;}else if(axis==='y'){X=x*c+z*s;Z=-x*s+z*c;}else{Y=y*c-z*s;Z=y*s+z*c;}
    v[i+off]=X+(off?0:o[0]);v[i+off+1]=Y+(off?0:o[1]);v[i+off+2]=Z+(off?0:o[2]);}return part;}
const SAM_OUTFIT=[
  null,
  {top:[.86,.18,.16],skirt:[.16,.34,.78],shoe:[.96,.78,.16],acc:'racehelm'},
  {top:[.28,.78,.84],skirt:[.34,.82,.88],shoe:[.42,.8,.86],acc:'sharkhood'},
  {top:[.95,.96,.98],skirt:[.93,.94,.97],shoe:[.96,.96,.98],acc:'astrohelm'}];
function samOutfit(){const s=window.MW&&MW.save;if(!s)return 0;const i=s.charOutfits&&Number.isInteger(s.charOutfits.sam)?s.charOutfits.sam:s.samOutfit;return Number.isInteger(i)&&i>=0&&i<SAM_OUTFIT.length?i:0;}
function lookOf(id){
  if(id==='ellie')return ellieLook();
  if(id==='sam'){const base=LOOK.sam,extra=SAM_OUTFIT[samOutfit()];return {key:'sam:'+samOutfit(),L:extra?Object.assign({},base,extra):base};}
  return {key:id,L:LOOK[id]||LOOK._};}
const cache={};
function build(id){const got=lookOf(id);if(cache[got.key])return cache[got.key];const L=got.L,P={};const put=(k,col,part)=>{(P[k]=P[k]||{c:col,parts:[]}).parts.push(part);};
  // head and face
  put('skin',L.skin,ell([0,1.42,0],[.36,.35,.34],20,14));put('skin',L.skin,G.cyl([0,.98-HIP,0],.075,.14,10));
  for(const sx of [-1,1]){put('eye',L.eye,ell([sx*.135,1.4,.305],[.078,.1,.04],14,10));put('white',[1,1,1],ell([sx*.135+.028,1.445,.34],[.028,.028,.014],8,6));put('white',[1,1,1],ell([sx*.135-.02,1.37,.342],[.013,.013,.008],6,4));
    put('blush',[1,.62,.7],ell([sx*.21,1.31,.27],[.055,.032,.015],10,6));}
  put('mouth',[.85,.35,.45],ell([0,1.27,.325],[.045,.024,.012],10,6));
  // hair: a cap that leaves the face open, then the style
  put('hair',L.hair,ell([0,1.47,-.02],[.405,.4,.4],22,16,d=>{const f=d[2]-1.6*d[1];const k=Math.min(1,Math.max(0,(f-.5)/.2));return 1-.3*k*k*(3-2*k);}));
  if(L.style==='long'){put('hair',L.hair,ell([0,1.12,-.2],[.34,.46,.17]));put('hair2',L.hair2,ell([0,.86,-.2],[.27,.24,.14]));for(const sx of [-1,1])put('hair',L.hair,ell([sx*.33,1.2,.02],[.1,.3,.12]));}
  else if(L.style==='pigtails'){for(const sx of [-1,1]){put('hair',L.hair,ell([sx*.42,1.6,-.05],[.21,.21,.21]));put('hair2',L.hair2,ell([sx*.47,1.34,-.05],[.17,.17,.17]));put('hair2',L.hair2,ell([sx*.46,1.13,-.05],[.13,.13,.13]));}}
  else if(L.style==='braid'){for(let i=0;i<6;i++)put(i%2?'hair2':'hair',i%2?L.hair2:L.hair,ell([0,1.18-i*.13,-.31-i*.025],[.12-i*.01,.09,.11-i*.01]));}
  else if(L.style==='curly'){for(const [x,y,z,r] of [[-.22,1.62,.08,.16],[.22,1.62,.08,.16],[0,1.7,-.02,.17],[-.28,1.48,-.12,.14],[.28,1.48,-.12,.14],[0,1.52,-.28,.16],[-.12,1.68,.16,.12],[.14,1.66,.18,.12]])put('hair',L.hair,ell([x,y,z],[r,r,r],12,8));
    put('hair2',L.hair2,ell([0,1.58,-.18],[.22,.16,.14]));}
  // things she wears on her head
  if(L.acc==='unicorn'){put('gold',[1,.84,.4],spin(cone([0,1.78,.1],.065,.3,0,12),'x',.25,[0,1.78,.1]));
    const ring=[];for(let i=0;i<=20;i++){const a=Math.PI*(-.15+i/20*1.3);ring.push([Math.cos(a)*.34,1.66-HIP,Math.sin(a)*.34]);}put('silver',[.86,.92,1],G.tube(ring,.03,6));put('gem',[1,.45,.7],ell([0,1.7,.33],[.05,.05,.03],10,6));
    if(L.ears)for(const sx of [-1,1]){put('ear',[1,.78,.9],ell([sx*.22,1.78,.02],[.09,.12,.05],10,6));put('earIn',[1,.62,.78],ell([sx*.22,1.78,.05],[.05,.07,.03],8,6));}}
  else if(L.acc==='bow'){put('bow',[1,.55,.78],ell([-.08,1.74,.16],[.1,.07,.05],10,6));put('bow',[1,.55,.78],ell([.1,1.74,.16],[.1,.07,.05],10,6));
    put('bowC',[.55,.9,.86],ell([.01,1.74,.2],[.045,.045,.03],8,6));}
  else if(L.acc==='stars'){for(const sx of [-1,1])put('gold',[1,.86,.3],ell([sx*.22,1.8,.12],[.08,.08,.04],10,6));}
  else if(L.acc==='shell'){put('pinkL',[1,.82,.88],cone([0,1.8,.06],.08,.16,0,10));for(const sx of [-1,1])put('pinkL',[1,.82,.88],cone([sx*.13,1.76,.08],.06,.12,0,10));}
  else if(L.acc==='goggles'){for(const sx of [-1,1]){put('goggle',[.28,.82,.84],ell([sx*.13,1.68,.22],[.11,.08,.05],12,8));put('goggleL',[.7,.95,.96],ell([sx*.13,1.68,.26],[.07,.05,.02],10,6));}
    put('goggle',[.28,.82,.84],G.tube([[-.24,1.68-HIP,.12],[0,1.72-HIP,.08],[.24,1.68-HIP,.12]],.025,6));}
  else if(L.acc==='racehelm'){put('helm',[.86,.16,.14],ell([0,1.56,-.02],[.43,.34,.42],18,12,d=>{const f=d[2]-1.15*d[1];const k=Math.min(1,Math.max(0,(f-.35)/.22));return 1-.42*k*k*(3-2*k);}));
    put('visor',[.18,.22,.28],ell([0,1.62,.28],[.28,.1,.08],12,8));put('stripe',[.98,.82,.18],ell([0,1.78,-.02],[.12,.06,.28],10,6));}
  else if(L.acc==='sharkhood'){put('hood',[.26,.76,.82],ell([0,1.5,-.04],[.46,.44,.44],18,12,d=>{const f=d[2]-1.35*d[1];const k=Math.min(1,Math.max(0,(f-.28)/.22));return 1-.38*k*k*(3-2*k);}));
    put('hood',[.26,.76,.82],cone([0,1.92,-.02],.08,.22,0,10));put('tooth',[.96,.97,.98],ell([0,1.28,.3],[.16,.05,.04],10,6));}
  else if(L.acc==='astrohelm'){const ring=[];for(let i=0;i<=22;i++){const a=i/22*TAU;ring.push([Math.cos(a)*.4,1.5-HIP,Math.sin(a)*.4]);}put('helm',[.95,.96,.98],G.tube(ring,.055,8));
    put('helm',[.95,.96,.98],ell([0,1.78,-.04],[.28,.12,.28],12,8));put('trim',[1,.52,.18],ell([0,1.18,.02],[.2,.05,.2],12,6));}
  // body and outfit
  put('top',L.top,G.merge([caps([0,.8,0],[0,1.02,0],.17)]));
  if(L.tail){put('skirt',L.skirt,G.grid(16,8,(u,v)=>{const a=u*TAU,y=.82-v*.72,r=.19*(1-v*.65)+.02,cz=-Math.sin(v*1.4)*.06;return [Math.cos(a)*r,y-HIP,Math.sin(a)*r+cz,Math.cos(a),0,Math.sin(a),u,v];}));
    for(const sx of [-1,1])put('shoe',L.shoe,spin(ell([sx*.13,.06,-.06],[.16,.06,.06],12,6),'z',sx*.5,[sx*.04,.1,-.06]));}
  else{put('skirt',L.skirt,cone([0,.56,0],.3,.28,.18,18));
    for(const sx of [-1,1]){put('skin',L.skin,caps([sx*.1,.6,0],[sx*.1,.13,0],.075));put('shoe',L.shoe,ell([sx*.1,.07,.04],[.09,.075,.13],12,8));}}
  if(L.wings)for(const sx of [-1,1])put('wing',L.wings,spin(ell([sx*.3,1.02,-.24],[.27,.36,.02],14,8),'y',sx*.5,[sx*.08,1.02,-.2]));
  const meshes=Object.values(P).map(q=>({m:G.mesh(...Object.values(G.merge(q.parts))),c:q.c}));
  // arms hang down from the shoulder; the shoulder is the arm's own centre
  const arm=sx=>{const a=G.merge([G.tube([[0,0,0],[sx*.07,-.3,0]],.058,10),ell([sx*.075,-.34+HIP,0],[.07,.07,.07],10,6)]);return G.mesh(...Object.values(a));};
  return cache[got.key]={meshes,armL:arm(-1),armR:arm(1),skin:L.skin,sh:[[-.22,1.0-HIP,0],[.22,1.0-HIP,0]]};}
/* draw at pos with her body axes basis=[X (her left-right), Y (feet to head), Z (back to face)]; aL/aR = arm swing (0 down, PI over her head, -PI/2 straight out in front) */
function draw(id,pos,basis,aL,aR,scale){const d=build(id),k=scale||1;let [X,Y,Z]=basis;
  Y=V.norm(Y);X=V.norm(V.sub(X,V.mul(Y,V.dot(X,Y))));if(V.len(X)<1e-4)X=V.norm(V.cross(Y,[0,0,1]));Z=V.norm(V.cross(X,Y));basis=[X,Y,Z];
  const md=G.xform(pos,basis,0,k);for(const q of d.meshes)G.surf(q.m,5,q.c,null,{model:md});
  [[d.armL,d.sh[0],aL],[d.armR,d.sh[1],aR]].forEach(([m,sh,a])=>{const sp=V.add(pos,V.mul(V.add(V.add(V.mul(X,sh[0]),V.mul(Y,sh[1])),V.mul(Z,sh[2])),k));
    const Y2=V.add(V.mul(Y,Math.cos(a)),V.mul(Z,Math.sin(a))),Z2=V.add(V.mul(Y,-Math.sin(a)),V.mul(Z,Math.cos(a)));G.surf(m,5,d.skin,null,{model:G.xform(sp,[X,Y2,Z2],0,k)});});}
window.Doll={build,draw,has:id=>!!LOOK[id],LOOK,ELLIE_OUTFIT};
})();
