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
const names=['Camry XV70 Executive','Auris Touring Sports 2015','Passat B6 Sedan','Nissan 350Z','BMW E36 Sedan','Audi A4 B6','SEAT Leon I','Corolla Touring Sports','RAV4 Hybrid']
const paints=[0x46291e,0x0974e9,0x191b21,0xf66b17,0x38469b,0x9caab5,0xce1828,0xe6e8ed,0x35615c]
// Half-length and width, roof height, front overhang, wheelbase, roof ends, rear glass foot.
const specs=[
 [2.443,.92,1.445,.975,2.825,-.37,.79,1.855],
 [2.298,.88,1.49,.94,2.6,-.405,1.67,2.206],
 [2.383,.91,1.472,.96,2.71,-.442,.889,1.746],
 [2.155,.915,1.31,.81,2.65,-.28,.49,1.876],
 [2.216,.849,1.388,.805,2.70,-.47,.91,1.505],
 [2.274,.883,1.43,.95,2.65,-.43,.86,1.655],
 [2.092,.871,1.44,.894,2.513,-.37,1.12,1.913],
 [2.325,.895,1.455,.935,2.7,-.41,1.608,2.19],
 [2.30,.93,1.69,.91,2.69,-.55,1.648,2.17]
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
const deck=[1.04,1.05,1.025,.99,.946,.997,1.037,1.045,1.164]
const lampY=[.802,.834,.809,.798,.743,.779,.796,.872,.994]
const plateY=[.704,.605,.617,.501,.659,.634,.505,.604,.712]
function car(i,style=0){
 const g=group(scene),[L,w,h,over,base,start,end,rear]=specs[i],c=paints[i],a=i===1,b=i===2,zcar=i===3,bmw=i===4,audi=i===5,leon=i===6,tour=i===7,suv=i===8,hatch=a||leon||i>=7
 const H=deck[i],Y=lampY[i],front=start-(bmw?.623:zcar?.796:.862),belt=suv?1.06:bmw?.865:zcar?.909:.941
 const metal=0xd6e0e6,dark=0x10141b,seal=0x292831,lens=0xa3081c,led=0xff2034
 g.userData.wheels=[]
 const span=[-1,-.97,-.9,-.76,-.55,-.3,0,.3,.55,.76,.9,.97,1]
 // Radiused corners and an unbroken shoulder line running into the tail.
 const rows=[[-L,.795,.755],[-L+.035,.86,.801],[-L+.102,.929,.84],[-L+.235,.978,.865],[-L+.49,.995,.9],[-L+over,1,belt-.018],[front+.14,.997,belt],[0,.99,(H+belt)/2],[base+over-L,1,H-.004],[L-.469,.996,H],[L-.25,.98,H+.006],[L-.13,.954,H+.009],[L-.056,.906,H], [L-.018,.839,H-.024],[L,.758,H-.065]]
 const section=([z,u,y])=>{
  let side=[[0,.144],[.82,.144],[.937,.178],[.974,.24],[.991,.423],[1,y-.216],[.998,y-.137],[.987,y-.076],[.961,y-.038],[.92,y-.012],[.844,y],[.62,y+.014],[.28,y+.021],[0,y+.024]]
  return [...side.map(([x,t])=>[-x*w*u,t,z]),...side.slice(1,-1).reverse().map(([x,t])=>[x*w*u,t,z]),[0,.144,z]]
 }
 // Cut the corners of panel sections in both directions. Preserve the
 // perimeter so lamps, boot lid, windshield and grille stay flush.
 function fair(points){
  const out=[points[0]]
  for(let j=1;j<points.length;j++){
   let l=points[j-1],r=points[j]
   for(let f of [.22,.78])out.push(l.map((v,k)=>v+(r[k]-v)*f))
  }
  out.push(points.at(-1));return out
 }
 if(a||b){
  const body=fair(rows).map(r=>fair(section(r)))
  skin(g,c,body)
 }else skin(g,c,rows.map(section))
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
 if(a||b){
  // Ease the roof transitions and recess the glass between painted rails.
  const profile=roofRows.map(r=>[r[0][2],Math.abs(r[0][0]),r[0][1]])
  skin(g,c,fair(profile).map(row=>crown(...row)))
 }else skin(g,c,roofRows)
 if(a){
  for(let [m,width,off,depth] of [[black,.524,.004,.64],[glass,.502,.006,.617]]){
   skin(g,m,[-1,-.8,-.4,0,.4,.8,1].map(t=>{
    let z=.578+t*depth
    let j=roofRows.findIndex(r=>r[0][2]>=z)
    let [l,r]=[roofRows[j-1][0],roofRows[j][0]],f=(z-l[2])/(r[2]-l[2])
    let u=Math.abs(l[0]+(r[0]-l[0])*f)
    return crown(z,width,l[1]+(r[1]-l[1])*f+.045*(1-(width/u)**2)+off,.045*(width/u)**2)
   }))
   g.children.at(-1).name='Szyberdach Auris'
  }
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
  for(let z of a||tour||suv?[.183,1.144]:zcar?[.44]:[.185]){
   for(let dx of [-.018,.018])rod(g,dark,P(w*.91,belt-.043,z+dx),P(w*.75,h-.048,z+.058+dx),.022)
  }
  if(a||tour||suv){
   rod(g,metal,P(.586,h+.052,-.15),P(.586,h+.054,end-.082),.022)
   for(let z of [-.12,.8,end-.18])rod(g,black,P(.586,h-.042,z),P(.586,h+.052,z),.022)
  }
  rod(g,dark,P(.81,.985,-.84),P(.966,1.021,-.825),.032)
  oval(g,c,s*.976,1.036,-.83,.133,.067,.079)
  oval(g,glass,s*.983,1.04,-.777,.105,.051,.035)
  if(a||b){
   const shoulder=[[.21,.97,.755],[.49,.994,.768],[over,1,.783],[L,.992,.795],[2*L-.63,.998,.826],[2*L-.32,.993,.845]]
   skin(g,c,shoulder.map(([d,u,y])=>[P(w*u,y-.041,d-L),P(w*u+.013,y,d-L),P(w*u,y+.012,d-L)]))
   const q=b?.52:.882
   rod(g,seal,P(w*.911,H-.052,rear-q),P(w*.775,h-.086,end-.017),.016)
   rod(g,white,P(.943,1.031,-.906),P(1.054,1.036,-.882),.008)
  }else rod(g,c,P(w,.719,-L+.675),P(w,.795,L-.659),.014)
  rod(g,metal,P(w*.989,.243,-.956),P(w*.989,.243,.923),.012)
  if(bmw||leon)box(g,dark,s*w,.51,0,.019,.053,2.05)
  for(let z of zcar?[-.963,.55]:[-.966,.18,.929])rod(g,seal,P(w*.989,.268,z),P(w*.996,belt-.073,z),.005)
  for(let z of zcar?[.445]:[.045,.775])oval(g,bmw?dark:metal,s*w,belt-.117,z,.019,.022,.089)
  for(let z of [-L+over,-L+over+base]){
   let wheel=group(g,s*(w-.075),.342,z);wheel.rotation.order='YXZ';g.userData.wheels.push(wheel)
   let arch=put(g,new T.Mesh(new T.TorusGeometry(.37,.017,6,28,pi+.41),mat(c)),s*(w+.006),.341,z)
   arch.rotation.order='YXZ';arch.rotation.y=pi/2;arch.rotateZ(-.205)
   let disk=(x,r,depth,color)=>{let o=cyl(wheel,color,x*s,0,0,r,depth,a||b?40:28);o.rotation.z=pi/2}
   disk(0,.343,.201,0x111419);disk(.105,.254,.014,0x31373d);disk(.113,.194,.008,0x737980)
   rim(wheel,metal,s*.123,0,0,.247,.011,true);rim(wheel,0x21242a,s*.104,0,0,.303,.005,true)
   let n=style?[0,5,8,16,6][style]:[10,5,8,6,12,9,5,10,6][i]
   let finish=[metal,0x292c33,0xe8c288,0xc1cfda,0xebedf2][style]
   if(suv){wheel.scale.set(1,1.12,1.12);wheel.position.y=.383;arch.scale.setScalar(1.13);arch.position.y=.383;arch.material=mat(0x282e36)}
   if(style===1||style===4)rim(wheel,style===1?red:metal,s*.137,0,0,.231,.009,true)
   for(let j=0;j<n;j++){
    let t=j*pi*2/n
    box(wheel,finish,s*.128,.141*Math.cos(t),.141*Math.sin(t),.019,.203,style===4?.078:n<7?.051:.029).rotation.x=t
    if(style===2||!style&&!bmw)rod(wheel,style?finish:silver,P(.13,.066*Math.cos(t),.066*Math.sin(t)),P(.126,.235*Math.cos(t+.172),.235*Math.sin(t+.172)),.01)
   }
   disk(.143,.056,.016,dark);disk(.155,.029,.012,metal)
  }
  const f=-L-.022
  if(i<=2){
   // Each strip follows the bumper back into the wing.
   const band=(m,rows,d=0)=>skin(g,m,rows.map(([x,top,bot,z=0])=>[P(x,top,f+z-d),P(x,bot,f+z-d)]))
   const trim=(m,pts,r=.008)=>pts.slice(1).forEach(([x,y,z],k)=>rod(g,m,P(...pts[k]),P(x,y,z),r))
   let lamp=b?[[.34,.739,.593],[.416,.748,.546],[.605,.762,.541],[.698,.76,.586],[.755,.755,.625,.029],[.8,.779,.654,.119]]:
    a?[[.258,.675,.642],[.435,.701,.597],[.686,.763,.589],[.756,.784,.616,.042],[.83,.831,.708,.188],[.856,.86,.833,.392]]:
    [[.292,.656,.625],[.437,.705,.576],[.679,.772,.6],[.754,.779,.628,.038],[.825,.808,.671,.16],[.881,.842,.817,.366]]
   band(dark,lamp,.006)
   band(0x506273,lamp.map(([x,y,l,z])=>[x,y-.012,l+.011,z]),.009)
   for(let x of b?[.443,.613]:a?[.519,.646]:[.465,.558,.652]){
    let r=b?.078:a?.052:.041,y=b?.649:.659
    cyl(g,black,s*x,y,f-.015,r,.012,16).rotation.x=pi/2
    rim(g,metal,s*x,y,f-.023,r,.007)
    oval(g,0xacc7df,s*x,y,f-.024,r*.68,r*.66,.011)
    box(g,white,s*x,y+.012,f-.036,r*.79,.008,.004)
   }
   trim(white,lamp.slice(1).map(([x,y,l,z=0])=>[x,b?l+.018:a?y-.014:l+.019,f+z-.023]),.009)
   trim(seal,[[.307,.724,f],[.384,.83,-L+.18],[.615,belt+.012,front]],.005)
   if(b){
    band(metal,[[0,.756,.203],[.263,.756,.203],[.34,.756,.425],[.396,.554,.501]],.018)
    band(dark,[[0,.742,.514],[.295,.742,.514],[.33,.742,.626],[.35,.648,.633]],.021)
    band(black,[[0,.367,.221],[.248,.367,.221],[.302,.367,.365]],.022)
    for(let n=0;n<5;n++)box(g,n===0?metal:0x60676e,s*.151,.539+n*.044,f-.027,.302,.008,.009)
    band(black,[[.314,.391,.24],[.562,.427,.233],[.707,.447,.295]],.014)
    for(let n=0;n<3;n++)rod(g,seal,P(.356,.273+n*.05,f-.022),P(.674,.311+n*.05,f-.022),.009)
    trim(metal,[[.322,.751,f-.032],[.394,.527,f-.031],[.263,.209,f-.029]],.014)
    rod(g,metal,P(w*.992,.45,-1),P(w*.992,.45,1.05),.012)
    rod(g,silver,P(.406,.483,f-.018),P(.707,.507,f-.018),.012)
   }else{
    band(black,[[0,.73,.583],[.105,.718,.604],[.23,.704,.635],[.413,.716,.697]],.016)
    trim(metal,[[0,.72,f-.022],[.093,.701,f-.022],[.301,.69,f-.022],[.56,.74,f-.022]],a?.013:.007)
    if(a){
     band(dark,[[0,.37,.242],[.368,.38,.234],[.606,.447,.219],[.689,.43,.229],[.738,.286,.248,.041]],.017)
     for(let k=0;k<4;k++)trim(0x505664,[[0,.255+k*.031,f-.026],[.335,.255+k*.031,f-.026],[.5,.269+k*.041,f-.026]],.008)
     trim(metal,[[0,.226,f-.028],[.373,.218,f-.028],[.485,.197,f-.028],[.709,.222,f-.016]],.013)
    }else{
     band(dark,[[0,.566,.184],[.287,.56,.183],[.477,.535,.193],[.567,.498,.202],[.681,.319,.228],[.695,.268,.256]],.018)
     for(let n=0;n<8;n++){
      let y=.208+n*.045,x=.669-.009*n-.0024*n*n
      trim(n>5?0x57616a:0x383e45,[[0,y,f-.034],[.295,y,f-.034],[x-.072,y+.011,f-.032],[x,y+.037,f-.026]],.012)
      rod(g,silver,P(x-.089,y+.01,f-.045),P(x,y+.037,f-.038),.005)
     }
     trim(metal,[[0,.175,f-.025],[.425,.18,f-.025],[.663,.212,f-.025],[.702,.249,f-.018]],.009)
    }
   }
   if(a||b){
    rim(g,silver,s*.607,.316,f-.032,.049,.008)
    cyl(g,white,s*.607,.316,f-.032,.037,.01).rotation.x=pi/2
   }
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
  if(suv){
   box(g,dark,s*.62,.388,f-.017,.208,.184,.023)
   rod(g,silver,P(.256,.614,f-.015),P(.562,.348,f-.02),.023)
  }
  if(audi){
   rod(g,metal,P(.336,.754,f-.056),P(.359,.562,f-.05),.014)
   box(g,metal,s*.534,.28,f-.025,.179,.023,.013)

  }
  if(bmw){
   box(g,metal,s*.15,.657,f-.012,.258,.139,.032)
   box(g,black,s*.15,.657,f-.033,.234,.123,.012)
   for(let j=0;j<7;j++)box(g,0x566069,s*(.055+j*.031),.656,f-.044,.009,.114,.008)
  }
  if(i>2){box(g,black,s*.651,.347,f,.174,.091,.023);box(g,white,s*.65,.35,f-.023,.111,.032,.023)}
  // Tail lenses wrap onto the quarters. Inboard tips differ for each generation.
  let x=[.343,.292,.348,.393,.354,.463,.343,.215,.263][i],Z=L+.011
  const p=(u,v,d=0)=>P(u,Y+v,Z+d)
  let upper=tour?.052:suv?.089:bmw?.078:audi?.118:.105,outer=w*.847
  face(g,0x551422,p(x-.018,.032),p(outer,upper+.01),p(outer,-.073),p(x+.081,-.091))
  face(g,lens,p(x,.026,.004),p(outer,upper,.004),p(outer,-.058,.004),p(x+.083,-.079,.004))
  let wing=[[outer,.004,upper,-.058],[w*.918,-.052,upper+.01,-.062],[w*.969,-.136,upper+.025,-.054],[w*.996,-.26,zcar?.213:.115,-.015],[w*1.001,-.368,zcar?.238:.1,.066]]
  if(bmw||audi)wing=wing.slice(0,4)
  if(a||b)wing=fair(wing)
  if(b)wing=wing.map(([u,d,t,l])=>[u,d,t,l-.025])
  skin(g,lens,wing.map(([u,d,t,b])=>[p(u,t,d),p(u,b,d)]))
  if(i===0||a||leon)skin(g,0xe7d9d4,wing.map(([u,d,t,b])=>[p(u+.004,t*.68,d+.001),p(u+.004,t*.38+b*.39,d+.001)]))
  if(a||tour||suv){
   let lift=a?.137:tour?.056:.115
   face(g,lens,p(x,-.008,.021),p(outer,upper,.021),p(w*.905,lift,-.045),p(outer,-.073,.022),p(x+.125,-.072,.022))
   rod(g,led,p(x,.012,.029),p(outer,upper-.012,.031),.015)
   rod(g,white,p(x+.126,-.026,.028),p(outer-.038,.013,.028),.013)
   rod(g,led,p(x+.12,-.064,.031),p(outer,-.058,.031),.013)
   rod(g,led,p(outer,upper,.025),p(w*.99,lift,-.271),.016)
   rod(g,seal,p(.56,.066,.032),p(.56,-.11,.032),.006)
   if(a){
    face(g,white,p(.331,-.008,.034),p(.549,.041,.035),p(.548,-.035,.035),p(.417,-.05,.034))
    {
     rod(g,metal,P(0,.841,L+.046),P(.332,.851,L+.046),.011)
     rod(g,seal,P(.323,.749,L+.037),P(.384,.507,L+.022),.007)
     rod(g,c,P(.384,.507,L+.022),P(.66,.487,L+.026),.019)
     rod(g,led,p(.568,.052,.04),p(.732,-.046,.044),.015)
    }
    rod(g,red,P(w*.965,.88,L-.135),P(w*.903,1.057,L-.134),.025)
   }
   if(suv){box(g,dark,s*w,.286,.026,.041,.19,1.94);box(g,dark,s*.596,.294,L+.012,.396,.211,.05)}
  }else if(i===0||leon){
   face(g,white,p(x+.049,.008,.009),p(outer-.01,.063,.009),p(outer-.014,-.002,.009),p(x+.102,-.044,.009))
   rod(g,led,p(x,.024,.014),p(outer,upper,.014),.012)
   rod(g,led,p(x,.024,.014),p(x+.084,-.07,.014),.012)
   rod(g,led,p(x+.084,-.07,.014),p(outer,-.036,.014),.012)
   rod(g,led,p(outer,upper,.014),p(w*.982,.119,-.329),.014)
   if(!i)rod(g,seal,p(.586,-.067,.018),p(.586,.077,.018),.005)
  }else if(b){
   face(g,lens,p(.366,.081,.017),p(.699,.113,.017),p(.755,.034,.017),p(.691,-.103,.017),p(.418,-.091,.017))
   rod(g,seal,p(.558,.095,.044),p(.558,-.088,.044),.006)
   for(let u of [.468,.651]){
    cyl(g,0x640d14,s*u,Y,Z+.027,.087,.021,24).rotation.x=pi/2
    rim(g,led,s*u,Y,Z+.041,.074,.012)
    rim(g,0xff7767,s*u,Y,Z+.043,.052,.006)
    cyl(g,u>.5?0x9e1416:0xeee8e0,s*u,Y,Z+.044,.035,.01,18).rotation.x=pi/2
   }
   rod(g,silver,P(.02,.46,L+.012),P(.716,.463,L+.017),.013)
   rod(g,metal,P(.04,.723,L+.019),P(.391,.732,L+.019),.009)
  }else if(audi){
   box(g,dark,s*.364,.413,L+.016,.71,.025,.02)
   rod(g,silver,P(.06,.735,L+.029),P(.32,.731,L+.024),.011)
  }else{
   for(let j=0;j<(audi?3:1);j++)rod(g,j===0?white:led,p(x+.067,.006-j*.027,.012),p(outer-.017,.018-j*.027,.012),bmw?.021:.008)
   if(zcar)face(g,red,p(outer,.065,.01),p(w*.904,.217,-.29),p(.695,-.054,.01))
  }
  rod(g,seal,P(.594,Y-.068,L+.012),P(.55,.465,L+.006),.006)
  rod(g,seal,P(.55,.465,L+.006),P(.238,.437,L+.006),.005)
  rod(g,seal,P(.238,.437,L+.006),P(0,.437,L+.006),.005)
  rod(g,0xb41824,P(.577,.321,L+.012),P(.764,.344,L+.006),.015)
  // Dedicated lamp surrounds, bumper inserts and quarter-panel trim.
  if(bmw||leon||audi){
   const F=-L-.065
   const rearPanel=(m,points,d)=>face(g,m,...points.map(([x,y])=>p(x,y,d)))
   if(bmw){
    rearPanel(0x50111b,[[.383,.115],[.676,.115],[.717,.081],[.72,-.119],[.436,-.119]],.026)
    rearPanel(0xc61224,[[.407,.025],[.711,.025],[.711,-.095],[.445,-.095]],.029)
    box(g,white,s*.487,Y+.069,Z+.032,.158,.068,.011)
    box(g,0xea7519,s*.631,Y+.069,Z+.032,.124,.068,.011)
    rod(g,dark,p(.383,.115,.038),p(.446,-.124,.038),.008)
    rod(g,red,p(.441,-.038,.037),p(.704,-.038,.037),.008)
    box(g,black,s*.36,.472,F,.72,.061,.025)
    box(g,0xff8827,s*.714,.673,F,.072,.149,.015)
    rod(g,dark,P(.71,.406,L+.018),P(.839,.413,L-.244),.032)
    box(g,seal,s*.355,.52,L+.013,.71,.019,.016)
    rod(g,c,P(.332,.788,-L+.024),P(.547,.884,front),.011)
   }else if(audi){
    rearPanel(lens,[[.455,.046],[.507,.136],[.681,.098],[.771,.054],[.775,-.116],[.474,-.112]],.048)
    rearPanel(0xe4e2d9,[[.477,.051],[.524,.115],[.684,.084],[.75,.048],[.749,.016],[.48,.016]],.052)
    for(let j=0;j<3;j++)rod(g,j===1?led:red,p(.489,-.008-j*.04,.057),p(.747,-.012-j*.039,.057),.01)
    rod(g,seal,p(.454,.075,.061),P(.417,.518,L+.035),.007)
    box(g,silver,s*.344,.408,L+.032,.688,.013,.017)
    face(g,0xb6c4ce,P(.353,.743,F),P(.721,.78,F),P(.746,.605,F),P(.373,.576,F))
    for(let u of [.445,.613]){
     oval(g,dark,s*u,.674,F-.01,.072,.067,.013)
     rim(g,metal,s*u,.674,F-.025,.056,.007)
     oval(g,0x829bad,s*u,.674,F-.026,.039,.037,.009)
    }
    rod(g,silver,P(.334,.56,F),P(.713,.586,F),.008)
    box(g,black,s*.566,.307,F,.257,.131,.021)
    rim(g,metal,s*.614,.31,F-.021,.042,.006)
   }else{
    rearPanel(0x8c1019,[[.323,.059],[.575,.133],[.75,.105],[.749,-.068],[.41,-.09]],.028)
    rearPanel(red,[[.353,.046],[.599,.112],[.733,.092],[.729,-.059],[.427,-.073]],.032)
    rearPanel(white,[[.38,.032],[.572,.083],[.565,.021],[.413,-.01]],.036)
    rod(g,seal,p(.58,.13,.041),p(.558,-.074,.042),.008)
    rod(g,led,p(.43,-.048,.042),p(.729,-.025,.042),.014)
    box(g,black,s*.365,.37,L+.019,.73,.053,.026)
    face(g,dark,P(.324,.742,F),P(.684,.773,F),P(.759,.713,F),P(.684,.567,F),P(.392,.602,F))
    for(let u of [.44,.61]){
     rim(g,silver,s*u,.671,F-.015,.061,.008)
     oval(g,0xaabfd4,s*u,.671,F-.019,.046,.046,.016)
    }
    box(g,black,s*.38,.49,F,.66,.054,.03)
    rod(g,c,P(.091,.564,F-.027),P(.173,.755,F-.023),.021)
    rod(g,c,P(.166,.8,-L+.055),P(.419,.94,front),.012)
   }
  }
  if(a){
   rod(g,seal,P(.363,.509,L+.03),P(.265,.427,L+.029),.008)
   rod(g,metal,P(0,.419,L+.026),P(.436,.442,L+.026),.008)
   face(g,0x760a13,P(.514,.284,L+.022),P(.761,.335,L+.023),P(.732,.291,L+.023),P(.535,.263,L+.022))
   rod(g,red,P(.541,.281,L+.03),P(.724,.311,L+.03),.01)
   rod(g,seal,P(w*.98,.347,-.995),P(w*.999,.427,.928),.015)
   rod(g,white,P(.592,.727,f-.029),P(.745,.762,f+.012),.009)
   rod(g,metal,P(.694,.211,f-.025),P(.792,.264,-L+.104),.012)
  }
  if(b){
   rod(g,metal,P(.688,.465,L+.019),P(.841,.459,L-.109),.013)
   rod(g,metal,P(.841,.459,L-.109),P(.902,.454,L-.371),.013)
   rod(g,seal,p(.383,.089,.024),P(.329,.492,L+.025),.006)
   rod(g,c,P(.33,.466,L+.021),P(.32,.566,L+.022),.013)
   for(let j=0;j<10;j++){
    let t=j*pi/5
    box(g,0xff6042,s*(.651+.063*Math.cos(t)),Y+.063*Math.sin(t),Z+.054,.013,.013,.01)
   }
   rod(g,metal,P(.42,.512,f-.025),P(.708,.537,f-.025),.009)
  }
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
 if(a){
  rod(g,black,[0,1.083,L+.005],[.327,1.121,L-.027],.012)
  oval(g,c,0,h-.018,end+.067,.713,.036,.142)
  box(g,red,0,h-.025,end+.175,.431,.022,.015)
 }
 if(a||tour||suv){
  box(g,dark,0,H+.024,L-.045,1.368,.042,.092)
  box(g,metal,0,plateY[i]+.104,L+.028,a?1.056:.721,.022,.021)
  box(g,black,0,.235,L+.026,1.031,.109,.032)
  if(suv)box(g,silver,0,.244,L+.051,.98,.097,.045)
 }
 if(leon){
  box(g,c,0,h-.039,end+.058,1.31,.064,.175)
  box(g,red,0,h-.052,end+.151,.312,.019,.019)
  rod(g,black,[0,1.056,L+.017],[.384,1.114,L-.108],.012)
  rod(g,black,[0,h+.012,end-.35],[0,h+.221,end-.097],.009)
 }
 if(bmw)box(g,dark,0,.406,L+.012,1.45,.065,.02)
 const f=-L-.042
 if(i>2)for(let n=0;n<(bmw||audi||leon?4:9);n++)box(g,n%2?0x39404a:dark,0,.224+n*.039,f,(audi?.807:bmw?.792:leon?.85:1.027),.041,.033)
 if(i>2&&!bmw&&!zcar){
  box(g,audi||b||leon?metal:dark,0,.658,f,.638,.194,.024)
  box(g,dark,0,.658,f-.014,.606,.168,.014)
  if(leon)for(let s of [-1,1])box(g,c,s*.146,.659,f-.033,.039,.192,.032).rotation.z=s*.16
  if(audi||b)for(let j of [-2,-1,0,1,2])box(g,0x5c6366,0,.657+j*.032,f-.021,.598,.009,.009)
 }
 box(g,dark,0,a?.452:b?.435:.417,f-.041,.566,.139,.018)
 for(let z of [f-.028,L+.031]){
  const y=z>0?(!i?.92:bmw?.867:Y+.085):bmw?.785:.673
  if(audi){for(let j of [-3,-1,1,3])rim(g,metal,j*.039,y,z,.046,.006)}
  else if(leon){box(g,silver,0,y,z,.109,.096,.018);box(g,dark,0,y,z+Math.sign(z)*.013,.105,.014,.006).rotation.z=-.42}
  else{
   let r=bmw?.042:b&&z<0?.075:.056
   cyl(g,dark,0,y,z,r,.013).rotation.x=pi/2
   let lip=z+Math.sign(z)*.01,ring=rim(g,metal,0,y,lip,r,.006)
   if(i<2||tour||suv){ring.scale.x=1.43;rim(g,metal,0,y,lip,.042,.005).scale.x=.51;rim(g,metal,0,y+.017,lip,.049,.004).scale.y=.38}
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
