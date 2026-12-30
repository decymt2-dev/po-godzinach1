// Road centre lines, buildings and signal locations © OpenStreetMap contributors, ODbL 1.0.
let city=null
function startCity(data){
 yard.visible=false
 const W=160,tiles=new Map(),radar=$('#radar'),ctx=radar.getContext('2d'),street=$('#street')
 const special=['Szpitalna','Telimeny','Fabryczna','Małachowskiego','al. Piłsudskiego']
 let zoom=0,large=false,lastDraw=-1,oldKey='',near=[],lamps=[]
 $('#cityNav').hidden=false
 radar.onclick=()=>{zoom=large&&zoom===1&&street.dataset.south==="1"?0:(zoom+1)%3;large=zoom!==0;radar.classList.toggle('large',large);radar.width=radar.height=large?620:230;lastDraw=-1}
 function line(g,r){
  g.beginPath();g.moveTo(r[2],r[3])
  for(let n=4;n<r.length;n+=2)g.lineTo(r[n],r[n+1])
  g.stroke()
 }
 const trip=data.drive,finish=trip.slice(-2),left=[]
 let length=0
 for(let j=trip.length-2;j>=2;j-=2){
  if(j+2<trip.length)length+=Math.hypot(trip[j]-trip[j+2],trip[j+1]-trip[j+3])
  left[j]=length
 }
 const fleet=traffic(trip,left)
 function distance(x,z){
  let nearest=Infinity,remaining=0
  for(let j=4;j<trip.length;j+=2){
   let u=trip[j-2],v=trip[j-1],dx=trip[j]-u,dz=trip[j+1]-v
   let f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
   let d=(u+dx*f-x)**2+(v+dz*f-z)**2
   if(d<nearest){nearest=d;remaining=left[j]+(1-f)*(left[j-2]-left[j])}
  }
  if(nearest>225)return ''
  return remaining<14?' · META':' · '+(remaining/1000).toFixed(1).replace('.',',')+' km'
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
 const brands=['ALDI','Biedronka','Netto','LIDL'],colors=[0x094791,0xe93126,0x15191f,0x1451a4]
 const lots=data.lots.map(([x,z,d,w,h,b],k)=>({x,z,a:d*pi/180,w,h,b,k}))
 const tel=data.roads.find(r=>data.names[r[0]]==='Telimeny'),edges=[]
 for(let j=4;j<tel.length;j+=2){
  const u=tel[j-2],v=tel[j-1],dx=tel[j]-u,dz=tel[j+1]-v,len=Math.hypot(dx,dz)
  for(let dist=10;dist<len-6;dist+=18){
   edges.push([u+dx*dist/len,v+dz*dist/len,Math.atan2(dz,dx),dist===10])
  }
 }
 function paintLots(g){
  for(let {x,z,a,w,h,k} of lots){
   g.save();g.translate(x,z);g.rotate(a)
   g.fillStyle='#50565d';g.fillRect(-w,-h,2*w,2*h)
   g.fillStyle='#babcb6';g.fillRect(-w,-h,2*w,1.35)
   g.fillStyle='#32699e';g.fillRect(-6,-h+1.4,3,5)
   g.fillStyle='#f2ecd8'
   for(let side of [-1,1])for(let n=3;n<w;n+=3){
    g.fillRect(side*n,-h+1.4,.17,4.9)
    if(h>10)g.fillRect(side*n,h-5,.17,4.9)
   }
   for(let n=0;n<6;n++)g.fillRect(-1.7,-h+1.6+n*.83,3.4,.41)
   if(!k)for(let n=-10;n<=10;n+=4)g.fillRect(-1,n-2,.17,3.8)
   g.restore()
  }
  for(let [x,z,a,cross] of edges)if(cross){
   g.save();g.translate(x,z);g.rotate(a);g.fillStyle='#ebe9da'
   for(let j=-3;j<4;j++)g.fillRect(-1.65,j-.23,3.3,.46)
   g.restore()
  }
 }
 function sign(g,title,bg,fg,x,y,z,width,height){
  const cv=document.createElement('canvas');cv.width=512;cv.height=144
  const p=cv.getContext('2d');p.fillStyle=bg;p.fillRect(0,0,512,144)
  p.strokeStyle=p.fillStyle=fg;p.lineWidth=7;p.strokeRect(5,5,502,134)
  p.textAlign='center';p.font='900 102px Arial';p.fillText(title,256,107,457)
  let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
  return put(g,new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,side:T.DoubleSide})),x,y,z)
 }
 function retail(parent,{x,z,a,w,h,b,k}){
  let g=group(parent,x,0,z);g.rotation.y=-a
  let r=Math.min(w,32),col=colors[k],wall=[0xeeeae4,0xe7d2aa,0x8a8886,0xc0c3ce][k]
  box(g,wall,0,3.55,-h-b/2,r*2,7.1,b)
  box(g,darkRoof,0,7.15,-h-b/2,r*2+.48,.35,b+.6)
  box(g,col,0,5.55,-h-.1,r*2+.1,1.63,.65)
  box(g,k===1?0xffd035:silver,0,4.66,-h+.34,r*2,.15,1.62)
  for(let j=-r+2;j<=r-2;j+=4){
   box(g,evening?0xffdb94:0x38556b,j,2.1,-h+.041,3.84,3.6,.09)
   box(g,silver,j,3.39,-h+.106,3.84,.075,.09)
   box(g,col,j,.92,-h+.11,3.84,.32,.11)
  }
  for(let n of [-1,1]){
   box(g,0x182732,n*1.1,1.84,-h+.27,2.19,3.68,.42)
   box(g,evening?0xffeda1:0x64879a,n*1.1,1.85,-h+.5,1.98,3.36,.055)
   box(g,metallic,n*.21,1.45,-h+.59,.082,.86,.12)
   box(g,col,n*2.7,1.95,-h+1.27,.23,3.9,.23)
   for(let j=0;j<4;j++){
    let u=n*(3.25+j*1.25)
    cyl(g,red,u,.47,-h+1.29,.109,.94,8);cyl(g,white,u,.73,-h+1.29,.113,.17,8)
   }
   for(let v of [-h+1,h-1]){
    let u=n*(w-.61)
    cyl(g,darkRoof,u,3.85,v,.095,7.7,8)
    box(g,darkRoof,u-n*.43,7.68,v,1.17,.23,.48)
    box(g,white,u-n*.43,7.55,v,1.06,.052,.44)
   }
  }
  box(g,col,0,3.99,-h+.77,6.1,.24,2.33)
  sign(g,brands[k],['#094791','#ffda25','#161818','#ffda25'][k],['white','#c81722','#ffdf24','#1547b7'][k],0,5.76,-h+.31,9.3,2.65)
  let post=group(g,w-.7,0,h-2.7);post.rotation.y=pi
  box(post,darkRoof,0,4,0,.32,8,.35)
  sign(post,brands[k],['#094791','#cd1919','#171717','#13459b'][k],'white',0,8,.2,5.8,1.8)
  sign(post,'P   ↗','#105496','white',0,6.4,.2,3.6,1.2)
  wheelBatch(g,m=>!!m.material.map)
 }
 const darkRoof=0x343e45,metallic=0xadbabc
 function avenue(parent,x,z,a,cross){
  let g=group(parent,x,0,z);g.rotation.y=-a
  for(let s of [-1,1]){
   box(g,0x81796a,0,.48,s*7,12,.94,.13)
   for(let j=-6;j<=6;j+=3)box(g,0xae9e88,j,.62,s*7,.24,1.24,.24)
   cyl(g,0x674737,3,1.56,s*6,.16,3.12,7)
   put(g,new T.Mesh(new T.IcosahedronGeometry(1.84,0),mat(s>0?0x456736:0x70863e)),3,4,s*6).scale.y=1.41
  }
  cyl(g,darkRoof,0,3.3,4.55,.074,6.6,7)
  box(g,darkRoof,0,6.58,3.9,.24,.14,1.5)
  box(g,evening?0xffeb9a:white,0,6.48,3.37,.38,.1,.76)
  if(cross){
   sign(g,'Telimeny','#1258a0','white',0,3.1,4.46,2.28,.6).rotation.y=pi
   for(let s of [-1,1]){
    let p=group(g,-s*2,0,s*4.25);p.rotation.y=-s*pi/2
    box(p,darkRoof,0,1.31,0,.067,2.62,.067)
    box(p,0x1254a3,0,2.47,0,.79,.79,.11)
    face(p,white,[-.34,2.14,.065],[.34,2.14,.065],[0,2.8,.065])
    rod(p,black,[0,2.48,.08],[0,2.32,.08],.034)
    for(let d of [-1,1])rod(p,black,[0,2.34,.08],[d*.091,2.2,.08],.024)
    wheelBatch(p)
   }
  }
  wheelBatch(g,m=>!!m.material.map)
 }
 function paving(g,roads){
  g.lineJoin=g.lineCap='round'
  for(let [width,color] of [[3,'#a8a598'],[.47,'#d7d4be'],[0,wet?'#273644':'#444a52']]){
   g.strokeStyle=color
   for(let r of roads){g.lineWidth=r[1]+width;line(g,r)}
  }
  g.lineCap='butt';g.lineWidth=.21;g.setLineDash([3,5]);g.strokeStyle='#e3decb'
  for(let r of roads)if(r[1]>=9)line(g,r)
  g.setLineDash([]);paintLots(g);forecourts(g,data,!renderer.isWebGLRenderer)
 }
 function tile(i,j){
  let x=i*W,z=j*W,grouping=group(scene)
  let roads=data.roads.filter(({bounds:[l,t,r,b]})=>l<x+W&&t<z+W&&r>x&&b>z)
  let houses=data.houses.filter(([u,v])=>Math.floor(u/W)===i&&Math.floor(v/W)===j)
  if(renderer.isWebGLRenderer){
   let canvas=document.createElement('canvas');canvas.width=canvas.height=quality.value==='high'?768:512
   let g=canvas.getContext('2d');g.scale(canvas.width/W,canvas.height/W);g.fillStyle='#58764d';g.fillRect(0,0,W,W);g.translate(-x,-z);paving(g,roads)
   let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
   let ground=put(grouping,new T.Mesh(new T.PlaneGeometry(W+.01,W+.01),wet?new T.MeshPhongMaterial({map:tex,shininess:27,specular:0x354357}):new T.MeshLambertMaterial({map:tex})),x+W/2,0,z+W/2)
   ground.rotation.x=-pi/2
   for(let [u,v,r,h] of houses){
    box(grouping,[0xb5b6b0,0xc3ac93,0xe3dbc9][Math.abs(u+v)%3],u,h/2,v,r*2,h,r*2)
    box(grouping,0x544e50,u,h,v,r*2+.24,.55,r*2+.24)
    for(let b=1.8;b<h;b+=3)box(grouping,evening?0xf4cb84:0x51677b,u,b,v,r*2+.05,.95,r*2+.05)
   }
   const inside=(u,v)=>Math.floor(u/W)===i&&Math.floor(v/W)===j
   if(inside(...data.work))workSite(grouping,data,sign)
   for(let p of data.fuel)if(inside(...p))petrol(grouping,p,sign)
   if(inside(...finish)){
    let goal=group(grouping,finish[0],0,finish[1]);goal.rotation.y=pi/2-23*pi/180
    for(let side of [-1,1])box(goal,white,side*5,2.7,0,.24,5.4,.24)
    sign(goal,'META','#132735','#22ebe2',0,5.36,0,10.4,1.68)
   }
   for(let l of lots)if(inside(l.x,l.z))retail(grouping,l)
   for(let e of edges)if(inside(e[0],e[1]))avenue(grouping,...e)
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
  fleet.move(pos,performance.now()-timeOffset)
  if(t-lastDraw<.085)return
  lastDraw=t
  const secs=(performance.now()-timeOffset)/1000
  for(let l of lamps){
   l.g.visible=Math.abs(l.x-x)<155&&Math.abs(l.z-z)<155
   let phase=(secs+(l.cross?11:0))%22;l.color=phase<9?2:phase<11?1:0
   l.bulbs.forEach((b,k)=>b.visible=k===l.color)
  }
  let lot=lots.find(l=>{
   let dx=x-l.x,dz=z-l.z,c=Math.cos(l.a),s=Math.sin(l.a)
   return Math.abs(dx*c+dz*s)<=l.w&&Math.abs(dz*c-dx*s)<=l.h
  })
  let streetName=lot?'Parking '+brands[lot.k]:nearest(x,z,near).title||'Marki'
  if(z>1450&&streetName==='Marki')streetName=z<3000?'Ząbki':'Warszawa'
  if(Math.hypot(x-finish[0],z-finish[1])<35)streetName='Zabraniecka 37'
  if(data.pads.slice(2).some(([u,v])=>Math.hypot(x-u,z-v)<10))streetName='Paliwo • zatrzymaj się'
  streetName+=distance(x,z)
  if(street.textContent!==streetName)street.textContent=streetName
  street.dataset.south=z>1470?"1":"0"
  let size=radar.width,full=zoom===2||(large&&z>1470),s=full?size/9400:large?size/4290:size/340
  ctx.fillStyle='#102236';ctx.fillRect(0,0,size,size);ctx.save();ctx.translate(size/2,size/2);ctx.scale(s,s);ctx.translate(full?0:large?-770:-x,full?-1600:large?570:-z)
  for(let r of large?data.roads:near){
   let main=special.includes(data.names[r[0]])
   ctx.strokeStyle=main?'#fcba53':'#71859a';ctx.lineWidth=large?(main?19:7):r[1]+1;line(ctx,r)
  }
  ctx.strokeStyle='#22ebe2';ctx.lineWidth=large?4/s:4;ctx.lineJoin='round';line(ctx,trip)
  for(let [u,v] of data.pads.slice(2)){ctx.fillStyle='#ffce51';ctx.fillRect(u-5/s,v-5/s,10/s,10/s)}
  if(!large)for(let car of fleet.active){ctx.fillStyle='white';ctx.fillRect(car.x-2,car.z-2,4,4)}
  ctx.fillStyle='#ff4870';ctx.beginPath();ctx.arc(...finish,7/s,0,2*pi);ctx.fill()
  for(let {x:u,z:v,a,w,h} of lots){
   ctx.save();ctx.translate(u,v);ctx.rotate(a);ctx.fillStyle='#43d7f0'
   if(large)ctx.fillRect(-22,-22,44,44)
   else ctx.fillRect(-w,-h,w*2,h*2)
   ctx.restore()
  }
  if(full){
   ctx.font='bold 216px Arial';ctx.lineWidth=52;ctx.strokeStyle='#102236';ctx.fillStyle='white'
   for(let [n,u,v] of [['Marki • ALDI',-1760,90],['Ząbki',1770,2440],['Janowiecka',356,3900],['Rzeczna',-2820,5240],['Zabraniecka 37',-1720,5900]]){
    ctx.strokeText(n,u,v);ctx.fillText(n,u,v)
   }
  }else if(large){
   ctx.font='bold 105px Arial';ctx.lineWidth=18;ctx.strokeStyle='#102236';ctx.fillStyle='#fff'
   for(let [n,u,v] of [['ALDI',-292,91],['Lidl',1290,-2470],['Biedronka',575,-542],['Netto',1450,-398],['Szpitalna',473,782],['Telimeny',350,199],['Fabryczna',976,-845],['Małachowskiego',100,-2530],['al. Piłsudskiego',-715,-1530]]){
    ctx.strokeText(n,u,v);ctx.fillText(n,u,v)
   }
  }else for(let l of lamps){ctx.fillStyle=['#ff4232','#ffd33a','#34f696'][l.color];ctx.fillRect(l.x-4,l.z-4,8,8)}
  for(let p of players)if(p.ID!==id){
   let q=p.Car<0?p:cars[p.Car];ctx.fillStyle='#5cf2ff';ctx.fillRect(q.X-4/s,q.Z-4/s,8/s,8/s)
  }
  ctx.translate(x,z);ctx.rotate(heading);ctx.scale(1/s,1/s);ctx.fillStyle='#bcff36';ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.fill();ctx.restore()
 }
 function flat(g){
  g.fillStyle=evening?'#21372e':'#58764d';g.fillRect(-2100,-2900,4500,9100)
  paving(g,near)
  for(let {x,z,a} of fleet.active){
   g.save();g.translate(x,z);g.rotate(a);g.fillStyle='#bbc3d2';g.fillRect(-.9,-2,1.8,4)
   g.fillStyle='#192e43';g.fillRect(-.8,-1,1.6,2);g.fillStyle='#ff4531';g.fillRect(-.82,1.8,1.64,.2);g.restore()
  }
  for(let {x,z,a,w,h,b,k} of lots){
   g.save();g.translate(x,z);g.rotate(a);let r=Math.min(w,32)
   g.fillStyle='#ded9ce';g.fillRect(-r,-h-b,2*r,b)
   g.fillStyle='#183769';g.fillRect(-r,-h-7,2*r,7)
   g.fillStyle='white';g.font='bold 4px Arial';g.textAlign='center';g.fillText(brands[k],0,-h-2);g.restore()
  }
  for(let tile of tiles.values())for(let [x,z,r] of tile.houses){g.fillStyle='#a1a5ae';g.fillRect(x-r,z-r,2*r,2*r)}
  for(let l of lamps)if(l.g.visible){g.fillStyle=['red','orange','lime'][l.color];g.fillRect(l.g.position.x-.4,l.g.position.z-.4,.8,.8)}
 }
 city={update,flat}
}
