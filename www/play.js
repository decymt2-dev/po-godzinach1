const $=s=>document.querySelector(s),renderer=document.createElement('canvas').getContext('webgl2')?new T.WebGLRenderer({antialias:!matchMedia('(pointer:coarse)').matches}):flatRenderer(),camera=new T.PerspectiveCamera(59,1,.045,240)
document.body.append(renderer.domElement)
onresize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};onresize()
scene.background=new T.Color(0xffdfbc);scene.fog=new T.FogExp2(0xffe6ca,.009)
scene.add(new T.HemisphereLight(0xfffaff,0x939fc2,1.74))
put(scene,new T.DirectionalLight(0xffe0b7,2.1),35,43,-27)
function batch(g){
let groups=new Map()
for(let o of [...g.children])if(o.isMesh&&!o.material.map){
o.updateMatrix();let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix)
if(!groups.has(o.material))groups.set(o.material,[[],[]]);let [p,n]=groups.get(o.material);p.push(...geo.attributes.position.array);n.push(...geo.attributes.normal.array);g.remove(o)}
for(let [m,[p,n]] of groups){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));put(g,new T.Mesh(geo,m))}
}
let yard=group(scene),gold=0xffbc38
let cv=document.createElement('canvas');cv.width=cv.height=512;let ctx=cv.getContext('2d')
ctx.fillStyle='#505562';ctx.fillRect(0,0,512,512)
for(let i=0;i<68000;i++){ctx.fillStyle=Math.random()<.5?'#ffffff10':'#00000022';ctx.fillRect(Math.random()*512,Math.random()*512,2,2)}
let asphalt=new T.CanvasTexture(cv);asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(10,8)
box(yard,new T.MeshLambertMaterial({map:asphalt}),0,-.055,0,105,.1,85)
for(let i=-46;i<=46;i+=4)for(let s of [-1,1])box(yard,white,i,.003,24*s,.083,.01,6)
for(let s of [-1,1]){
box(yard,gold,0,.005,s*27,96,.01,.095)
for(let x=-48;x<=48;x+=4)box(yard,white,x,.004,s*18,1.8,.01,.095)
for(let i=-50;i<50;i+=2)box(yard,i%4?red:white,i+1,.43,s*40,2,.86,.54)
for(let i=-40;i<40;i+=2)box(yard,i%4?red:white,s*50,.43,i+1,.54,.86,2)
for(let x=-40;x<=40;x+=16){cyl(yard,black,x,4,s*39,.12,8);box(yard,black,x,8,s*39,2,.18,.52);box(yard,white,x,7.88,s*39,1.9,.09,.48)}
for(let x=-78;x<79;x+=11){let h=7+Math.random()*27;for(let [u,z] of [[x,s*65],[s*73,x]]){box(yard,0x627287,u,h/2,z,10,h,12);for(let y=3;y<h;y+=3)box(yard,0x374662,u,y,z,10.05,1.33,12.05)}}
}
let mapItems=[]
function paintItem(g,[k,x,z],edit=false){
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
 let g=group(scene)
 for(let [k,x,z] of items){
  if(k===0){put(g,new T.Mesh(new T.ConeGeometry(.25,.74,8),mat(0xff520c)),x,.37,z);cyl(g,white,x,.34,z,.15,.09,8);box(g,black,x,.035,z,.5,.07,.5)}
  if(k===1||k===2){for(let j=-2;j<=2;j++)box(g,j%2?white:red,x+(k===1?j:0),.55,z+(k===2?j:0),k===1?1:.8,1.1,k===2?1:.8)}
  if(k===3)for(let n=0;n<3;n++)cyl(g,n===1?gold:black,x,.17+n*.35,z,.63,.33,12)
  if(k===4)box(g,white,x,.022,z,5,.01,.3)
  if(k===5)for(let r of [6,12])put(g,new T.Mesh(new T.RingGeometry(r,r+.1,64),mat(gold)),x,.018, z).rotation.x=-pi/2
 }
 batch(g)
}
batch(yard)
if(renderer.isWebGLRenderer){
 const sky=document.createElement('canvas');sky.width=512;sky.height=256
 const pen=sky.getContext('2d'),fade=pen.createLinearGradient(0,0,0,256)
 for(const [a,c] of [[0,'#527daa'],[.39,'#bfdafa'],[.48,'#fff0d3'],[.5,'#ada092'],[.54,'#262838'],[1,'#494c59']])fade.addColorStop(a,c)
 pen.fillStyle=fade;pen.fillRect(0,0,512,256)
 for(let i=0;i<64;i++){let h=5+14*(.5+.5*Math.sin(i*37));pen.fillStyle='#414654';pen.fillRect(i*8,130-h,8,h)}
 const env=new T.CanvasTexture(sky);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
 scene.environment=env
 for(let color of [0x78442c,0x095cb1,0x14171c,glass,silver,0xdce6ea]){
  mats.set(color,new T.MeshStandardMaterial({color,metalness:color===glass?.46:.58,roughness:color===glass?.1:.24,side:T.DoubleSide}))
 }
}
const autos=[0,1,2].map(i=>{let o=car(i);batch(o);for(let w of o.userData.wheels)batch(w);o.position.set((i-1)*4,0,24);return o})
let token='',id=0,players=[],cars=[],me,keys=new Set(),action='',yaw=0,orbit=0,online=false,last=0,avatars=new Map(),mode=-2
let tracks=Array.from({length:256},()=>new T.Object3D()),count=0
let marks=put(scene,new T.InstancedMesh(cube,mat(0x222531),tracks.length))
marks.count=0;marks.frustumCulled=false
let lastStep=60,prevHud=''

let drive='WASD · jazda &nbsp; B · hamulec &nbsp; SPACJA · ręczny &nbsp; E · wysiądź po zatrzymaniu &nbsp; Q / R · kamera',walk=$('footer').innerHTML
onkeydown=e=>{if(!online)return;keys.add(e.code);let k=e.key.toLowerCase();if(!e.repeat&&['e','f','j','k'].includes(k))action=k}
onkeyup=e=>keys.delete(e.code);onblur=()=>{keys.clear();action=''}
let held=k=>+keys.has('Key'+k)
async function poll(){
let K=inputState()
let body=JSON.stringify({Map:selected,Token:token,Name:$('#nick').value,K,Action:action,Yaw:yaw});action=''
try{
let r=await fetch('state',{method:'POST',headers:{'X-Game':'1'},body,signal:AbortSignal.timeout(2500)})
if(!r.ok)throw Error(r.status===429?'Parking pełny':'Brak połączenia')
;[token,id,players,cars]=await r.json();me=players.find(p=>p.ID===id);online=true;lastStep=Math.min(170,performance.now()-last);last=performance.now();$('#start').style.display='none'
if(me.Down>0)releaseAll();if(mode!==me.Car){if(mode>=0)yaw=cars[mode].A;mode=me.Car;orbit=0;switchControls(mode>=0);$('#touch .enter').textContent=mode>=0?'WYSIĄDŹ':'WSIĄDŹ';$('footer').innerHTML=mode>=0?drive:walk}
for(let [key,o] of avatars)if(!players.some(p=>p.ID===key)){o.label.remove();scene.remove(o);avatars.delete(key)}
for(let p of players)if(!avatars.has(p.ID)){let o=person(p.ID);o.position.set(p.X,0,p.Z);o.label=putLabel();avatars.set(p.ID,o)}
let c=cars[mode],h=$('#hint'),near=cars.map((q,i)=>[Math.hypot(me.X-q.X,me.Z-q.Z),i]).filter(([d,i])=>d<3.7&&!cars[i].Driver).sort((a,b)=>a[0]-b[0])[0]
let hud='<b>'+players.length+' / 10 ONLINE</b>　'+me.HP+' HP　'+me.Hits+' KO<br>'+(c?names[mode]+'　'+Math.round(Math.hypot(c.Vx,c.Vz)*3.6)+' km/h<br>':'')+'DRIFT　'+Math.floor(me.Score)+' pkt'
if(hud!==prevHud){$('#info').innerHTML=hud;prevHud=hud}
h.textContent=me.Down>0?'Powrót za '+Math.ceil(me.Down):c?(c.Drift?'DRIFT +':locked?'AUTO GAZ':''):near?names[near[1]]:'';h.hidden=!h.textContent
for(let [i,q] of cars.entries())if(q.Drift)for(let s of [-1,1]){let m=tracks[count++%tracks.length];m.position.set(q.X+.8*s*Math.cos(q.A)-1.3*Math.sin(q.A),.027,q.Z+.8*s*Math.sin(q.A)+1.3*Math.cos(q.A));m.rotation.y=-Math.atan2(q.Vx,-q.Vz);m.scale.set(.16,.01,Math.min(3,Math.max(.35,Math.hypot(q.Vx,q.Vz)*lastStep*.0011)));m.updateMatrix();marks.setMatrixAt((count-1)%tracks.length,m.matrix);marks.count=Math.min(count,tracks.length);marks.instanceMatrix.needsUpdate=true}
}catch(e){$('#err').textContent=e.message;$('#info').textContent='Brak połączenia • ponawiam…'}
if(!online){$('#join').disabled=false;return}setTimeout(poll,document.hidden?550:Math.max(4,36-lastStep*.55))}
function putLabel(){return $('#labels').appendChild(document.createElement('span'))}
let clock=new T.Clock(),angle=0
function frame(){
requestAnimationFrame(frame);if(document.hidden||!document.querySelector('#studio').hidden)return;let dt=Math.min(.09,clock.getDelta()),t=clock.elapsedTime,f=1-Math.exp(-dt*17)
if(!online){camera.position.set(-7+Math.sin(t*.25)*1.8,2.05,16);camera.lookAt(-2,1,24)}
else{
if(performance.now()-last>1500)releaseAll();if(performance.now()-last>1500)prevHud='';if(performance.now()-last>1500)$('#info').textContent='Utracono połączenie…'
let turn=(held('R')-held('Q'))*dt*2.35
if(mode<0)yaw+=turn;else if(turn)orbit+=turn;else if(!look&&!keys.has('KeyC'))orbit*=Math.exp(-dt*2)
cars.forEach((c,i)=>{let o=autos[i];let age=Math.min(.14,(performance.now()-last)*.001)
o.position.lerp(v(T.MathUtils.clamp(c.X+age*c.Vx,-47.4,47.4),0,T.MathUtils.clamp(c.Z+age*c.Vz,-37.4,37.4)),f);let spin=c.Steer*1.52*T.MathUtils.clamp((c.Vx*Math.sin(c.A)-c.Vz*Math.cos(c.A))/6,-1,1);o.rotation.y+=(-c.A-age*spin-o.rotation.y)*f;for(let w of o.userData.wheels){if(w.position.z<0)w.rotation.y=-c.Steer*.42;w.rotation.x-=dt*(c.Vx*Math.sin(c.A)-c.Vz*Math.cos(c.A))/.35}})
for(let p of players){let o=avatars.get(p.ID);o.visible=p.Car<0;let foot=o.position.distanceTo(v(p.X,0,p.Z))>.05?Math.sin(t*13)*.61:0
o.position.lerp(v(p.X,0,p.Z),f);o.rotation.y=-p.A;o.rotation.x=p.Down>0?1.52:0
o.limbs.forEach((l,i)=>l.rotation.x=(i===0||i===3?1:-1)*foot);o.finger.visible=p.Anim==='f'
if(o.finger.visible)o.limbs[3].rotation.x=2.83
if(p.Anim==='j')o.limbs[3].rotation.x=1.65*Math.sin(pi*p.T/.35)
if(p.Anim==='k')o.limbs[2].rotation.x=1.72*Math.sin(pi*p.T/.5)
}
let driving=mode>=0,target=driving?autos[mode]:avatars.get(id),pos=target.position
angle=driving?-target.rotation.y+orbit:yaw
let d=driving?7.4:4.6
camera.position.set(pos.x-d*Math.sin(angle),driving?3.9:2.52,pos.z+d*Math.cos(angle))
camera.lookAt(pos.x+Math.sin(angle)*2,driving?.69:.95,pos.z-2*Math.cos(angle))
camera.updateMatrixWorld()
for(let p of players){let o=avatars.get(p.ID),l=o.label,q=(p.Car>=0?autos[p.Car]:o).position.clone();q.y=2.02;q.project(camera);l.hidden=p.ID===id||q.z>1||q.z<0||Math.abs(q.x)>1;l.textContent=(p.Name||'Gracz')+' · '+(p.Car>=0?Math.floor(p.Score)+' pkt':p.HP+' HP');l.style.left=(q.x+1)*50+'%';l.style.top=(1-q.y)*50+'%'}
}
renderer.render(scene,camera)}
frame()
function flatRenderer(){
let domElement=document.createElement('canvas'),g=domElement.getContext('2d')
return {domElement,setSize(w,h){domElement.width=w;domElement.height=h},render(){
let w=innerWidth,h=innerHeight,scale=Math.min(w/22,h/18),center=online?(mode>=0?autos[mode]:avatars.get(id)).position:v(-4,0,24)
function rect(c,x,z,a,b){g.fillStyle=c;g.fillRect(x,z,a,b)}
function circle(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill()}
rect('#162331',0,0,w,h);g.save();g.translate(w*.5,h*.55);g.scale(scale,scale);g.rotate(online?-angle:0);g.translate(-center.x,-center.z)
rect('#bd5457',-50.4,-40.4,100.8,80.8);rect('#424d5c',-50,-40,100,80)
for(let s of [-1,1]){for(let x=-46;x<=46;x+=4)rect('#bec8cd',x,24*s-3,.07,6);rect('#efb353',-48,27*s,96,.1);for(let x=-48;x<=48;x+=4)rect('#eee',x,18*s,1.8,.09)}
for(let item of mapItems)paintItem(g,item)
for(let m of tracks)if(m.position.y>0)rect('#222b37',m.position.x,m.position.z,.22,.33)
autos.forEach((o,i)=>{let color=['#a65d36','#207dde','#1b2029'][i],l=[2.44,2.29,2.38][i]
g.save();g.translate(o.position.x,o.position.z);g.rotate(-o.rotation.y)
for(let s of [-1,1])for(let t of [-1,1])rect('#111',s*.9-.12,t*1.38-.36,.24,.72)
g.fillStyle=color;g.beginPath();g.roundRect(-.93,-l,1.86,l*2,.32);g.fill();rect('#142b3c',-.83,-1.23,1.66,i===1?3.35:2.91);rect('#538399',-.7,-1.15,1.4,.7);rect('#35566e',-.7,i===1?1.66:.96,1.4,.43);rect(color,-.68,-.38,1.36,i===1?2:1.28)
for(let x of [-.78,.31]){rect('#fff9dc',x,-l+.08,.47,.14);rect('#ff3f49',x,l-.19,.47,.13)}
rect('#eee',-.24,l-.2,.48,.12)
for(let s of [-1,1]){rect(color,s*.98-.12,-1.04,.24,.14);rect('#9bafc1',s*.8-.024,-1.01,.048,i===1?2.99:2.28);rect('#16212b',s*.75-.082,.12,.166,.11);rect('#ff7470',s*.73-.09,l-.39,.18,.27)}
if(i===0)rect('#23313c',-.52,-.22,1.04,.51)
if(i===1)for(let s of [-1,1])rect('#c4cbd0',s*.54,-.27,.05,1.84)
if(i===2)for(let s of [-1,1])for(let x of [.48,.71])circle('#ff7768',s*x,l-.15,.088)
rect('#d1dce5',-.56,l-.37,1.12,.039);g.restore()})
for(let p of players){
let o=avatars.get(p.ID);o.label.hidden=true;let pos=p.Car<0?o.position:autos[p.Car].position
g.save();g.translate(pos.x,pos.z);g.rotate(p.A)
if(p.Car<0){circle(p.Down>0?'#752c2e':p.ID===id?'#c6ff46':'#e96131',0,0,.47);circle('#172530',0,0,.29);rect('#fff',-.2,-.44,.4,.11)
if(p.Anim){rect('#fcb98e',.25,-1,.19,.85);if(p.Anim==='f'){rect('#fcb98e',.31,-1.28,.08,.32);rect('#fcb98e',.21,-1,.28,.2)}}}
g.rotate(angle-p.A);if(p.ID!==id){g.textAlign='center';g.fillStyle='white';g.font='bold .45px Arial';g.fillText(p.Name+' '+p.HP,0,p.Car<0?-.75:-2.8)}g.restore()}
g.restore()
}}
}
