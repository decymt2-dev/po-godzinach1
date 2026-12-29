const T=THREE,pi=Math.PI,scene=new T.Scene(),v=(...a)=>new T.Vector3(...a),mats=new Map()
function mat(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshPhongMaterial({color:c,shininess:55,side:T.DoubleSide}));return mats.get(c)}
function put(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
function group(g,...a){return put(g,new T.Group(),...a)}
const cube=new T.BoxGeometry()
function box(g,c,x,y,z,w,h,d){let o=put(g,new T.Mesh(cube,mat(c)),x,y,z);o.scale.set(w,h,d);return o}
function cyl(g,c,x,y,z,r,h,n=20){return put(g,new T.Mesh(new T.CylinderGeometry(r,r,h,n),mat(c)),x,y,z)}
function rod(g,c,a,b,r){let d=v(...b).sub(v(...a)),o=cyl(g,c,...v(...a).lerp(v(...b),.5).toArray(),r,d.length(),8);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o}
function face(g,c,...p){let a=[];for(let i=2;i<p.length;i++)a.push(...p[0],...p[i-1],...p[i]);let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.computeVertexNormals();return put(g,new T.Mesh(geo,mat(c)))}
const black=0x10151c,silver=0xb9c6d1,glass=0x1b3548,white=0xf5f2df,red=0xe02431
const names=['Camry XV70 Executive','Auris Touring Sports 2015','Passat B6 Sedan','Nissan 350Z','BMW E36 Sedan','Audi A4 B6','SEAT Leon I']
const paints=[0x46291e,0x0974e9,0x191b21,0xf66b17,0x38469b,0x9caab5,0xce1828]
// Half-length and width, roof height, front overhang, wheelbase, roof ends, rear glass foot.
const specs=[
 [2.443,.92,1.445,.975,2.825,-.37,.79,1.855],
 [2.298,.88,1.49,.94,2.6,-.38,1.74,2.19],
 [2.383,.91,1.472,.96,2.71,-.41,.98,1.78],
 [2.155,.915,1.31,.81,2.65,-.28,.49,1.876],
 [2.216,.849,1.388,.805,2.70,-.47,.91,1.505],
 [2.274,.883,1.43,.95,2.65,-.43,.86,1.655],
 [2.092,.871,1.44,.894,2.513,-.37,1.12,1.913]
]
function skin(g,c,grid){
 const geo=new T.BufferGeometry(),points=[],idx=[],w=grid[0].length
 grid.forEach((row,j)=>row.forEach((p,k)=>{
  let n=j*w+k;points.push(...p)
  if(j&&k)idx.push(n-w-1,n-1,n,n-w-1,n,n-w)
 }))
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setIndex(idx);geo.computeVertexNormals();put(g,new T.Mesh(geo,mat(c)))
}
function rim(g,c,x,y,z,r,thick,side=false){
 let o=put(g,new T.Mesh(new T.TorusGeometry(r,thick,5,24),mat(c)),x,y,z)
 if(side)o.rotation.y=pi/2
 return o
}
const deck=[1.04,1.05,1.025,.99,.946,.997,1.037]
const lampY=[.802,.834,.809,.798,.743,.779,.796]
const plateY=[.704,.605,.617,.501,.659,.634,.505]
function car(i){
 const g=group(scene),[L,w,h,over,base,start,end,rear]=specs[i],c=paints[i],a=i===1,b=i===2,zcar=i===3,bmw=i===4,audi=i===5,leon=i===6,hatch=a||leon
 const H=deck[i],Y=lampY[i],front=start-(bmw?.623:zcar?.796:.862),belt=bmw?.865:zcar?.909:.941
 const metal=0xd6e0e6,dark=0x10141b,seal=0x292831,lens=0xa3081c,led=0xff2034
 g.userData.wheels=[]
 const span=[-1,-.97,-.9,-.76,-.55,-.3,0,.3,.55,.76,.9,.97,1]
 // Radiused corners and an unbroken shoulder line running into the tail.
 const rows=[[-L,.795,.755],[-L+.035,.86,.801],[-L+.102,.929,.84],[-L+.235,.978,.865],[-L+.49,.995,.9],[-L+over,1,belt-.018],[front+.14,.997,belt],[0,.99,(H+belt)/2],[base+over-L,1,H-.004],[L-.469,.996,H],[L-.25,.98,H+.006],[L-.13,.954,H+.009],[L-.056,.906,H], [L-.018,.839,H-.024],[L,.758,H-.065]]
 const section=([z,u,y])=>{
  let side=[[0,.144],[.82,.144],[.937,.178],[.974,.24],[.991,.423],[1,y-.216],[.998,y-.137],[.987,y-.076],[.961,y-.038],[.92,y-.012],[.844,y],[.62,y+.014],[.28,y+.021],[0,y+.024]]
  return [...side.map(([x,t])=>[-x*w*u,t,z]),...side.slice(1,-1).reverse().map(([x,t])=>[x*w*u,t,z]),[0,.144,z]]
 }
 skin(g,c,rows.map(section))
 for(let r of [rows[0],rows.at(-1)])face(g,c,...section(r).slice(1,-1))
 // Cambered windshield, roof and rear glass with flush painted side rails.
 const crown=(z,width,y,curve=.045)=>span.map(t=>[width*t,y+curve*(1-t*t),z])
 const baseGlass=crown(front,w*.892,belt-.013,.051),topGlass=crown(start,w*.756,h-.074)
 const roofEnd=crown(end,w*.759,h-.082)
 const roofRows=[topGlass,crown(start+.115,w*.75,h-.043),crown((start+end)/2,w*.745,h-.035),crown(end-.12,w*.75,h-.049),roofEnd]
 let backRows=[roofEnd,crown(end+(rear-end)*.17,w*.78,h-.082+(H-h+.082)*.15),crown(rear,w*.884,H-.009,.043)]
 let frontRows=[baseGlass,crown(front+(start-front)*.55,w*.81,belt+(h-.074-belt)*.6),topGlass]
 for(let rows of [frontRows,backRows]){
  skin(g,glass,rows.map(r=>r.slice(2,-2)))
  skin(g,c,rows.map(r=>r.slice(0,3)));skin(g,c,rows.map(r=>r.slice(-3)))
 }
 skin(g,c,roofRows)
 if(a){
  box(g,black,0,h+.012,.54,1.031,.014,1.22)
  box(g,glass,0,h+.021,.54,.993,.01,1.18).name='Szyberdach Auris'
 }
 if(hatch){
  box(g,c,0,h-.049,end+.068,w*1.52,.053,.224)
  box(g,dark,0,h-.081,end+.099,w*1.47,.024,.178)
  rod(g,black,[-.3,H+.087,rear-.025],[.32,H+.099,rear-.039],.017)
 }else if(!bmw){
  oval(g,c,0,h+.013,end-.247,.044,.043,.115)
 }
 for(let s of [-1,1]){
  const P=(x,y,z)=>[x*s,y,z],edge=r=>r[s<0?0:r.length-1]
  const pillars=[...frontRows,...roofRows.slice(1),...backRows.slice(1)].map(edge)
  const bottom=p=>P(w*.903,belt-.041+(H-belt)*(p[2]-front)/(rear-front),p[2])
  skin(g,glass,[pillars.map(bottom),pillars])
  for(let n=1;n<pillars.length;n++){
   rod(g,c,pillars[n-1],pillars[n],n<3?.028:.018)
   rod(g,bmw?dark:metal,bottom(pillars[n-1]),bottom(pillars[n]),.012)
  }
  face(g,c,edge(roofRows[3]),edge(roofEnd),edge(backRows[1]),edge(backRows[2]),P(w*.91,H-.028,rear),P(w*.91,H-.055,rear-(hatch?.25:.367)))
  for(let z of a?[.183,1.144]:zcar?[.44]:[.185]){
   for(let dx of [-.018,.018])rod(g,dark,P(w*.91,belt-.043,z+dx),P(w*.75,h-.048,z+.058+dx),.022)
  }
  if(a){
   rod(g,metal,P(.586,h+.052,-.15),P(.586,h+.054,1.641),.022)
   for(let z of [-.12,.8,1.53])rod(g,black,P(.586,h-.042,z),P(.586,h+.052,z),.022)
  }
  rod(g,dark,P(.81,.985,-.84),P(.966,1.021,-.825),.032)
  oval(g,c,s*.976,1.036,-.83,.133,.067,.079)
  oval(g,glass,s*.983,1.04,-.777,.105,.051,.035)
  rod(g,c,P(w,.719,-L+.675),P(w,.795,L-.659),.014)
  rod(g,metal,P(w*.989,.243,-.956),P(w*.989,.243,.923),.012)
  if(bmw||leon)box(g,dark,s*w,.51,0,.019,.053,2.05)
  for(let z of zcar?[-.963,.55]:[-.966,.18,.929])rod(g,seal,P(w*.989,.268,z),P(w*.996,belt-.073,z),.005)
  for(let z of zcar?[.445]:[.045,.775])oval(g,bmw?dark:metal,s*w,belt-.117,z,.019,.022,.089)
  for(let z of [-L+over,-L+over+base]){
   let wheel=group(g,s*(w-.075),.342,z);wheel.rotation.order='YXZ';g.userData.wheels.push(wheel)
   let arch=put(g,new T.Mesh(new T.TorusGeometry(.37,.017,6,28,pi+.41),mat(c)),s*(w+.006),.341,z)
   arch.rotation.order='YXZ';arch.rotation.y=pi/2;arch.rotateZ(-.205)
   let disk=(x,r,depth,color)=>{let o=cyl(wheel,color,x*s,0,0,r,depth,28);o.rotation.z=pi/2}
   disk(0,.343,.201,0x111419);disk(.105,.254,.014,0x31373d);disk(.113,.194,.008,0x737980)
   rim(wheel,metal,s*.123,0,0,.247,.011,true);rim(wheel,0x21242a,s*.104,0,0,.303,.005,true)
   let n=[10,5,8,6,12,9,5][i]
   for(let j=0;j<n;j++){
    let t=j*pi*2/n
    box(wheel,metal,s*.128,.141*Math.cos(t),.141*Math.sin(t),.019,.203,n<7?.051:.029).rotation.x=t
    if(!bmw)rod(wheel,silver,P(.13,.066*Math.cos(t),.066*Math.sin(t)),P(.126,.235*Math.cos(t+.172),.235*Math.sin(t+.172)),.01)
   }
   disk(.143,.056,.016,dark);disk(.155,.029,.012,metal)
  }
  const f=-L-.022
  if(b){
   face(g,0xb5c4d2,P(.293,.733,f),P(.745,.781,f),P(.734,.601,f),P(.352,.57,f))
   for(let x of [.416,.614]){rim(g,silver,s*x,.673,f-.021,.075,.009);cyl(g,0x354353,s*x,.673,f-.019,.059,.022).rotation.x=pi/2}
  }else if(bmw){
   box(g,dark,s*.526,.671,f,.409,.177,.019)
   for(let x of [.433,.621]){cyl(g,0xb7d0de,s*x,.673,f-.021,.074,.022,18).rotation.x=pi/2;rim(g,white,s*x,.673,f-.036,.063,.007)}
  }else if(zcar){
   face(g,0xd4e7ef,P(.421,.575,f),P(.698,.768,f),P(.761,.663,f),P(.569,.539,f))
   face(g,silver,P(.698,.768,f),P(.761,.663,f),P(.878,.806,-L+.35),P(.823,.898,-L+.562))
  }else if(audi||leon){
   box(g,dark,s*.536,.671,f,.408,.161,.014)
   for(let x of [.446,.614]){cyl(g,0x677786,s*x,.672,f-.016,.064,.021,18).rotation.x=pi/2;rim(g,metal,s*x,.672,f-.032,.058,.008)}
   box(g,white,s*.531,.605,f-.032,.354,.012,.014)
  }else{
   face(g,0xd4e7ef,P(.247,.647,f),P(.721,.788,f),P(.75,.628,f),P(.4,.581,f))
   face(g,0x9daebd,P(.721,.788,f),P(.75,.628,f),P(w*.953,.696,-L+.172),P(w*.942,.835,-L+(zcar?.526:.31)))
   rod(g,white,P(.364,.626,f-.007),P(.714,.675,f-.007),.013)
  }
  if(bmw){
   box(g,metal,s*.15,.657,f-.012,.258,.139,.032)
   box(g,black,s*.15,.657,f-.033,.234,.123,.012)
   for(let j=0;j<7;j++)box(g,0x566069,s*(.055+j*.031),.656,f-.044,.009,.114,.008)
  }
  box(g,black,s*.651,.347,f,.174,.091,.023);box(g,white,s*.65,.35,f-.023,.111,.032,.023)
  // Tail lenses wrap onto the quarters. Inboard tips differ for each generation.
  let x=[.343,.292,.348,.393,.354,.433,.343][i],Z=L+.011
  const p=(u,v,d=0)=>P(u,Y+v,Z+d)
  let upper=bmw?.078:audi?.118:.105,outer=w*.847
  face(g,0x551422,p(x-.018,.032),p(outer,upper+.01),p(outer,-.073),p(x+.081,-.091))
  face(g,lens,p(x,.026,.004),p(outer,upper,.004),p(outer,-.058,.004),p(x+.083,-.079,.004))
  let wing=[[outer,.004,upper,-.058],[w*.918,-.052,upper+.01,-.062],[w*.969,-.136,upper+.025,-.054],[w*.996,-.26,zcar?.213:.115,-.015],[w*1.001,-.368,zcar?.238:.1,.066]]
  if(bmw||audi)wing=wing.slice(0,4)
  skin(g,lens,wing.map(([u,d,t,b])=>[p(u,t,d),p(u,b,d)]))
  if(i===0||a||leon)skin(g,0xe7d9d4,wing.map(([u,d,t,b])=>[p(u+.004,t*.68,d+.001),p(u+.004,t*.38+b*.39,d+.001)]))
  if(i===0||a||leon){
   face(g,white,p(x+.049,.008,.009),p(outer-.01,.063,.009),p(outer-.014,-.002,.009),p(x+.102,-.044,.009))
   rod(g,led,p(x,.024,.014),p(outer,upper,.014),.012)
   rod(g,led,p(x,.024,.014),p(x+.084,-.07,.014),.012)
   rod(g,led,p(x+.084,-.07,.014),p(outer,-.036,.014),.012)
   rod(g,led,p(outer,upper,.014),p(w*.982,.119,-.329),.014)
   if(!i)rod(g,seal,p(.586,-.067,.018),p(.586,.077,.018),.005)
  }else if(b){
   for(let u of [.473,.656])rim(g,led,s*u,Y,Z+.021,.071,.013)
  }else{
   for(let j=0;j<(audi?3:1);j++)rod(g,j===0?white:led,p(x+.067,.006-j*.027,.012),p(outer-.017,.018-j*.027,.012),bmw?.021:.008)
   if(zcar)face(g,red,p(outer,.065,.01),p(w*.904,.217,-.29),p(.695,-.054,.01))
  }
  rod(g,seal,P(.594,Y-.068,L+.012),P(.55,.465,L+.006),.006)
  rod(g,seal,P(.55,.465,L+.006),P(.238,.437,L+.006),.005)
  rod(g,seal,P(.238,.437,L+.006),P(0,.437,L+.006),.005)
  rod(g,0xb41824,P(.577,.321,L+.012),P(.764,.344,L+.006),.015)
  if(s<0||zcar||audi){
   let x=s*.581
   cyl(g,silver,x,.207,L+.011,.059,.096).rotation.x=pi/2
   cyl(g,dark,x,.207,L+.063,.047,.01).rotation.x=pi/2
  }
 }
 // Rear valance, inset number plate and trunk lip.
 for(let s of [-1,1]){
  face(g,0x242931,[0,.148,L+.008],[0,.265,L+.008],[s*.548,.287,L+.008],[s*.747,.235,L+.005],[s*.699,.15,L+.005])
  rod(g,c,[0,H+.019,L-.067],[s*w*.813,H+.002,L-.084],.017)
 }
 if(!i){
  for(let s of [-1,1]){
   face(g,seal,[s*.315,.794,L+.013],[s*.416,.589,L+.012],[s*.294,.62,L+.014],[s*.266,.77,L+.014])
   rod(g,metal,[0,.795,L+.028],[s*.308,.795,L+.024],.008)
   rod(g,c,[s*.421,.594,L+.021],[s*.663,.492,L+.009],.012)
  }
 }
 box(g,dark,0,plateY[i],L+.013,.583,.152,.023)
 box(g,silver,0,plateY[i]+.087,L+.023,.571,.011,.013)
 if(bmw)box(g,dark,0,.406,L+.012,1.45,.065,.02)
 const f=-L-.042
 for(let n=0;n<9;n++)box(g,n%2?0x39404a:dark,0,.224+n*.039,f,(i===0?1.31-n*.07:audi?.858:1.027),.041,.033)
 if(!bmw&&!zcar){
  box(g,audi||b||leon?metal:dark,0,.658,f,.638,.194,.024)
  box(g,dark,0,.658,f-.014,.606,.168,.014)
  if(leon)for(let s of [-1,1])box(g,c,s*.146,.659,f-.033,.039,.192,.032).rotation.z=s*.16
  if(audi||b)for(let j of [-2,-1,0,1,2])box(g,0x5c6366,0,.657+j*.032,f-.021,.598,.009,.009)
 }
 box(g,white,0,.417,f-.029,.508,.112,.024)
 for(let z of [f-.028,L+.031]){
  const y=z>0?(!i?.92:bmw?.867:Y+.085):bmw?.785:.673
  if(audi){for(let j of [-3,-1,1,3])rim(g,metal,j*.039,y,z,.046,.006)}
  else if(leon){box(g,silver,0,y,z,.109,.096,.018);box(g,dark,0,y,z+Math.sign(z)*.013,.105,.014,.006).rotation.z=-.42}
  else{
   let r=bmw?.042:.056
   cyl(g,dark,0,y,z,r,.013).rotation.x=pi/2
   let lip=z+Math.sign(z)*.01,ring=rim(g,metal,0,y,lip,r,.006)
   if(i<2){ring.scale.x=1.43;rim(g,metal,0,y,lip,.042,.005).scale.x=.51;rim(g,metal,0,y+.017,lip,.049,.004).scale.y=.38}
   if(b)for(let s of [-1,1]){rod(g,metal,[0,y,lip],[.026*s,y+.04,lip],.006);rod(g,metal,[0,y,lip],[.019*s,y-.042,lip],.006)}
   if(bmw){for(let j of [0,1,2,3])put(g,new T.Mesh(new T.CircleGeometry(.032,8,j*pi/2,pi/2),mat(j%2?white:0x1674d2)),0,y,lip)}
   if(zcar)box(g,metal,0,y,lip,.14,.026,.011)
  }
 }
 return g
}
const unitBall=new T.SphereGeometry(1,12,9)
function oval(g,c,x,y,z,w,h,d){
 const mesh=put(g,new T.Mesh(unitBall,mat(c)),x,y,z);mesh.scale.set(w,h,d);return mesh
}
function person(id){
 let g=group(scene),c=[0xef5b24,0x16a596,0xffbb29,0x8160ff][id%4],skin=[0xc58866,0xe5ac84,0x995d40][id%3],jeans=0x202c40
 oval(g,jeans,0,.845,0,.218,.153,.144)
 oval(g,c,0,1.135,0,.25,.362,.165)
 oval(g,c,0,1.328,.115,.22,.134,.112)
 cyl(g,skin,0,1.435,0,.079,.13)
 oval(g,skin,0,1.57,-.014,.137,.178,.134)
 oval(g,black,0,1.687,0,.156,.104,.158)
 oval(g,c,0,1.667,-.125,.148,.019,.132)
 oval(g,skin,0,1.552,-.145,.024,.033,.027)
 box(g,black,0,1.594,-.142,.092,.012,.014)
 box(g,white,0,1.15,-.161,.012,.399,.01)
 box(g,white,0,1.231,.164,.198,.032,.011)
 g.limbs=[]
 for(let s of [-1,1]){
  oval(g,black,s*.065,1.585,-.132,.062,.041,.018)
  oval(g,skin,s*.135,1.557,0,.024,.043,.027)
  let l=group(g,s*.112,.84,0),r=group(g,s*.249,1.334,0);g.limbs.push(l,r)
  oval(l,jeans,0,-.209,0,.106,.258,.108)
  oval(l,jeans,0,-.54,.013,.087,.234,.086)
  oval(l,white,0,-.755,-.047,.098,.077,.167)
  box(l,black,0,-.811,-.045,.17,.031,.277)
  box(l,c,s*.092,-.741,-.061,.012,.026,.13)
  oval(r,c,s*.022,-.108,0,.097,.187,.1)
  oval(r,c,s*.04,-.366,-.033,.08,.19,.09)
  rod(r,white,[s*.115,-.076,0],[s*.12,-.439,-.03],.014)
  oval(r,skin,s*.04,-.557,-.075,.071,.092,.065)
  if(typeof batch==='function'){batch(l);batch(r)}
 }
 g.finger=oval(g.limbs[3],skin,.04,-.701,-.075,.022,.107,.026)
 cyl(g,0x31343b,0,.008,0,.39,.01)
 if(typeof batch==='function')batch(g)
 return g
}
