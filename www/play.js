const $=s=>document.querySelector(s),renderer=document.createElement('canvas').getContext('webgl2')?new T.WebGLRenderer({antialias:!window.matchMedia?.('(pointer:coarse)').matches,powerPreference:'high-performance'}):flatRenderer(),camera=new T.PerspectiveCamera(59,1,.045,240)
document.body.append(renderer.domElement)
let mobileGPU=!!window.matchMedia?.('(pointer:coarse)').matches,scaleGPU=1,frames=0,frameTime=0
let quality=$('#quality')
function setQuality(){
 if(!renderer.isWebGLRenderer)return
 scaleGPU=quality.value==='lite'?.94:quality.value==='high'?Math.min(devicePixelRatio||1,1.7):1
 renderer.setPixelRatio(scaleGPU)
}
try{quality.value=localStorage.getItem('pg-quality')||'auto'}catch{}
quality.onchange=()=>{setQuality();try{localStorage.setItem('pg-quality',quality.value)}catch{}}
setQuality()
onresize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};onresize()
scene.background=new T.Color(0x9ac4eb);scene.fog=new T.FogExp2(0xcbdcee,.007)
const hemi=new T.HemisphereLight(0xfffaff,0x939fc2,1.74);scene.add(hemi)
const sun=put(scene,new T.DirectionalLight(0xfff0e2,2.1),35,43,-27)
function batch(g){
let groups=new Map()
for(let o of [...g.children])if(o.isMesh&&!o.material.map&&!o.material.vertexColors){
o.updateMatrix();let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix)
if(!groups.has(o.material))groups.set(o.material,[[],[]]);let [p,n]=groups.get(o.material);p.push(...geo.attributes.position.array);n.push(...geo.attributes.normal.array);g.remove(o)}
for(let [m,[p,n]] of groups){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));put(g,new T.Mesh(geo,m))}
}
let yard=group(scene),gold=0xffbc38
let cv=document.createElement('canvas');cv.width=cv.height=512;let ctx=cv.getContext('2d')
ctx.fillStyle='#505562';ctx.fillRect(0,0,512,512)
for(let i=0;i<68000;i++){ctx.fillStyle=Math.random()<.5?'#ffffff10':'#00000022';ctx.fillRect(Math.random()*512,Math.random()*512,2,2)}
let asphalt=new T.CanvasTexture(cv);asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(20,16)
box(yard,new T.MeshLambertMaterial({map:asphalt}),0,-.055,0,205,.1,165)
for(let i=-46;i<=46;i+=4)for(let s of [-1,1])box(yard,white,i,.003,24*s,.083,.01,6)
for(let s of [-1,1]){
box(yard,gold,0,.005,s*27,96,.01,.095)
for(let x=-48;x<=48;x+=4)box(yard,white,x,.004,s*18,1.8,.01,.095)
for(let i=-100;i<100;i+=2)box(yard,i%4?red:white,i+1,.43,s*80,2,.86,.54)
for(let i=-80;i<80;i+=2)box(yard,i%4?red:white,s*100,.43,i+1,.54,.86,2)
for(let x=-90;x<=90;x+=18){cyl(yard,black,x,4,s*79,.12,8);box(yard,black,x,8,s*79,2,.18,.52);box(yard,white,x,7.88,s*79,1.9,.09,.48)}
for(let x=-111;x<112;x+=11){let h=7+Math.random()*27;for(let [u,z] of [[x,s*97],[s*118,x]]){box(yard,0x627287,u,h/2,z,10,h,12);for(let y=3;y<h;y+=3)box(yard,0x374662,u,y,z,10.05,1.33,12.05)}}
}
let mapItems=[]
function paintItem(g,[k,x,z],edit=false,index=0){
 if(k>=6){plotObject(g,k,x,z,edit,index);return}
 g.fillStyle=['#ff8735','#ff675b','#ff675b','#111921','#fff4ba','#ffc942'][k]
 if(k===5){
  for(let r of [6,12]){g.beginPath();g.arc(x,z,r,0,pi*2);g.strokeStyle='#e7ae4b';g.lineWidth=edit?.29:.09;g.stroke()}
  if(edit)g.fillRect(x-.36,z-.36,.72,.72)
 }else if(k===0||k===3){
  g.beginPath();g.arc(x,z,k===3?.74:edit?.59:.25,0,pi*2);g.fill()
  if(k===3){g.strokeStyle='#a5b1bd';g.lineWidth=.14;g.stroke()}
 }else{
  let w=k===2?.8:5,h=k===2?5:k===4?.36:.8
  g.fillRect(x-w/2,z-h/2,w,h)
 }
}
function installMap(items){
 mapItems=items
 if(trackLayer)scene.remove(trackLayer)
 gates=[...items.filter(([k])=>k===17||k===18),...items.filter(([k])=>k>=19)]
 if(!targetMarker){targetMarker=put(scene,new T.Mesh(new T.ConeGeometry(.85,1.6,6),new T.MeshBasicMaterial({color:0xc6ff46})));targetMarker.rotation.z=pi;targetMarker.visible=false}
 let g=trackLayer=group(scene)
 for(let [k,x,z] of items){
  if(k>=6){buildObject(g,k,x,z);continue}
  if(k===0){put(g,new T.Mesh(new T.ConeGeometry(.25,.74,8),mat(0xff520c)),x,.37,z);cyl(g,white,x,.34,z,.15,.09,8);box(g,black,x,.035,z,.5,.07,.5)}
  if(k===1||k===2){for(let j=-2;j<=2;j++)box(g,j%2?white:red,x+(k===1?j:0),.55,z+(k===2?j:0),k===1?1:.8,1.1,k===2?1:.8)}
  if(k===3)for(let n=0;n<3;n++)cyl(g,n===1?gold:black,x,.17+n*.35,z,.63,.33,12)
  if(k===4)box(g,white,x,.022,z,5,.01,.3)
  if(k===5)for(let r of [6,12])put(g,new T.Mesh(new T.RingGeometry(r,r+.1,64),mat(gold)),x,.018, z).rotation.x=-pi/2
 }
 batch(g)
}
batch(yard)
// A small static cubemap keeps the paint readable without rendering the world twice.
const finishes=new Map(paints.map(key=>[key,key]))
if(renderer.isWebGLRenderer){
 const faces=Array.from({length:6},(_,i)=>{
  let tile=document.createElement('canvas');tile.width=tile.height=128
  const p=tile.getContext('2d'),g=p.createLinearGradient(0,0,0,128)
  for(let [a,c] of [[0,'#83add4'],[.32,'#d7eaff'],[.46,'#fff8dc'],[.5,'#677389'],[.53,'#242c37'],[1,'#414450']])g.addColorStop(a,c)
  p.fillStyle=i===2?'#83add4':i===3?'#414450':g;p.fillRect(0,0,128,128)
  if(i!==2&&i!==3)for(let j=0;j<16;j++){let h=3+Math.abs(Math.sin(j*4+i))*13;p.fillStyle='#414e62';p.fillRect(j*8,65-h,7,h)}
  return tile
 })
 const env=new T.CubeTexture(faces);env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true
 for(const [key,color] of [...finishes,[glass,0x14293c]]){
  let windowPane=key===glass
  let paint=new T.MeshPhongMaterial({color,side:T.DoubleSide,envMap:env,combine:T.MixOperation,
   reflectivity:windowPane?.21: .047,shininess:92,specular:0x586579,
   emissive:color,emissiveIntensity:windowPane?.04:.24})
  mats.set(key,paint)
 }
}
// Merge painted wheel parts while preserving their local steering axes.
const wheelMat=new T.MeshPhongMaterial({vertexColors:true,shininess:47,side:T.DoubleSide})
function wheelBatch(w,keep=()=>false){
 let pos=[],norm=[],col=[]
 for(let part of [...w.children]){
  if(!part.isMesh||keep(part))continue
  part.updateMatrix()
  let geo=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone()
  geo.applyMatrix4(part.matrix)
  let c=part.material.color
  pos.push(...geo.attributes.position.array);norm.push(...geo.attributes.normal.array)
  for(let i=0;i<geo.attributes.position.count;i++)col.push(c.r,c.g,c.b)
  w.remove(part)
 }
 let geo=new T.BufferGeometry()
 for(let [key,arr] of [['position',pos],['normal',norm],['color',col]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
 put(w,new T.Mesh(geo,wheelMat))
}
const model=$('#model'),lengths=specs.map(r=>r[0]),signals=[],templates=[],autos=[]
let evening=false,timeOffset=Infinity,serverTime=0,lastHeading=0
const glowCanvas=document.createElement('canvas')
glowCanvas.width=glowCanvas.height=128
const brush=glowCanvas.getContext('2d'),glow=brush.createRadialGradient(64,64,0,64,64,64)
glow.addColorStop(0,'#fffadc');glow.addColorStop(.55,'#ffecb668');glow.addColorStop(1,'#ffeeaa00')
brush.fillStyle=glow;brush.fillRect(0,0,128,128)
const pool=new T.MeshBasicMaterial({map:new T.CanvasTexture(glowCanvas),transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending})
const amber=new T.MeshBasicMaterial({color:0xff9a0a}),ice=new T.MeshBasicMaterial({color:0xe1ffff}),ruby=new T.MeshBasicMaterial({color:0xff2535})
function setEvening(on){
 evening=on
 if(!on)return
 scene.background.setHex(0x111931);scene.fog=new T.FogExp2(0x202c49,.009)
 hemi.color.setHex(0xb7caff);hemi.intensity=.81;sun.color.setHex(0xa2c8ff);sun.intensity=.73
 if(city)return
 const town=group(scene)
 for(let s of [-1,1]){
  for(let x=-90;x<=90;x+=18){
   box(town,ice,x,7.86,s*79,2,.15,.55)
   let p=put(scene,new T.Mesh(new T.PlaneGeometry(24,22),pool),x,.032,s*74);p.rotation.x=-pi/2
  }
  for(let x=-111;x<112;x+=11)for(let y=3;y<=6;y+=3)for(let j=-4;j<=4;j+=2){
   if((x+y+j)%3)box(town,amber,x+j,y,s*90.91,1.1,.71,.08)
   if((x-y+j)%4)box(town,ice,s*112.91,y,x+j,.08,.71,1.1)
  }
  if(s===1)for(const [k,x,z] of mapItems)if(k===1||k===2)box(town,z>0?amber:ice,x,1.14,z,k===1?4:.1,.06,k===1?.1:4)

 }
 batch(town)
 let sky=put(scene,new T.Mesh(new T.SphereGeometry(185,32,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 dir; void main(){vec3 v=normalize(dir);float y=smoothstep(-.05,.38,v.y);float d=distance(v,normalize(vec3(.32,.23,-1.)));vec3 col=mix(vec3(.18,.235,.38),vec3(.009,.015,.066),sqrt(y));gl_FragColor=vec4(col+vec3(.83,.91,1.)*(.18*exp(-7.*d)+1.-smoothstep(.023,.025,d)),1.);}'
 })));sky.renderOrder=-5;sky.onBeforeRender=()=>sky.position.copy(camera.position)
}
function hexColor(i){return '#'+paints[i].toString(16).padStart(6,'0')}
function repaint(o,hex){
 o.hex=hex
 for(const m of o.coats){m.color.set(hex);m.emissive.set(hex)}
}
function makeCar(i,hex=hexColor(i),style=0,drop=0,wing=false){
 const variant=i*5+style
 const L=lengths[i]
 if(!templates[variant]){
  let shell=car(i,style);scene.remove(shell)
  for(let w of shell.userData.wheels)wheelBatch(w)
  shell.userData={}
  wheelBatch(shell,p=>!!p.material.envMap||p.material===mat(paints[i]))
  batch(shell)
  if(renderer.isWebGLRenderer){
   const plate=document.createElement('canvas');plate.width=256;plate.height=56
   const p=plate.getContext('2d');p.fillStyle='#0d1321';p.fillRect(0,0,256,56)
   p.fillStyle='#f8fafc';p.fillRect(4,4,248,48);p.fillStyle='#1749ac';p.fillRect(4,4,28,48)
   p.fillStyle='#fff';p.font='bold 14px Arial';p.fillText('PL',9,46)
   p.fillStyle='#11151c';p.font='bold 42px Arial';p.fillText(['PO XV70','PO AU15','PO B6','PO 350Z','PO E36','PO A4','PO LEON','PO E210','PO RAV4'][i],43,43)
   let tex=new T.CanvasTexture(plate);tex.colorSpace=T.SRGBColorSpace
   put(shell,new T.Mesh(new T.PlaneGeometry(.54,.124),new T.MeshBasicMaterial({map:tex})),0,plateY[i],L+.03)
   put(shell,new T.Mesh(new T.PlaneGeometry(.54,.124),new T.MeshBasicMaterial({map:tex})),0,i===1?.452:i===2?.435:.417,-L-.094).rotation.y=pi
  }
  templates[variant]=shell
 }
 let o=group(scene);o.kind=i;o.body=templates[variant].clone();o.add(o.body)
 o.userData.wheels=o.body.children.filter(p=>p.isGroup)
 o.rotation.order='YXZ'
 o.proxy=group(o);o.proxy.visible=false
 box(o.proxy,paints[i],0,.56,0,1.82,.9,2*L)
 box(o.proxy,glass,0,1.18,.34,1.51,.44,i===1?3:2.4)
 o.coats=[]
 for(let part of [...o.body.children,...o.proxy.children])if(part.material===mat(paints[i])){
  part.material=part.material.clone();o.coats.push(part.material)
 }
 repaint(o,hex)
 o.stop=new T.MeshBasicMaterial({color:0x9a0710})
 o.light=group(o);o.flash=group(o)
 o.light.visible=o.flash.visible=false
 for(let s of [-1,1]){
  let y=lampY[i],w=specs[i][1]
  const x=[.387,.364,.396,.44,.385,.48,.393,.278,.303][i]
  if(i===5||i===6||i===4)rod(o,o.stop,[s*(i===5?.49:.45),y-.055,L+.081],[s*.707,y-.047,L+.081],.014)
  else rod(o,o.stop,[s*(x+.066),y-.049,L+.031],[s*(w*.82),y-.025,L+.031],.014)
  if(i<2){for(let x of i?[.519,.646]:[.465,.558,.652])cyl(o.light,ice,s*x,.659,-L-.064,i?.038:.031,.01,12).rotation.x=pi/2}
  else if([2,4,5,6].includes(i))for(let f of [.433,.621])cyl(o.light,ice,s*f,.673,-L-(i===5||i===6?.105:.063),.052,.015,16).rotation.x=pi/2
  else box(o.light,ice,s*.56,.682,-L-.058,.368,.045,.02).rotation.z=s*.15
  if(i===5||i===6||i===4)rod(o.light,ruby,[s*.481,y-.01,L+.082],[s*.71,y-.011,L+.082],.011)
  else rod(o.light,ruby,[s*x,y+.032,L+.032],[s*w*.84,y+.094,L+.032],.012)
  rod(o.flash,amber,[s*w*.709,y+.016,L+([4,5,6].includes(i)?.084:.034)],[s*w*.84,y+.027,L+([4,5,6].includes(i)?.084:.034)],.02)
  box(o.flash,amber,s*.719,.654,-L-([4,5,6].includes(i)?.093:.076),.076,.041,.013)
 }
 batch(o.light);batch(o.flash)
 let hatch=i===1||i>=6
 box(o,o.stop,0,hatch?specs[i][2]-.067:deck[i]+.075,hatch?specs[i][5]+.19:specs[i][6]-.043,.368,.018,.02);batch(o)
 if(wing){
  let y=hatch?specs[i][2]+.086:deck[i]+.18,z=hatch?specs[i][5]:L-.188
  for(let side of [-1,1])box(o,black,.491*side,y-.073,z,.041,.163,.093)
  box(o,black,0,y,z,1.56,.04,.205).rotation.x=-.14
 }
 for(let part of o.children)part.position.y-=drop/100
 for(let wheel of o.userData.wheels)wheel.position.y+=drop/100
 o.beam=put(o,new T.Mesh(new T.PlaneGeometry(8,19),pool),0,.05,-L-6.65);o.beam.rotation.x=-pi/2;o.beam.visible=false
 let sh=new T.MeshBasicMaterial({color:0x060b16,transparent:true,opacity:.53,depthWrite:false})
 o.ground=put(scene,new T.Mesh(new T.CircleGeometry(1,28),sh));o.ground.rotation.order='YXZ';o.ground.rotation.x=-pi/2;o.ground.scale.set(1.17,L+.22,1)
 o.position.set(0,0,22);o.ground.position.set(0,.024,22);return o
}
function dropCar(o){
 scene.remove(o,o.ground);o.ground.material.dispose();o.ground.geometry.dispose();o.stop.dispose();o.coats.forEach(m=>m.dispose())
 for(let p of o.children)if(p!==o.body)p.traverse(x=>{if(x.geometry&&x.geometry!==cube)x.geometry.dispose()})
}
function syncCars(){
 let old=new Map(autos.map(o=>[o.serial,o]));autos.length=0
 for(let c of cars){
  let o=old.get(c.ID)
  if(!o){o=makeCar(c.Model,c.Paint||hexColor(c.Model),c.Rim,c.Drop,c.Wing);o.serial=c.ID;o.position.set(c.X,c.Y,c.Z);o.rotation.y=-c.A}
  old.delete(c.ID);autos.push(o)
 }
 for(let o of old.values())dropCar(o)
}
const paintInput=$('#paint'), swatches=$('#chips'),customPaint=new Map()
function applyColor(save){
 let hex=paintInput.value
 if(autos.length)repaint(autos[0],hex)
 $('#paintCode').textContent=hex.toUpperCase()
 for(let sw of swatches.querySelectorAll('button'))sw.setAttribute('aria-pressed',String(sw.title===hex))
 if(save){customPaint.set(model.value,hex);try{localStorage.setItem('pg-color-'+model.value,hex)}catch{}}
}
paintInput.oninput=()=>applyColor(true)
$('#factory').onclick=()=>{paintInput.value=hexColor(+model.value);applyColor(true)}
for(let hex of ['#46291e','#101217','#a3acb7','#f4f4ef','#cf1b29','#ef7018','#e5b924','#12684e','#0974e9','#512d86']){
 let sw=document.createElement('button');sw.type='button';sw.title=hex;sw.style.background=hex
 sw.setAttribute('aria-label','Lakier '+hex);sw.onclick=()=>{paintInput.value=hex;applyColor(true)}
 swatches.insertBefore(sw,paintInput)
}
try{model.value=localStorage.getItem('pg-model')||'0'}catch{}
if(!model.value)model.value='0'
const rims=$('#rims'),lower=$('#lower'),wingOpt=$('#wing')
function mods(){return {Rim:+rims.value,Drop:+lower.value,Wing:wingOpt.checked}}
function preview(){
 if(online)return
 if(autos.length)dropCar(autos.pop())
 autos.push(makeCar(+model.value,paintInput.value,+rims.value,+lower.value,wingOpt.checked))
 $('#dropLabel').textContent=lower.value+' cm'
}
for(let el of [rims,lower,wingOpt])el.onchange=()=>{
 preview();try{localStorage.setItem('tune7-'+model.value,JSON.stringify(mods()))}catch{}
}
lower.oninput=()=>$('#dropLabel').textContent=lower.value+' cm'
model.onchange=()=>{
 if(online)return
 if(autos.length)dropCar(autos.pop())
 let hex=customPaint.get(model.value)
 try{hex=hex||localStorage.getItem('pg-color-'+model.value)}catch{}
 paintInput.value=hex||hexColor(+model.value)
 let pref={}
 try{pref=JSON.parse(localStorage.getItem('tune7-'+model.value)||'{}')}catch{}
 rims.value=pref.Rim||0;lower.value=pref.Drop||0;wingOpt.checked=!!pref.Wing
 preview();applyColor(false)
 try{localStorage.setItem('pg-model',model.value)}catch{}
}
let token='',id=0,players=[],cars=[],me,keys=new Set(),action='',yaw=0,orbit=0,online=false,last=0,avatars=new Map(),mode=-2
model.onchange()
let tracks=Array.from({length:256},()=>new T.Object3D()),count=0
let marks=put(scene,new T.InstancedMesh(cube,mat(0x222531),tracks.length))
marks.count=0;marks.frustumCulled=false
let stats='',ping=0,frameCount=0,measuredAt=0,lastStep=60,prevHud=''

let drive='WASD · jazda &nbsp; B · hamulec &nbsp; SPACJA · ręczny &nbsp; E · wysiądź po zatrzymaniu &nbsp; Q / R · kamera',walk=$('footer').innerHTML
const keyboard=$('#keyboard'), arrows={ArrowUp:'KeyW',ArrowLeft:'KeyA',ArrowDown:'KeyS',ArrowRight:'KeyD'}
const originalDrive=drive,originalWalk=walk
function refreshKeys(){
 const label=keyboard.value==='arrows'?'↑ ← ↓ →':'WASD'
 drive=originalDrive.replace('WASD',label);walk=originalWalk.replace('WASD',label)
 $('footer').innerHTML=walk;keys.clear()
}
try{if(localStorage.getItem('pg-keyboard')==='arrows')keyboard.value='arrows'}catch{}
keyboard.onchange=()=>{refreshKeys();try{localStorage.setItem('pg-keyboard',keyboard.value)}catch{}}
refreshKeys()
function controlCode(e){
 if(arrows[e.code]){
  if(keyboard.value!=='arrows')return null
  e.preventDefault();return arrows[e.code]
 }
 if(keyboard.value==='arrows'&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))return null
 return e.code
}
onkeydown=e=>{if(!online)return;const code=controlCode(e);if(!code)return;keys.add(code);let k=e.key.toLowerCase();if(!e.repeat&&['e','f','j','k'].includes(k))action=k;else if(!e.repeat&&mode>=0&&['l','v'].includes(k))signals.push(k)}
onkeyup=e=>{if(online)keys.delete(controlCode(e))};onblur=()=>{keys.clear();action=''}
let held=k=>+keys.has('Key'+k)
async function poll(){
let K=inputState()
let body=JSON.stringify({...mods(),Model:+model.value,Paint:paintInput.value,Night:evening,Rain:wet,Map:selected,Token:token,Name:$('#nick').value,K,Action:action||signals.shift(),Yaw:yaw});action=''
try{
let sent=performance.now();let r=await fetch('state',{method:'POST',headers:{'X-Game':'1'},body,signal:AbortSignal.timeout(2500)})
if(!r.ok)throw Error(r.status===429?'Parking pełny':'Brak połączenia')
;[token,id,players,cars,serverTime]=await r.json()
ping=ping?ping*.8+(performance.now()-sent)*.2:performance.now()-sent
syncCars()
let offset=performance.now()-serverTime
timeOffset=(!Number.isFinite(timeOffset)||Math.abs(offset-timeOffset)>1200)?offset:
 timeOffset+Math.max(-2,Math.min(.28,(offset-timeOffset)*.12))
me=players.find(p=>p.ID===id);online=true;lastStep=Math.min(170,performance.now()-last);last=performance.now();$('#start').style.display='none'
if(me.Down>0)releaseAll();if(mode!==me.Car){if(mode>=0&&me.Car>=0){mode=me.Car}else{if(mode>=0)yaw=lastHeading;mode=me.Car;orbit=0;switchControls(mode>=0);$('#touch .enter').textContent=mode>=0?'WYSIĄDŹ':'WSIĄDŹ';$('footer').innerHTML=mode>=0?drive:walk}}
for(let [key,o] of avatars)if(!players.some(p=>p.ID===key)){o.label.remove();scene.remove(o);o.traverse(p=>{if(p.material===wheelMat)p.geometry.dispose()});avatars.delete(key)}
for(let p of players)if(!avatars.has(p.ID)){let o=person(p.ID);wheelBatch(o);for(let l of o.limbs)wheelBatch(l,x=>x===o.finger);o.position.set(p.X,0,p.Z);o.label=putLabel();avatars.set(p.ID,o)}
let c=cars[mode],h=$('#hint'),near=cars.map((q,i)=>[Math.hypot(me.X-q.X,me.Z-q.Z),i]).filter(([d,i])=>d<3.7&&!cars[i].Driver).sort((a,b)=>a[0]-b[0])[0]
if(c){lastHeading=c.A;for(let [n,val] of [['lights',c.Lights],['hazard',c.Hazard]]){let b=$('#'+n);if(b.getAttribute('aria-pressed')!==String(val))b.setAttribute('aria-pressed',String(val))}}
raceDisplay(c);soundDrive(c);document.getElementById("shower").hidden=!wet
let hud='<b>'+players.length+' / 10 ONLINE</b>　'+me.HP+' HP　'+me.Hits+' KO<br>'+(c?names[c.Model]+'　'+Math.round(Math.hypot(c.Vx,c.Vz)*3.6)+' km/h<br>':'')+'DRIFT　'+Math.floor(me.Score)+' pkt'+stats
if(hud!==prevHud){$('#info').innerHTML=hud;prevHud=hud}
h.textContent=me.Down>0?'Powrót za '+Math.ceil(me.Down):c?(c.Air?'LOT · '+c.Y.toFixed(1)+' m':c.Drift?'DRIFT +':locked?'AUTO GAZ':''):near?names[cars[near[1]].Model]:'';h.hidden=!h.textContent
for(let [i,q] of cars.entries()){
 let o=autos[i]
 if(!q.Drift||q.Air){o.trail=null;continue}
 let edges=[-1,1].map(side=>[q.X+.8*side*Math.cos(q.A)-1.3*Math.sin(q.A),q.Z+.8*side*Math.sin(q.A)+1.3*Math.cos(q.A)])
 if(o.trail)edges.forEach(([x,z],k)=>{
  let [u,w]=o.trail[k],d=Math.hypot(x-u,z-w)
  if(d<.02||d>6)return
  let n=count++%tracks.length,m=tracks[n]
  m.position.set((x+u)/2,.027,(z+w)/2);m.rotation.y=Math.atan2(x-u,z-w)
  m.scale.set(.16,.01,d+.055);m.updateMatrix();marks.setMatrixAt(n,m.matrix)
  marks.count=Math.min(count,tracks.length);marks.instanceMatrix.needsUpdate=true
 })
 o.trail=edges
}
}catch(e){$('#err').textContent=e.message;$('#info').textContent='Brak połączenia • ponawiam…'}
if(!online){$('#join').disabled=false;return}setTimeout(poll,document.hidden?550:Math.max(4,36-lastStep*.55))}
function putLabel(){return $('#labels').appendChild(document.createElement('span'))}
let clock=new T.Clock(),angle=0,slideView=0
function frame(){
requestAnimationFrame(frame);if(document.hidden||!document.querySelector('#studio').hidden)return;let dt=Math.min(.09,clock.getDelta()),t=clock.elapsedTime,f=1-Math.exp(-dt*17)
if(online){
 let now=performance.now()
 if(!measuredAt)measuredAt=now
 frameCount++
 if(now-measuredAt>=1200){
  stats='<br><span style="font-size:.87em;color:#abbfd4">'+Math.round(frameCount*1000/(now-measuredAt))+' FPS · '+Math.round(ping)+' ms</span>'
  frameCount=0;measuredAt=now
 }
}
if(renderer.isWebGLRenderer&&quality.value!=='high'&&online){
 frameTime+=dt;frames++
 if(frameTime>2){
  let fps=frames/frameTime
  let next=quality.value==='lite'?(fps<40?Math.max(.65,scaleGPU-.08):fps>56?Math.min(1,scaleGPU+.04):scaleGPU):fps<38?Math.max(.7,scaleGPU-.1):fps>56?Math.min(mobileGPU?1.38:1.45,scaleGPU+.05):scaleGPU
  if(Math.abs(next-scaleGPU)>.01){scaleGPU=next;renderer.setPixelRatio(next)}
  frameTime=frames=0
 }
}
if(!online){
 let spin=t*.21+.69, narrow=camera.aspect<1
 let radius=narrow?Math.max(10.9,5.7/camera.aspect):5.7
 camera.position.set(-radius*Math.sin(spin),2.27,22+radius*Math.cos(spin))
 camera.lookAt(0,.78,22)
 camera.setViewOffset(innerWidth,innerHeight,narrow?0:-innerWidth*.165,narrow?innerHeight*.32:0,innerWidth,innerHeight)
}
else{
if(camera.view?.enabled)camera.clearViewOffset();if(performance.now()-last>1500)releaseAll();if(performance.now()-last>1500)prevHud='';if(performance.now()-last>1500)$('#info').textContent='Utracono połączenie…'
let turn=(held('R')-held('Q'))*dt*2.35
if(mode<0)yaw+=turn;else if(turn)orbit+=turn;else if(!look&&!keys.has('KeyC'))orbit*=Math.exp(-dt*2)
cars.forEach((c,i)=>{let o=autos[i];let age=Math.max(0,Math.min(.18,(performance.now()-serverTime-timeOffset+14)*.001))
let distance=o.position.distanceTo(camera.position),far=i!==mode&&distance>(quality.value==='lite'?15:34)
o.body.visible=!far;o.proxy.visible=far
o.beam.visible=c.Lights&&!c.Air&&distance<50
o.light.visible=c.Lights;o.flash.visible=c.Hazard&&Math.floor((performance.now()-timeOffset)/410)%2===0

let px=c.X+age*c.Vx,pz=c.Z+age*c.Vz;if(!city){px=T.MathUtils.clamp(px,-97.4,97.4);pz=T.MathUtils.clamp(pz,-77.4,77.4)}
o.position.lerp(v(px,Math.max(0,c.Y+age*c.Vy),pz),f)
o.rotation.y+=(-c.A-age*c.Spin-o.rotation.y)*f
o.rotation.x+=(c.Pitch-o.rotation.x)*f
o.rotation.z+=((c.Air?0:c.Spin*.024)-o.rotation.z)*f
o.stop.color.setHex(c.Brake?0xff4037:0x9a0710)
o.ground.position.set(o.position.x,.024,o.position.z);o.ground.rotation.y=o.rotation.y
o.ground.material.opacity=.52/(1+c.Y*.5)
let speed=c.Vx*Math.sin(c.A)-c.Vz*Math.cos(c.A)
if(!far)for(let w of o.userData.wheels){
 let front=w.position.z<0
 w.rotation.y+=((front?-c.Steer*.39:0)-w.rotation.y)*f
 w.rotation.x=(w.rotation.x-dt*speed*(front?1:1-c.Slip)/.35)%(2*pi)
}})
for(let p of players){let o=avatars.get(p.ID);o.visible=p.Car<0;if(!o.visible)continue;let foot=o.position.distanceTo(v(p.X,0,p.Z))>.05?Math.sin(t*13)*.61:0
o.position.lerp(v(p.X,0,p.Z),f);o.rotation.y=-p.A;o.rotation.x=p.Down>0?1.52:0
o.limbs.forEach((l,i)=>l.rotation.x=(i===0||i===3?1:-1)*foot);o.finger.visible=p.Anim==='f'
if(o.finger.visible)o.limbs[3].rotation.x=2.83
if(p.Anim==='j')o.limbs[3].rotation.x=1.65*Math.sin(pi*p.T/.35)
if(p.Anim==='k')o.limbs[2].rotation.x=1.72*Math.sin(pi*p.T/.5)
}
let driving=mode>=0,target=driving?autos[mode]:avatars.get(id),pos=target.position
angle=driving?-target.rotation.y+orbit:yaw
if(driving){
 const c=cars[mode],speed=Math.hypot(c.Vx,c.Vz)
 const slide=(c.Vx*Math.cos(c.A)+c.Vz*Math.sin(c.A))/Math.max(4,speed)
 // Filter the camera independently from the network and avoid a snap at low speed.
 const follow=slide*c.Slip*.47*Math.min(1,speed/5)
 slideView+=(follow-slideView)*(1-Math.exp(-dt*8))
 angle+=slideView
}else slideView=0
let d=driving?(camera.aspect<.8?9.2:7.5):4.6
camera.position.set(pos.x-d*Math.sin(angle),driving?3.65+pos.y*.86:2.52,pos.z+d*Math.cos(angle))
camera.lookAt(pos.x+Math.sin(angle)*2,driving?1.02+pos.y*.83:.95,pos.z-2*Math.cos(angle))
insideView(pos,target,cars[mode]);camera.updateMatrixWorld();if(city)city.update(pos,angle,t)
for(let p of players){let o=avatars.get(p.ID),l=o.label,q=(p.Car>=0?autos[p.Car]:o).position.clone();q.y+=2.02;q.project(camera);if(p.ID===id){l.hidden=true;continue}l.hidden=q.z>1||q.z<0||Math.abs(q.x)>1;let caption=(p.Name||'Gracz')+' · '+(p.Car>=0?Math.floor(p.Score)+' pkt':p.HP+' HP');if(!l.hidden&&l.textContent!==caption)l.textContent=caption;if(l.hidden)continue;l.style.left=(q.x+1)*50+'%';l.style.top=(1-q.y)*50+'%'}
}
renderer.render(scene,camera)}
frame()
function flatRenderer(){
let domElement=document.createElement('canvas'),g=domElement.getContext('2d')
return {domElement,setSize(w,h){domElement.width=w;domElement.height=h},render(){
let w=innerWidth,h=innerHeight,scale=Math.min(w/22,h/18),center=online?(mode>=0?autos[mode]:avatars.get(id)).position:v(0,0,22)
function rect(c,x,z,a,b){g.fillStyle=c;g.fillRect(x,z,a,b)}
function circle(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill()}
rect('#162331',0,0,w,h);g.save();g.translate(online?w*.5:w*(w>h?.7:.5),online?h*.55:h*(w>h?.5:.157));g.scale(scale,scale);g.rotate(online?-angle:0);g.translate(-center.x,-center.z)
if(city)city.flat(g);else{rect('#bd5457',-100.4,-80.4,200.8,160.8);rect(evening?'#20283f':'#424d5c',-100,-80,200,160)
for(let s of [-1,1]){for(let x=-46;x<=46;x+=4)rect('#bec8cd',x,24*s-3,.07,6);rect('#efb353',-48,27*s,96,.1);for(let x=-48;x<=48;x+=4)rect('#eee',x,18*s,1.8,.09)}
}
let idx=0;for(let item of mapItems)paintItem(g,item,false,item[0]>=19?++idx:0)
for(let m of tracks)if(m.position.y>0)rect('#222b37',m.position.x,m.position.z,.22,.33)
autos.forEach((o,j)=>{let i=o.kind,color=o.hex,l=lengths[i]
g.save();g.translate(o.position.x,o.position.z);g.rotate(-o.rotation.y);if(o.position.y>.1){rect("#171e2b",-.95,-l+.22*o.position.y,1.9,2*l);let k=1+Math.min(.38,o.position.y*.055);g.scale(k,k)}
for(let s of [-1,1])for(let t of [-1,1])rect('#111',s*.9-.12,t*1.38-.36,.24,.72)
g.fillStyle=color;g.beginPath();g.roundRect(-.93,-l,1.86,l*2,.32);g.fill();rect('#142b3c',-.83,-1.23,1.66,i===1||i>=7?3.35:2.91);rect('#538399',-.7,-1.15,1.4,.7);rect('#35566e',-.7,i===1||i>=7?1.66:.96,1.4,.43);rect(color,-.68,-.38,1.36,i===1||i>=7?2:1.28)
for(let x of [-.78,.31]){rect('#fff9dc',x,-l+.08,.47,.14);rect('#ff3f49',x,l-.19,.47,.13)}
rect('#eee',-.24,l-.2,.48,.12)
for(let s of [-1,1]){rect(color,s*.98-.12,-1.04,.24,.14);rect('#9bafc1',s*.8-.024,-1.01,.048,i===1?2.99:2.28);rect('#16212b',s*.75-.082,.12,.166,.11);rect('#ff7470',s*.73-.09,l-.39,.18,.27)}
if(i===1)rect('#23313c',-.52,-.22,1.04,.51)
if(i===1||i>=7)for(let s of [-1,1])rect('#c4cbd0',s*.54,-.27,.05,1.84)
if(i===2)for(let s of [-1,1])for(let x of [.48,.71])circle('#ff7768',s*x,l-.15,.088)
if(cars[j]?.Lights){g.fillStyle='#ffefb540';g.beginPath();g.moveTo(-.77,-l);g.lineTo(-3,-l-10);g.lineTo(3,-l-10);g.lineTo(.77,-l);g.fill()}
if(o.flash.visible)for(let s of [-1,1])for(let t of [-1,1])circle('#ff9d16',s*.79,t*(l-.14),.16)
if(cars[j]?.Brake)rect("#ff4232",-.73,l-.22,1.46,.11);rect('#d1dce5',-.56,l-.37,1.12,.039);g.restore()})
for(let p of players){
let o=avatars.get(p.ID);o.label.hidden=true;let pos=p.Car<0?o.position:autos[p.Car].position
g.save();g.translate(pos.x,pos.z);g.rotate(p.A)
if(p.Car<0){circle(p.Down>0?'#752c2e':p.ID===id?'#c6ff46':'#e96131',0,0,.47);circle('#172530',0,0,.29);rect('#fff',-.2,-.44,.4,.11)
if(p.Anim){rect('#fcb98e',.25,-1,.19,.85);if(p.Anim==='f'){rect('#fcb98e',.31,-1.28,.08,.32);rect('#fcb98e',.21,-1,.28,.2)}}}
g.rotate(angle-p.A);if(p.ID!==id){g.textAlign='center';g.fillStyle='white';g.font='bold .45px Arial';g.fillText(p.Name+' '+p.HP,0,p.Car<0?-.75:-2.8)}g.restore()}
g.restore()
}}
}
