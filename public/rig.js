// "Signal" — Unbroken Mind glitch light-figure rig (outline-only, RGB split)
import * as THREE from 'three';
export {THREE};

export const FILL = new THREE.MeshBasicMaterial({color:0x000000});
export const LINE = new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide});
export const GLOW = new THREE.MeshBasicMaterial({color:0xffffff});

// outline-only part: black body + white back-face hull
export function part(geo,s=1.08){const m=new THREE.Mesh(geo,FILL);const h=new THREE.Mesh(geo,LINE);h.scale.setScalar(s);m.add(h);return m;}
const cap=(r,l)=>part(new THREE.CapsuleGeometry(r,Math.max(.01,l),6,16),1.13);
const sph=(r)=>part(new THREE.SphereGeometry(r,32,20),1.07);
const ring=(r,t=.016)=>new THREE.Mesh(new THREE.TorusGeometry(r,t,8,64),GLOW);

function limb(parent,x,y,len,r){const p=new THREE.Group();p.position.set(x,y,0);parent.add(p);
  const m=cap(r,len-r*2);m.position.y=-len/2;p.add(m);const e=new THREE.Group();e.position.y=-len;p.add(e);return {p,e};}

export function makeSignal(){
  const root=new THREE.Group();
  const hips=new THREE.Group();hips.position.y=.92;root.add(hips);
  const spine=new THREE.Group();hips.add(spine);
  const torso=cap(.3,.34);torso.position.y=.37;torso.scale.set(1.08,1,.85);spine.add(torso);
  const pelvis=cap(.25,.1);pelvis.rotation.z=Math.PI/2;pelvis.position.y=.03;spine.add(pelvis);
  // hoodie details: zipper line + tree mark
  const zip=new THREE.Mesh(new THREE.BoxGeometry(.012,.5,.012),GLOW);zip.position.set(0,.36,.27);spine.add(zip);
  const tree=new THREE.Group();tree.position.set(.12,.48,.27);spine.add(tree);
  const br=(x,y,a,l,d)=>{if(!d)return;const s=new THREE.Mesh(new THREE.BoxGeometry(.008,l,.008),GLOW);const x2=x+Math.sin(a)*l,y2=y+Math.cos(a)*l;s.position.set((x+x2)/2,(y+y2)/2,0);s.rotation.z=-a;tree.add(s);br(x2,y2,a-.5,l*.7,d-1);br(x2,y2,a+.5,l*.7,d-1);};
  br(0,-.06,0,.05,4);
  const neck=new THREE.Group();neck.position.y=.74;spine.add(neck);
  const head=new THREE.Group();head.position.y=.36;neck.add(head);
  // dome + brim ring + cone jaw (from the reference silhouette)
  const dome=part(new THREE.SphereGeometry(.38,32,16,0,Math.PI*2,0,Math.PI/2),1.06);dome.position.y=.06;head.add(dome);
  const brim=ring(.5,.02);brim.rotation.x=Math.PI/2;brim.position.y=.06;head.add(brim);
  const brim2=ring(.385,.014);brim2.rotation.x=Math.PI/2;brim2.position.y=.06;head.add(brim2);
  const jaw=part(new THREE.ConeGeometry(.38,.42,32,1,true),1.05);jaw.rotation.x=Math.PI;jaw.position.y=-.15;head.add(jaw);
  const jawFill=new THREE.Mesh(new THREE.CircleGeometry(.38,32),FILL);jawFill.rotation.x=-Math.PI/2;jawFill.position.y=.06;head.add(jawFill);
  const top=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),GLOW);top.position.y=.42;head.add(top);
  const eyes=[-1,1].map(s=>{const e=new THREE.Mesh(new THREE.CapsuleGeometry(.03,.05,4,8),GLOW);e.position.set(s*.13,-.04,.3);head.add(e);return e;});
  const mouth=new THREE.Mesh(new THREE.BoxGeometry(.12,.012,.01),GLOW);mouth.position.set(0,-.2,.24);head.add(mouth);
  const B={root,hips,spine,neck,head,torso,eyes,mouth,parts:[]};
  const arm=s=>{const u=limb(spine,s*.36,.62,.36,.095);const l=limb(u.e,0,0,.34,.09);const h=sph(.11);h.position.y=-.05;l.e.add(h);u.p.rotation.z=s*.1;return {sh:u.p,el:l.p,hand:l.e};};
  const leg=s=>{const u=limb(hips,s*.15,0,.45,.12);const l=limb(u.e,0,0,.42,.11);
    const shoe=part(new THREE.BoxGeometry(.22,.13,.4),1.08);shoe.position.set(0,-.02,.08);l.e.add(shoe);
    const sole=new THREE.Mesh(new THREE.BoxGeometry(.23,.015,.41),GLOW);sole.position.set(0,-.09,.08);l.e.add(sole);return {hip:u.p,knee:l.p,foot:l.e};};
  B.armL=arm(1);B.armR=arm(-1);B.legL=leg(1);B.legR=leg(-1);
  root.traverse(o=>{if(o.isMesh&&o.material!==LINE)B.parts.push(o);});
  return B;
}

// a = [forward(neg), out, twist, elbow(neg=bend fwd), elbowOut]; l = [hipFwd(neg), out, knee]
export function pose(B,p){
  const s=(o,k,v)=>{if(v!==undefined)o.rotation[k]=v;};
  s(B.spine,'x',p.spine||0);s(B.spine,'z',p.spineZ||0);s(B.spine,'y',p.spineY||0);
  s(B.neck,'x',p.head||0);s(B.neck,'y',p.headY||0);s(B.neck,'z',p.headZ||0);
  const aL=p.aL||[0,.1],aR=p.aR||[0,.1],lL=p.lL||[0,0,0],lR=p.lR||[0,0,0];
  B.armL.sh.rotation.set(aL[0],aL[2]||0,aL[1]);B.armL.el.rotation.set(aL[3]||0,0,aL[4]||0);
  B.armR.sh.rotation.set(aR[0],-(aR[2]||0),-aR[1]);B.armR.el.rotation.set(aR[3]||0,0,-(aR[4]||0));
  B.legL.hip.rotation.set(lL[0],0,lL[1]||0);B.legL.knee.rotation.x=lL[2]||0;
  B.legR.hip.rotation.set(lR[0],0,-(lR[1]||0));B.legR.knee.rotation.x=lR[2]||0;
  B.hips.position.y=p.hipY??.92;
}
const S=Math.sin,C=Math.cos;
// action library: t = seconds. every function returns a pose object
export const ACT={
  idle:t=>({spine:S(t*1.6)*.015,head:S(t*.9)*.04,aL:[.05,.12,0,-.1],aR:[.05,.12,0,-.1]}),
  walk:t=>{const f=t*6,s=S(f);return {spine:.05,aL:[s*.5,.08,0,-.3],aR:[-s*.5,.08,0,-.3],lL:[-s*.45,0,.1+Math.max(0,C(f))*.6],lR:[s*.45,0,.1+Math.max(0,-C(f))*.6],hipY:.92+Math.abs(s)*.03};},
  run:t=>{const f=t*10,s=S(f);return {spine:.3,head:-.15,aL:[s*1.1,.1,0,-1.5],aR:[-s*1.1,.1,0,-1.5],lL:[-s*.95-.2,0,.6+Math.max(0,C(f))*1],lR:[s*.95-.2,0,.6+Math.max(0,-C(f))*1],hipY:.92+Math.abs(s)*.1};},
  sitSad:t=>({spine:.32,head:.35+S(t*6)*.02,aL:[-1.1,.1,0,-1.5,-.4],aR:[-1.1,.1,0,-1.5,-.4],lL:[-1.75,.08,2.35],lR:[-1.75,.08,2.35],hipY:.3}),
  sitChair:t=>({spine:.05,aL:[-.5,.15,0,-.6],aR:[-.5,.15,0,-.6],lL:[-1.57,.08,1.57],lR:[-1.57,.08,1.57],hipY:.58}),
  drive:t=>{const w=S(t*1.3)*.12;return {spine:-.12,head:-.05,aL:[-1.15+w,.25,0,-.45,-.3],aR:[-1.15-w,.25,0,-.45,-.3],lL:[-1.45,.1,1.2],lR:[-1.35,.1,1.05],hipY:.55};},
  lift:t=>{const c=(S(t*3.2)+1)/2,d=(S(t*3.2+Math.PI)+1)/2;return {spine:.1,aL:[-.3,.15,0,-.3-d*2],aR:[-.3,.15,0,-.3-c*2],lL:[-1.5,.25,1.5],lR:[-1.5,.25,1.5],hipY:.6};},
  celebrate:t=>{const p=Math.abs(S(t*4.5));return {spine:-.08,head:-.2,aL:[-.2,2.6+p*.3,0,-.2],aR:[-.2,2.6+p*.3,0,-.2],hipY:.92+p*.08};},
  point:t=>({spine:.02,headY:.15,aR:[-1.5,.2,0,-.05],aL:[.1,.15,0,-.3]}),
  think:t=>({spine:.05,head:.12,aR:[-1.1,.1,0,-2.3],aL:[-.7,.15,0,-1.4,-.4]}),
  carry:t=>{const f=t*5,s=S(f);return {spine:.04,aL:[-1.15,.32,0,-.55,-.4],aR:[-1.15,.32,0,-.55,-.4],lL:[-s*.45,0,.2+Math.max(0,C(f))*.5],lR:[s*.45,0,.2+Math.max(0,-C(f))*.5]};},
  hug:t=>({spine:.08,head:.1,headZ:-.15,aL:[-1.35,.1,0,-1.2,-.2],aR:[-1.2,.1,0,-1.4,-.2]}),
  lie:t=>({spine:0,head:-.1,aR:[-2.3,0,0,-2.2],aL:[-.5,.2,0,-.4],lL:[-.2,0,.3],lR:[-.1,0,.2]}),
  pushup:t=>{const k=(S(t*3)+1)/2;return {aL:[-1.57,.25,0,-k*1.2],aR:[-1.57,.25,0,-k*1.2]};},
  phone:t=>({spine:.1,head:.4,aR:[-1.0,.1,0,-1.9],aL:[-.8,.15,0,-1.6,-.5]}),
  talk:t=>{const g=S(t*2.2);return {spine:.02,head:S(t*1.7)*.06,headY:S(t*.8)*.12,aR:[-.7+g*.25,.25,0,-.9-g*.3],aL:[-.4-g*.2,.2,0,-.8+g*.2]};},
  stress:t=>({spine:.15,head:.35+S(t*5)*.03,aL:[-2.5,.55,0,-1.9],aR:[-2.5,.55,0,-1.9]}),
  dua:t=>({spine:-.03,head:.15,aL:[-1.2,.35,0,-.6,.3],aR:[-1.2,.35,0,-.6,.3]}),
  kneel:t=>({spine:.25,head:.35,aL:[0,.12,0,-.2],aR:[0,.12,0,-.2],lL:[-1.57,.1,1.57],lR:[.1,.1,1.57],hipY:.5}),
  fall:t=>({spine:.6,head:.3,aL:[-1.4,.4,0,-.5],aR:[-1.4,.4,0,-.5],lL:[-.1,.1,.4],lR:[.1,.1,.6]}),
  jump:t=>{const p=Math.abs(S(t*3.2));return {spine:-.05,head:-.25,aL:[-.3,2.4*p+.2,0,-.2],aR:[-.3,2.4*p+.2,0,-.2],lL:[-.6*p,.1,1.0*p],lR:[-.6*p,.1,1.0*p],hipY:.92+p*.55};},
  box:t=>{const p=(S(t*7)+1)/2,q=1-p;return {spine:.12,head:-.05,aL:[-1.5-p*.1,.15,0,-1.9+p*1.6],aR:[-1.5-q*.1,.15,0,-1.9+q*1.6],lL:[-.25,.15,.3],lR:[.25,.15,.2],hipY:.86};},
  angry:t=>({spine:.08,head:-.05+S(t*9)*.02,aL:[-.2,.35,0,-1.4,.3],aR:[-.2,.35,0,-1.4,.3],lL:[0,.15,0],lR:[0,.15,0]}),
  shout:t=>({spine:-.15,head:-.45,aL:[-.4,.6,0,-.4],aR:[-.4,.6,0,-.4],lL:[0,.18,0],lR:[0,.18,0]}),
  read:t=>({spine:.1,head:.45,aL:[-1.1,.08,0,-1.1,-.2],aR:[-1.1,.08,0,-1.1,-.2]}),
  type:t=>{const y=S(t*14)*.12;return {spine:.12,head:.15,aL:[-.95,.18,0,-.7+y,-.3],aR:[-.95,.18,0,-.7-y,-.3],lL:[-1.57,.1,1.57],lR:[-1.57,.1,1.57],hipY:.58};},
  wave:t=>({spine:0,headY:.15,aR:[-.2,2.4,0,-.4+S(t*8)*.4],aL:[.05,.12,0,-.1]}),
  clap:t=>{const c=Math.abs(S(t*8));return {spine:0,head:-.1,aL:[-1.2,.15+c*.35,0,-.9,-.5],aR:[-1.2,.15+c*.35,0,-.9,-.5]};},
  shrug:t=>({spine:0,headZ:.15,aL:[-.2,.5,0,-1.6,.8],aR:[-.2,.5,0,-1.6,.8]}),
  lookUp:t=>({spine:-.12,head:-.6,aL:[.05,.2,0,-.1],aR:[.05,.2,0,-.1]}),
  sleep:t=>({spine:0,head:.1,aL:[-.1,.15,0,-.3],aR:[-.1,.15,0,-.3],lL:[-.1,0,.2],lR:[-.15,0,.3]}),
  wake:t=>{const k=Math.min(1,t/1.2);return {spine:-.1*k,head:-.2,aL:[-.3,2.0*k+.2,0,-.6],aR:[-.3,2.0*k+.2,0,-.6],lL:[-1.57,.1,1.57],lR:[-1.57,.1,1.57],hipY:.58};},
  climb:t=>{const f=t*5,s=S(f);return {spine:.15,aL:[s*.6,.1,0,-.5],aR:[-s*.6,.1,0,-.5],lL:[-.6-s*.5,0,.9+s*.4],lR:[-.6+s*.5,0,.9-s*.4]};},
  dance:t=>{const f=t*6,s=S(f),c=C(f);return {spine:s*.12,spineY:s*.3,head:c*.1,aL:[-.4+s*.8,1.2+c*.6,0,-1.2],aR:[-.4-s*.8,1.2-c*.6,0,-1.2],lL:[-.3*Math.max(0,s),.2,.6*Math.max(0,s)],lR:[-.3*Math.max(0,-s),.2,.6*Math.max(0,-s)],hipY:.9+Math.abs(s)*.05};},
  eat:t=>{const k=(S(t*2.5)+1)/2;return {spine:.08,head:.1,aR:[-.6-k*.6,.15,0,-1.2-k*.9],aL:[-.6,.15,0,-1.2],lL:[-1.57,.1,1.57],lR:[-1.57,.1,1.57],hipY:.58};},
  count:t=>{const k=S(t*10)*.1;return {spine:.12,head:.35,aL:[-.9,.15,0,-1.3,-.4],aR:[-.9+k,.25,0,-1.5,-.3]};},
  give:t=>({spine:.05,head:.05,aR:[-1.35,.05,0,-.15],aL:[.05,.12,0,-.2]}),
  sitBench:t=>({spine:.25,head:.25,aL:[-.6,.15,0,-.6,-.2],aR:[-.6,.15,0,-.6,-.2],lL:[-1.57,.12,1.57],lR:[-1.57,.12,1.57],hipY:.58}),
};

export function makeCar(){
  const g=new THREE.Group();
  const EM=new THREE.LineBasicMaterial({color:0xffffff});
  const edge=(geo,x,y,z)=>{const l=new THREE.LineSegments(new THREE.EdgesGeometry(geo,20),EM);l.position.set(x,y,z);g.add(l);return l;};
  // body shell: lathe-like profile extruded along z
  const sh=new THREE.Shape();sh.moveTo(-2.1,.35);sh.lineTo(2.1,.35);sh.lineTo(2.15,.95);sh.lineTo(.9,1.12);sh.lineTo(.35,1.75);sh.lineTo(-1.3,1.78);sh.lineTo(-1.95,1.15);sh.lineTo(-2.1,1.05);sh.closePath();
  const ex=new THREE.ExtrudeGeometry(sh,{depth:1.9,bevelEnabled:false});ex.translate(0,0,-.95);edge(ex,0,0,0);
  edge(new THREE.BoxGeometry(1.4,.5,1.92),-.45,1.42,0);
  
  g.wheels=[];[[-1.35,.95],[1.35,.95],[-1.35,-.95],[1.35,-.95]].forEach(([x,z])=>{const w=part(new THREE.CylinderGeometry(.42,.42,.3,28),1.06);w.rotation.x=Math.PI/2;w.position.set(x,.42,z);g.add(w);
    const sp=new THREE.Mesh(new THREE.BoxGeometry(.6,.03,.02),GLOW);sp.position.set(x,.42,z+Math.sign(z)*.17);g.add(sp);g.wheels.push(sp);});
  [-.6,.6].forEach(z=>{const hl=new THREE.Mesh(new THREE.BoxGeometry(.05,.14,.4),GLOW);hl.position.set(2.11,.85,z);g.add(hl);});
  const wheel=ring(.2,.025);wheel.position.set(.32,1.25,.38);wheel.rotation.y=Math.PI/2;wheel.rotation.x=.4;g.add(wheel);g.steer=wheel;
  g.seat=new THREE.Vector3(-.35,.55,.38);
  return g;
}

// RGB split render: three passes with channel masks and small camera shifts
export function renderRGB(renderer,scene,cam,amt=.035){
  const gl=renderer.getContext();
  const passes=[[true,false,false,amt,amt*.3],[false,true,false,0,0],[false,false,true,-amt,-amt*.3]];
  const p0=cam.position.clone();
  for(const [r,g,b,dx,dy] of passes){
    renderer.clearDepth();gl.colorMask(r,g,b,true);
    cam.position.copy(p0);cam.translateX(dx);cam.translateY(dy);cam.updateMatrixWorld();
    renderer.render(scene,cam);
  }
  gl.colorMask(true,true,true,true);cam.position.copy(p0);cam.updateMatrixWorld();
}

// ---------- DANCER: Neon Fedora Dancer + backup crew (dance skill palette) ----------
const ICE=0xdff3ff, EMBER=0xff8a1f, GOLD=0xffc74a;
const lineOf=c=>new THREE.MeshBasicMaterial({color:c,side:THREE.BackSide});
const glowOf=c=>new THREE.MeshBasicMaterial({color:c});
function partC(geo,s,lm){const m=new THREE.Mesh(geo,FILL);const h=new THREE.Mesh(geo,lm);h.scale.setScalar(s);m.add(h);return m;}
function rigBody(lm){
  const cap=(r,l)=>partC(new THREE.CapsuleGeometry(r,Math.max(.01,l),6,16),1.13,lm);
  const sph=r=>partC(new THREE.SphereGeometry(r,32,20),1.07,lm);
  const limbC=(parent,x,y,len,r)=>{const p=new THREE.Group();p.position.set(x,y,0);parent.add(p);const m=cap(r,len-r*2);m.position.y=-len/2;p.add(m);const e=new THREE.Group();e.position.y=-len;p.add(e);return {p,e,m};};
  const root=new THREE.Group(),hips=new THREE.Group();hips.position.y=.92;root.add(hips);
  const spine=new THREE.Group();hips.add(spine);
  const torso=cap(.3,.34);torso.position.y=.37;torso.scale.set(1.08,1,.85);spine.add(torso);
  const pelvis=cap(.25,.1);pelvis.rotation.z=Math.PI/2;pelvis.position.y=.03;spine.add(pelvis);
  const neck=new THREE.Group();neck.position.y=.74;spine.add(neck);
  const head=new THREE.Group();head.position.y=.33;neck.add(head);
  const skull=sph(.3);head.add(skull);
  const B={root,hips,spine,neck,head,torso,eyes:[],parts:[]};
  const arm=s=>{const u=limbC(spine,s*.36,.62,.36,.095);const l=limbC(u.e,0,0,.34,.09);const h=sph(.1);h.position.y=-.05;l.e.add(h);u.p.rotation.z=s*.1;return {sh:u.p,el:l.p,hand:l.e,up:u.m,lo:l.m};};
  const leg=s=>{const u=limbC(hips,s*.15,0,.45,.12);const l=limbC(u.e,0,0,.42,.11);const shoe=partC(new THREE.BoxGeometry(.2,.11,.42),1.08,lm);shoe.position.set(0,-.03,.09);l.e.add(shoe);return {hip:u.p,knee:l.p,foot:l.e,up:u.m,lo:l.m};};
  B.armL=arm(1);B.armR=arm(-1);B.legL=leg(1);B.legR=leg(-1);
  return B;
}
function fedora(head,lm,band){
  const hat=new THREE.Group();hat.position.y=.12;hat.rotation.x=.18;head.add(hat); // tilted forward: face stays in shadow
  const crown=partC(new THREE.CylinderGeometry(.27,.33,.32,28),1.05,lm);crown.position.y=.16;hat.add(crown);
  const dent=new THREE.Mesh(new THREE.TorusGeometry(.12,.012,6,24),glowOf(ICE));dent.rotation.x=Math.PI/2;dent.position.y=.325;hat.add(dent);
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.56,.56,.025,40),FILL);hat.add(brim);
  const edge=new THREE.Mesh(new THREE.TorusGeometry(.56,.02,8,64),glowOf(ICE));edge.rotation.x=Math.PI/2;hat.add(edge);
  if(band){for(let i=0;i<18;i++){const a=i/18*Math.PI*2;const d=new THREE.Mesh(new THREE.SphereGeometry(.026,8,6),glowOf(band));d.position.set(Math.sin(a)*.335,.045,Math.cos(a)*.335);hat.add(d);}}
  return hat;
}
const tube=(len,c,x,y,z,rz=0)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,len,6),glowOf(c));m.position.set(x,y,z);m.rotation.z=rz;return m;};
export function makeDancer(variant='classic'){
  const outline=variant==='ember'?EMBER:ICE, tieC=variant==='ember'?ICE:variant==='gold'?GOLD:EMBER;
  const lm=lineOf(outline);const B=rigBody(lm);
  fedora(B.head,lm,EMBER);
  const S=B.spine;
  // lapels + hem
  S.add(tube(.42,outline,.1,.5,.27,.35));S.add(tube(.42,outline,-.1,.5,.27,-.35));S.add(tube(.6,outline,0,.04,.26,Math.PI/2));
  // pixel LED tie
  for(let r=0;r<7;r++)for(let c=0;c<(r<5?3:2);c++){const d=new THREE.Mesh(new THREE.BoxGeometry(.028,.028,.01),glowOf(tieC));d.position.set((c-(r<5?1:.5))*.034,.62-r*.055,.285);S.add(d);}
  // chest pocket LEDs
  for(let i=0;i<4;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.014,6,4),glowOf(EMBER));d.position.set(-.13-i*.02,.5+(i%2)*.012,.27);S.add(d);}
  // neon trouser stripes (front of each leg)
  [B.legL,B.legR].forEach(L=>{L.up.add(tube(.4,outline,0,0,.13));L.lo.add(tube(.38,outline,0,0,.12));});
  // sleeve cuffs
  [B.armL,B.armR].forEach(A=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.1,.012,6,20),glowOf(outline));r.rotation.x=Math.PI/2;r.position.y=-.14;A.lo.add(r);});
  B.root.traverse(o=>{if(o.isMesh&&o.material!==lm)B.parts.push(o);});B.isDancer=true;
  return B;
}
export function makeCrew(){
  const lm=lineOf(ICE);const B=rigBody(lm);fedora(B.head,lm,null);const S=B.spine;
  for(let i=-2;i<=2;i++){const t=tube(.55,EMBER,i*.09,.38,.27-Math.abs(i)*.02);S.add(t);}
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.02,8,6),glowOf(GOLD));b.position.set(0,.5-i*.12,.29);S.add(b);}
  const bow=new THREE.Group();bow.position.set(0,.68,.27);S.add(bow);[-1,1].forEach(s=>{const w=new THREE.Mesh(new THREE.ConeGeometry(.05,.09,4),glowOf(GOLD));w.rotation.z=s*Math.PI/2;w.position.x=s*.045;bow.add(w);});
  [B.legL,B.legR].forEach(L=>{L.up.add(tube(.4,EMBER,0,0,.13));L.lo.add(tube(.38,EMBER,0,0,.12));});
  B.root.traverse(o=>{if(o.isMesh&&o.material!==lm)B.parts.push(o);});
  return B;
}
// extra dance moves for the dancer
Object.assign(ACT,{
  hatTip:t=>({spine:-.05,head:.2,aR:[-2.5,.3,0,-1.6],aL:[.1,.2,0,-.3],lL:[0,.1,0],lR:[-.15,.05,.3]}),
  leanKick:t=>{const k=(Math.sin(t*4)+1)/2;return {spine:-.35,head:-.2,aL:[.6,.5,0,-.4],aR:[.6,.5,0,-.4],lL:[0,.08,.2],lR:[-1.3*k,.1,.2*k]};},
  toeStand:t=>({spine:-.05,head:.1,aL:[-.2,.4,0,-1.3,.4],aR:[-.2,.4,0,-1.3,.4],lL:[.15,.05,.1],lR:[.15,.05,.1],hipY:1.0}),
  glide:t=>{const f=t*3.5,s=Math.sin(f);return {spine:.05,aL:[s*.4,.2,0,-.6],aR:[-s*.4,.2,0,-.6],lL:[-Math.max(0,s)*.3,0,Math.max(0,s)*.5],lR:[-Math.max(0,-s)*.3,0,Math.max(0,-s)*.5]};},
  freeze:t=>({spine:.1,head:-.1,aR:[-1.57,0,0,0],aL:[-.3,1.2,0,-1.5],lL:[-.3,.25,.4],lR:[.2,.25,0]}),
});
