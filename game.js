import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = id => document.getElementById(id);
const ui = {loading:$('loading'),hud:$('hud'),error:$('error'),pHealth:$('player-health'),eHealth:$('enemy-health'),pHp:$('player-hp'),eHp:$('enemy-hp'),timer:$('timer'),round:$('round-label'),stamina:$('stamina-fill'),message:$('message'),result:$('result'),resultTitle:$('result-title'),resultCopy:$('result-copy')};

let scene,camera,renderer,clock,player,enemy,arena,elapsed=0,round=1,gameOver=false;
let pHP=100,eHP=100,stamina=100,timeLeft=90,specialCooldown=0,messageTimer=0;
const input={x:0,y:0,block:false};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mat=(color,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const mats={skin:mat('#b87954'),dark:mat('#18212a'),shirt:mat('#d94f36'),pants:mat('#283745'),shoe:mat('#111418'),enemy:mat('#343d4b'),enemyPants:mat('#171d25'),glove:mat('#e3a14d'),road:mat('#343b42'),concrete:mat('#747a7e'),metal:mat('#202a32',.35,.75),window:mat('#1c394a',.25,.25),line:mat('#d7c9a6')};

function box(parent,w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function limb(parent,a,b,r1,r2,material){const len=new THREE.Vector3().subVectors(b,a).length();const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,len,8),material);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3().subVectors(b,a).normalize());m.castShadow=true;parent.add(m);return m;}

function makeFighter(isEnemy=false){
 const root=new THREE.Group();scene.add(root);
 const torso=new THREE.Group();torso.position.y=1.15;root.add(torso);
 const bodyMat=isEnemy?mats.enemy:mats.shirt, legMat=isEnemy?mats.enemyPants:mats.pants;
 box(torso,.72,.86,.38,bodyMat,0,.05,0);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.23,14,12),mats.skin);head.position.set(0,.68,0);head.castShadow=true;torso.add(head);
 // Hair and face details
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.235,12,8,0,Math.PI*2,0,Math.PI*.48),mat('#17191d'));hair.position.copy(head.position);torso.add(hair);
 box(torso,.16,.06,.025,mat('#15191d'),0,.68,.215);
 const hips=new THREE.Group();hips.position.y=.68;root.add(hips);
 const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.2,0,0);legR.position.set(.2,0,0);hips.add(legL,legR);
 for(const leg of [legL,legR]){box(leg,.25,.68,.28,legMat,0,-.31,0);box(leg,.3,.16,.46,mats.shoe,0,-.68,.08);}
 const arms=[];
 for(const side of [-1,1]){
  const arm=new THREE.Group();arm.position.set(side*.43,1.48,0);root.add(arm);
  limb(arm,new THREE.Vector3(0,0,0),new THREE.Vector3(side*.02,-.48,.02),.13,.105,bodyMat);
  limb(arm,new THREE.Vector3(side*.02,-.48,.02),new THREE.Vector3(side*.03,-.82,.12),.105,.085,mats.skin);
  const fist=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),mats.glove);fist.position.set(side*.03,-.86,.13);fist.castShadow=true;arm.add(fist);
  arms.push(arm);
 }
 // Simple belt accent
 box(hips,.58,.09,.34,mat('#a77b3d',.5,.35),0,-.02,0);
 root.userData={torso,hips,legL,legR,arms,isEnemy,attack:0,attackType:'punch',hit:0,block:false,walk:0,baseY:0};
 return root;
}
function building(x,z,w,d,h,color){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 box(g,w,h,d,mat(color),0,h/2,0);
 for(let y=1.4;y<h-0.5;y+=1.5)for(let xx=-w/2+.55;xx<w/2-.3;xx+=1.05){
  box(g,.55,.72,.035,mats.window,xx,y,d/2+.025);
 }
 for(let xx=-w/2+.5;xx<w/2;xx+=1.5){box(g,.06,h,.06,mats.metal,xx,h/2,d/2+.06);}
}
function makeArena(){
 scene.background=new THREE.Color('#111b25');scene.fog=new THREE.Fog('#111b25',18,55);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),mats.road);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 // Sidewalks and lane markings
 box(scene,32,.18,3,mats.concrete,0,.08,-8);box(scene,32,.18,3,mats.concrete,0,.08,8);
 for(let x=-14;x<15;x+=5)box(scene,2,.012,.12,mats.line,x,.02,0);
 building(-12,-13,7,5,12,'#303c47');building(12,-14,8,5,15,'#263440');building(-15,2,5,5,9,'#3a4248');building(15,3,6,5,11,'#313c46');
 // street lamps
 for(const x of [-9,9]){const pole=box(scene,.12,5,.12,mats.metal,x,2.5,-5);box(scene,.9,.12,.18,mats.metal,x+.35,4.9,-5);const light=new THREE.PointLight('#ffbd83',35,12);light.position.set(x+.7,4.7,-5);scene.add(light);}
 // dumpsters and crates
 box(scene,1.8,1.1,1.1,mat('#263d3b'),-7,.55,-1);box(scene,1,1,1,mat('#69513b'),7,.5,2);
 // skyline haze light
 const hemi=new THREE.HemisphereLight('#b8d3e8','#30343a',2.0);scene.add(hemi);
 const key=new THREE.DirectionalLight('#ffd0a2',3.2);key.position.set(-7,13,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-22;key.shadow.camera.right=22;key.shadow.camera.top=22;key.shadow.camera.bottom=-22;scene.add(key);
 const rim=new THREE.DirectionalLight('#5a8ec4',1.5);rim.position.set(8,8,-8);scene.add(rim);
}
function setup(){
 scene=new THREE.Scene();clock=new THREE.Clock();
 camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,100);camera.position.set(0,5.5,10);
 renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 $('game').insertBefore(renderer.domElement,$('game').firstChild);
 makeArena();player=makeFighter(false);enemy=makeFighter(true);
 player.position.set(-1.7,0,2);enemy.position.set(1.7,0,-1.8);player.rotation.y=Math.PI;enemy.rotation.y=Math.PI;
 window.addEventListener('resize',resize);resize();
 ui.loading.classList.add('hidden');ui.hud.classList.remove('hidden');
 requestAnimationFrame(loop);
}
function resize(){if(!camera)return;camera.aspect=innerWidth/innerHeight;camera.position.z=innerWidth<600?12:10;camera.fov=innerWidth<600?59:52;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));}
function face(a,b){const dx=b.position.x-a.position.x,dz=b.position.z-a.position.z;a.rotation.y=Math.atan2(dx,dz);}
function distance(a,b){return Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z);}
function showMessage(s){ui.message.textContent=s;ui.message.classList.add('show');messageTimer=1.05;}
function attack(f,type){if(gameOver||f.userData.attack>0)return;if(f===player&&type==='special'&&specialCooldown>0)return;
 if(f===player&&type==='special'){if(stamina<35){showMessage('LOW STAMINA');return;}stamina-=35;specialCooldown=8;}
 if(f===player&&type!=='block'){const cost=type==='kick'?16:10;if(stamina<cost){showMessage('TIRED');return;}stamina-=cost;}
 f.userData.attack=type==='special'?.62:type==='kick'?.48:.36;f.userData.attackType=type;
}
function resolveHit(attacker,defender){
 const a=attacker.userData;if(a.attack<=0)return;
 const active=a.attack<.22;
 if(active&&!a.hit){a.hit=1;
  if(distance(attacker,defender)<(a.attackType==='special'?2.8:2.1)){
   const d=defender.userData;const blocked=d.block&&defender===player;
   const damage=blocked?2:(a.attackType==='special'?25:a.attackType==='kick'?15:9);
   if(defender===enemy)eHP=Math.max(0,eHP-damage);else pHP=Math.max(0,pHP-damage);
   if(!blocked){d.hit=.22;const push=new THREE.Vector3(defender.position.x-attacker.position.x,0,defender.position.z-attacker.position.z).normalize();defender.position.addScaledVector(push,.5);}
   showMessage(blocked?'BLOCKED!':damage>=20?'BIG HIT!':'HIT!');
   updateHUD();
   if(eHP<=0||pHP<=0)finish(eHP<=0);
  }
 }
 if(a.attack<=0){a.hit=0;}
}
function animateFighter(f,dt){
 const d=f.userData;d.walk+=dt*9;
 const moving=f===player?(Math.abs(input.x)+Math.abs(input.y)>.15):distance(f,player)>1.65;
 const swing=Math.sin(d.walk)*.07*(moving?1:0);
 d.legL.rotation.x=swing;d.legR.rotation.x=-swing;
 d.torso.rotation.z=d.hit>0?(Math.random()-.5)*.15:0;
 d.torso.position.y=1.15+Math.abs(Math.sin(d.walk*2))*(moving?.025:0);
 d.arms.forEach((arm,i)=>{arm.rotation.x=0;arm.rotation.z=0;if(d.block){arm.rotation.x=-.8;arm.rotation.z=(i===0?-.4:.4);}else if(d.attack>0){const side=i===0?-1:1;arm.rotation.x=-.15;arm.rotation.z=side*(d.attackType==='kick'?.1:.8)*Math.sin((1-d.attack/.5)*Math.PI);}});
 if(d.attack>0){d.attack=Math.max(0,d.attack-dt);if(d.attack<=0)d.hit=0;}
 if(d.hit>0)d.hit=Math.max(0,d.hit-dt);
}
function update(dt){
 if(gameOver)return;
 elapsed+=dt;timeLeft=Math.max(0,timeLeft-dt);specialCooldown=Math.max(0,specialCooldown-dt);
 // Player movement in world plane, 360 degree direction relative to camera-facing arena.
 const mag=Math.hypot(input.x,input.y);let mx=input.x,mz=input.y;
 if(mag>1){mx/=mag;mz/=mag;}
 const speed=input.block?1.25:3.3;
 player.position.x=clamp(player.position.x+mx*speed*dt,-9,9);
 player.position.z=clamp(player.position.z+mz*speed*dt,-6.3,6.3);
 if(mag>.08)player.rotation.y=Math.atan2(mx,mz);
 // Enemy AI: approach, circle, attack, occasional guard.
 const dist=distance(enemy,player);face(enemy,player);
 enemy.userData.block=dist<2.3&&Math.sin(elapsed*1.7)>0.82;
 if(dist>1.55){const dx=player.position.x-enemy.position.x,dz=player.position.z-enemy.position.z;enemy.position.x+=dx/dist*1.75*dt;enemy.position.z+=dz/dist*1.75*dt;}
 else if(enemy.userData.attack<=0&&Math.random()<dt*1.5){attack(enemy,Math.random()<.22?'kick':'punch');}
 if(input.block)player.userData.block=true;else player.userData.block=false;
 if(!input.block&&mag<.1)stamina=Math.min(100,stamina+8*dt);
 animateFighter(player,dt);animateFighter(enemy,dt);
 resolveHit(player,enemy);resolveHit(enemy,player);
 // Smooth camera keeps both fighters framed.
 const mid=new THREE.Vector3().addVectors(player.position,enemy.position).multiplyScalar(.5);
 const desired=new THREE.Vector3(mid.x*.32,5.0,mid.z+9.2);
 camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(mid.x,1.1,mid.z-.1);
 ui.timer.textContent=String(Math.ceil(timeLeft)).padStart(2,'0');
 ui.stamina.style.width=stamina+'%';
 if(timeLeft<=0)finish(pHP>=eHP);
}
function updateHUD(){ui.pHealth.style.width=pHP+'%';ui.eHealth.style.width=eHP+'%';ui.pHp.textContent=Math.ceil(pHP);ui.eHp.textContent=Math.ceil(eHP);}
function finish(win){if(gameOver)return;gameOver=true;ui.result.classList.remove('hidden');ui.resultTitle.textContent=win?'YOU WIN':'YOU LOSE';ui.resultCopy.textContent=win?'The street is yours. Round complete.':'The rival took this round. Run it back.';showMessage(win?'K.O.':'DEFEATED');}
function loop(){const dt=Math.min(clock.getDelta(),.04);if(messageTimer>0){messageTimer-=dt;if(messageTimer<=0)ui.message.classList.remove('show');}update(dt);renderer.render(scene,camera);requestAnimationFrame(loop);}

// Touch joystick
const joy=$('joystick'),stick=$('stick');let joyId=null,joyRect;
function joyStart(e){e.preventDefault();joyId=e.pointerId;joy.setPointerCapture(joyId);joyRect=joy.getBoundingClientRect();joyMove(e);}
function joyMove(e){if(joyId!==e.pointerId)return;const cx=joyRect.left+joyRect.width/2,cy=joyRect.top+joyRect.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=38,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}stick.style.transform=`translate(${dx}px,${dy}px)`;input.x=dx/max;input.y=dy/max;}
function joyEnd(e){if(joyId!==e.pointerId)return;joyId=null;input.x=0;input.y=0;stick.style.transform='translate(0,0)';}
joy.addEventListener('pointerdown',joyStart);joy.addEventListener('pointermove',joyMove);joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
document.querySelectorAll('[data-action]').forEach(btn=>{
 const type=btn.dataset.action;
 const down=e=>{e.preventDefault();btn.classList.add('active');if(type==='block')input.block=true;else attack(player,type);};
 const up=()=>{btn.classList.remove('active');if(type==='block')input.block=false;};
 btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('pointerleave',up);
});
$('restart').addEventListener('click',()=>{pHP=eHP=100;stamina=100;timeLeft=90;specialCooldown=0;gameOver=false;player.position.set(-1.7,0,2);enemy.position.set(1.7,0,-1.8);player.rotation.y=Math.PI;enemy.rotation.y=Math.PI;ui.result.classList.add('hidden');updateHUD();showMessage('FIGHT!');});
try{setup();}catch(err){console.error(err);ui.loading.classList.add('hidden');ui.error.classList.remove('hidden');}
