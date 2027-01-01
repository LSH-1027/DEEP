import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {artifacts,chapters} from './story-data.js';
import {makeArtifact} from './story-models.js';
import voices from './story-voices.json';

const host=document.querySelector('#story-canvas');
const chapter=document.querySelector('#story-chapter'),count=document.querySelector('#story-count');
const title=document.querySelector('#story-name'),text=document.querySelector('#story-text');
const index=document.querySelector('#story-index'),help=document.querySelector('#story-help');
const fill=document.querySelector('#story-progress-fill'),labels=document.querySelector('#story-labels');
const names=['은율','준영','지원'];
let save={character:null,at:0,unlocked:0,seen:false,follower:null};
try{
 const s=JSON.parse(localStorage.getItem('deep-story-v1')||'null');
 if(s&&names.includes(s.character)&&Number.isInteger(s.at)&&s.at>=0&&s.at<100)
  save={...save,...s,at:Math.min(s.at,Math.max(0,s.unlocked||0)),unlocked:Math.min(99,Math.max(0,s.unlocked||0))};
}catch{}
function persist(){try{localStorage.setItem('deep-story-v1',JSON.stringify(save));}catch{}}
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}
catch{host.innerHTML='<p class="story-unavailable">WebGL을 사용할 수 없습니다. 기록은 아래 링크의 홈페이지에서 다시 시도해 주세요.</p>';throw new Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','3D 기록물. Enter로 조사, 좌우 방향키로 기록 이동.');
host.append(renderer.domElement);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x10181e,.055);
const camera=new THREE.PerspectiveCamera(38,1,.1,90);
camera.position.set(0,2.55,7.9);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(0,1.22,0);controls.enableDamping=true;controls.enablePan=false;
controls.minDistance=4.8;controls.maxDistance=25;controls.maxPolarAngle=Math.PI*.49;controls.minPolarAngle=.25;
scene.add(new THREE.HemisphereLight(0xb7d2e3,0x3a4248,2));
const key=new THREE.DirectionalLight(0xe1e9e9,2.8);key.position.set(-3,7,4);key.castShadow=true;
key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.03;scene.add(key);
const rim=new THREE.DirectionalLight(0xe0ad68,2);rim.position.set(2,4,-3);scene.add(rim);
const floorGeometry=new THREE.PlaneGeometry(42,42,64,64);
const floorPositions=floorGeometry.attributes.position,fade=[];
for(let i=0;i<floorPositions.count;i++){
 const r=Math.hypot(floorPositions.getX(i),floorPositions.getY(i));
 const a=1-THREE.MathUtils.smoothstep(r,6,20);fade.push(1,1,1,a);
}
floorGeometry.setAttribute('color',new THREE.Float32BufferAttribute(fade,4));
const floor=new THREE.Mesh(floorGeometry,new THREE.MeshStandardMaterial({color:0x182329,roughness:.82,vertexColors:true,transparent:true,depthWrite:false}));
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const stage=new THREE.Group();scene.add(stage);
const steel=new THREE.MeshStandardMaterial({color:0x43535d,metalness:.58,roughness:.48});
const dark=new THREE.MeshStandardMaterial({color:0x26343c,metalness:.32,roughness:.67});
const gold=new THREE.MeshStandardMaterial({color:0xd4b57e,emissive:0x654725,emissiveIntensity:.45,roughness:.4,metalness:.5});
function add(geo,mat,x,y,z,parent=stage){
 const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
const interactables=[];
function mark(obj,action){obj.traverse(o=>{if(o.isMesh){o.userData.action=action;interactables.push(o);}});}
function pedestal(x,small=false){
 const p=new THREE.Group();p.position.x=x;stage.add(p);
 const r=small ? .79 : 1.34;
 add(new THREE.CylinderGeometry(r,r*1.07,.20,48),dark,0,.1,0,p);
 add(new THREE.CylinderGeometry(r*.98,r*.98,.035,48),gold,0,.22,0,p);
 add(new THREE.CylinderGeometry(r*.93,r*.96,.12,48),steel,0,.295,0,p);
 return p;
}
function figure(n){
 const g=new THREE.Group(),material=color=>new THREE.MeshStandardMaterial({color,roughness:.82});
 const cloth=material([0x566573,0x6b5948,0x455d62][n]),trim=material([0x394957,0x514235,0x33494d][n]);
 const skin=material(0xc4a28b),hair=material(0x26252a),pants=material(0x303b46),shoe=material(0x242b31);
 function oval(x,y,z,a,b,c,m){
  const o=add(new THREE.SphereGeometry(1,20,14),m,x,y,z,g);o.scale.set(a,b,c);return o;
 }
 function loft(rings,m){
  const v=[],idx=[],N=32;
  for(const [y,w,d,z=0] of rings)for(let j=0;j<N;j++){
   const t=j/N*Math.PI*2;v.push(w*Math.cos(t),y,z+d*Math.sin(t));
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){
   const a=i*N+j,b=i*N+(j+1)%N;idx.push(a,a+N,b,b,a+N,b+N);
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(idx);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();
  return add(geo,m,0,0,0,g);
 }
 function limb(a,b,r1,r2,m){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
  const o=add(new THREE.CylinderGeometry(r2,r1,dir.length(),16),m,0,0,0,g);
  o.position.copy(start).addScaledVector(dir,.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return o;
 }
 loft([[.87,.25,.16],[.94,.27,.17],[1.15,.25,.16],[1.38,.34,.19],[1.47,.30,.16],[1.51,.13,.11]],cloth);
 loft([[.87,.255,.165],[.91,.265,.17]],trim);
 oval(0,1.53,0,.105,.13,.10,skin);
 loft([[1.58,.105,.12,.025],[1.62,.15,.16,.02],[1.73,.185,.175,0],[1.85,.18,.17,-.01],[1.94,.10,.11,-.02]],skin);
 oval(0,1.71,.17,.038,.051,.042,skin);
 for(const s of [-1,1]){
  oval(s*.18,1.73,0,.037,.066,.039,skin);
  oval(s*.071,1.755,.159,.033,.015,.012,hair);
  const brow=oval(s*.075,1.79,.158,.050,.009,.012,hair);brow.rotation.z=s*.10;
  limb([s*.29,1.43,0],[s*.39,1.18,0],.105,.088,cloth);
  oval(s*.30,1.41,0,.105,.095,.105,cloth);
  limb([s*.39,1.18,0],[s*.41,.98,.035],.089,.065,cloth);
  oval(s*.41,.91,.04,.060,.103,.056,skin);
  limb([s*.13,.90,0],[s*.13,.48,.015],.132,.102,pants);
  oval(s*.13,.48,.015,.10,.105,.105,pants);
  limb([s*.13,.48,.015],[s*.13,.13,0],.103,.083,pants);
  oval(s*.13,.09,.075,.105,.09,.205,shoe);
 }
 const v=[],idx=[],N=40,M=14;
 for(let i=0;i<=M;i++)for(let j=0;j<N;j++){
  const t=2*Math.PI*j/N,end=1.68-.40*Math.sin(t),p=.015+(end-.015)*i/M;
  v.push(.207*Math.sin(p)*Math.cos(t),1.79+.205*Math.cos(p),-.018+.20*Math.sin(p)*Math.sin(t));
 }
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){
  const a=i*N+j,b=i*N+(j+1)%N;idx.push(a,b,a+N,b,b+N,a+N);
 }
 const cap=new THREE.BufferGeometry();cap.setIndex(idx);cap.setAttribute('position',new THREE.Float32BufferAttribute(v,3));cap.computeVertexNormals();add(cap,hair,0,0,0,g);
 for(let i=0;i<5;i++){
  const lock=oval(-.145+i*.068,1.844+(i%2)*.012,.132,.045,.090,.038,hair);
  lock.rotation.z=-.38;
 }
 if(n===0)for(const s of [-1,1])
  add(new THREE.TorusGeometry(.073,.007,8,32),steel,s*.078,1.75,.182,g);
 return g;
}
const labelData=[];
function labelAt(name,obj,y){labelData.push({name,obj,y});}
function clear(){
 stage.traverse(o=>{
  if(o.geometry)o.geometry.dispose();
  // Model-specific materials are disposed with the model.
  if(o.material && ![steel,dark,gold].includes(o.material))o.material.dispose();
 });
 stage.clear();interactables.length=0;labelData.length=0;labels.replaceChildren();
}
let current=null,revealed=false,eventMode=null,eventStep=0,eventObjects=[],eventLabels=[];
let keyDeadline=0;
function putLabel(name,x,y,z){
 const anchor=new THREE.Object3D();anchor.position.set(x,y,z);stage.add(anchor);labelAt(name,anchor,0);
}
function selection(){
 clear();current=null;eventMode='select';eventStep=0;
 names.forEach((name,i)=>{
  const x=(i-1)*2.55,p=pedestal(x,true),f=figure(i);
  p.add(f);f.position.y=.39;mark(p,()=>choose(name));
  putLabel(name,x,2.6,0);
 });
 chapter.textContent='프롤로그 / 시점 선택';count.textContent='세 사람 중 한 명의 시점으로 시작합니다.';
 index.textContent='PROLOGUE / SELECT';title.textContent='생존자 선택';
 text.textContent='은율, 준영, 지원 중 한 명의 3D 인물을 선택하세요.';
 help.textContent='인물 클릭 · 1 / 2 / 3 선택 · 드래그 회전';
 fill.style.width='0%';
}
function choose(name){
 save={character:name,at:0,unlocked:0,seen:false,follower:null};persist();show(0);
}
function show(i){
 clear();eventMode=null;eventStep=0;revealed=false;save.at=i;persist();
 current=artifacts[i];pedestal(0);
 const model=makeArtifact(current);model.position.y=1.52;stage.add(model);
 mark(model,()=>inspect());
 if(i>0){
  const p=pedestal(-3.05,true),prev=makeArtifact(artifacts[i-1]);p.add(prev);
  prev.position.y=.95;prev.scale.setScalar(.45);mark(p,()=>show(i-1));
  putLabel(String(i).padStart(3,'0')+' / 이전',-3.05,1.65,0);
 }
 if(i<99&&i<save.unlocked){
  const p=pedestal(3.05,true),next=makeArtifact(artifacts[i+1]);p.add(next);
  next.position.y=.95;next.scale.setScalar(.45);mark(p,()=>show(i+1));
  putLabel(String(i+2).padStart(3,'0')+' / 다음',3.05,1.65,0);
 }
 chapter.textContent=chapters[current.chapter];count.textContent='기록 '+String(i+1).padStart(3,'0')+' / 100 · '+save.character+' 시점';
 index.textContent='ARCHIVE / '+String(i+1).padStart(3,'0');title.textContent=current.name;
 text.textContent='물체를 조사해 기록을 확인하세요.';
 help.textContent='물체 클릭 / Enter 조사 · 드래그 회전 · 좌우 방향키 기록 이동';
 fill.style.width=((save.unlocked+1)+'%');
}
function inspect(){
 if(eventMode==='select')return;
 if(revealed){advance();return;}
 if(current.name.includes('경로 단말기')){routeEvent();return;}
 if(current.name==='비상 스위치'){keyEvent();return;}
 if(current.name.includes('박사의 임무서')){followerEvent();return;}
 reveal();
}
function reveal(extra=''){
 revealed=true;eventMode=null;
 if(current.chapter===4 && artifacts[save.at+1]?.chapter!==4){
  save.growth={은율:1,준영:1,지원:1};
  extra+=(extra?' ':'')+'세 인물의 생존 능력 +1.';
 }
 save.unlocked=Math.max(save.unlocked,Math.min(99,save.at+1));save.seen=true;persist();
 const thought=voices.chapters[current.chapter]?.lines[names.indexOf(save.character)];
 text.textContent=current.story+(extra?' '+extra:'')+(thought?' · '+save.character+'의 생각 “'+thought+'”':'');
 help.textContent=save.at===99?'시즌 1 완료 · 인물 선택은 첫 화면에서 다시 시작':'중앙 물체 다시 클릭 / Enter로 다음 기록';
 fill.style.width=((save.at+1)/100*100)+'%';
}
function advance(){if(save.at<99&&save.at<save.unlocked)show(save.at+1);}
function choiceStand(x,name,action,kind){
 const p=pedestal(x,true);
 let o;
 if(kind==='person'){o=figure(names.indexOf(name));o.scale.setScalar(.82);o.position.y=.4;}
 else {o=makeArtifact({id:kind==='safe'?4:6,name,type:'sign'});o.scale.setScalar(.58);o.position.y=1.15;}
 p.add(o);mark(p,action);putLabel(name,x,2.15,0);
}
function routeEvent(){
 eventMode='route';clear();chapter.textContent=chapters[current.chapter];title.textContent='경로 선택';
 text.textContent='우회로는 안전하지만 멉니다. 지름길은 위험합니다.';
 help.textContent='경로 표지판 클릭 · 1 우회로 / 2 지름길';
 choiceStand(-1.6,'안전한 우회로',()=>revealChoice('우회로로 이동해 위험을 피했습니다.'),'safe');
 choiceStand(1.6,'위험한 지름길',()=>{eventMode='risk';eventStep=0;riskEvent();},'risk');
}
function riskEvent(){
 clear();eventMode='risk';eventStep=0;
 title.textContent='위험 구간';text.textContent='경고 신호 세 개를 순서대로 확인하세요.';
 help.textContent='표식 클릭 또는 1 → 2 → 3 · 잘못 고르면 경로를 다시 선택합니다.';
 for(let i=0;i<3;i++){
  const x=(i-1)*1.65,p=pedestal(x,true);
  const orb=add(new THREE.OctahedronGeometry(.42,0),i===0?gold:steel,0,.95,0,p);
  orb.userData.riskIndex=i;
  mark(orb,()=>riskPick(i));
  putLabel(String(i+1),x,1.65,0);
 }
}
function riskPick(i){
 if(eventMode!=='risk')return;
 if(i!==eventStep){routeEvent();text.textContent='위험 구간에서 후퇴했습니다. 경로를 다시 선택하세요.';return;}
 const orbs=[];stage.traverse(o=>{if(o.userData.riskIndex!==undefined)orbs.push(o);});
 orbs[i].material=steel;eventStep++;
 if(eventStep===3)revealChoice('지름길의 경고 신호를 확인하고 통과했습니다.');
 else orbs[eventStep].material=gold;
}
function keyEvent(){
 clear();eventMode='keys';eventStep=0;
 title.textContent='협력 키 이벤트';text.textContent='은율과 지원이 함께 장치를 조작합니다.';
 help.textContent='Q → E → R 순서로 입력하거나 빛나는 표식을 클릭하세요.';
 ['Q','E','R'].forEach((k,i)=>{
  const x=(i-1)*1.65,p=pedestal(x,true);
  const o=add(new THREE.OctahedronGeometry(.43,0),i===0?gold:steel,0,.96,0,p);
  mark(o,()=>keyPress(k));putLabel(k,x,1.7,0);eventObjects.push(o);
 });
}
function keyPress(k){
 if(eventMode!=='keys')return;
 const sequence=['Q','E','R'];
 if(eventStep>0&&performance.now()>keyDeadline)eventStep=0;
 if(k!==sequence[eventStep]){eventStep=0;text.textContent='타이밍을 놓쳤습니다. Q부터 다시 시작하세요.';}
 else{eventStep++;if(eventStep===1)keyDeadline=performance.now()+6000;text.textContent='협력 입력 '+eventStep+' / 3 · 6초 안에 입력하세요.';}
 if(eventStep===3){eventObjects=[];return revealChoice('협력 키 이벤트 성공. 준영이 벙커로 돌아갈 길을 확보했습니다.');}
 eventObjects.forEach((o,i)=>o.material=i===eventStep?gold:steel);
}
function followerEvent(){
 clear();eventMode='follower';title.textContent='박사를 미행할 인물';
 text.textContent='남은 두 사람 중 누가 선호 박사를 따라갈까요?';
 help.textContent='인물 클릭 · 1 / 2 선택';
 const other=names.find(n=>n!==save.character);
 [save.character,other].forEach((n,i)=>choiceStand((i?1:-1)*1.6,n,()=>{
  save.follower=n;persist();revealChoice(n+'의 시점으로 박사의 행동을 목격합니다.');
 },'person'));
}
function revealChoice(extra){
 eventMode=null;show(save.at);reveal(extra);
}
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
let down=null;
renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
renderer.domElement.addEventListener('pointerup',e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6){down=null;return;}
 down=null;
 const r=renderer.domElement.getBoundingClientRect();
 pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
 ray.setFromCamera(pointer,camera);
 const hit=ray.intersectObjects(interactables,false)[0];if(hit)hit.object.userData.action?.();
});
window.addEventListener('keydown',e=>{
 if(/^(INPUT|BUTTON|A|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||''))return;
 if(eventMode==='select'&&['1','2','3'].includes(e.key)){choose(names[+e.key-1]);return;}
 if(eventMode==='route'&&e.key==='1'){revealChoice('우회로로 이동해 위험을 피했습니다.');return;}
 if(eventMode==='route'&&e.key==='2'){riskEvent();return;}
 if(eventMode==='risk'&&['1','2','3'].includes(e.key)){riskPick(+e.key-1);return;}
 if(eventMode==='follower'&&['1','2'].includes(e.key)){
  const n=+e.key===1?save.character:names.find(n=>n!==save.character);
  save.follower=n;persist();revealChoice(n+'의 시점으로 박사의 행동을 목격합니다.');return;
 }
 if(eventMode==='keys'&&['q','e','r'].includes(e.key.toLowerCase())){keyPress(e.key.toUpperCase());return;}
 if(e.key==='Enter'||e.code==='Space'){e.preventDefault();if(!eventMode){if(revealed)advance();else inspect();}}
 if(!eventMode&&e.key==='ArrowLeft'&&save.at>0){e.preventDefault();show(save.at-1);}
 if(!eventMode&&e.key==='ArrowRight'&&revealed&&save.at<99){e.preventDefault();advance();}
});
document.querySelector('#story-reselect').addEventListener('click',e=>{
 e.preventDefault();selection();
});
function resize(){
 const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
 renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
 const direction=camera.position.clone().sub(controls.target).normalize();
 camera.position.copy(controls.target).addScaledVector(direction,7.95*Math.max(1,1.55/camera.aspect));
 controls.update();
}
new ResizeObserver(resize).observe(host);resize();
if(save.character)show(save.at);else selection();
const tmp=new THREE.Vector3();
const labelNodes=new Map();
let frame=0,visible=true;
new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible&&!frame)frame=requestAnimationFrame(tick);}).observe(host);
function tick(){
 frame=0;if(!visible)return;
 controls.update();renderer.render(scene,camera);
 for(const [entry,node] of labelNodes){
  if(!labelData.includes(entry)){node.remove();labelNodes.delete(entry);}
 }
 for(const l of labelData){
  l.obj.getWorldPosition(tmp);tmp.y+=l.y;tmp.project(camera);
  let el=labelNodes.get(l);
  if(!el){el=document.createElement('span');el.className='story-tag';el.textContent=l.name;labels.append(el);labelNodes.set(l,el);}
  el.style.display=tmp.z>1||Math.abs(tmp.x)>1||Math.abs(tmp.y)>1?'none':'block';
  el.style.left=(tmp.x*.5+.5)*100+'%';el.style.top=(-tmp.y*.5+.5)*100+'%';
 }
 frame=requestAnimationFrame(tick);
}
frame=requestAnimationFrame(tick);
