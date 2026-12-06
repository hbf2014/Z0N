// SIGNAL reel engine: cues.json (from SRT) -> every line acted out by SIGNAL, RGB-split render.
import {THREE,makeSignal,makeDancer,makeCrew,pose,ACT,makeCar,renderRGB,part,FILL,LINE,GLOW} from './rig.js';
const DANCER=window.__CHAR==='dancer';
// character styles that reuse the SIGNAL rig with their own colours (blue figure, white glow, pink figure)
// every skill has its own look; all of them use the same acting engine, so each one acts out the voice
const STYLES={
  signal:null,
  blue:{fill:0x1230ff,line:0xa8d4ff,glow:0xd8ecff},
  white:{fill:0x000000,line:0xffffff,glow:0xffffff},
  pink:{fill:0x12020c,line:0xff6ec7,glow:0xffc4e6,env:0xb0407e},
  human:{fill:0xb98a64,line:0xffffff,glow:0xffffff,muscle:1.25},
  spartan:{fill:0x170a28,line:0xb36bff,glow:0xff8a3d,crest:true,env:0x8a4ad6,bg:0x0b0414},
  kinetic:{fill:0x0b1a3c,line:0x4aa8ff,glow:0xbfe2ff,env:0x2f6fd6,bg:0x020818},
  kineticO:{fill:0x1e0e04,line:0xff8a2a,glow:0xffd2a0,env:0xb85a14,bg:0x0c0602},
  sky:{fill:0xffffff,line:0x2a6cff,glow:0x2a6cff,env:0x6aa0ff,bg:0x9fd0ff},
  glass:{fill:0x072a33,line:0x7ff6ff,glow:0xd0fbff,env:0x2aa0b0,bg:0x020d12},
  doc:{fill:0x0e0b07,line:0xe0cfa8,glow:0xfff0cc,env:0x7a6a4a,bg:0x070604},
  kids:{fill:0xffb347,line:0xffffff,glow:0xffffff,bigHead:1.35,env:0x6a8cff,bg:0x14244a},
};
const STYLE=STYLES[window.__CHAR]||null;
const RGB=!DANCER&&!STYLE;
import {pickAction} from './keywords.js';

const CUES=window.__CUES;          // [{s,e,text,act?,env?,prop?,fx?,second?}]
const END=Math.max(...CUES.map(c=>c.e))+.4;
// a cue with no keyword borrows from the rest of its sentence (next cues), then from the cue before it
const sentence=i=>{let t=CUES[i].text,j=i;while(!/[.!?]["']?$/.test(CUES[j].text)&&CUES[j+1]&&j-i<3){j++;t+=' '+CUES[j].text;}return t;};
CUES.forEach((c,i)=>{let p=pickAction(c.text,i);
  if(window.__CHAR==='dancer'&&(!p.k||/talk|idle|walk|point|wave|clap|celebrate/.test(p.act))){p={act:['dance','hatTip','glide','leanKick','dance','toeStand','freeze'][i%7],env:'stage',k:p.k};}
  if(!p.k){const q=pickAction(sentence(i),i);if(q.k)p=q;else if(i>0&&!/[.!?]["']?$/.test(CUES[i-1].text)&&CUES[i-1].act)p={...CUES[i-1],k:null};}for(const k of ['act','env','prop','fx','mood','second'])if(c[k]===undefined&&p[k]!==undefined)c[k]=p[k];
  const m=c.text.match(p.k||/$^/);c.kwPos=m?Math.min(.85,Math.max(.15,m.index/Math.max(1,c.text.length))):.5;c.kw=m?m[0].toLowerCase():'';});

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,seg=(t,a,b)=>clamp((t-a)/(b-a));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
let seed=7;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);

const canvas=document.getElementById('gl');
const R=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
R.setPixelRatio(1);R.setSize(1080,1920,false);R.autoClear=false;R.setClearColor(0x000000);
const cam=new THREE.PerspectiveCamera(38,1080/1920,.1,200);
const scene=new THREE.Scene();

// ---------- shared pieces ----------
const MOOD={none:0x8f8fa8,cold:0x6f8cff,red:0xff5a5a,gold:0xffc860};
const lineMat=new THREE.LineBasicMaterial({color:MOOD.none});
const W=(geo,x=0,y=0,z=0,parent)=>{const l=new THREE.LineSegments(new THREE.EdgesGeometry(geo,15),lineMat);l.position.set(x,y,z);(parent||env).add(l);return l;};
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
const heartTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.moveTo(32,54);g.bezierCurveTo(2,30,14,6,32,20);g.bezierCurveTo(50,6,62,30,32,54);g.stroke();return new THREE.CanvasTexture(c);})();
function pts(n,area,size,tex=glowTex){const g=new THREE.BufferGeometry();const a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=(rnd()-.5)*area[0];a[i*3+1]=rnd()*area[1];a[i*3+2]=(rnd()-.5)*area[2];}
  g.setAttribute('position',new THREE.BufferAttribute(a,3));const p=new THREE.Points(g,new THREE.PointsMaterial({size,map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));p.userData.base=a.slice();return p;}

// ---------- actors ----------
const hero=DANCER?makeDancer():makeSignal();scene.add(hero.root);
if(STYLE){FILL.color.setHex(STYLE.fill);LINE.color.setHex(STYLE.line);GLOW.color.setHex(STYLE.glow);
  if(STYLE.bg!==undefined)R.setClearColor(STYLE.bg);
  if(STYLE.muscle){hero.torso.scale.x*=STYLE.muscle;hero.torso.scale.z*=1.1;[hero.armL,hero.armR].forEach(a=>a.sh.children[0]&&a.sh.children[0].scale.set(STYLE.muscle,1,STYLE.muscle));}
  if(STYLE.bigHead)hero.head.scale.setScalar(STYLE.bigHead);
  if(STYLE.crest){const cr=part(new THREE.CylinderGeometry(.42,.42,.07,28,1,false,0,Math.PI),1.06);cr.rotation.set(0,0,Math.PI/2);cr.rotation.order='ZYX';cr.position.set(0,.36,0);cr.rotation.y=Math.PI/2;hero.head.add(cr);}}else{FILL.color.setHex(0);LINE.color.setHex(0xffffff);GLOW.color.setHex(0xffffff);}
// backup crew joins whenever the dancer dances
const crew=DANCER?[makeCrew(),makeCrew()]:[];crew.forEach((c,i)=>{c.root.position.set(i?2.0:-2.0,0,-2.4);c.root.visible=false;scene.add(c.root);});
const DMOVES=['dance','hatTip','glide','leanKick','spin','toeStand','freeze'];
function makeSecond(kind){const B=makeSignal();
  if(kind==='mother'||kind==='partner'){ // hijab outline + long robe
    const hj=part(new THREE.SphereGeometry(.46,28,18),1.05);hj.position.y=.02;B.head.add(hj);
    B.head.children.forEach(c=>{if(c!==hj&&c.geometry&&c.geometry.type==='TorusGeometry')c.visible=false;});
    const robe=part(new THREE.CylinderGeometry(.32,.62,1.25,28,1,true),1.04);robe.position.y=-.55;B.hips.add(robe);
    B.root.scale.setScalar(.93);}
  return B;}
const seconds={};
let car=null,props={};

// ---------- props ----------
function makeProp(name){const g=new THREE.Group();
  if(name==='phone'){g.add(part(new THREE.BoxGeometry(.16,.3,.03)));const s=new THREE.Mesh(new THREE.PlaneGeometry(.12,.24),GLOW);s.position.z=.02;g.add(s);}
  if(name==='book'){g.add(part(new THREE.BoxGeometry(.5,.34,.05)));}
  if(name==='box'){g.add(part(new THREE.BoxGeometry(.8,.55,.6),1.03));}
  if(name==='money'){for(let i=0;i<3;i++){const b=part(new THREE.BoxGeometry(.32,.06,.16));b.position.y=i*.07;g.add(b);}}
  if(name==='keys'){const r=new THREE.Mesh(new THREE.TorusGeometry(.06,.012,6,20),GLOW);g.add(r);const k=new THREE.Mesh(new THREE.BoxGeometry(.03,.16,.01),GLOW);k.position.y=-.12;g.add(k);}
  if(name==='bag'){g.add(part(new THREE.BoxGeometry(.4,.5,.2)));}
  if(name==='food'){g.add(part(new THREE.CylinderGeometry(.08,.06,.12,16)));}
  if(name==='dumbbell'){const h=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.42,8),GLOW);h.rotation.z=Math.PI/2;g.add(h);[-.21,.21].forEach(x=>{const w=part(new THREE.CylinderGeometry(.13,.13,.12,18));w.rotation.z=Math.PI/2;w.position.x=x;g.add(w);});}
  return g;}
function clearProps(){for(const k in props){props[k].parent&&props[k].parent.remove(props[k]);}props={};}

// ---------- environments (outline-only, mood coloured) ----------
let env=new THREE.Group();scene.add(env);let envName='',movers=[],fx=null,fxName='';
function grid(){const g=new THREE.GridHelper(40,40,MOOD.none,MOOD.none);g.material.transparent=true;g.material.opacity=.25;env.add(g);return g;}
const ENV={
  stage(){const f=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({color:0x050608}));f.rotation.x=-Math.PI/2;env.add(f);
    for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.PlaneGeometry(.06,9),new THREE.MeshBasicMaterial({color:i%2?0xff8a1f:0xdff3ff,transparent:true,opacity:.25,blending:THREE.AdditiveBlending}));b.position.set(-4.5+i*1.5,4.5,-5);b.rotation.z=(i-3)*.12;env.add(b);}
    const r=new THREE.Mesh(new THREE.RingGeometry(1.2,1.24,64),new THREE.MeshBasicMaterial({color:0xff8a1f,transparent:true,opacity:.6}));r.rotation.x=-Math.PI/2;r.position.y=.01;env.add(r);},
  void(){grid();const r=new THREE.Mesh(new THREE.RingGeometry(1.1,1.13,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5}));r.rotation.x=-Math.PI/2;r.position.y=.01;env.add(r);},
  room(){grid();W(new THREE.BoxGeometry(3.6,.55,2.1),-.2,.28,-.4);W(new THREE.BoxGeometry(.2,1.4,2.2),-2.05,.7,-.4);
    W(new THREE.BoxGeometry(2.2,1.8,.05),1.6,2.5,-2.6);for(let i=1;i<6;i++)W(new THREE.BoxGeometry(2.2,.01,.01),1.6,1.6+i*.3,-2.55);W(new THREE.BoxGeometry(14,.01,.01),0,4.2,-2.6);},
  rain(){ENV.void();const r=pts(400,[14,9,8],.05);env.add(r);movers.push(t=>{const a=r.geometry.attributes.position;for(let i=0;i<a.count;i++){a.setY(i,(((r.userData.base[i*3+1]-t*7)%9)+9)%9);}a.needsUpdate=true;});},
  night(){ENV.void();const s=pts(260,[30,14,10],.07);s.position.set(0,2,-8);env.add(s);movers.push(t=>{s.material.opacity=.6+Math.sin(t*3)*.3;});
    const moon=new THREE.Mesh(new THREE.RingGeometry(.55,.6,48),new THREE.MeshBasicMaterial({color:0xffffff}));moon.position.set(3,7,-10);env.add(moon);},
  street(){grid();const g=new THREE.Group();env.add(g);
    for(let i=-6;i<7;i++){W(new THREE.BoxGeometry(1.8,3+((i*7+20)%5)*1.3,1.5),i*3.2,(3+((i*7+20)%5)*1.3)/2,-6,g);
      W(new THREE.BoxGeometry(.06,3.2,.06),i*3.2+1.6,1.6,-2.5,g);const l=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending}));l.scale.set(1.2,1.2,1);l.position.set(i*3.2+1.6,3.25,-2.5);g.add(l);}
    for(let i=-10;i<11;i++)W(new THREE.BoxGeometry(1,.01,.08),i*2,.01,1.4,g);
    movers.push((t,c)=>{if(c&&/walk|run|carry/.test(c.act)){const sp=c.act==='run'?7:2.6;g.position.x=-((t*sp)%6.4);}});},
  road(){ENV.street();},
  city(){ENV.night();const g=new THREE.Group();env.add(g);for(let i=-8;i<9;i++){const h=2+((i*13+40)%7)*1.1;W(new THREE.BoxGeometry(1.6,h,1.6),i*2.1,h/2,-9-((i*5+20)%3),g);}},
  gym(){grid();W(new THREE.BoxGeometry(1.8,.12,.6),0,.5,0);W(new THREE.BoxGeometry(.1,.5,.5),-.7,.25,0);W(new THREE.BoxGeometry(.1,.5,.5),.7,.25,0);
    [-2.4,2.4].forEach(x=>{W(new THREE.BoxGeometry(.12,3.2,.12),x,1.6,-2);});W(new THREE.CylinderGeometry(.03,.03,5.4,6).rotateZ(Math.PI/2),0,2.4,-2);
    [-2.7,2.7].forEach(x=>W(new THREE.CylinderGeometry(.55,.55,.12,24).rotateZ(Math.PI/2),x,2.4,-2));W(new THREE.BoxGeometry(5,2.4,.02),0,1.6,-3.2);},
  office(){grid();W(new THREE.BoxGeometry(2.6,.08,1.1),0,1.05,.9);[-1.2,1.2].forEach(x=>W(new THREE.BoxGeometry(.06,1.05,1),x,.52,.9));
    W(new THREE.BoxGeometry(.9,.1,.8),0,.55,-.05);W(new THREE.BoxGeometry(.9,1.1,.08),0,1.1,-.45);
    const lap=new THREE.Group();lap.position.set(0,1.1,.95);env.add(lap);W(new THREE.BoxGeometry(.8,.03,.55),0,0,0,lap);const sc=W(new THREE.BoxGeometry(.8,.55,.02),0,.28,.28,lap);sc.rotation.x=.25;
    ENV._sky(-7);},
  _sky(z){for(let i=-6;i<7;i++){const h=2.5+((i*11+30)%6)*1.2;W(new THREE.BoxGeometry(1.5,h,.4),i*1.8,h/2,z);}},
  warehouse(){grid();const g=new THREE.Group();env.add(g);for(const s of[-1,1])for(let r=0;r<5;r++){for(let lv=0;lv<4;lv++){W(new THREE.BoxGeometry(1.4,.05,4),s*3.2,lv*1.3+.1,-r*5-1,g);if((r+lv)%3)W(new THREE.BoxGeometry(.9,.8,.9),s*3.2,lv*1.3+.55,-r*5-1+((lv%2)?.8:-.8),g);}}
    movers.push((t,c)=>{g.position.z=(t*1.6)%5;});},
  stairs(){grid();for(let i=0;i<14;i++)W(new THREE.BoxGeometry(2.4,.35,.8),0,.17+i*.35,-i*.8);},
  home(){grid();const h=new THREE.Group();h.position.set(1.5,0,-8);env.add(h);W(new THREE.BoxGeometry(7,3,3.5),0,1.5,0,h);W(new THREE.BoxGeometry(4.5,2.5,3.6),-1,4.25,0,h);
    const roof=new THREE.Shape();roof.moveTo(-3.8,0);roof.lineTo(0,1.6);roof.lineTo(3.8,0);roof.closePath();const rg=new THREE.ExtrudeGeometry(roof,{depth:3.8,bevelEnabled:false});rg.translate(0,5.5,-1.9);W(rg,-1,0,0,h);
    [[-2.2,1.5],[0,1.5],[2.2,1.5],[-1.8,4.2],[-.2,4.2]].forEach(([x,y])=>{W(new THREE.BoxGeometry(1.1,1.1,.05),x,y,1.76,h);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffd090,transparent:true,opacity:.25,blending:THREE.AdditiveBlending}));s.scale.set(1.3,1.3,1);s.position.set(x,y,1.9);h.add(s);});
    W(new THREE.BoxGeometry(1,2,.05),2.9,1,1.76,h);
    const c=makeCar();c.position.set(-4.5,0,-3.5);c.rotation.y=.5;env.add(c);},
};
function setMood(m){lineMat.color.setHex(m&&MOOD[m]?MOOD[m]:(STYLE&&STYLE.env)||MOOD.none);}
function buildEnv(name){scene.remove(env);env=new THREE.Group();scene.add(env);movers=[];(ENV[name]||ENV.void)();envName=name;cinema();}
// cinematic depth in every scene: a soft light cone from above + slow floating dust
function cinema(){
  const cone=new THREE.Mesh(new THREE.ConeGeometry(2.2,7,40,1,true),new THREE.MeshBasicMaterial({color:STYLE?STYLE.line:0xbfb0ff,transparent:true,opacity:.07,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  cone.position.set(0,3.5,0);env.add(cone);
  const dust=pts(160,[12,7,10],.05);dust.material.opacity=.55;env.add(dust);
  movers.push(t=>{const a=dust.geometry.attributes.position,b=dust.userData.base;for(let i=0;i<a.count;i++){a.setY(i,(b[i*3+1]+t*.12)%7);a.setX(i,b[i*3]+Math.sin(t*.3+i)*.25);}a.needsUpdate=true;cone.material.opacity=.06+Math.sin(t*.8)*.015;});
}

// ---------- effects ----------
function buildFx(name){if(fx){scene.remove(fx);fx=null;}fxName=name||'';if(!name)return;
  if(name==='tears'){fx=new THREE.Group();for(let i=0;i<6;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),GLOW);fx.add(d);}}
  if(name==='stars')fx=pts(200,[10,8,6],.08);
  if(name==='confetti'||name==='bills')fx=pts(name==='bills'?90:220,[8,8,4],name==='bills'?.14:.07);
  if(name==='hearts')fx=pts(26,[4,4,2],.35,heartTex);
  if(fx)scene.add(fx);}
function updateFx(t,tl){if(!fx)return;
  if(fxName==='tears'){const hp=new THREE.Vector3();hero.head.getWorldPosition(hp);fx.children.forEach((d,i)=>{const p=((tl*.8+i/6)%1);d.position.set(hp.x+(i%2?.13:-.13),hp.y-.1-p*1.2,hp.z+.3+p*.2);d.scale.setScalar(1-p*.6);});return;}
  const a=fx.geometry.attributes.position,b=fx.userData.base;const up=fxName==='hearts';
  for(let i=0;i<a.count;i++){let y=up?((b[i*3+1]+t*.6)%4)+.6:((((b[i*3+1]-t*(fxName==='bills'?1.2:1.8))%8)+8)%8);a.setY(i,y);a.setX(i,b[i*3]+Math.sin(t*1.5+i)*.2);}a.needsUpdate=true;}

// ---------- staging an action ----------
let cur=-1,cueCfg=null;
function stage(c){
  if(c.env!==envName){buildEnv(c.env);}
  setMood(c.mood);clearProps();buildFx(c.fx||(c.env==='rain'?'':''));
  if(car){scene.remove(car);car=null;}
  for(const k in seconds){seconds[k].root.visible=false;}
  const H=hero.root;H.position.set(0,0,0);H.rotation.set(0,0,0);scene.attach?scene.add(H):0;
  const A=c.act;
  if(A==='drive'){car=makeCar();scene.add(car);car.rotation.y=0;car.add(H);H.position.copy(car.seat);H.position.y=.55-.37;H.rotation.y=Math.PI/2;}
  else{scene.add(H);}
  if(['walk','run','carry'].includes(A))H.rotation.y=Math.PI/2;
  if(A==='climb'){H.rotation.y=Math.PI;}
  if(A==='lie'||A==='sleep'){H.rotation.z=-Math.PI/2;H.position.set(-1.3,.75,-.3);}
  if(A==='pushup'){H.rotation.x=Math.PI/2-.1;H.position.set(0,.45,-.9);}
  if(A==='lift'||A==='sitBench'||A==='type'||A==='eat'||A==='wake')H.position.y=0;
  // hand props
  const P=c.prop;
  if(P==='dumbbells'){const a=makeProp('dumbbell'),b=makeProp('dumbbell');a.rotation.y=b.rotation.y=Math.PI/2;hero.armL.hand.add(a);hero.armR.hand.add(b);props.a=a;props.b=b;}
  else if(P==='box'){const b=makeProp('box');b.position.set(0,1.45,.6);H.add(b);props.b=b;}
  else if(P&&P!=='laptop'){const p=makeProp(P);p.position.set(0,-.1,.08);hero.armR.hand.add(p);props.p=p;}
  // second person
  if(c.second){const k=c.second;if(!seconds[k]){seconds[k]=makeSecond(k);scene.add(seconds[k].root);}const S2=seconds[k];S2.root.visible=true;
    if(A==='hug'){H.position.set(-.42,0,0);H.rotation.y=.95;S2.root.position.set(.45,0,.05);S2.root.rotation.y=-.95;}
    else{H.position.x=-.9;H.rotation.y=.5;S2.root.position.set(.9,0,0);S2.root.rotation.y=-.5;}}
}
// camera framing per action: [dist, height, lookY, yaw]
const FRAME={lie:[6.4,3.4,1.4,1.05],drive:[7.5,2.8,1.1,.7],pushup:[6,2.4,.9,.55],sitSad:[4.6,1.4,.7,.3],kneel:[5,1.6,1,.3],climb:[6,3,2.2,.8],
  walk:[6.2,1.7,1.3,0],run:[6.4,1.6,1.3,0],carry:[6.2,1.8,1.4,.15],hug:[5,2,1.6,0],give:[5.6,2,1.5,0],point:[5.4,2,1.6,.2],wave:[6,2,1.5,0],jump:[7.2,2.2,1.6,0],celebrate:[6.4,2,1.7,0]};
// ---------- cinematic camera: several shots per line, never the same shot twice in a row ----------
const SHOTS=['wide','hero','close','orbit','crane','track','dutch','top','ots','push'];
const PREF={lie:['top','wide','close','crane'],sleep:['top','wide','close'],drive:['track','wide','hero','close'],run:['track','hero','wide','dutch'],walk:['track','wide','ots','hero'],
  hug:['orbit','close','wide'],give:['ots','close','orbit'],celebrate:['hero','crane','orbit','wide'],dance:['orbit','hero','dutch','wide','crane'],sitSad:['top','close','dutch','wide'],
  kneel:['crane','close','top'],fall:['dutch','top','close'],lift:['hero','close','orbit'],pushup:['wide','close','hero'],box:['dutch','close','hero'],climb:['crane','hero','wide'],
  dua:['hero','crane','close'],think:['close','orbit','ots'],type:['ots','close','wide'],phone:['ots','close','top'],count:['close','ots','hero'],stress:['dutch','close','top']};
const plan=[];let lastShot='';
CUES.forEach((c,i)=>{const D=(CUES[i+1]?CUES[i+1].s:END)-c.s;const n=Math.max(1,Math.min(3,Math.round(D/2.1)));const pref=PREF[c.act]||SHOTS;c.shots=[];
  for(let k=0;k<n;k++){let sh,tries=0;do{sh=(k===0?pref:SHOTS)[(i*7+k*3+tries)%((k===0?pref:SHOTS).length)];tries++;}while(sh===lastShot&&tries<12);c.shots.push(sh);lastShot=sh;}});
function camAt(c,tl,D,ci){
  const n=c.shots.length,sd=D/n,si=Math.min(n-1,Math.floor(tl/sd)),u=clamp((tl-si*sd)/sd),e=ease(u),sh=c.shots[si];
  window.__shotCut=tl-si*sd; // time since the last cut (for the flash)
  const head=new THREE.Vector3();hero.head.getWorldPosition(head);
  const bx=c.act==='drive'&&car?car.position.x:hero.root.position.x+((c.act==='lie'||c.act==='sleep')?1.0:0);
  const body=new THREE.Vector3(bx,c.act==='lie'||c.act==='sleep'?.9:1.25,hero.root.position.z);
  const side=(ci+si)%2?1:-1;let pos,look=body.clone(),fov=38,roll=0;
  const at=(yaw,dist,h)=>new THREE.Vector3(look.x+Math.sin(yaw)*dist,h,look.z+Math.cos(yaw)*dist);
  const big=['drive','lie','sleep','pushup','hug','give'].includes(c.act)?1.5:1;
  switch(sh){
    case 'wide':  look.y-=.5;pos=at(.25*side,lerp(9.5,8.2,e)*big,lerp(2.6,2.3,e));fov=40;break;
    case 'hero':  look=head.clone().lerp(body,.5);look.y-=.35;pos=at(.35*side,lerp(5.6,4.8,e)*big,.45);fov=44;break;
    case 'close': look=head.clone();look.y-=.35;pos=at(.2*side+Math.sin(tl*.6)*.05,lerp(4.0,3.4,e)*big,head.y+.1);fov=36;break;
    case 'orbit': look.y-=.35;pos=at(side*(-.9+e*1.6),6.2*big,1.9);fov=38;break;
    case 'crane': look=body.clone().lerp(head,e*.5);look.y-=.4;pos=at(.4*side,6.4*big,lerp(.6,4.6,e));fov=40;break;
    case 'track': look.y-=.35;pos=at(side*Math.PI/2,6.6*big,1.4);pos.x+=lerp(-1.2,1.2,e)*side;look.x+=lerp(-.6,.6,e)*side;fov=40;break;
    case 'dutch': look=head.clone().lerp(body,.5);look.y-=.45;pos=at(.6*side,lerp(5.6,4.8,e)*big,1.9);fov=40;roll=.22*side;break;
    case 'top':   look.y-=.2;pos=new THREE.Vector3(look.x+Math.sin(e*.8)*.3,lerp(9.5,8,e)*(big>1?1.1:1),look.z+.6);fov=40;break;
    case 'ots':   look=head.clone().lerp(body,.4);look.y-=.45;pos=at(Math.PI*.75*side,4.6*big,head.y+.4);fov=40;break;
    default:      look.y-=.4;pos=at(.15*side,lerp(7.6,4.6,ease(e*e))*big,lerp(2,2.1,e));fov=38;
  }
  // his CapCut punch on the keyword (pure zoom on top of the shot)
  const kt=c.kwPos*D,pk=c.kw?Math.exp(-Math.pow((tl-kt)/.35,2))*.22:0;
  cam.fov=fov*(1-pk);cam.updateProjectionMatrix();
  cam.position.copy(pos);cam.up.set(0,1,0);cam.lookAt(look);if(roll)cam.rotateZ(roll);cam.updateMatrixWorld();
}
// ---------- captions ----------
const capEl=document.getElementById('cap')||document.createElement('div');let lastCap=-1;
function captions(T,ci){
  const c=CUES[ci];if(!c||T>c.e+.3){capEl.style.opacity=0;window.__cap=null;return;}capEl.style.opacity=1;
  const words=c.text.split(/\s+/).filter(Boolean);
  if(lastCap!==ci){capEl.innerHTML='';words.forEach(w=>{const s=document.createElement('span');s.textContent=w;if(c.kw&&w.toLowerCase().includes(c.kw.split(' ')[0]))s.className='kw';capEl.appendChild(s);});lastCap=ci;}
  const per=(c.e-c.s)/words.length;window.__cap={words,on:Math.min(words.length-1,Math.floor((T-c.s)/per)),kw:c.kw,act:c.act,pop:ease(seg(T,c.s,c.s+.15))};[...capEl.children].forEach((s,j)=>{const on=T>=c.s+j*per;s.style.opacity=on?1:.35;s.classList.toggle('on',on&&T<c.s+(j+1)*per);});
  capEl.style.transform=`scale(${.88+.12*ease(seg(T,c.s,c.s+.15))})`;
}
// ---------- frame ----------
window.END=END;
window.setT=(T)=>{
  let ci=CUES.findIndex((c,i)=>T>=c.s&&(i===CUES.length-1||T<CUES[i+1].s));if(ci<0)ci=0;
  const c=CUES[ci];if(ci!==cur){cur=ci;stage(c);}
  const tl=T-c.s,D=(CUES[ci+1]?CUES[ci+1].s:END)-c.s;
  pose(hero,(ACT[c.act]||ACT.dance)(tl));if(c.act==='dance'||c.act==='glide')hero.root.rotation.y=Math.sin(tl*1.2)*.5;
  crew.forEach((cr,i)=>{cr.root.visible=DANCER&&['dance','hatTip','glide','leanKick','toeStand','freeze'].includes(c.act);if(cr.root.visible)pose(cr,ACT[(i?'dance':'glide')](tl+i*.25));});
  if(c.second&&seconds[c.second]){const S2=seconds[c.second];pose(S2,c.act==='hug'?ACT.hug(tl+.5):c.act==='give'?{aL:[-1.1,.2,0,-.4],aR:[-1.1,.2,0,-.4]}:ACT.idle(tl));if(c.act==='hug')S2.neck.rotation.z=.15;}
  if(car){car.position.x=0;car.wheels.forEach(w=>w.rotation.z=-T*8);car.steer.rotation.z=Math.sin(T*1.3)*.4;}
  movers.forEach(m=>m(T,c));updateFx(T,tl);
  if(car&&envName==='road'){env.children[1]&&(env.children[1].position.x=-((T*9)%6.4));}
  camAt(c,tl,D,ci);
  // glitch burst on each cut: stronger RGB split + random dropouts
  const burst=Math.max(1-seg(tl,0,.28),.55*(1-seg(window.__shotCut??9,0,.16)));
  if(RGB)hero.parts.forEach((p,i)=>{p.visible=burst>.05?((i*7+Math.floor(T*30))%5!==0):((i*13+Math.floor(T*30))%97!==0);});
  window.__burst=burst;canvas.style.transform=burst>.05&&false?`translateX(${(Math.sin(T*90)*10*burst).toFixed(1)}px)`:'none';
  R.clear();if(!RGB){R.render(scene,cam);}else renderRGB(R,scene,cam,.03+burst*.12+Math.abs(Math.sin(T*1.7))*.01);
  captions(T,ci);
};
window.ready=true;window.setT(0);
