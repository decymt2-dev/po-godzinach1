const T=THREE,pi=Math.PI,scene=new T.Scene(),v=(...a)=>new T.Vector3(...a),mats=new Map()
function mat(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshPhongMaterial({color:c,shininess:55,side:T.DoubleSide}));return mats.get(c)}
function put(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
function group(g,...a){return put(g,new T.Group(),...a)}
const cube=new T.BoxGeometry()
function box(g,c,x,y,z,w,h,d){let o=put(g,new T.Mesh(cube,mat(c)),x,y,z);o.scale.set(w,h,d);return o}
function cyl(g,c,x,y,z,r,h,n=20){return put(g,new T.Mesh(new T.CylinderGeometry(r,r,h,n),mat(c)),x,y,z)}
function rod(g,c,a,b,r){let d=v(...b).sub(v(...a)),o=cyl(g,c,...v(...a).lerp(v(...b),.5).toArray(),r,d.length(),8);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o}
function face(g,c,...p){let a=[];for(let i=2;i<p.length;i++)a.push(...p[0],...p[i-1],...p[i]);let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.computeVertexNormals();return put(g,new T.Mesh(geo,mat(c)))}
function loft(g,c,rows){let last;for(let [z,w,b,t] of rows){let h=t-b,ring=[[-w*.94,b],[-w*.99,b+h*.2],[-w,b+h*.57],[-w*.99,t-h*.13],[-w*.95,t-h*.04],[-w*.86,t],[-w*.58,t+.016],[0,t+.024],[w*.58,t+.016],[w*.86,t],[w*.95,t-h*.04],[w*.99,t-h*.13],[w,b+h*.57],[w*.99,b+h*.2],[w*.94,b]].map(([x,y])=>[x,y,z]);if(last)for(let i=0;i<ring.length;i++){let j=(i+1)%ring.length;face(g,c,last[i],last[j],ring[j],ring[i])}else face(g,c,...ring);last=ring}face(g,c,...last)}
const black=0x10151c,silver=0xb9c6d1,glass=0x1b3548,white=0xf5f2df,red=0xe02431
const names=['Camry XV70 Executive','Auris Touring Sports 2015','Passat B6 Sedan','Nissan 350Z']
function car(i){
let g=group(scene),a=i===1,b=i===2,sport=i===3,L=[2.44,2.29,2.38,2.155][i],w=[.92,.88,.91,.915][i],h=[1.43,1.49,1.46,1.303][i],c=[0x78442c,0x095cb1,0x14171c,0xe76519][i],rear=sport?1.95:a?2.237:1.75,roof=sport?.51:a?1.793:b?.99:.81
g.userData.wheels=[]
loft(g,c,[[-L,.84*w,.21,.78],[-L+.07,.91*w,.18,.82],[-L+.19,.95*w,.16,.855],[-L+.45,.99*w,.16,.904],[-L+.75,w,.16,.94],[-.98,w,.16,.97],[.64,w,.16,1.02],[L-.54,w,.16,1.06],[L-.17,.996*w,.17,1.05],[L-.07,.961*w,.19,1.02],[L,.91*w,.25,.96]])
// A single cabin shell shares roof and window seams.
let sections=[[-1.21,.823,1],[-.65,.754,h-.159],[-.35,.715,h-.059],[-.13,.708,h-.016],[roof-.26,.708,h-.017],[roof,.72,h-.065],[rear,.82,1.054]]
let row=([z,u,y])=>[-1,-.8,-.4,0,.4,.8,1].map(f=>[u*f,y+.032*(1-f*f),z])
for(let n=1;n<sections.length;n++){
 let l=row(sections[n-1]),r=row(sections[n])
 for(let q=0;q<6;q++)face(g,n>=3&&n<=5?c:glass,l[q],l[q+1],r[q+1],r[q])
 for(let side of [-1,1]){
  let f=side>0?6:0,p=l[f],t=r[f],lower=x=>[side*.829,.959+(x[2]+1.21)*.031,x[2]]
  face(g,glass,lower(p),p,t,lower(t));rod(g,c,p,t,.023)
 }
}
if(a){
 let frame=box(g,black,0,h+.022,.48,1.075,.018,1.04);frame.name='Rama szyberdachu'
 box(g,glass,0,h+.033,.48,1.025,.008,.985).name='Szyberdach Auris'
}
for(let s of [-1,1]){
let P=(x,y,z)=>[x*s,y,z]
rod(g,c,P(.846,.945,-1.23),P(.716,h-.04,-.35),.043)
rod(g,c,P(.72,h-.04,roof),P(.84,1,rear),a?.068:.092)
face(g,c,P(.72,h-.05,roof-.23),P(.72,h-.04,roof),P(.843,1,rear+.01),P(.858,1, rear-.39))
for(let z of sport?[.53]:a?[.25,1.16]:[.27])rod(g,black,P(.85,.96,z),P(.72,h,z),.053)
rod(g,silver,P(.856,.967,-1.13),P(.86,1.04,rear-.16),.014)
rod(g,silver,P(w,.285,-1),P(w,.285,1),.018)
if(a){rod(g,silver,P(.59,h+.055,-.17),P(.59,h+.055,1.7),.022);for(let z of [-.12,.8,1.53])rod(g,black,P(.59,h-.022,z),P(.59,h+.05,z),.024)}
for(let z of sport?[-1.04,.55]:[-1.04,.24,1.04])box(g,black,s*(w+.003),.64,z,.007,.55,.009)
for(let z of sport?[.44]:[.08,.9])box(g,silver,s*w,.86,z,.037,.036,.17)
oval(g,c,s*.964,1.06,-.83,.135,.062,.083)
box(g,glass,s*.983,1.06,-.751,.19,.085,.02)
for(let z of [-L+(sport?.812:.97),-L+(sport?.812:.97)+[2.82,2.6,2.71,2.65][i]]){
let wheel=group(g,s*(w-.067),.347,z);wheel.rotation.order="YXZ";g.userData.wheels.push(wheel)
cyl(wheel,black,0,0,0,.35,.204,32).rotation.z=pi/2
cyl(wheel,0x46525c,s*.107,0,0,.256,.018,32).rotation.z=pi/2
for(let n=0;n<(a?5:10);n++){let t=n*2*pi/(a?5:10);box(wheel,silver,s*.121,.136*Math.cos(t),.136*Math.sin(t),.02,.216,a?.06:.036).rotation.x=t}
cyl(wheel,black,s*.14,0,0,.061,.018).rotation.z=pi/2
}
let f=-L-.009
if(sport){
 face(g,white,P(.39,.55,f),P(.76,.625,f),P(.78,.785,f),P(.59,.747,f))
 face(g,white,P(.78,.785,f),P(.86,.814,-L+.21),P(.847,.92,-L+.49),P(.65,.756,f))
 box(g,c,s*.48,1.065,L-.14,.065,.09,.07)
}else if(b){for(let x of [.49,.69])cyl(g,white,s*x,.695,f,.093,.027).rotation.x=pi/2}
else face(g,white,P(.16,a?.62:.665,f),P(.77,.78,f),P(.76,.625,f),P(.35,.587,f))
box(g,black,s*.648,.356,f,.185,.117,.03);box(g,white,s*.65,.36,f-.02,.11,.027,.02)
box(g,red,s*.554,.828,L,.52,.139,.032)
box(g,red,s*.874,.84,L-.297,.048,.15,.4)
if(b)for(let x of [.45,.65])cyl(g,0xff7662,s*x,.83,L+.02,.057,.024).rotation.x=pi/2
else box(g,white,s*.53,.81,L+.02,.32,.021,.014)
if(a){
 // Wrap the rear lamp around the estate's shoulder and taper it toward the hatch.
 face(g,0xb40e1e,P(.87,.864,L-.305),P(.839,.992,L-.159),P(.77,.924,L+.042),P(.75,.767,L+.045))
 face(g,0xec2635,P(.796,.941,L+.048),P(.78,.795,L+.05),P(.351,.785,L+.05),P(.267,.866,L+.05))
 face(g,0xf6d8cf,P(.709,.868,L+.052),P(.68,.819,L+.052),P(.368,.819,L+.052),P(.343,.854,L+.052))
 rod(g,black,P(.723,1.047,L-.046),P(.713,.949,L+.016),.012)
 rod(g,black,P(.712,.773,L+.034),P(.662,.416,L+.009),.009)
 rod(g,black,P(.662,.416,L+.009),P(0,.389,L+.008),.009)
 rod(g,silver,P(.275,.648,L+.021),P(.005,.658,L+.022),.013)
 box(g,0xc11420,s*.693,.306,L+.021,.244,.034,.028)
}
cyl(g,black,s*.58,.226,L,.061,.085).rotation.x=pi/2
}
let f=-L-.023
for(let n=0;n<10;n++){let width=b?.76:a?1.22-n*.041:1.41-n*.066;box(g,n%2?0x343b42:black,0,.238+n*.036,f,width,.037,.032)}
box(g,b?silver:black,0,.674,f,.7,.134,.03)
for(let z of [f-.032,L+.029]){
box(g,white,0,.49,z,.495,.118,.016);box(g,0x1254af,-.222,.49,z,.044,.116,.018)
for(let n=0;n<6;n++)box(g,black,-.155+n*.062,.49,z,.031,.064,.021)
cyl(g,silver,0,z>0?.81:.687,z,.076,.032).rotation.x=pi/2
}
box(g,0x151b21,0,.198,L-.017,1.42,.09,.11)
box(g,c,0,1.009,L-.065,1.53,.042,.113)
for(let x of [-.4,-.2,0,.2,.4])box(g,black,x,.17,L-.02,.029,.093,.13)
for(let side of [-1,1]){
 for(let j=0;j<4;j++)box(g,0x961624,side*(.4+j*.087),.852,L+.021,.056,.031,.009)
 rod(g,silver,[side*.837,.998,-1.06],[side*.843,1.053,rear-.16],.009)
 box(g,black,side*.903,.238,.03,.063,.071,1.88)
 box(g,silver,side*.581,.226,L-.012,.16,.14,.08)
}
if(!a)for(let n=0;n<6;n++){
 let f=(n+1)/8
 rod(g,0x334452,[-.555,h-.065+(1.054-h+.065)*f+.022,roof+(rear-roof)*f],[.555,h-.065+(1.054-h+.065)*f+.022,roof+(rear-roof)*f],.003)
}
if(sport)box(g,c,0,1.12,L-.14,1.61,.045,.18)
for(let s of [-1,1]){
 let P=(x,y,z)=>[x*s,y,z]
 // Sculpted tail lenses, shoulder crease, sill and rear reflectors
 let edge=sport?.58:b?.32:a?.44:.235
 face(g,0x851121,P(edge,.874,L+.037),P(.799,.946,L+.025),P(.821,.82,L+.025),P(.684,.747,L+.028),P(edge+.047,.792,L+.037))
 rod(g,red,P(edge,.874,L+.041),P(.787,.93,L+.04),.019)
 rod(g,red,P(.787,.93,L+.04),P(.887,.883,L-.37),.02)
 rod(g,0x6a1723,P(.771,.76,L+.033),P(edge+.057,.792,L+.041),.011)
 if(sport)face(g,red,P(.82,.825,L+.025),P(.853,1.043,L-.37),P(.884,.807,L-.15))
 rod(g,c,P(w,.711,-1.23),P(w,.786,1.23),.018)
 rod(g,black,P(.805,1.005,-1.19),P(.021,1.036,-1.131),.012)
 for(let wheel of g.userData.wheels.filter(o=>Math.sign(o.position.x)===s)){
  cyl(wheel,0x252931,s*.12,0,0,.228,.003,24).rotation.z=pi/2
  for(let n=0;n<10;n++){let t=n*pi/5;rod(wheel,silver,P(.145,.055*Math.cos(t),.055*Math.sin(t)),P(.135,.236*Math.cos(t+.1),.236*Math.sin(t+.1)),sport?.017:.01)}
 }
}
trim(g,i,L,w,h,c)
return g}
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
function trim(g,i,L,w,h,c){
const metal=0xdce6ea,dark=0x141b24,led=mat(0xb2c9d4),tail=mat(0xc61d22)
function ring(parent,x,y,z,r,thick,color,side=false){
 let m=put(parent,new T.Mesh(new T.TorusGeometry(r,thick,6,36),mat(color)),x,y,z)
 if(side)m.rotation.y=pi/2
 return m
}
for(let s of [-1,1]){
 let pt=(x,y,z)=>[x*s,y,z]
 rod(g,c,pt(.39,.817,-L+.04),pt(.62,.996,-1.07),.016)
 rod(g,c,pt(w+.004,.776,-L+.69),pt(w,.842,L-.6),.013)
 rod(g,metal,pt(.86,.99,-1.02),pt(.724,h-.041,-.34),.012)
 rod(g,metal,pt(.724,h-.041,-.34),pt(.726,h-.005,i===1?1.54:.57),.011)
 box(g,led,s*1.005,1.062,-.906,.153,.015,.008)
 box(g,red,s*.68,.326,L-.025,.22,.036,.058)
 box(g,dark,s*.57,.227,L-.005,.51,.077,.023)
 if(i===2){
  for(let x of [.49,.69]){ring(g,x*s,.695,-L-.035,.087,.009,led);ring(g,x*s,.83,L+.046,.062,.012,tail)}
  rod(g,metal,pt(.375,.71,-L-.05),pt(.37,.218,-L-.05),.016)
  box(g,metal,s*.186,.214,-L-.05,.37,.017,.02)
 }else{
  rod(g,led,pt(.28,.65,-L-.027),pt(.72,.728,-L-.027),.015)
  rod(g,tail,pt(.286,.873,L+.025),pt(.784,.87,L+.025),.017)
  rod(g,tail,pt(.784,.87,L+.025),pt(.766,.78,L+.025),.014)
  rod(g,metal,pt(.305,.558,-L-.051),pt(i?.57:.694,.234,-L-.051),.014)
 }
 if(i===1)rod(g,tail,pt(.776,1.128,L-.05),pt(.776,.825,L+.012),.019)
 for(let wheel of g.userData.wheels.filter(o=>Math.sign(o.position.x)===s)){
  let z=wheel.position.z
  let arch=put(g,new T.Mesh(new T.TorusGeometry(.376,.021,7,30,pi+0.38),mat(c)),s*(w+.014),.341,z)
  arch.rotation.order='YXZ';arch.rotation.y=pi/2;arch.rotateZ(-.19)
  ring(wheel,s*.125,0,0,.248,.01,metal,true)
  ring(wheel,s*.109,0,0,.313,.006,0x26303b,true)
  for(let n=0;n<5;n++){
   let t=n*2*pi/5;cyl(wheel,metal,s*.155,.04*Math.cos(t),.04*Math.sin(t),.009,.013,7).rotation.z=pi/2
   if(i!==2)rod(wheel,metal,pt(.133,.08*Math.cos(t),.08*Math.sin(t)),pt(.133,.239*Math.cos(t+.23),.239*Math.sin(t+.23)),.012)
  }
 }
}
box(g,metal,0,.732,L+.017,i===2?1.61:1.04,.02,.018)
box(g,tail,0,i===1?h-.061:1.083,i===1?1.883:1.696,.47,.026,.057)
if(i===1){
 box(g,c,0,h-.038,1.85,1.48,.061,.261)
 box(g,dark,0,h-.083,1.901,1.41,.03,.155)
 box(g,red,0,h-.06,1.989,.44,.026,.014)
 rod(g,dark,[-.29,1.139,2.218],[.32,1.165,2.186],.014)
 rod(g,dark,[0,1.099,2.238],[.28,1.16,2.19],.021)
 rod(g,dark,[0,h+.023,1.31],[0,h+.174,1.56],.011)
 box(g,dark,0,.481,L+.022,.596,.178,.018)
}

for(let z of [L+.05,-L-.078]){
 let y=z>0?.81:.687
 cyl(g,dark,0,y,z,.074,.014).rotation.x=pi/2
 let front=z+Math.sign(z)*.011
 let r=ring(g,0,y,front,.072,.008,metal)
 if(i===2){
  for(let s of [-1,1]){rod(g,metal,[0,y,front],[.032*s,y+.06,front],.007);rod(g,metal,[0,y,front],[.026*s,y-.055,front],.007);rod(g,metal,[.026*s,y-.055,front],[.064*s,y+.022,front],.007)}
 }else if(i===3){box(g,metal,0,y,front,.17,.036,.012)}else{r.scale.x=1.38;ring(g,0,y,front,.055,.006,metal).scale.x=.46;ring(g,0,y+.024,front,.06,.006,metal).scale.y=.38}
}
}
