import * as THREE from 'three';

const host = document.querySelector('.hero-art') || document.querySelector('.intro');
if (host && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  try { createScene(host); } catch (error) { console.info('DEEP 3D fallback:', error.message); }
}

function createScene(host) {
  let seed=128;
  function random(){ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }
  const scene=new THREE.Scene();
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const surface=document.createElement('div');
  surface.className='world-render'; surface.setAttribute('aria-hidden','true');
  surface.append(renderer.domElement);
  host.prepend(surface);
  const camera=new THREE.PerspectiveCamera(49,1,.1,260);
  scene.background=new THREE.Color(0x321719);
  scene.fog=new THREE.FogExp2(0x512321,.018);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(190,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false,
    uniforms:{},
    vertexShader:`varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec3 p;
      float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){vec3 d=normalize(p);float h=d.y;vec3 low=vec3(.10,.025,.024), high=vec3(.012,.008,.012);
      float n=noise(d.xz*18.+d.y*35.)*.5+noise(d.xz*43.+d.y*75.)*.25;
      vec3 c=mix(low,high,smoothstep(.0,.7,abs(h-.04)));c+=vec3(.085,.022,.012)*n*exp(-abs(h-.09)*6.);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);
  const tex=document.createElement('canvas');tex.width=tex.height=512;
  const ctx=tex.getContext('2d');
  const gradient=ctx.createRadialGradient(170,150,15,256,256,340);
  gradient.addColorStop(0,'#f59a71');gradient.addColorStop(.55,'#b84938');gradient.addColorStop(1,'#692923');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,512,512);
  for(let i=0;i<12500;i++){
    ctx.fillStyle=random()>.5?'rgba(55,14,19,.06)':'rgba(255,181,116,.07)';
    ctx.fillRect(random()*512,random()*512,1+random()*3,1+random()*3);
  }
  for(let i=0;i<115;i++){
    ctx.fillStyle='rgba(63,20,22,'+(random()*.11)+')';
    ctx.beginPath();ctx.ellipse(random()*512,random()*512,3+random()*28,2+random()*14,random()*3,0,Math.PI*2);ctx.fill();
  }
  const moonTex=new THREE.CanvasTexture(tex);moonTex.colorSpace=THREE.SRGBColorSpace;
  const moon=new THREE.Mesh(new THREE.SphereGeometry(17,64,40),new THREE.MeshBasicMaterial({map:moonTex,fog:false}));
  moon.position.set(1,22,-100);scene.add(moon);
  scene.add(new THREE.AmbientLight(0xa66c62,1.1));
  const sun=new THREE.DirectionalLight(0xff6e49,2.2);sun.position.set(0,25,-60);scene.add(sun);
  const red=new THREE.PointLight(0xe23827,100,45,2);red.position.set(0,4,-17);scene.add(red);
  const unit=new THREE.BoxGeometry(1,1,1);
  const concrete=[0x23191b,0x302022,0x382324,0x1c171a].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.92}));
  function box(x,y,z,w,h,d,material){
    const m=new THREE.Mesh(unit,material);m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);return m;
  }
  const windows=[];
  for(let side of [-1,1]) for(let row=0;row<5;row++){
    for(let z=8;z>-85;z-=7+random()*5){
      const x=side*(7+row*10+random()*3),w=3+random()*4,d=4+random()*4;
      const h=4+random()*(10+row*3);
      const material=concrete[Math.floor(random()*concrete.length)];
      box(x,h/2,z,w,h,d,material);
      box(x,h+.14,z,w*1.04,.28,d*1.04,material);
      if(random()>.5)box(x,h+.55,z,w*.48,.9,d*.5,material);
      if(random()>.65)box(x+.3,h+1.4,z,.06,2.8,.06,material);
      for(let yy=1.1;yy<h-.6;yy+=1.25) for(let xx=-w/2+.55;xx<w/2-.3;xx+=.85){
        if(random()<.28) windows.push([x+xx,yy,z+d/2+.025,.22,.35,.035,random()]);
      }
    }
  }
  const wm=new THREE.InstancedMesh(unit,new THREE.MeshBasicMaterial({color:0xffffff}),windows.length);
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  windows.forEach(([x,y,z,w,h,d,v],i)=>{
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();wm.setMatrixAt(i,dummy.matrix);
    color.set(v>.85?0xb75d39:0x63312a);wm.setColorAt(i,color);
  });scene.add(wm);
  const ground=new THREE.MeshStandardMaterial({color:0x21181c,roughness:.23,metalness:.48});
  box(0,-.16,-34,160,.3,150,ground);
  const marks=new THREE.MeshStandardMaterial({color:0x5e3330,roughness:.5});
  for(let z=12;z>-78;z-=4) box(0,.007,z,.075,.012,1.8,marks);
  for(let s of [-1,1]){
    box(s*4.1,.08,-34,.22,.16,100,concrete[1]);
    for(let i=0;i<46;i++){
      const m=box(s*(3+random()*5),.07,-75+random()*87,.15+random()*.65,.1+random()*.3,.18+random()*.7,concrete[i%4]);
      m.rotation.y=random()*Math.PI;
    }
  }
  // Broken red reflections along the wet street.
  const reflect=new THREE.MeshBasicMaterial({color:0x702b25,transparent:true,opacity:.42,depthWrite:false});
  for(let i=0;i<90;i++){
    const m=box((random()-.5)*3,.012,-75+random()*85,.03+random()*.22,.008,.3+random()*2.5,reflect);
  }
  const count=190, positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){positions[i*3]=(random()-.5)*34;positions[i*3+1]=random()*17;positions[i*3+2]=12-random()*85;}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const ash=new THREE.Points(pg,new THREE.PointsMaterial({color:0xe67a50,size:.038,transparent:true,opacity:.62,depthWrite:false}));
  scene.add(ash);
  // Batch static boxes to keep the city inexpensive on integrated GPUs.
  const batches=new Map();
  for(const object of [...scene.children]){
    if(!object.isMesh || object.geometry!==unit || object.isInstancedMesh)continue;
    if(!batches.has(object.material))batches.set(object.material,[]);
    batches.get(object.material).push(object);
  }
  for(const [material,objects] of batches){
    const batch=new THREE.InstancedMesh(unit,material,objects.length);
    objects.forEach((object,i)=>{object.updateMatrix();batch.setMatrixAt(i,object.matrix);scene.remove(object);});
    scene.add(batch);
  }
  let width=1,height=1,visible=true,mouseX=0,mouseY=0,px=0,py=0,frame=0,last=0;
  function resize(){
    const rect=host.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);
    renderer.setSize(width,height);camera.aspect=width/height;
    camera.setViewOffset(width,height,-width*.17,0,width,height);camera.updateProjectionMatrix();
  }
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  const io=new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(tick);});io.observe(host);
  addEventListener('pointermove',e=>{mouseX=e.clientX/innerWidth-.5;mouseY=e.clientY/innerHeight-.5;},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible&&!frame)frame=requestAnimationFrame(tick);});
  function tick(t){
    frame=0;if(!visible||document.hidden)return;
    const dt=last?Math.min(.05,(t-last)/1000):0;last=t;
    px+=(mouseX-px)*.035;py+=(mouseY-py)*.035;
    camera.position.set(2.5+px*1.2,2.4-py*.55,12);
    camera.lookAt(px*.4,3.2,-35);
    for(let i=0;i<count;i++){positions[i*3+1]+=dt*(.12+(i%5)*.055);if(positions[i*3+1]>17)positions[i*3+1]=0;}
    pg.attributes.position.needsUpdate=true;
    renderer.render(scene,camera);frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
