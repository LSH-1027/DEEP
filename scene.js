import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const host = document.querySelector('#scene-viewport');
if (host) {
  try { startWorld(host); } catch (error) {
    console.info('Interactive scene unavailable', error);
    host.replaceChildren();host.classList.remove('scene-ready');
    host.classList.add('scene-unavailable');
    document.querySelector('.scene-hud')?.classList.add('is-unavailable');
  }
}

function startWorld(host) {
  let seed=1947;
  const rand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  const range=(a,b)=>a+rand()*(b-a);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(61,1,.06,130);
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.28;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.domElement.tabIndex=0;
  renderer.domElement.setAttribute('aria-label','DEEP interactive 3D subway scene. WASD move, drag to look, E interact, Q cycle targets.');
  host.append(renderer.domElement);
  host.classList.add('scene-ready');
  scene.background=new THREE.Color(0x354653);
  scene.fog=new THREE.FogExp2(0x354653,.026);
  // A moving observer sees a continuous, softly clouded blue-hour sky.
  const sky=new THREE.Mesh(new THREE.SphereGeometry(105,32,20),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){vec3 d=normalize(p);float h=max(0.,d.y);
        vec2 q=d.xz*9.+d.y*24.;
        float clouds=noise(q)*.55+noise(q*2.1)*.28+noise(q*4.2)*.17;
        vec3 horizon=vec3(.044,.066,.085),zenith=vec3(.012,.025,.040);
        vec3 c=mix(horizon,zenith,smoothstep(0.,.72,h));
        c+=vec3(.020,.025,.030)*(clouds-.45)*smoothstep(.0,.18,h);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  function texture(c,repeat=false,color=true){
    const t=new THREE.CanvasTexture(c);
    if(color)t.colorSpace=THREE.SRGBColorSpace;
    if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}
    return t;
  }
  // Multiscale aggregate, pits, hairline cracks and rain streaks.
  function surfaceMap(kind){
    const c=canvas(512,512),g=c.getContext('2d'),im=g.createImageData(512,512);
    const base=kind==='road'?[39,46,50]:kind==='tile'?[99,105,101]:[100,107,109];
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){
      const i=(y*512+x)*4;
      const n=(rand()-.5)*24+Math.sin(x*.047+Math.sin(y*.023)*3)*4+Math.sin(y*.08+x*.013)*3;
      for(let k=0;k<3;k++)im.data[i+k]=base[k]+n;
      im.data[i+3]=255;
    }
    g.putImageData(im,0,0);
    if(kind==='tile'){
      g.lineWidth=3;g.strokeStyle='rgba(32,40,39,.72)';
      for(let y=0;y<=512;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(512,y);g.stroke();
        for(let x=(y/64%2)*64;x<=512;x+=128){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+64);g.stroke();}}
    }
    for(let i=0;i<(kind==='road'?100:45);i++){
      let x=rand()*512,y=rand()*512;
      g.strokeStyle=kind==='road'?'rgba(12,19,23,.38)':'rgba(31,37,38,.25)';
      g.lineWidth=range(.5,2);g.beginPath();g.moveTo(x,y);
      for(let j=0;j<5;j++){x+=range(-12,13);y+=range(3,15);g.lineTo(x,y);}g.stroke();
    }
    for(let i=0;i<160;i++){
      const x=rand()*512,y=rand()*512;
      g.fillStyle='rgba(27,35,34,'+range(.015,.12)+')';
      g.fillRect(x,y,range(1,5),range(8,kind==='road'?20:105));
    }
    return texture(c,true);
  }
  const concreteTex=surfaceMap('concrete'),tileTex=surfaceMap('tile'),roadTex=surfaceMap('road');
  const concrete=new THREE.MeshStandardMaterial({map:concreteTex,bumpMap:concreteTex,bumpScale:.10,color:0xaeb7ba,roughness:.88});
  const pale=new THREE.MeshStandardMaterial({map:concreteTex,bumpMap:concreteTex,bumpScale:.08,color:0xc1c4bc,roughness:.83});
  const tile=new THREE.MeshStandardMaterial({map:tileTex,bumpMap:tileTex,bumpScale:.12,color:0x9ca4a1,roughness:.64});
  const dark=new THREE.MeshStandardMaterial({color:0x303b40,roughness:.63,metalness:.55});
  const steel=new THREE.MeshStandardMaterial({color:0x59656a,roughness:.37,metalness:.72});
  const asphalt=new THREE.MeshStandardMaterial({map:roadTex,bumpMap:roadTex,bumpScale:.055,color:0x9da8af,roughness:.27,metalness:.36});
  // Keep direct point-light highlights broad and subdued on wet asphalt.
  asphalt.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.20;'
    );
  };
  const glass=new THREE.MeshPhysicalMaterial({color:0x758e99,transparent:true,opacity:.19,roughness:.18,metalness:.22,side:THREE.DoubleSide,depthWrite:false});
  const amber=new THREE.MeshStandardMaterial({color:0xffd69a,emissive:0xffb45d,emissiveIntensity:3.2,roughness:.35});
  const cold=new THREE.MeshStandardMaterial({color:0x87abb6,emissive:0x548a9b,emissiveIntensity:1.1});
  const dead=new THREE.MeshStandardMaterial({color:0x39454a,roughness:.8});
  const paint=new THREE.MeshStandardMaterial({color:0x878370,roughness:.63});
  const batches=new Map();
  function box(x,y,z,w,h,d,mat,rot=0,shadow=true){
    const geo=new THREE.BoxGeometry(w,h,d);
    // UVs in metres prevent stretched concrete on long walls.
    const pos=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++){
      let a,b;
      if(Math.abs(n.getY(i))>.5){a=pos.getX(i);b=pos.getZ(i);}
      else if(Math.abs(n.getX(i))>.5){a=pos.getZ(i);b=pos.getY(i);}
      else {a=pos.getX(i);b=pos.getY(i);}
      uv.setXY(i,a*.48,b*.48);
    }
    if(rot)geo.rotateY(rot);
    geo.translate(x,y,z);
    const key=mat.uuid+':'+shadow;
    if(!batches.has(key))batches.set(key,{mat,shadow,geos:[]});
    batches.get(key).geos.push(geo);
  }
  function mesh(geo,mat,x=0,y=0,z=0,parent=scene){
    const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;
  }
  function rod(a,b,r,mat,parent=scene){
    const start=v(...a),end=v(...b),dir=end.clone().sub(start);
    const o=mesh(new THREE.CylinderGeometry(r,r,dir.length(),10),mat,0,0,0,parent);
    o.position.copy(start.add(end).multiplyScalar(.5));o.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize());return o;
  }
  function cable(points,r,mat){
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>v(...p))),32,r,7,false),mat);
  }
  function sign(text,sub,bg='#182329',fg='#d4c7a4',w=1024,h=256){
    const c=canvas(w,h),g=c.getContext('2d');
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    g.strokeStyle='#76817e';g.lineWidth=4;g.strokeRect(8,8,w-16,h-16);
    for(let i=0;i<1700;i++){g.fillStyle='rgba(210,216,205,'+range(.01,.06)+')';g.fillRect(rand()*w,rand()*h,range(1,5),range(1,3));}
    g.fillStyle=fg;g.font='600 '+Math.round(h*.39)+'px "Malgun Gothic", Arial, sans-serif';
    g.textAlign='left';g.textBaseline='middle';g.fillText(text,w*.045,h*.40,w*.92);
    g.fillStyle='#a2aca8';g.font=Math.round(h*.15)+'px monospace';g.fillText(sub,w*.048,h*.77,w*.9);
    return new THREE.MeshStandardMaterial({map:texture(c),roughness:.7,emissive:0x141714});
  }
  function faceSign(x,y,z,w,h,material,rotation=0){
    const o=mesh(new THREE.PlaneGeometry(w,h),material,x,y,z);o.rotation.y=rotation;return o;
  }
  // The street has a real opening for the descending stairs.
  const shape=new THREE.Shape();
  shape.moveTo(-55,-42);shape.lineTo(55,-42);shape.lineTo(55,60);shape.lineTo(-55,60);shape.closePath();
  const hole=new THREE.Path();
  hole.moveTo(.65,-3.05);hole.lineTo(.65,4.35);hole.lineTo(4.75,4.35);hole.lineTo(4.75,-3.05);hole.closePath();shape.holes.push(hole);
  const floorGeo=new THREE.ShapeGeometry(shape);
  const fuv=floorGeo.attributes.uv,fp=floorGeo.attributes.position;
  for(let i=0;i<fp.count;i++)fuv.setXY(i,fp.getX(i)*.35,fp.getY(i)*.35);
  floorGeo.rotateX(-Math.PI/2);
  const floor=mesh(floorGeo,asphalt);floor.receiveShadow=true;
  // Pavements and kerbs.
  box(-8,.02,-5,5,.22,49,concrete);box(10,.02,-5,5,.22,49,concrete);
  for(let z=16;z>-30;z-=.75){
    box(-5.4,.12,z,.22,.22,.73,pale);box(7.5,.12,z,.22,.22,.73,pale);
  }
  for(let z=14;z>-25;z-=3.4)box(-2.1,.012,z,.06,.014,1.5,paint,0,false);
  // Stairs, ceramic retaining walls, concrete capstones and tactile paving.
  box(.55,-.98,-.65,.3,3.3,7.5,tile);
  box(4.85,-.98,-.65,.3,3.3,7.5,tile);
  box(.55,.72,-.65,.43,.16,7.7,pale);
  box(4.85,.72,-.65,.43,.16,7.7,pale);
  const steps=[];
  for(let i=0;i<14;i++){
    const z=2.83-i*.49,y=-i*.185;
    box(2.7,y-.18,z,3.96,.36,.51,concrete);
    box(2.7,y+.009,z+.20,3.82,.018,.065,pale,0,false);
    steps.push({z,y});
  }
  box(2.7,-2.63,-4.1,4.0,.24,1.2,tile);
  // The gate opens onto a service tunnel rather than a solid back wall.
  box(.62,-.80,-7.5,.28,3.8,6.7,tile);
  box(4.78,-.80,-7.5,.28,3.8,6.7,tile);
  box(2.7,-2.62,-7.5,4.2,.3,6.9,tile);
  box(2.7,1.08,-7.5,4.5,.22,6.9,concrete);
  box(2.7,-.76,-10.85,4.4,3.7,.25,concrete);
  box(2.7,-.90,-10.68,1.7,2.9,.12,dark);
  faceSign(2.7,.15,-10.59,1.45,.38,sign('04  /  북쪽 통로','NORTH SERVICE PASSAGE','#182329','#d4c7a4'));
  for(const z of [-6,-9]){
    box(2.7,.91,z,1.35,.08,.16,amber,0,false);
    const light=new THREE.PointLight(0xffca84,10,6,2);
    light.position.set(2.7,.65,z);scene.add(light);
  }
  box(2.7,2.98,-.65,4.85,.26,7.7,concrete);
  box(2.7,3.15,-.65,5.1,.12,7.9,dark);
  for(let z=2.75;z>=-4.2;z-=1.75){
    for(const x of [.50,4.90]){
      box(x,1.73,z,.22,2.55,.25,concrete);
      box(x,2.82,z,.34,.14,.38,steel);
    }
    box(2.7,2.78,z,4.4,.10,.13,steel);
  }
  // Handrails follow the stair slope, including brackets and horizontal landings.
  for(const x of [.94,4.46]){
    rod([x,1.13,3.18],[x,-1.22,-3.95],.035,steel);
    rod([x,1.13,3.18],[x,1.13,3.65],.035,steel);
    for(let i=0;i<5;i++){
      const z=2.8-i*1.55,y=-i*.58;
      rod([x,y,z],[x,y+1.0,z],.025,steel);
    }
  }
  for(let x=1.1;x<4.4;x+=.16)for(let z=3.38;z<3.75;z+=.16)
    box(x,.028,z,.085,.025,.085,paint,0,false);
  // Canopy sign and fluorescent fixtures.
  box(2.7,2.53,3.12,4.45,.64,.20,dark);
  faceSign(2.7,2.54,3.231,4.16,.54,sign('지하철  /  04','SUBWAY  ·  LINE 04  /  NORTH ENTRANCE'));
  const lamps=[];
  for(const z of [1.9,-.5,-2.9]){
    box(2.7,2.72,z,1.58,.12,.26,dark);
    box(2.7,2.65,z,1.38,.045,.16,amber,0,false);
    const light=new THREE.PointLight(0xffc481,18,8,2);
    light.position.set(2.7,2.42,z);scene.add(light);lamps.push(light);
  }
  // Diffusers and a faint bloom around the entrance's fluorescent tubes.
  const haloCanvas=canvas(128,128),hg=haloCanvas.getContext('2d');
  const haloGrad=hg.createRadialGradient(64,64,0,64,64,62);
  haloGrad.addColorStop(0,'rgba(255,222,166,.65)');
  haloGrad.addColorStop(.25,'rgba(255,190,111,.20)');
  haloGrad.addColorStop(1,'rgba(255,170,90,0)');
  hg.fillStyle=haloGrad;hg.fillRect(0,0,128,128);
  const haloMap=texture(haloCanvas);
  for(const z of [1.9,-.5,-2.9]){
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap,transparent:true,opacity:.52,blending:THREE.AdditiveBlending,depthWrite:false}));
    halo.position.set(2.7,2.55,z);halo.scale.set(2.6,.7,1);scene.add(halo);
  }
  // Expansion joints, fascia ribs and bolts catch the wet light.
  for(let x=.35;x<5.15;x+=.27)box(x,3.225,-.65,.035,.035,7.9,steel,0,false);
  for(const x of [.48,4.92]){
    box(x,2.99,-.65,.10,.16,7.8,steel);
    for(let z=2.75;z>=-4.2;z-=1.75){
      box(x,.49,z,.31,.14,.34,steel);
      box(x,2.68,z,.30,.08,.34,steel);
    }
  }
  // Drainage grates at the curb and around the entrance.
  for(const z of [9,1,-7]){
    box(-5.05,.012,z,.42,.025,1.05,dark,0,false);
    for(let j=0;j<9;j++)box(-5.05,.03,z-.44+j*.11,.37,.025,.035,steel,0,false);
  }
  // Dense street facades with recessed windows, ledges and rooftop services.
  const windowMats=[
    new THREE.MeshStandardMaterial({color:0x27383e,roughness:.32,metalness:.45}),
    new THREE.MeshStandardMaterial({color:0x566169,emissive:0x34382b,emissiveIntensity:.3,roughness:.4}),
    new THREE.MeshStandardMaterial({color:0x79715b,emissive:0xb6955c,emissiveIntensity:.46})
  ];
  const buildings=[];
  for(const side of [-1,1]){
    for(let z=14;z>-42;z-=range(7,10)){
      const x=side<0?range(-15,-12):range(15,19);
      const w=range(6,9),d=range(6,9),h=range(8,23);
      buildings.push({x,z,w,d,h});
      box(x,h/2,z,w,h,d,rand()>.5?concrete:pale);
      box(x,h+.13,z,w+.35,.26,d+.35,dark);
      box(x+range(-1,1),h+.6,z,w*.42,1.1,d*.5,concrete);
      for(let y=1.8;y<h-.5;y+=2.15){
        box(x-side*w/2,y-.8,z,.14,.11,d+.08,dark);
        for(let zz=z-d/2+.7;zz<z+d/2-.4;zz+=1.25){
          const xx=x-side*(w/2+.035);
          box(xx,y,zz,.07,1.23,.86,dark,0,false);
          box(xx-side*.045,y,zz,.045,1.04,.69,windowMats[rand()<.77?0:rand()<.8?1:2],0,false);
          if(y<7){
            box(xx-side*.07,y-.57,zz,.19,.075,.94,steel,0,false);
            box(xx-side*.073,y,zz,.035,1.04,.025,dark,0,false);
            box(xx-side*.073,y+.15,zz,.035,.035,.70,dark,0,false);
          }
        }
        if(y<10 && rand()<.52){
          const xx=x-side*(w/2+.20),zz=z+range(-d*.3,d*.3);
          box(xx,y-.82,zz,.38,.34,.62,pale,0,false);
          for(let j=0;j<4;j++)box(xx-side*.20,y-.94+j*.075,zz,.035,.025,.49,dark,0,false);
        }
        for(let xx=x-w/2+.7;xx<x+w/2-.4;xx+=1.25){
          box(xx,y,z+d/2+.035,.82,1.15,.07,windowMats[rand()<.82?0:1],0,false);
        }
      }
    }
  }
  // Utility poles, wires, street lighting, bins and benches.
  for(const z of [11,-5,-22]){
    rod([-5.9,.15,z],[-5.9,7.5,z],.105,dark);
    rod([-5.9,6.6,z],[-4.8,6.6,z],.055,steel);
    box(-4.75,6.55,z,.65,.12,.28,amber);
    const light=new THREE.PointLight(0xffcf91,18,13,2);
    light.position.set(-4.75,6.3,z);scene.add(light);
  }
  for(const [a,b] of [[11,-5],[-5,-22]]){
    cable([[-5.9,7.3,a],[-5.8,6.4,(a+b)/2],[-5.9,7.3,b]],.024,dark);
    cable([[-5.9,7.0,a],[-6.1,6.0,(a+b)/2],[-5.9,7.0,b]],.019,dark);
  }
  box(-4.7,.47,1.2,.5,.9,.5,dark);
  box(-4.7,.95,1.2,.58,.11,.58,steel);
  // Scattered chips and debris, kept out of the walking corridor.
  const rubble=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),concrete,145);
  const rubbleDummy=new THREE.Object3D();
  for(let i=0;i<145;i++){
    const x=rand()<.5?range(-5.3,-3.4):range(5.3,7.4),z=range(-13,15);
    rubbleDummy.position.set(x,range(.015,.06),z);
    rubbleDummy.rotation.set(rand()*3,rand()*6,rand()*3);
    rubbleDummy.scale.set(range(.025,.14),range(.018,.07),range(.025,.17));
    rubbleDummy.updateMatrix();rubble.setMatrixAt(i,rubbleDummy.matrix);
  }
  rubble.receiveShadow=true;scene.add(rubble);
  // Layered wet highlights on the road.
  function glowMap(){
    const c=canvas(256,256),g=c.getContext('2d');
    const grad=g.createRadialGradient(128,128,1,128,128,120);
    grad.addColorStop(0,'rgba(255,255,255,.8)');grad.addColorStop(.45,'rgba(255,255,255,.22)');grad.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=grad;g.fillRect(0,0,256,256);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<2600;i++){g.fillStyle='rgba(0,0,0,'+range(.1,.65)+')';g.fillRect(rand()*256,rand()*256,range(1,17),range(1,3));}
    return texture(c);
  }
  const glowTex=glowMap();
  function reflection(x,z,w,d,col,opacity){
    const mat=new THREE.MeshBasicMaterial({map:glowTex,color:col,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending});
    const o=mesh(new THREE.PlaneGeometry(w,d),mat,x,.022,z);o.rotation.x=-Math.PI/2;return o;
  }
  reflection(2.7,5.8,3.2,7.8,0xffbe74,.65);
  reflection(-4.1,10,2.8,8,0xffc37c,.37);
  reflection(-4.1,-4,2.2,6,0xd4b489,.28);
  for(let i=0;i<18;i++)reflection(range(-4,7),range(-12,15),range(.4,1.9),range(.6,3.5),0x6c8a98,.11);
  // Shallow irregular puddles and small rain rings break up the street surface.
  const puddleMat=new THREE.MeshStandardMaterial({color:0x384951,metalness:.78,roughness:.12,transparent:true,opacity:.17,depthWrite:false});
  for(let i=0;i<32;i++){
    const x=range(-5,7),z=range(4.2,15.2);
    const s=new THREE.Shape();
    const rx=range(.12,.75),rz=range(.22,1.0);
    for(let j=0;j<=16;j++){
      const a=j/16*Math.PI*2,r=range(.78,1.1);
      const xx=Math.cos(a)*rx*r,yy=Math.sin(a)*rz*r;
      if(j===0)s.moveTo(xx,yy);else s.lineTo(xx,yy);
    }
    const o=mesh(new THREE.ShapeGeometry(s),puddleMat,x,.026,z);
    o.rotation.x=-Math.PI/2;
  }
  const rippleCount=64;
  const rippleMat=new THREE.MeshBasicMaterial({color:0x91a7b3,transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide});
  const ripples=new THREE.InstancedMesh(new THREE.RingGeometry(.94,1,32),rippleMat,rippleCount);
  const rippleData=[],rippleDummy=new THREE.Object3D();
  for(let i=0;i<rippleCount;i++)rippleData.push([range(-5,7),range(4.2,15),rand(),range(.6,1.6)]);
  ripples.frustumCulled=false;scene.add(ripples);
  scene.add(new THREE.HemisphereLight(0x9db9cb,0x414348,1.45));
  const key=new THREE.DirectionalLight(0xa4c5db,1.25);
  key.position.set(-8,20,9);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  key.shadow.camera.left=-15;key.shadow.camera.right=15;key.shadow.camera.top=18;key.shadow.camera.bottom=-18;
  key.shadow.camera.far=65;key.shadow.normalBias=.035;key.shadow.bias=-.0003;scene.add(key);
  // Interactable objects are real meshes with small in-world indicators.
  const targets=[];
  const targetMeshes=[];
  function target(id,position,approach,labelKo,labelEn,build){
    const group=new THREE.Group();scene.add(group);
    build(group);
    const ringMat=new THREE.MeshBasicMaterial({color:0xd4b57e,transparent:true,opacity:.7,depthWrite:false});
    const ring=mesh(new THREE.RingGeometry(.12,.15,32),ringMat,position[0],position[1],position[2]);
    ring.rotation.x=-Math.PI/2;
    const item={id,position:v(...position),approach:v(...approach),labelKo,labelEn,group,ring,ringMat};
    group.traverse(o=>{if(o.isMesh){o.userData.target=item;targetMeshes.push(o);}});
    targets.push(item);return item;
  }
  function localBox(group,x,y,z,w,h,d,mat){
    const o=mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,group);o.castShadow=true;o.receiveShadow=true;return o;
  }
  const crate=target('cell',[-1.45,.035,6.1],[-1.45,0,6.9],'보급 상자','Supply crate',g=>{
    localBox(g,-1.45,.27,5.8,.9,.54,.72,dark);
    localBox(g,-1.45,.55,5.8,.96,.08,.76,steel);
    for(const x of [-1.75,-1.15])localBox(g,x,.31,6.17,.06,.24,.045,paint);
    localBox(g,-1.45,.62,5.8,.34,.09,.19,amber);
  });
  const fuse=target('fuse',[.32,.035,3.1],[.05,0,3.8],'전력 제어함','Power panel',g=>{
    localBox(g,.35,1.35,2.88,.52,.78,.25,steel);
    localBox(g,.35,1.35,3.02,.43,.65,.045,dark);
    localBox(g,.35,1.51,3.05,.27,.09,.025,dead);
    localBox(g,.49,1.19,3.06,.045,.12,.03,paint);
  });
  const radio=target('radio',[3.65,-1.78,-1.65],[3.48,-1.78,-1.65],'비상 무전기','Emergency radio',g=>{
    localBox(g,4.35,-.55,-1.95,.27,.46,.50,dark);
    localBox(g,4.18,-.48,-1.95,.035,.15,.32,dead);
    rod([4.3,-.32,-2.08],[4.3,.27,-2.08],.014,steel,g);
  });
  const gateGroup=new THREE.Group();scene.add(gateGroup);
  const gate=target('gate',[2.7,-2.49,-3.95],[2.7,-2.4,-3.35],'지하 출입문','Underground gate',g=>{
    // The moving gate is parented to its target group.
    for(let x=1.03;x<4.4;x+=.22)localBox(g,x,-1.04,-4.35,.045,2.72,.065,steel);
    for(const y of [-2.25,.20])localBox(g,2.7,y,-4.35,3.5,.09,.10,dark);
  });
  const board=target('board',[-4.1,.035,3.2],[-3.35,0,3.65],'역 안내도','Station map',g=>{
    localBox(g,-4.1,1.25,2.9,.11,2.5,.11,steel);
    localBox(g,-4.1,1.9,2.9,1.35,1.0,.17,dark);
    const map=mesh(new THREE.PlaneGeometry(1.19,.84),sign('04  /  역 안내','NORTH ENTRANCE  ·  SERVICE ACCESS','#34454a','#c7d0c8',512,384),-4.1,1.9,3.0,g);
  });
  const lamp=target('lamp',[-4.8,.035,10.3],[-3.9,0,10.5],'가로등','Street light',g=>{
    localBox(g,-5.85,1.1,10.9,.20,2.2,.20,dark);
    localBox(g,-5.85,2.2,10.9,.34,.16,.34,amber);
  });
  let vendingOn=true,cameraTracking=true;
  const vending=target('vending',[6.15,.035,5.35],[5.5,0,6.15],'음료 자판기','Vending machine',g=>{
    localBox(g,6.15,1.0,5.3,.85,2,.58,dark);
    localBox(g,6.15,1.3,5.61,.69,1.05,.04,cold);
    for(let y=1.0;y<1.75;y+=.25){
      for(let x=5.92;x<6.5;x+=.18)localBox(g,x,y,5.65,.10,.15,.04,steel);
    }
    localBox(g,6.15,.35,5.62,.48,.15,.04,dead);
  });
  const security=target('security',[-4.65,.035,7.9],[-3.8,0,8.3],'감시 카메라','Security camera',g=>{
    localBox(g,-4.7,1.6,7.7,.12,3.2,.12,steel);
    localBox(g,-4.4,3.05,7.7,.65,.09,.10,steel);
    localBox(g,-4.12,3.02,7.8,.30,.18,.42,pale);
    localBox(g,-4.12,3.02,8.02,.17,.12,.035,cold);
  });
  // Keep all static geometry in a few draw calls.
  for(const {mat,shadow,geos} of batches.values()){
    const geo=mergeGeometries(geos,false);
    const o=mesh(geo,mat);o.castShadow=shadow;o.receiveShadow=true;
    geos.forEach(g=>g.dispose());
  }
  // Wind-driven rain.
  const rainCount=780, rainPos=new Float32Array(rainCount*6), rainData=[];
  for(let i=0;i<rainCount;i++){
    rainData.push([range(-16,18),range(-3,15),range(-28,18),range(5,11),range(.12,.34)]);
  }
  const rainGeo=new THREE.BufferGeometry();
  rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
  const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xa1b6c2,transparent:true,opacity:.24,depthWrite:false}));
  rain.frustumCulled=false;scene.add(rain);
  // Soft mist sprites in the distance.
  const mistCanvas=canvas(128,128),mg=mistCanvas.getContext('2d');
  const mgrad=mg.createRadialGradient(64,64,0,64,64,62);
  mgrad.addColorStop(0,'rgba(155,179,193,.32)');mgrad.addColorStop(1,'rgba(155,179,193,0)');
  mg.fillStyle=mgrad;mg.fillRect(0,0,128,128);
  const mistMap=texture(mistCanvas),mist=[];
  for(let i=0;i<12;i++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mistMap,transparent:true,opacity:.16,depthWrite:false}));
    s.position.set(range(-13,16),range(.1,1.4),range(-32,-8));s.scale.set(range(8,18),range(.5,1.8),1);scene.add(s);mist.push(s);
  }
  const hud=document.querySelector('.scene-hud');
  const objective=hud.querySelector('[data-scene-objective]');
  const message=hud.querySelector('[data-scene-message]');
  const focusLabel=hud.querySelector('[data-scene-focus]');
  const coords=hud.querySelector('[data-scene-coords]');
  const status=hud.querySelector('[data-scene-status]');
  const lang=()=>document.documentElement.lang==='en'?'en':'ko';
  const words={
    start:['보급 상자에서 전력 셀을 찾으세요.','Find a power cell in the supply crate.'],
    power:['전력 제어함에 셀을 연결하세요.','Connect the cell to the power panel.'],
    radio:['계단 아래 비상 무전기를 확인하세요.','Check the emergency radio below the stairs.'],
    gate:['지하 출입문을 여세요.','Open the underground gate.'],
    done:['구역 탐색 완료. R로 다시 시작할 수 있습니다.','Sector explored. Press R to restart.'],
    crate:['보급 상자에서 전력 셀을 확보했습니다.','Power cell recovered from the supply crate.'],
    panel:['전력이 복구되었습니다. 계단 아래로 이동하세요.','Power restored. Proceed down the stairs.'],
    broadcast:['무전 수신: 북쪽 통로의 잠금이 해제되었습니다.','Radio: the north passage lock has been released.'],
    map:['04번 역 북쪽 출입구. 비상 전력 계통과 무전기를 확인하세요.','Station 04, north entrance. Check emergency power and the radio.'],
    lampOn:['가로등을 켰습니다.','Street light switched on.'],
    lampOff:['가로등을 껐습니다.','Street light switched off.'],
    needCell:['전력 셀이 필요합니다. 보급 상자를 확인하세요.','A power cell is required. Check the supply crate.'],
    needPower:['무전기에 전력이 들어오지 않습니다.','The radio has no power.'],
    needRadio:['무전에서 잠금 해제 신호를 받아야 합니다.','The gate needs a release signal from the radio.'],
    empty:['상자 안에는 더 이상 물자가 없습니다.','The crate is empty.'],
    already:['이미 확인한 장치입니다.','This device has already been checked.'],
    complete:['출입문이 열렸습니다. 북쪽 통로 확보.','Gate opened. North passage secured.'],
    vendingOn:['자판기 조명을 켰습니다.','Vending machine light on.'],
    vendingOff:['자판기 조명을 껐습니다.','Vending machine light off.'],
    cameraOn:['감시 카메라의 추적 신호를 복구했습니다.','Security tracking enabled.'],
    cameraOff:['감시 카메라의 추적 신호를 중지했습니다.','Security tracking paused.']
  };
  const uiWords={
    subtitle:['04번 역 · 북쪽 출입구','Station 04 · North entrance'],
    objective:['현재 목표','Current objective'],
    look:['드래그 시점','Drag to look'],move:['지면 클릭 이동','Click ground to move'],
    use:['사물 클릭 조작','Click objects to interact'],
    keys:['WASD 이동 · Q 대상 · E 조작 · M 소리 · R 재시작','WASD move · Q target · E use · M audio · R reset'],
    fallback:['3D 장면을 표시할 수 없습니다. 아래에서 세계관을 살펴보세요.','The 3D scene is unavailable. Explore the world below.']
  };
  function translateUI(){
    document.querySelectorAll('[data-scene-i18n]').forEach(el=>{
      const text=uiWords[el.dataset.sceneI18n];if(text){const value=text[lang()==='en'?1:0];if(el.textContent!==value)el.textContent=value;}
    });
  }
  const tr=key=>words[key][lang()==='en'?1:0];
  const label=t=>lang()==='en'?t.labelEn:t.labelKo;
  let state={cell:false,power:false,radio:false,open:false,lamp:true};
  let note='start',noteUntil=0,active=null,selected=-1,route=[],pending=null;
  let yaw=.42,pitch=-.025,walking=false,drag=null,enabled=true;
  const player=v(-1.9,0,9.7),keys=new Set();
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const floorPlane=new THREE.Plane(v(0,1,0),0);
  const slope= .185/.49;
  const stairPlane=new THREE.Plane().setFromNormalAndCoplanarPoint(v(0,1,-slope).normalize(),v(2.7,0,2.83));
  const tunnelPlane=new THREE.Plane(v(0,1,0),2.42);
  const scratch=new THREE.Vector3(),hitPoint=new THREE.Vector3();
  const clamp=THREE.MathUtils.clamp;
  function objectiveKey(){return state.open?'done':state.radio?'gate':state.power?'radio':state.cell?'power':'start';}
  function say(key){note=key;noteUntil=performance.now()+6500;updateHud();}
  function updateHud(){
    translateUI();
    const set=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
    set(objective,tr(objectiveKey()));
    set(message,tr(performance.now()<noteUntil?note:objectiveKey()));
    set(focusLabel,active?label(active):'');
    set(status,state.open?'04 / OPEN':state.power?'04 / ONLINE':'04 / OFFLINE');
  }
  function heightAt(x,z){
    if(z>=3.05)return 0;
    return clamp((z-2.83)*slope,-2.42,0);
  }
  function legal(x,z){
    if(x< -5.15||x>7.15||z>15.8||z< (state.open?-10.4:-3.8))return false;
    if(z<3.85 && (x<1.12||x>4.28))return false;
    return true;
  }
  function move(dx,dz,dt){
    const nx=clamp(player.x+dx,-5.15,7.15),nz=clamp(player.z+dz,state.open?-10.4:-3.8,15.8);
    if(legal(nx,nz)){player.x=nx;player.z=nz;}
    else{
      if(legal(nx,player.z))player.x=nx;
      if(legal(player.x,nz))player.z=nz;
    }
    player.y=heightAt(player.x,player.z);
  }
  function pathTo(destination,item=null){
    const dest=destination.clone();dest.x=clamp(dest.x,-5.1,7.1);dest.z=clamp(dest.z,state.open?-10.35:-3.75,15.7);
    if(dest.z<3.85)dest.x=clamp(dest.x,1.15,4.25);
    const startBelow=player.z<3.85,endBelow=dest.z<3.85;
    route=[];
    if(startBelow!==endBelow)route.push(v(2.7,0,4.1));
    else if(startBelow && Math.abs(player.x-dest.x)>2)route.push(v(2.7,0,3.8));
    route.push(dest);pending=item;walking=true;selected=-1;
  }
  function interact(item){
    if(!item)return;
    active=item;
    switch(item.id){
      case 'cell':
        if(state.cell){say('empty');break;}
        state.cell=true;say('crate');
        item.group.children[1].position.y=.91;
        item.group.children[1].rotation.x=-.32;
        item.group.children[3].visible=false;
        break;
      case 'fuse':
        if(state.power){say('already');break;}
        if(!state.cell){say('needCell');break;}
        state.power=true;say('panel');
        item.group.children[2].material=amber;
        break;
      case 'radio':
        if(!state.power){say('needPower');break;}
        if(state.radio){say('already');break;}
        state.radio=true;say('broadcast');item.group.children[1].material=cold;
        break;
      case 'gate':
        if(!state.radio){say('needRadio');break;}
        if(state.open){say('already');break;}
        state.open=true;say('complete');
        break;
      case 'board':say('map');break;
      case 'lamp':
        state.lamp=!state.lamp;lampLight.intensity=state.lamp?16:0;
        item.group.children[1].material=state.lamp?amber:dead;
        say(state.lamp?'lampOn':'lampOff');break;
      case 'vending':
        vendingOn=!vendingOn;item.group.children[1].material=vendingOn?cold:dead;
        say(vendingOn?'vendingOn':'vendingOff');break;
      case 'security':
        cameraTracking=!cameraTracking;item.group.children[3].material=cameraTracking?cold:dead;
        say(cameraTracking?'cameraOn':'cameraOff');break;
    }
    // After a successful action, turn toward the next physical device.
    const next=state.open?null:state.radio?gate:state.power?radio:state.cell?fuse:crate;
    if(next && next!==item){
      const dx=next.position.x-player.x,dz=next.position.z-player.z;
      yaw=Math.atan2(dx,-dz);
      pitch=clamp(Math.atan2(markerHeightsFor(next)-(player.y+1.63),Math.hypot(dx,dz)),-1.05,1.05);
    }
    updateHud();
  }
  const lampLight=new THREE.PointLight(0xffc482,16,12,2);
  lampLight.position.set(-5.7,2.2,10.9);scene.add(lampLight);
  function setRay(clientX,clientY){
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1);
    ray.setFromCamera(pointer,camera);
  }
  function hitTarget(){
    const hits=ray.intersectObjects(targetMeshes,false);
    return hits.length?hits[0].object.userData.target:null;
  }
  function clickAt(x,y){
    setRay(x,y);
    const item=hitTarget();
    if(item){pathTo(item.approach,item);return;}
    const street=ray.ray.intersectPlane(floorPlane,new THREE.Vector3());
    const stairs=ray.ray.intersectPlane(stairPlane,new THREE.Vector3());
    const tunnel=ray.ray.intersectPlane(tunnelPlane,new THREE.Vector3());
    if(state.open && tunnel && tunnel.x>1.1 && tunnel.x<4.3 && tunnel.z< -3.9 && tunnel.z> -10.5
       && (!street || camera.position.distanceTo(tunnel)<camera.position.distanceTo(street))){
      pathTo(tunnel);return;
    }
    if(stairs && stairs.x>1.05 && stairs.x<4.35 && stairs.z<3.05 && stairs.z> -3.9
       && (!street || camera.position.distanceTo(stairs)<camera.position.distanceTo(street))){
      pathTo(stairs);return;
    }
    if(street && street.x>=-5.2 && street.x<=7.2 && street.z>=3.85 && street.z<=15.8)pathTo(street);
  }
  renderer.domElement.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};
    renderer.domElement.setPointerCapture(e.pointerId);
    renderer.domElement.focus({preventScroll:true});
  });
  renderer.domElement.addEventListener('pointermove',e=>{
    if(drag && drag.id===e.pointerId){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
      if(drag.moved){
        yaw+=(e.clientX-drag.lastX)*.0038;
        pitch=clamp(pitch-(e.clientY-drag.lastY)*.0038,-1.05,1.05);
        drag.lastX=e.clientX;drag.lastY=e.clientY;
        route=[];pending=null;walking=false;selected=-1;
      }
    }else{
      setRay(e.clientX,e.clientY);
      const item=hitTarget();
      if(item){active=item;renderer.domElement.style.cursor='pointer';}
      else{active=null;renderer.domElement.style.cursor='grab';}
      updateHud();
    }
  });
  renderer.domElement.addEventListener('pointerup',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    if(!drag.moved)clickAt(e.clientX,e.clientY);
    drag=null;
  });
  renderer.domElement.addEventListener('pointercancel',()=>{drag=null;});
  renderer.domElement.addEventListener('pointerleave',()=>{if(!drag){active=null;updateHud();}});
  const codes=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyQ','KeyR','KeyM']);
  function nearest(){
    let best=null,dist=Infinity;
    for(const t of targets){
      const d=Math.hypot(player.x-t.approach.x,player.z-t.approach.z);
      if(d<dist){dist=d;best=t;}
    }
    return {item:best,distance:dist};
  }
  function restart(){
    state={cell:false,power:false,radio:false,open:false,lamp:true};
    crate.group.children[1].position.y=.55;crate.group.children[1].rotation.x=0;crate.group.children[3].visible=true;
    fuse.group.children[2].material=dead;radio.group.children[1].material=dead;
    lampLight.intensity=16;lamp.group.children[1].material=amber;
    vendingOn=true;cameraTracking=true;vending.group.children[1].material=cold;security.group.children[3].material=cold;
    gate.group.position.y=0;
    player.set(-1.9,0,9.7);yaw=.42;pitch=-.025;
    route=[];pending=null;walking=false;active=null;selected=-1;noteUntil=0;updateHud();
  }
  let audio=null,noiseSource=null,audioGain=null,audioOn=false;
  function toggleAudio(){
    if(!audio){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      audio=new AC();
      const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
      const data=buffer.getChannelData(0);let last=0;
      for(let i=0;i<data.length;i++){last=(last+.025*(Math.random()*2-1))/1.025;data[i]=last*2.7;}
      noiseSource=audio.createBufferSource();noiseSource.buffer=buffer;noiseSource.loop=true;
      const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1350;
      audioGain=audio.createGain();audioGain.gain.value=0;
      noiseSource.connect(filter);filter.connect(audioGain);audioGain.connect(audio.destination);noiseSource.start();
    }
    audio.resume();audioOn=!audioOn;audioGain.gain.setTargetAtTime(audioOn ? .16 : 0,audio.currentTime,.25);
    hud.classList.toggle('audio-on',audioOn);
  }
  window.addEventListener('keydown',e=>{
    if(!enabled||!codes.has(e.code)||e.altKey||e.ctrlKey||e.metaKey)return;
    const focused=document.activeElement;
    if(focused && /INPUT|TEXTAREA|BUTTON|A|SELECT/.test(focused.tagName))return;
    const rect=host.getBoundingClientRect();
    if(rect.bottom<100||rect.top>innerHeight-100)return;
    e.preventDefault();keys.add(e.code);
    if(e.repeat)return;
    if(e.code==='KeyR'){restart();return;}
    if(e.code==='KeyM'){toggleAudio();return;}
    if(e.code==='KeyQ'){
      selected=(selected+1)%targets.length;active=targets[selected];
      const dx=active.position.x-player.x,dz=active.position.z-player.z;
      yaw=Math.atan2(dx,-dz);
      pitch=clamp(Math.atan2(markerHeightsFor(active)-camera.position.y,Math.hypot(dx,dz)),-1.05,1.05);
      updateHud();
      return;
    }
    if(e.code==='KeyE'){
      const near=nearest();const item=selected>=0?targets[selected]:(active||near.item);
      if(!item)return;
      const d=Math.hypot(player.x-item.approach.x,player.z-item.approach.z);
      if(d<1.6)interact(item);else pathTo(item.approach,item);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>keys.clear());
  new MutationObserver(updateHud).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  let width=0,height=0;
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h||(w===width&&h===height))return;
    width=w;height=h;renderer.setSize(w,h);camera.aspect=w/h;
    // Wider horizontal framing on phones without losing the entrance.
    camera.fov=w/h<.85?76:61;camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);resize();
  const markerLayer=hud.querySelector('.scene-markers');
  const markerHeights={cell:.85,fuse:1.95,radio:.25,gate:.65,board:2.6,lamp:2.5,vending:2.2,security:3.25};
  function markerHeightsFor(item){return markerHeights[item.id]||0;}
  const markers=targets.map(t=>{
    const el=document.createElement('span');el.className='scene-marker';
    el.addEventListener('click',()=>{renderer.domElement.focus({preventScroll:true});pathTo(t.approach,t);});
    markerLayer.append(el);return el;
  });
  const projected=new THREE.Vector3();
  function updateMarkers(){
    targets.forEach((t,i)=>{
      const el=markers[i],distance=Math.hypot(player.x-t.approach.x,player.z-t.approach.z);
      const locked=(t.id==='radio'&&!state.power)||(t.id==='gate'&&!state.radio);
      projected.copy(t.position);projected.y=markerHeights[t.id];projected.project(camera);
      const show=distance<13 && projected.z<1 && projected.z>0 &&
        Math.abs(projected.x)<.96 && Math.abs(projected.y)<.93 && !locked &&
        !(t.id==='cell'&&state.cell) && !(t.id==='fuse'&&state.power) &&
        !(t.id==='radio'&&state.radio) && !(t.id==='gate'&&state.open);
      el.style.display=show?'block':'none';
      if(show){
        el.style.left=((projected.x*.5+.5)*100)+'%';
        el.style.top=((-projected.y*.5+.5)*100)+'%';
        const value=label(t);if(el.textContent!==value)el.textContent=value;
        el.classList.toggle('is-active',active===t);
      }
    });
  }
  let elapsed=0,last=0,visible=true,frame=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const observer=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(tick);
    if(!visible)keys.clear();
  });observer.observe(host);
  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();visible=false;
    host.classList.remove('scene-ready');host.classList.add('scene-unavailable');
    hud.classList.remove('is-ready');hud.classList.add('is-unavailable');
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&visible&&!frame)frame=requestAnimationFrame(tick);
    if(document.hidden)keys.clear();
  });
  function tick(time){
    frame=0;if(!visible||document.hidden){last=0;return;}
    const dt=last?Math.min(.045,(time-last)/1000):0;last=time;elapsed+=dt;
    let forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
    let right=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);
    if(keys.has('ArrowLeft'))yaw-=dt*1.4;
    if(keys.has('ArrowRight'))yaw+=dt*1.4;
    if(forward||right){
      route=[];pending=null;walking=false;selected=-1;
      const len=Math.hypot(forward,right);forward/=len;right/=len;
      const speed=2.4*dt;
      move((Math.sin(yaw)*forward+Math.cos(yaw)*right)*speed,(-Math.cos(yaw)*forward+Math.sin(yaw)*right)*speed,dt);
    }else if(route.length){
      const dest=route[0],dx=dest.x-player.x,dz=dest.z-player.z,d=Math.hypot(dx,dz);
      if(d<.08){
        route.shift();
        if(!route.length){walking=false;if(pending){const item=pending;pending=null;interact(item);}}
      }else{
        const step=Math.min(d,2.8*dt);
        move(dx/d*step,dz/d*step,dt);
        // Turn toward the direction of travel while approaching a selected object.
        const desired=Math.atan2(dx,-dz);
        const delta=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
        yaw+=delta*Math.min(1,dt*4);
      }
    }
    const bob=reduced.matches?0:(walking||forward||right?Math.sin(elapsed*10)*.025:Math.sin(elapsed*1.3)*.004);
    camera.position.set(player.x,heightAt(player.x,player.z)+1.63+bob,player.z);
    camera.lookAt(scratch.set(camera.position.x+Math.sin(yaw)*Math.cos(pitch),camera.position.y+Math.sin(pitch),camera.position.z-Math.cos(yaw)*Math.cos(pitch)));
    if(state.open)gate.group.position.y=THREE.MathUtils.lerp(gate.group.position.y,-3.5,Math.min(1,dt*1.7));
    if(!reduced.matches){
      for(let i=0;i<rainCount;i++){
        const a=rainData[i],j=i*6;
        a[1]-=a[3]*dt;a[0]-=a[3]*dt*.14;
        if(a[1]<-3){a[1]=15;a[0]=range(-16,18);}
        rainPos[j]=a[0];rainPos[j+1]=a[1];rainPos[j+2]=a[2];
        rainPos[j+3]=a[0]+a[4]*.14;rainPos[j+4]=a[1]+a[4];rainPos[j+5]=a[2];
      }
      rainGeo.attributes.position.needsUpdate=true;
      mist.forEach((m,i)=>{m.material.opacity=.12+Math.sin(elapsed*.2+i)*.035;});
      lamps.forEach((l,i)=>{l.intensity=18+Math.sin(elapsed*2.1+i*2)*.35;});
    }
    for(let i=0;i<rippleCount;i++){
      const [x,z,phase,speed]=rippleData[i],t=(elapsed*speed+phase)%1;
      const radius=.015+t*.095;
      rippleDummy.position.set(x,.035,z);rippleDummy.rotation.set(-Math.PI/2,0,0);
      rippleDummy.scale.setScalar(reduced.matches?0:radius*(1-t));
      rippleDummy.updateMatrix();ripples.setMatrixAt(i,rippleDummy.matrix);
    }
    ripples.instanceMatrix.needsUpdate=true;
    for(const t of targets){
      t.ringMat.opacity=active===t?.95:.38;
      t.ring.scale.setScalar(active===t?1.2:1);
    }
    const coordinate='X '+player.x.toFixed(1)+' / Z '+player.z.toFixed(1);
    if(coords.textContent!==coordinate)coords.textContent=coordinate;
    camera.updateMatrixWorld();
    updateMarkers();
    updateHud();
    renderer.render(scene,camera);
    frame=requestAnimationFrame(tick);
  }
  host.classList.add('scene-ready');
  hud.classList.add('is-ready');
  frame=requestAnimationFrame(tick);
}
