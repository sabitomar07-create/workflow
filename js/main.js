import * as THREE from 'three';

const canvas = document.querySelector('#world');
const fallback = document.querySelector('#fallback');
const experience = document.querySelector('#experience');
const chapters = [...document.querySelectorAll('.chapter')];
const dots = [...document.querySelectorAll('.scene-dot')];
const hudLabel = document.querySelector('#hudLabel');
const sceneCount = document.querySelector('#sceneCount');
const prevButton = document.querySelector('#prevScene');
const nextButton = document.querySelector('#nextScene');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 760px)').matches;
const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
const labels = ['CHAPTER 01 / INTRODUCTION','CHAPTER 02 / SERVICES','CHAPTER 03 / PROCESS','CHAPTER 04 / SELECTED WORK','CHAPTER 05 / CONTACT'];
let current = 0, transitioning = false, targetYaw = 0, targetPitch = 0, yaw = 0, pitch = 0;
let pointerDown = false, pointerX = 0, pointerY = 0, moved = false, touchStartX = 0, touchStartY = 0;

let renderer, scene, camera, clock, root, starField, heroObject, serviceGroup, processGroup, projectGroup, contactGroup;
try {
  renderer = new THREE.WebGLRenderer({canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070a12, isMobile ? 0.032 : 0.023);
  camera = new THREE.PerspectiveCamera(42, window.innerWidth/window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.25, 10);
  clock = new THREE.Clock();
  root = new THREE.Group();
  scene.add(root);
  buildWorld();
  animate();
} catch (error) {
  console.error('Vanthis WebGL initialization failed:', error);
  fallback.hidden = false;
}

function mat(color, metalness=0.2, roughness=0.35, extra={}) {
  return new THREE.MeshStandardMaterial({color, metalness, roughness, ...extra});
}
function addLight(color, intensity, position, distance=0) {
  const light = new THREE.PointLight(color, intensity, distance);
  light.position.set(...position); scene.add(light); return light;
}
function createTextPlane(text, width, height, bg, fg, fontSize=52) {
  const c = document.createElement('canvas'); c.width=1024; c.height=512;
  const ctx=c.getContext('2d');
  ctx.fillStyle=bg; ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='rgba(255,255,255,.28)';ctx.lineWidth=3;ctx.strokeRect(18,18,c.width-36,c.height-36);
  ctx.fillStyle=fg;ctx.font='600 '+fontSize+'px Arial';ctx.fillText(text,65,270);
  ctx.fillStyle='rgba(255,255,255,.6)';ctx.font='22px monospace';ctx.fillText('VANTHIS®  /  DIGITAL EXPERIENCE',65,420);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide}));
  return mesh;
}
function buildWorld(){
  scene.add(new THREE.AmbientLight(0x91a5c7,0.65));
  addLight(0xd9f36a,90,[4,4,5]); addLight(0x477dff,70,[-5,1,3]); addLight(0xffbd75,35,[0,-4,-3]);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(18,80),new THREE.MeshBasicMaterial({color:0x0b1423,transparent:true,opacity:.68}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-3.4;scene.add(floor);
  const grid=new THREE.GridHelper(36,48,0x30415d,0x1c2b43);grid.position.y=-3.38;grid.material.transparent=true;grid.material.opacity=.22;scene.add(grid);

  const count=isMobile?650:1400, positions=new Float32Array(count*3), sizes=new Float32Array(count);
  for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*34;positions[i*3+1]=(Math.random()-.5)*20;positions[i*3+2]=(Math.random()-.5)*28-4;sizes[i]=Math.random()*1.4+.3;}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(positions,3));sg.setAttribute('aSize',new THREE.BufferAttribute(sizes,1));
  starField=new THREE.Points(sg,new THREE.PointsMaterial({color:0xb9c9e8,size:isMobile?.025:.035,transparent:true,opacity:.75,sizeAttenuation:true}));scene.add(starField);

  heroObject=new THREE.Group();root.add(heroObject);
  const knot=new THREE.Mesh(new THREE.TorusKnotGeometry(1.45,.34,180,24,2,5),mat(0x9cacc5,.92,.18,{metalness:1}));
  knot.rotation.set(.45,.25,.2);heroObject.add(knot);
  const inner=new THREE.Mesh(new THREE.IcosahedronGeometry(.55,2),mat(0xd9f36a,.65,.2));heroObject.add(inner);
  const ringMat=mat(0xd9f36a,.85,.22,{emissive:0x4d5e12,emissiveIntensity:.4});
  for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(2.25+i*.28,.012,8,180),ringMat);ring.rotation.set(.7+i*.45,.35+i*.3,.25);heroObject.add(ring);}
  const halo=new THREE.Mesh(new THREE.SphereGeometry(2.7,32,32),new THREE.MeshBasicMaterial({color:0x5875a8,wireframe:true,transparent:true,opacity:.055}));heroObject.add(halo);
  heroObject.position.set(2.55,.15,-1.5);

  serviceGroup=new THREE.Group();root.add(serviceGroup);
  const colors=[0xd9f36a,0x7da7ff,0xc4d1e7];
  for(let i=0;i<3;i++){
    const g=new THREE.Group();g.position.set(-2.6+i*2.6,-.1,0);
    const block=new THREE.Mesh(new THREE.BoxGeometry(1.22,2.15,.16),mat(colors[i],.45,.25,{emissive:colors[i],emissiveIntensity:.08}));g.add(block);
    const top=new THREE.Mesh(new THREE.BoxGeometry(1.25,.05,.2),mat(0xf6f3e9,.5,.25));top.position.y=1.08;g.add(top);
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.22,24,24),mat(colors[i],.8,.15,{emissive:colors[i],emissiveIntensity:.35}));orb.position.set(0,.2,.22);g.add(orb);
    for(let j=0;j<3;j++){const line=new THREE.Mesh(new THREE.BoxGeometry(.7,.025,.025),new THREE.MeshBasicMaterial({color:0xf5f6fa,transparent:true,opacity:.55}));line.position.set(0,-.45-j*.2,.12);g.add(line);}
    serviceGroup.add(g);
  }
  const serviceRing=new THREE.Mesh(new THREE.TorusGeometry(4.6,.018,8,160),mat(0x526a91,.8,.3));serviceRing.rotation.x=Math.PI/2.4;serviceGroup.add(serviceRing);serviceGroup.position.set(0,-.1,-1.5);

  processGroup=new THREE.Group();root.add(processGroup);
  const nodes=[[-2.7,.5,0],[-.9,1.5,.1],[1.05,.2,-.1],[2.75,1.05,0]];
  const nodeMat=mat(0xd9f36a,.75,.2,{emissive:0x596c18,emissiveIntensity:.5});
  nodes.forEach((p,i)=>{const sphere=new THREE.Mesh(new THREE.IcosahedronGeometry(i===3?.38:.28,2),nodeMat);sphere.position.set(...p);processGroup.add(sphere);const tor=new THREE.Mesh(new THREE.TorusGeometry(.48,.012,8,64),mat(0xaec1e6,.85,.2));tor.position.set(...p);tor.rotation.x=Math.PI/2;processGroup.add(tor);});
  for(let i=0;i<nodes.length-1;i++){const a=new THREE.Vector3(...nodes[i]),b=new THREE.Vector3(...nodes[i+1]),mid=a.clone().add(b).multiplyScalar(.5),dir=b.clone().sub(a);const line=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,dir.length(),8),mat(0x8199bd,.8,.25,{emissive:0x25395a,emissiveIntensity:.5}));line.position.copy(mid);line.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());processGroup.add(line);}
  processGroup.position.set(0,-.4,-1.8);

  projectGroup=new THREE.Group();root.add(projectGroup);
  const card=createTextPlane('QAHWA',4.2,2.1,'#17241f','#f0d7a5',96);card.position.set(0,.3,.1);projectGroup.add(card);
  const cardBack=new THREE.Mesh(new THREE.BoxGeometry(4.3,2.2,.12),mat(0x8a6c49,.7,.26));cardBack.position.z=-.02;projectGroup.add(cardBack);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(4.55,2.45,.08),mat(0xd9f36a,.9,.18));frame.position.z=-.1;projectGroup.add(frame);
  const small=createTextPlane('COFFEE  /  COMMUNITY  /  CRAFT',3.1,.38,'#0e1715','#d9f36a',25);small.position.set(0,-.8,.2);projectGroup.add(small);
  const orbit=new THREE.Mesh(new THREE.TorusGeometry(3.3,.015,8,160),mat(0xd9f36a,.7,.3));orbit.rotation.set(.4,.2,.6);projectGroup.add(orbit);
  for(let i=0;i<8;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.045,12,12),new THREE.MeshBasicMaterial({color:0xd9f36a}));const a=i/8*Math.PI*2;b.position.set(Math.cos(a)*3.3,Math.sin(a)*1.25,Math.sin(a*2)*.25);projectGroup.add(b);}
  projectGroup.position.set(0,.05,-1.4);

  contactGroup=new THREE.Group();root.add(contactGroup);
  const portal=new THREE.Mesh(new THREE.TorusGeometry(2.1,.075,16,120),mat(0xd9f36a,.9,.16,{emissive:0x596c18,emissiveIntensity:.5}));portal.position.set(0,.2,-1);contactGroup.add(portal);
  const portal2=new THREE.Mesh(new THREE.TorusGeometry(1.72,.018,8,120),mat(0x9ab5e2,.8,.2));portal2.position.set(0,.2,-1);contactGroup.add(portal2);
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(.95,32,32),new THREE.MeshPhysicalMaterial({color:0x20385b,metalness:.55,roughness:.12,transmission:.35,thickness:1,transparent:true,opacity:.8}));sphere.position.set(0,.2,-1.2);contactGroup.add(sphere);
  root.add(new THREE.HemisphereLight(0x7f9ac7,0x101521,1.1));
  setSceneVisibility();
}
const sceneGroups=[heroObject,serviceGroup,processGroup,projectGroup,contactGroup];
const cameraStops=[
  {p:[0,.1,10],look:[0,0,0],g:[0,0,0]},
  {p:[0,.2,10],look:[0,0,-1],g:[0,0,0]},
  {p:[0,.1,10],look:[0,0,-1],g:[0,0,0]},
  {p:[0,.2,9.2],look:[0,0,-1],g:[0,0,0]},
  {p:[0,.15,9.5],look:[0,0,-1],g:[0,0,0]}
];
let camFrom=null,camTo=null,camStart=0,camDuration=1.65;
function setSceneVisibility(){sceneGroups.forEach((g,i)=>{g.visible=i===current;});}
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
function go(index){
  const next=Math.max(0,Math.min(4,index));if(next===current||transitioning)return;
  current=next;transitioning=true;setSceneVisibility();
  chapters.forEach((el,i)=>el.classList.toggle('active',i===current));
  dots.forEach((el,i)=>el.classList.toggle('active',i===current));
  hudLabel.textContent=labels[current];sceneCount.textContent=String(current+1).padStart(2,'0')+' / 05';
  camFrom={position:camera.position.clone(),target:lookTarget.clone()};
  camTo={position:new THREE.Vector3(...cameraStops[current].p),target:new THREE.Vector3(...cameraStops[current].look)};
  camStart=clock.getElapsedTime();targetYaw=0;targetPitch=0;
  document.querySelector('.scene-glow').style.opacity=current===3?'.3':'.8';
  if(current===4){const c=document.querySelector('.contact-chapter');c.scrollTop=0;}
  setTimeout(()=>{transitioning=false;},reduceMotion?10:1700);
}
let lookTarget=new THREE.Vector3(0,0,0);
document.querySelectorAll('[data-next]').forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.next))));
document.querySelectorAll('[data-scene]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();go(Number(b.dataset.scene));}));
dots.forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.go))));
prevButton.addEventListener('click',()=>go(current-1));nextButton.addEventListener('click',()=>go(current+1));
window.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();go(current+1);}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(current-1);}});
experience.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,input,textarea,select,form'))return;pointerDown=true;moved=false;pointerX=e.clientX;pointerY=e.clientY;experience.setPointerCapture?.(e.pointerId);});
experience.addEventListener('pointermove',e=>{if(!pointerDown)return;const dx=e.clientX-pointerX,dy=e.clientY-pointerY;if(Math.abs(dx)+Math.abs(dy)>3)moved=true;pointerX=e.clientX;pointerY=e.clientY;targetYaw=Math.max(-.24,Math.min(.24,targetYaw-dx*.002));targetPitch=Math.max(-.13,Math.min(.13,targetPitch+dy*.0015));});
experience.addEventListener('pointerup',e=>{if(!pointerDown)return;pointerDown=false;if(coarsePointer&&Math.abs(e.clientX-touchStartX)>55&&Math.abs(e.clientY-touchStartY)<90)go(current+(e.clientX<touchStartX?1:-1));});
experience.addEventListener('pointercancel',()=>{pointerDown=false;});
experience.addEventListener('touchstart',e=>{if(e.target.closest('button,a,input,textarea,select,form'))return;const t=e.changedTouches[0];touchStartX=t.clientX;touchStartY=t.clientY;},{passive:true});
function animate(){
  requestAnimationFrame(animate);if(!renderer)return;
  const t=clock.getElapsedTime(),dt=Math.min(clock.getDelta(),.04);
  if(camFrom&&camTo&&transitioning){const k=ease(Math.min(1,(t-camStart)/(reduceMotion?.01:camDuration)));camera.position.lerpVectors(camFrom.position,camTo.position,k);lookTarget.lerpVectors(camFrom.target,camTo.target,k);if(k>=1){camFrom=null;camTo=null;transitioning=false;}}
  yaw+=(targetYaw-yaw)*.035;pitch+=(targetPitch-pitch)*.035;
  camera.position.x+=yaw*.18;camera.position.y+=pitch*.18;camera.lookAt(lookTarget.x+yaw*.35,lookTarget.y+pitch*.25,lookTarget.z);
  if(heroObject){heroObject.rotation.y=t*.16;heroObject.rotation.x=Math.sin(t*.3)*.08;heroObject.children[1].rotation.y=-t*.3;}
  if(serviceGroup)serviceGroup.children.forEach((g,i)=>{if(g.isGroup&&i<3){g.rotation.y=Math.sin(t*.6+i)*.08;g.position.y=-.1+Math.sin(t*.8+i*1.7)*.08;}});
  if(processGroup)processGroup.rotation.y=Math.sin(t*.25)*.09;
  if(projectGroup){projectGroup.rotation.y=Math.sin(t*.35)*.1;projectGroup.rotation.x=Math.sin(t*.5)*.035;}
  if(contactGroup){contactGroup.rotation.y=t*.12;contactGroup.children[2].rotation.x=t*.18;}
  if(starField)starField.rotation.y=t*.006;
  renderer.render(scene,camera);
}
function resize(){
  if(!renderer)return;const w=window.innerWidth,h=window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,isMobile?1.35:1.8));renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.fov=w<760?48:42;camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize,{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&renderer)renderer.setSize(window.innerWidth,window.innerHeight,false);});
