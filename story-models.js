import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Reusable hard-surface models. Each record has its own dimensions, wear and markings.
export function makeArtifact(record) {
  let seed=record.id*7919+31;
  const random=()=>{seed=seed*16807%2147483647;return (seed-1)/2147483646;};
  const root=new THREE.Group();root.name=record.name;
  const palette=[0x465960,0x536267,0x48544e,0x655b4b,0x4c5359];
  const body=new THREE.MeshStandardMaterial({color:palette[record.id%palette.length],roughness:.73,metalness:.32});
  const trim=new THREE.MeshStandardMaterial({color:0x829097,roughness:.39,metalness:.77});
  const rubber=new THREE.MeshStandardMaterial({color:0x20292d,roughness:.87});
  const glass=new THREE.MeshStandardMaterial({color:0x29434c,roughness:.17,metalness:.54});
  const amber=new THREE.MeshStandardMaterial({color:0xd4b57e,emissive:0x68421b,emissiveIntensity:.38,roughness:.43});
  const paper=new THREE.MeshStandardMaterial({color:0xbcb9a5,roughness:.94});
  const ink=new THREE.MeshStandardMaterial({color:0x49545a,roughness:.91});
  function part(geo,mat,x=0,y=0,z=0,parent=root){
    const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
  }
  function box(x,y,z,w,h,d,mat=body,r=.035,parent=root){
    return part(r>0?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)):new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);
  }
  function cyl(x,y,z,r,h,mat=trim,axis='y',parent=root){
    const o=part(new THREE.CylinderGeometry(r,r,h,24),mat,x,y,z,parent);
    if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o;
  }
  function ring(x,y,z,r,t,mat=trim,axis='z'){
    const o=part(new THREE.TorusGeometry(r,t,8,32),mat,x,y,z);
    if(axis==='y')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o;
  }
  function screws(w,h,z,y=0){
    for(const x of [-w/2,w/2])for(const yy of [-h/2,h/2]){
      cyl(x,yy+y,z,.035,.025,trim,'z');
      box(x,yy+y,z+.015,.043,.009,.009,rubber,0);
    }
  }
  const digits=['ab cdef'.replace(' ',''),'bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abfgcd'];
  const seg={a:[0,.21,.18,.035],b:[.10,.11,.035,.18],c:[.10,-.11,.035,.18],d:[0,-.21,.18,.035],e:[-.10,-.11,.035,.18],f:[-.10,.11,.035,.18],g:[0,0,.18,.035]};
  function number(n,x,y,z,scale=.45){
    for(const ch of String(n)){
      for(const k of digits[+ch]){const [sx,sy,w,h]=seg[k];box(x+sx*scale,y+sy*scale,z,w*scale,h*scale,.018,amber,0);}
      x+=.29*scale;
    }
  }
  const name=record.name||'';
  let t=record.type;
  if(/창문/.test(name))t='window';
  else if(/발전기/.test(name)&&!/스위치/.test(name))t='generator';
  else if(/선반/.test(name))t='shelf';
  else if(/가방/.test(name))t='bag';
  else if(/지도/.test(name))t='map';
  else if(/시계/.test(name))t='clock';
  else if(/작업실|책상/.test(name))t='desk';
  else if(/텔레비전|감시 화면|경고 화면|관제 화면|관제 카메라/.test(name))t='monitor';
  else if(/차단기/.test(name))t='barrier';
  else if(/총|칼/.test(name))t='evidence';
  else if(/공구 상자/.test(name))t='tools';
  if(t==='window'){
    box(0,0,0,1.65,1.8,.16,body);
    box(0,0,.09,1.42,1.56,.035,glass);
    box(0,0,.13,.065,1.58,.07,trim);box(0,.13,.13,1.44,.055,.07,trim);
    box(0,-.89,.10,1.84,.12,.44,trim);
    for(let i=0;i<7;i++)box(-.62+i*.20,.64,.13,.16,.035,.03,rubber,0);
  }else if(t==='generator'){
    box(0,-.45,0,1.7,.17,1.05,trim);
    box(.15,0,0,1.15,.76,.82,body,.10);
    for(let i=0;i<8;i++)box(-.34+i*.135,.04,.43,.055,.52,.035,rubber,0);
    cyl(-.59,-.05,0,.28,.43,trim,'x');
    box(0,.43,0,1.60,.12,.88,body);
    for(const x of [-.77,.77])for(const z of [-.40,.40])box(x,0,z,.08,.88,.08,trim);
    box(.43,.12,.46,.28,.22,.05,glass);number(record.id,.33,.12,.50,.27);
    for(const x of [-.60,.60])cyl(x,-.58,0,.16,.20,rubber,'x');
  }else if(t==='shelf'){
    for(const x of [-.75,.75])for(const z of [-.39,.39])box(x,0,z,.09,1.85,.09,trim);
    for(const y of [-.82,-.24,.35,.88])box(0,y,0,1.60,.085,.86,body);
    box(-.36,-.04,0,.47,.34,.60,paper);box(.34,.57,0,.55,.36,.63,body);
  }else if(t==='bag'){
    box(0,-.02,0,1.12,1.40,.48,body,.20);
    box(0,-.28,.25,.87,.64,.19,rubber,.12);
    box(0,.01,.35,.71,.035,.04,trim);box(0,.72,0,.47,.12,.16,trim);
    for(const x of [-.42,.42])box(x,0,-.25,.13,1.15,.12,rubber,.05);
  }else if(t==='map'){
    box(0,0,0,1.68,.025,1.40,paper,.008);
    for(let i=0;i<6;i++)box(-.68+i*.27,.018,0,.018,.012,1.23,ink,0);
    for(let i=0;i<5;i++)box(0,.019,-.52+i*.26,1.48,.012,.018,ink,0);
    for(let i=0;i<4;i++)box(-.52+i*.34,.036,-.37+i*.23,.35,.018,.055,amber,0).rotation.y=-.59;
  }else if(t==='clock'){
    cyl(0,0,0,.77,.20,body,'z');cyl(0,0,.12,.66,.04,paper,'z');ring(0,0,.15,.70,.045);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      box(Math.sin(a)*.55,Math.cos(a)*.55,.16,.035,.12,.02,ink,0).rotation.z=-a;
    }
    box(.07,.21,.18,.05,.46,.035,ink).rotation.z=-.3;
    box(-.19,-.02,.19,.42,.04,.035,ink);cyl(0,0,.21,.06,.04,trim,'z');
  }else if(t==='desk'){
    box(0,.06,0,1.85,.14,1.10,body);
    for(const x of [-.76,.76])for(const z of [-.39,.39])box(x,-.43,z,.12,.91,.12,trim);
    box(.51,-.22,0,.54,.40,.85,body);box(-.34,.17,-.13,.67,.06,.75,paper);
    for(let i=0;i<5;i++)box(-.34,.205,-.39+i*.11,.47,.012,.018,ink,0);
    box(.45,.23,-.24,.36,.20,.29,glass);
  }else if(t==='monitor'){
    box(0,-.76,0,.80,.12,.56,trim);box(0,-.55,-.04,.16,.40,.17,trim);
    box(0,.10,0,1.68,1.18,.28,body,.08);box(0,.13,.15,1.48,.94,.035,glass);
    for(let i=0;i<8;i++)box(-.58+i*.16,.12,.175,.09,.025+random()*.16,.018,amber,0);
    cyl(.69,-.42,.17,.045,.035,amber,'z');
  }else if(t==='barrier'){
    for(const x of [-.72,.72]){
      box(x,-.18,0,.15,1.40,.18,body);box(x,-.86,0,.49,.10,.55,trim);
    }
    box(0,.22,0,1.68,.36,.16,body);
    for(let i=0;i<7;i++)box(-.67+i*.22,.22,.095,.09,.32,.025,amber,0).rotation.z=-.45;
    box(0,-.35,0,1.55,.09,.12,trim);
  }else if(t==='evidence'){
    box(0,0,0,1.58,.035,1.10,paper,.01);box(0,.03,-.22,1.48,.025,.53,body,.01);
    box(-.39,.052,.20,.55,.02,.29,ink,.01);number(record.id,-.20,.08,.27,.38);
  }else if(t==='tools'){
    box(0,-.48,0,1.6,.14,.95,body);
    for(const x of [-.76,.76])box(x,-.22,0,.08,.50,.95,trim);
    for(const z of [-.44,.44])box(0,-.22,z,1.6,.50,.08,body);
    box(0,.21,-.65,1.60,.11,.94,body).rotation.x=-.95;
    for(let i=0;i<3;i++)box(-.47+i*.42,-.34,0,.17,.15,.62,trim);
  }else if(t==='radio'){
    box(0,0,0,1.65,.88,.46);box(0,0,.25,1.48,.69,.04,rubber);
    for(let i=0;i<9;i++)box(-.39,-.26+i*.063,.29,.63,.025,.035,trim,0);
    box(.38,.14,.29,.47,.20,.04,glass);number(record.id,.24,.14,.325,.34);
    for(const x of [.23,.55])cyl(x,-.19,.33,.09,.10,trim,'z');
    cyl(-.55,.67,0,.035,.54,trim);cyl(-.55,1.04,0,.019,.26,rubber);screws(1.43,.65,.29);
  }else if(t==='watch'){
    box(0,0,0,.47,1.9,.14,rubber);
    for(let y=-.85;y<.9;y+=.16)box(0,y,.08,.39,.055,.025,trim,0);
    cyl(0,0,.08,.43,.20,body,'z');cyl(0,0,.19,.36,.04,paper,'z');ring(0,0,.22,.38,.032);
    for(let i=0;i<12;i++){let a=i*Math.PI/6;box(Math.sin(a)*.29,Math.cos(a)*.29,.225,.025,.065,.018,ink,0).rotation.z=-a;}
    box(.04,.10,.24,.035,.24,.025,ink,0).rotation.z=-.3;
    box(-.10,0,.25,.23,.025,.025,ink,0);cyl(.46,0,.07,.08,.14,trim,'x');
  }else if(t==='paper'){
    for(let i=0;i<4;i++){const o=box((random()-.5)*.07,i*.026,0,1.25, .022,1.65,paper,.008);o.rotation.y=(random()-.5)*.12;}
    for(let i=0;i<11;i++)box(0,.104,-.62+i*.12,.8+random()*.24,.008,.017,ink,0);
    box(-.23,.11,-.57,.48,.012,.13,ink,0);
  }else if(t==='sign'){
    cyl(0,-.35,0,.065,1.7,trim);box(0,-1.13,0,.58,.10,.56,body);
    box(0,.56,0,1.65,.85,.14);box(0,.56,.08,1.5,.70,.04,glass);
    number(record.id,-.55,.57,.12,.65);
    box(.34,.57,.13,.44,.045,.025,amber,0);
    for(const s of [-1,1])box(.51,.57+s*.055,.13,.20,.035,.025,amber,0).rotation.z=-s*.6;
  }else if(t==='terminal'||t==='panel'){
    box(0,0,0,1.46,1.12,.30);box(0,.12,.17,1.26,.78,.06,rubber);
    box(0,.17,.21,1.1,.52,.035,glass);number(record.id,-.36,.18,.245,.55);
    for(let i=0;i<6;i++)cyl(-.48+i*.19,-.38,.22,.048,.05,i===record.id%6?amber:trim,'z');
    screws(1.32,.96,.20);
    if(t==='terminal')box(0,-.65,-.04,1.25,.16,.65,body);
    else for(let i=0;i<5;i++)box(-.48+i*.24,.51,.17,.11,.025,.04,amber,0);
  }else if(t==='phone'){
    box(0,0,0,.74,1.45,.17,rubber,.10);box(0,0,.09,.64,1.30,.025,glass,.04);
    box(0,.57,.11,.20,.035,.02,trim);number(record.id,-.20,.08,.12,.5);
    cyl(0,-.58,.11,.055,.02,trim,'z');
  }else if(t==='cell'){
    for(let x=-1;x<=1;x++){
      cyl(x*.40,0,0,.18,1.15,body);
      cyl(x*.40,.54,0,.19,.10,trim);cyl(x*.40,-.54,0,.19,.10,trim);
      cyl(x*.40,.65,0,.085,.14,amber);
      box(x*.40,0,.18,.15,.52,.035,rubber);
    }
    box(0,-.48,0,1.32,.10,.44,trim);
  }else if(t==='crate'){
    box(0,0,0,1.55,.92,1.05);
    box(0,.45,0,1.62,.13,1.12,trim);
    for(const x of [-.57,.57]){
      box(x,0,.54,.12,.87,.06,trim);box(x,.54,0,.12,.06,1.04,trim);
      box(x,.22,.59,.16,.20,.08,rubber);
    }
    screws(1.35,.68,.55);number(record.id,-.12,0,.57,.43);
  }else if(t==='camera'){
    box(0,-.58,-.1,.65,.12,.55,trim);
    cyl(0,-.32,-.1,.09,.46,trim);
    const head=new THREE.Group();head.position.y=.18;head.rotation.y=(random()-.5)*.5;root.add(head);
    box(0,0,0,1.05,.58,.61,body,.09,head);
    box(0,.31,.10,1.12,.08,.78,trim,.025,head);
    cyl(0,0,.34,.23,.19,rubber,'z',head);cyl(0,0,.45,.17,.04,glass,'z',head);
  }else if(t==='key'){
    ring(0,.53,0,.32,.095,trim);
    box(0,-.12,0,.18,.95,.16,trim);
    for(let i=0;i<3;i++)box(.18,-.40+i*.19,0,.35,.12,.15,trim);
    cyl(0,.53,.09,.06,.04,amber,'z');
  }else if(t==='gate'){
    for(const x of [-.74,.74])box(x,0,0,.16,1.85,.22);
    box(0,.88,0,1.62,.16,.22);box(0,-.88,0,1.62,.13,.22);
    for(let x=-.54;x<.6;x+=.18)box(x,0,0,.055,1.65,.075,trim);
    box(0,-.25,.07,1.4,.10,.08,rubber);cyl(.58,-.25,.13,.065,.06,amber,'z');
  }else if(t==='car'||t==='boat'){
    const boat=t==='boat';
    const hull=part(new THREE.SphereGeometry(1,16,10),body,0,-.20,0);
    hull.scale.set(.65,boat ? .43 : .28,1.28);
    box(0,.04,0,1.13,.20,1.93,trim);
    box(0,.33,boat?-.25:0,.90,.53,1.02,body,.10);
    box(0,.37,.53,.76,.33,.055,glass);
    for(const x of [-.48,.48])box(x,.37,0,.045,.32,.83,glass);
    if(boat){cyl(0,.81,-.30,.035,.62,trim);box(0,1.08,-.3,.45,.12,.06,amber);}
    else for(const x of [-.64,.64])for(const z of [-.67,.67])cyl(x,-.18,z,.22,.17,rubber,'x');
  }else if(t==='room'){
    box(0,-.74,0,1.8,.14,1.45,body);
    box(0,-.06,-.68,1.8,1.38,.12,body);
    box(-.85,-.06,0,.12,1.38,1.4,body);
    box(.25,-.38,-.05,.92,.14,.66,trim);
    for(const x of [-.1,.6])box(x,-.56,-.05,.09,.34,.48,rubber);
    box(.28,-.20,-.14,.42,.22,.28,glass);
    box(-.35,.12,-.59,.55,.65,.06,glass);
  }
  // Small abrasions and screws vary between instances.
  if(!['paper','room','car','boat','key','watch'].includes(t)){
    for(let i=0;i<4;i++){
      const x=(random()-.5)*.9,y=(random()-.5)*.55;
      const scratch=box(x,y,.275,.04+random()*.09,.009,.012,trim,0);
      scratch.rotation.z=(random()-.5)*.8;
    }
  }
  root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(root),center=bounds.getCenter(new THREE.Vector3());
  const size=bounds.getSize(new THREE.Vector3());
  const scale=2.1/Math.max(size.x,size.y,size.z);
  root.position.copy(center).multiplyScalar(-scale);root.scale.setScalar(scale);
  const container=new THREE.Group();container.name=record.name;container.add(root);return container;
}
