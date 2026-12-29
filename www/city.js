// Road centre lines, buildings and signal locations © OpenStreetMap contributors, ODbL 1.0.
let city=null
function startCity(data){
 yard.visible=false
 const W=160,tiles=new Map(),radar=$('#radar'),ctx=radar.getContext('2d'),street=$('#street')
 const special=['Szpitalna','Telimeny','Fabryczna','Małachowskiego','al. Piłsudskiego']
 let large=false,lastDraw=-1,oldKey='',near=[],lamps=[]
 $('#cityNav').hidden=false
 radar.onclick=()=>{large=!large;radar.classList.toggle('large',large);radar.width=radar.height=large?620:230;lastDraw=-1}
 function line(g,r){
  g.beginPath();g.moveTo(r[2],r[3])
  for(let n=4;n<r.length;n+=2)g.lineTo(r[n],r[n+1])
  g.stroke()
 }
 function nearest(x,z,roads){
  let best=Infinity,title='',a=0
  for(let r of roads)for(let k=4;k<r.length;k+=2){
   let u=r[k-2],v=r[k-1],dx=r[k]-u,dz=r[k+1]-v
   let f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
   let d=(u+dx*f-x)**2+(v+dz*f-z)**2
   if(d<best){best=d;title=data.names[r[0]];a=Math.atan2(dz,dx)}
  }
  return {a,title:best<160?title:''}
 }
 for(let r of data.roads){
  let xs=[],zs=[]
  for(let n=2;n<r.length;n+=2){xs.push(r[n]);zs.push(r[n+1])}
  r.bounds=[Math.min(...xs)-10,Math.min(...zs)-10,Math.max(...xs)+10,Math.max(...zs)+10]
 }
 function paving(g,roads){
  g.lineJoin=g.lineCap='round'
  for(let [width,color] of [[3,'#a8a598'],[.47,'#d7d4be'],[0,'#444a52']]){
   g.strokeStyle=color
   for(let r of roads){g.lineWidth=r[1]+width;line(g,r)}
  }
  g.lineCap='butt';g.lineWidth=.21;g.setLineDash([3,5]);g.strokeStyle='#e3decb'
  for(let r of roads)if(r[1]>=9)line(g,r)
  g.setLineDash([]);g.fillStyle='#565961';g.fillRect(-18,1,39,39);g.fillRect(-24,-8,17,14)
  g.fillStyle='#ede8d9';for(let i=-14;i<16;i+=4)g.fillRect(i,19,.19,13)
 }
 function tile(i,j){
  let x=i*W,z=j*W,grouping=group(scene)
  let roads=data.roads.filter(({bounds:[l,t,r,b]})=>l<x+W&&t<z+W&&r>x&&b>z)
  let houses=data.houses.filter(([u,v])=>Math.floor(u/W)===i&&Math.floor(v/W)===j)
  if(renderer.isWebGLRenderer){
   let canvas=document.createElement('canvas');canvas.width=canvas.height=quality.value==='high'?768:512
   let g=canvas.getContext('2d');g.scale(canvas.width/W,canvas.height/W);g.fillStyle='#58764d';g.fillRect(0,0,W,W);g.translate(-x,-z);paving(g,roads)
   let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
   let ground=put(grouping,new T.Mesh(new T.PlaneGeometry(W+.01,W+.01),new T.MeshLambertMaterial({map:tex})),x+W/2,0,z+W/2)
   ground.rotation.x=-pi/2
   for(let [u,v,r,h] of houses){
    let aldi=u===39&&v===24
    box(grouping,aldi?0xf0ede6:[0xb5b6b0,0xc3ac93,0xe3dbc9][Math.abs(u+v)%3],u,h/2,v,r*2,h,r*2)
    box(grouping,aldi?0x07549f:0x544e50,u,h,v,r*2+.24,.55,r*2+.24)
    for(let b=1.8;b<h;b+=3)box(grouping,evening?0xf4cb84:0x51677b,u,b,v,r*2+.05,.95,r*2+.05)
    if(aldi){
     const cv=document.createElement('canvas');cv.width=256;cv.height=96
     const pen=cv.getContext('2d');pen.fillStyle='#114394';pen.fillRect(0,0,256,96);pen.fillStyle='white';pen.font='900 72px Arial';pen.fillText('ALDI',40,74)
     let logo=new T.CanvasTexture(cv);logo.colorSpace=T.SRGBColorSpace
     put(grouping,new T.Mesh(new T.PlaneGeometry(8,3),new T.MeshBasicMaterial({map:logo})),u-r-.06,5.6,v).rotation.y=-pi/2
    }
   }
   batch(grouping)
  }
  return {grouping,roads,houses}
 }
 function change(a,b){
  oldKey=a+','+b
  for(let [k,obj] of tiles){
   let [u,v]=k.split(',').map(Number)
   if(Math.abs(u-a)<=1&&Math.abs(v-b)<=1)continue
   scene.remove(obj.grouping)
   obj.grouping.traverse(m=>{if(m.isMesh){m.geometry.dispose();if(m.material.map){m.material.map.dispose();m.material.dispose()}}})
   tiles.delete(k)
  }
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   let k=i+','+j;if(!tiles.has(k))tiles.set(k,tile(i,j))
  }
  near=[...new Set([...tiles.values()].flatMap(t=>t.roads))]
 }
 for(let [x,z] of data.lights){
  let {a}=nearest(x,z,data.roads),g=group(scene,x-Math.sin(a)*5.8,0,z+Math.cos(a)*5.8)
  g.rotation.y=pi/2-a
  box(g,black,0,1.9,0,.115,3.8,.115);box(g,black,0,3.55,0,.6,1.7,.32)
  let bulbs=[0xff201a,0xffbb22,0x24ff83].map((c,k)=>oval(g,new T.MeshBasicMaterial({color:c}),0,4.07-k*.52,0,.215,.215,.192))
  lamps.push({g,bulbs,x,z,cross:Math.abs(Math.cos(a))>.72})
 }
 function update(pos,heading,t){
  let {x,z}=pos,i=Math.floor(x/W),j=Math.floor(z/W)
  if(oldKey!==i+','+j)change(i,j)
  if(t-lastDraw<.085)return
  lastDraw=t
  const secs=(performance.now()-timeOffset)/1000
  for(let l of lamps){
   l.g.visible=Math.abs(l.x-x)<155&&Math.abs(l.z-z)<155
   let phase=(secs+(l.cross?11:0))%22;l.color=phase<9?2:phase<11?1:0
   l.bulbs.forEach((b,k)=>b.visible=k===l.color)
  }
  let streetName=(Math.abs(x)<19&&Math.abs(z-22)<20)?'Parking ALDI':nearest(x,z,near).title||'Marki'
  if(street.textContent!==streetName)street.textContent=streetName
  let size=radar.width,s=large?size/4290:size/340
  ctx.fillStyle='#102236';ctx.fillRect(0,0,size,size);ctx.save();ctx.translate(size/2,size/2);ctx.scale(s,s);ctx.translate(large?-770:-x,large?570:-z)
  for(let r of large?data.roads:near){
   let main=special.includes(data.names[r[0]])
   ctx.strokeStyle=main?'#fcba53':'#71859a';ctx.lineWidth=large?(main?19:7):r[1]+1;line(ctx,r)
  }
  if(large){
   ctx.font='bold 105px Arial';ctx.lineWidth=18;ctx.strokeStyle='#102236';ctx.fillStyle='#fff'
   for(let [n,u,v] of [['ALDI',-292,91],['Szpitalna',473,782],['Telimeny',350,199],['Fabryczna',976,-845],['Małachowskiego',842,-2560],['al. Piłsudskiego',-715,-1530]]){
    ctx.strokeText(n,u,v);ctx.fillText(n,u,v)
   }
  }else for(let l of lamps){ctx.fillStyle=['#ff4232','#ffd33a','#34f696'][l.color];ctx.fillRect(l.x-4,l.z-4,8,8)}
  for(let p of players)if(p.ID!==id){
   let q=p.Car<0?p:cars[p.Car];ctx.fillStyle='#5cf2ff';ctx.fillRect(q.X-4/s,q.Z-4/s,8/s,8/s)
  }
  ctx.translate(x,z);ctx.rotate(heading);ctx.scale(1/s,1/s);ctx.fillStyle='#bcff36';ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.fill();ctx.restore()
 }
 function flat(g){
  g.fillStyle=evening?'#21372e':'#58764d';g.fillRect(-600,-2900,3000,4700)
  paving(g,near)
  for(let tile of tiles.values())for(let [x,z,r] of tile.houses){g.fillStyle='#a1a5ae';g.fillRect(x-r,z-r,2*r,2*r)}
  for(let l of lamps)if(l.g.visible){g.fillStyle=['red','orange','lime'][l.color];g.fillRect(l.g.position.x-.4,l.g.position.z-.4,.8,.8)}
 }
 city={update,flat}
}
