// Roadside scenery uses the same local axes as the driving surfaces.
function site(parent,[x,z,a]){
 const g=group(parent,x,0,z);g.rotation.y=-a*pi/180;return g
}
function workSite(parent,data,sign){
 const g=site(parent,data.work),wall=0x657785,roof=0xb9b9b1,lit=evening?0xffd791:0x233d51
 function hall(x,z,w,d,h,col){
  box(g,col,x,h/2,z,w,h,d)
  box(g,roof,x,h,z,w+.32,.23,d+.36)
  for(let n=-w/2+1.6;n<w/2;n+=3){
   for(let side of [-1,1]){
    let v=z+side*(d/2+.03)
    box(g,lit,x+n,h*.56,v,1.55,1.54,.08)
    box(g,silver,x+n,h*.56,v,.075,1.55,.14)
    box(g,silver,x+n,h*.56-.8,v,1.73,.1,.18)
   }
  }
 }
 hall(-2,14,31,13,6.1,wall)
 for(let s of [-1,1]){
  hall(-2+s*20.5,15,10,16,6.8,0x535f68)
  for(let n of [-2,1])box(g,0x888d90,-2+s*20.5+n,7.23,14,1.1,.7,1.3)
 }
 hall(18,26,13,6,4.35,0x48515b)
 hall(-9,53,21,10,4.9,0xcac1ac)
 for(let i=0;i<8;i++)for(let j=0;j<4;j++)box(g,0x1b3047,-6+i*2.08,6.34,10+j*2.43,1.97,.11,2.29).rotation.x=.08
 box(g,0xbb4336,-2,3.8,21.4,30,.27,2.3)
 for(let i of [-15,-5,6]){
  box(g,0x1c2a35,i,1.63,20.65,3,3.25,.25)
  for(let j=0;j<7;j++)box(g,0xa9b3b8,i,.29+j*.42,20.8,2.84,.36,.15)
 }
 sign(g,'SOLID SECURITY','#102c55','white',9,5,20.62,10.8,2.22)
 sign(g,'MAGAZYN','#c32034','white',9,3.52,22.64,8.5,.84)
 sign(g,'SOLID SECURITY','#102c55','white',15,5,6.83,10,2.12).rotation.y=pi
 sign(g,'MAGAZYN','#c32034','white',15,3.46,6.83,8,.88).rotation.y=pi
 sign(g,'2K PARTNER','#16334b','white',-2,5,20.62,10,2.22)
 sign(g,'37','#153a61','white',22,4.5,6.9,2,1.7).rotation.y=pi
 sign(g,'ZABRANIECKA  37','#193450','#fff',-3,4.9,7.38,14,1.82).rotation.y=pi
 for(let x of [-30,23]){
  box(g,0x233847,x,1.6,-6,.12,3.2,.12)
  sign(g,'BUS','#175aba','#fff',x,3,-6,1.8,.82)
 }
 for(let x of [29,39]){
  box(g,wall,x,1.5,8,.5,3,.5)
  box(g,red,x,2.92,8,.53,.26,.53)
 }
 for(let z of [72,77]){
  box(g,0x5d5653,0,.03,z,230,.06,3.7)
  for(let n=-107;n<110;n+=1.3)box(g,0x493a36,n,.09,z,.26,.14,2.6)
  for(let n of [-.79,.79])box(g,silver,0,.18,z+n,230,.12,.1)
 }
 for(let i=0;i<28;i++){
  let x=-51+i*3.8,z=i%2?65:-22-i%7
  cyl(g,0x624239,x,1.8,z,.25,3.6,6)
  put(g,new T.Mesh(new T.IcosahedronGeometry(2.6,0),mat(i%3?0x49643d:0x374d32)),x,5,z)
 }
 for(let i=0;i<8;i++){
  let x=-37+i%4*2.2,z=46+Math.floor(i/4)*4
  box(g,0xb7afa2,x,1,z,2,2,3.6)
  box(g,0x755438,x,.26,z,2.08,.24,3.72)
 }
 for(let x of [-23,-20,-17,9,12]){
  box(g,x===-20?0xb82536:0x516172,x,.54,44,1.85,.88,4.15)
  box(g,glass,x,1.14,44,1.67,.56,2.3)
 }
 wheelBatch(g,m=>!!m.material.map)
}
function petrol(parent,point,sign){
 const g=site(parent,point)
 box(g,white,0,5.25,14,16,.47,10)
 box(g,0x008685,0,5.47,14,16.2,.29,10.2)
 for(let x of [-6,0,6]){
  box(g,silver,x,2.55,17,.4,5.1,.4)
  box(g,0x0b827b,x,.97,17,1.3,1.95,.86)
  box(g,black,x,1.45,16.55,.96,.53,.06)
  box(g,white,x,4.99,13,2,.07,.45)
 }
 sign(g,'PALIWO','#065961','#ffffff',0,5.24,8.87,6,1.14).rotation.y=pi
 box(g,0x1b3241,-12,3,21,.39,6,.39)
 sign(g,'95  •  ON','#10534b','#fcff85',-12,5,21,4.3,1.8).rotation.y=pi
 wheelBatch(g,m=>!!m.material.map)
}
function forecourts(g,data,flat){
 for(let [x,z,a,w,h] of data.pads){
  g.save();g.translate(x,z);g.rotate(a*pi/180);g.fillStyle=wet?'#343e47':'#616468';g.fillRect(-w,-h,2*w,2*h);g.restore()
 }
 for(let [x,z,a] of data.fuel){
  g.save();g.translate(x,z);g.rotate(a*pi/180);g.fillStyle='#22cbb5';g.fillRect(-8,10,16,4)
  g.fillStyle='white';g.font='bold 2px Arial';g.fillText('PALIWO',-4,13);g.restore()
 }
 let [x,z,a]=data.work;g.save();g.translate(x,z);g.rotate(a*pi/180)
 g.fillStyle='#66696a';g.fillRect(-40,31,76,27)
 g.fillStyle='#eee';for(let i=-29;i<28;i+=3)g.fillRect(i,42,.22,5)
 for(let i=-4;i<=4;i++)g.fillRect(-3,i-.25,4,.48)
 for(let i=0;i<10;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'white':'black';g.fillRect(4+j,33+i,1,1)}
 if(flat){g.fillStyle='#778695';g.fillRect(-28,7,52,15);g.fillRect(12,21,13,8);g.fillRect(-19,48,21,10);g.fillStyle='white';g.font='bold 4px Arial';g.fillText('Zabraniecka 37',-20,16)}
 g.restore()
}
// NPCs follow two offset lanes. Only the nearest cars need meshes.
function traffic(trip,left){
 const span=left[2]-240,active=[],pool=[]
 function vehicle(i){
  let g=group(scene),c=[0xac3030,0xa5adbc,0x22445b,0x44484e,0xefd2a1][i%5]
  box(g,c,0,.62,0,1.79,.8,4.19);box(g,glass,0,1.15,.22,1.62,.55,2.45)
  box(g,c,0,1.45,.22,1.64,.1,2.36)
  for(let s of [-1,1]){
   box(g,white,s*.58,.71,-2.11,.48,.17,.04);box(g,red,s*.58,.74,2.11,.45,.16,.04)
   for(let z of [-1.34,1.34])cyl(g,black,s*.86,.34,z,.341,.23,12).rotation.z=pi/2
  }
  wheelBatch(g);return g
 }
 function move(pos,ms){
  if(!Number.isFinite(ms))return
  let count=0
  for(let i=0;i<64;i++){
   let d=(ms*.012+i*span/32)%(2*span),side=d>span?-1:1
   if(side<0)d=2*span-d
   let remaining=left[2]-120-d,lo=1,hi=trip.length/2-1
   while(hi-lo>1){let mid=(lo+hi)>>1;if(left[mid*2]>remaining)lo=mid;else hi=mid}
   let j=lo*2,len=left[j]-left[j+2],dx=(trip[j+2]-trip[j])/len,dz=(trip[j+3]-trip[j+1])/len
   let x=trip[j]+dx*(left[j]-remaining)-side*dz*1.75,z=trip[j+1]+dz*(left[j]-remaining)+side*dx*1.75
   if((x-pos.x)**2+(z-pos.z)**2>155**2)continue
   let a=Math.atan2(dx*side,-dz*side)
   active[count]={x,z,a}
   if(renderer.isWebGLRenderer){
    let o=pool[count]??=vehicle(count);o.visible=true;o.position.set(x,0,z);o.rotation.y=-a
   }
   count++
  }
  active.length=count;for(let i=count;i<pool.length;i++)pool[i].visible=false
 }
 return {move,active}
}
let wet=false,driverView=false,motor=null
function raceTime(seconds){
 let ms=Math.round(seconds*1000)
 return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
const cameraBtn=$('#cameraBtn'),audioBtn=$('#audioBtn')
cameraBtn.hidden=!renderer.isWebGLRenderer
cameraBtn.onclick=()=>{
 driverView=!driverView;orbit=0
 cameraBtn.setAttribute('aria-pressed',String(driverView));cameraBtn.textContent=driverView?'Z TYŁU':'KAMERA'
}
audioBtn.onclick=async()=>{
 if(!window.AudioContext){audioBtn.textContent='BRAK AUDIO';return}
 if(!motor){
  const ctx=new AudioContext(),output=ctx.createGain(),engine=ctx.createGain(),tires=ctx.createGain()
  output.gain.value=.5;output.connect(ctx.destination)
  engine.gain.value=tires.gain.value=0
  const filter=ctx.createBiquadFilter();filter.frequency.value=310;engine.connect(filter);filter.connect(output)
  let waves=['sawtooth','triangle'].map(type=>{
   const o=ctx.createOscillator();o.type=type;o.connect(engine);o.start();return o
  })
  const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const noise=ctx.createBufferSource(),band=ctx.createBiquadFilter()
  band.type='bandpass';band.Q.value=5;noise.buffer=buffer;noise.loop=true;noise.connect(band);band.connect(tires);tires.connect(output);noise.start()
  motor={ctx,engine,tires,waves,band,on:false}
 }
 motor.on=!motor.on
 if(motor.on)await motor.ctx.resume();else await motor.ctx.suspend()
 audioBtn.textContent=motor.on?'WYCISZ':'DŹWIĘK';audioBtn.setAttribute('aria-pressed',String(motor.on))
}
function soundDrive(c){
 if(!motor?.on)return
 let {ctx,waves,engine,tires,band}=motor,t=ctx.currentTime
 const speed=c?Math.hypot(c.Vx,c.Vz):0,rev=29+speed*8/(1+.53*Math.floor(speed/10))+(c?.Slip||0)*22
 waves.forEach((o,i)=>o.frequency.setTargetAtTime(rev*(i?2.012:1),t,.064))
 band.frequency.setTargetAtTime(1160+speed*23,t,.05)
 engine.gain.setTargetAtTime(c ? .055+Math.min(.068,speed*.004) : 0,t,.045)
 tires.gain.setTargetAtTime(c?.Drift ? .48 : wet ? speed*.002 : 0,t,.055)
}
document.addEventListener('visibilitychange',()=>{if(motor?.on){if(document.hidden)motor.ctx.suspend();else motor.ctx.resume()}})
function insideView(pos,target,c){
 const panel=$('#cockpit'),inside=!!(driverView&&c&&renderer.isWebGLRenderer)
 panel.hidden=!inside
 if(!inside)return
 target.body.visible=false
 let yaw=-target.rotation.y,sn=Math.sin(yaw),cs=Math.cos(yaw)
 camera.position.set(pos.x-.34*cs+.12*sn,pos.y+1.23,pos.z-.34*sn-.12*cs)
 camera.lookAt(camera.position.x+Math.sin(yaw+orbit)*8,camera.position.y-.36+8*target.rotation.x,camera.position.z-Math.cos(yaw+orbit)*8)
 $('#dial').textContent=Math.round(3.6*Math.hypot(c.Vx,c.Vz))+' km/h'
 panel.style.setProperty('--turn',c.Steer*85+'deg')
}
