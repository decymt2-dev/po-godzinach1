const T=THREE,pi=Math.PI,scene=new T.Scene(),v=(...a)=>new T.Vector3(...a),mats=new Map()
function mat(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshPhongMaterial({color:c,shininess:55,side:T.DoubleSide}));return mats.get(c)}
function put(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
function group(g,...a){return put(g,new T.Group(),...a)}
const cube=new T.BoxGeometry()
function box(g,c,x,y,z,w,h,d){let o=put(g,new T.Mesh(cube,mat(c)),x,y,z);o.scale.set(w,h,d);return o}
function cyl(g,c,x,y,z,r,h,n=20){return put(g,new T.Mesh(new T.CylinderGeometry(r,r,h,n),mat(c)),x,y,z)}
function rod(g,c,a,b,r){let d=v(...b).sub(v(...a)),o=cyl(g,c,...v(...a).lerp(v(...b),.5).toArray(),r,d.length(),8);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o}
function face(g,c,...p){let a=[];for(let i=2;i<p.length;i++)a.push(...p[0],...p[i-1],...p[i]);let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.computeVertexNormals();return put(g,new T.Mesh(geo,mat(c)))}
function loft(g,c,rows){let last;for(let [z,w,b,t] of rows){let h=t-b,ring=[[-w*.94,b],[-w,b+h*.3],[-w,t-h*.16],[-w*.88,t],[0,t+.025],[w*.88,t],[w,t-h*.16],[w,b+h*.3],[w*.94,b]].map(([x,y])=>[x,y,z]);if(last)for(let i=0;i<ring.length;i++){let j=(i+1)%ring.length;face(g,c,last[i],last[j],ring[j],ring[i])}else face(g,c,...ring);last=ring}face(g,c,...last)}
const black=0x10151c,silver=0xb9c6d1,glass=0x1b3548,white=0xf5f2df,red=0xe02431
const names=['Camry XV70 Executive','Auris Touring Sports 2015','Passat B6 Sedan']
function car(i){
let g=group(scene),a=i===1,b=i===2,L=[2.44,2.29,2.38][i],w=[.92,.88,.91][i],h=[1.43,1.49,1.46][i],c=[0x78442c,0x095cb1,0x14171c][i],rear=a?2.19:1.75,roof=a?1.84:b?.99:.81
g.userData.wheels=[]
loft(g,c,[[-L,.84*w,.21,.78],[-L+.19,.95*w,.16,.855],[-L+.75,w,.16,.94],[-.98,w,.16,.97],[.64,w,.16,1.02],[L-.54,w,.16,1.06],[L-.1,.98*w,.18,1.04],[L,.91*w,.25,.96]])
loft(g,glass,[[-1.21,.82,.92,1],[-.35,.715,.94,h-.05],[-.1,.717,.94,h],[roof-.2,.72,.95,h],[roof,.72,.97,h-.045],[rear,.82,.99,1.06]])
loft(g,c,[[-.38,.713,h-.064,h-.043],[-.12,.728,h-.022,h+.01],[roof-.25,.733,h-.023,h+.015],[roof,.727,h-.065,h-.032]])
for(let s of [-1,1]){
let P=(x,y,z)=>[x*s,y,z]
rod(g,c,P(.846,.945,-1.23),P(.716,h-.04,-.35),.043)
rod(g,c,P(.72,h-.04,roof),P(.84,1,rear),a?.068:.092)
face(g,c,P(.72,h-.05,roof-.23),P(.72,h-.04,roof),P(.843,1,rear+.01),P(.858,1, rear-.39))
for(let z of a?[.25,1.16]:[.27])rod(g,black,P(.85,.96,z),P(.72,h,z),.053)
rod(g,silver,P(.856,.967,-1.13),P(.86,1.04,rear-.16),.014)
rod(g,silver,P(w,.285,-1),P(w,.285,1),.018)
if(a)rod(g,silver,P(.59,h+.055,-.17),P(.59,h+.055,1.7),.027)
for(let z of [-1.04,.24,1.04])box(g,black,s*(w+.003),.64,z,.007,.55,.009)
for(let z of [.08,.9])box(g,silver,s*w,.86,z,.037,.036,.17)
box(g,c,s*.972,1.06,-.83,.24,.112,.14)
box(g,glass,s*.983,1.06,-.751,.19,.085,.02)
for(let z of [-L+.97,-L+.97+[2.82,2.6,2.71][i]]){
let wheel=group(g,s*(w-.045),.347,z);g.userData.wheels.push(wheel)
cyl(wheel,black,0,0,0,.35,.204,32).rotation.z=pi/2
cyl(wheel,0x46525c,s*.107,0,0,.256,.018,32).rotation.z=pi/2
for(let n=0;n<(a?5:10);n++){let t=n*2*pi/(a?5:10);box(wheel,silver,s*.121,.136*Math.cos(t),.136*Math.sin(t),.02,.216,a?.06:.036).rotation.x=t}
cyl(wheel,black,s*.14,0,0,.061,.018).rotation.z=pi/2
}
let f=-L-.009
if(b){for(let x of [.49,.69])cyl(g,white,s*x,.695,f,.093,.027).rotation.x=pi/2}
else face(g,white,P(.16,a?.62:.665,f),P(.77,.78,f),P(.76,.625,f),P(.35,.587,f))
box(g,black,s*.648,.356,f,.185,.117,.03);box(g,white,s*.65,.36,f-.02,.11,.027,.02)
box(g,red,s*.554,.828,L,.52,.139,.032)
box(g,red,s*.874,.84,L-.297,.048,.15,.4)
if(b)for(let x of [.45,.65])cyl(g,0xff7662,s*x,.83,L+.02,.057,.024).rotation.x=pi/2
else box(g,white,s*.53,.81,L+.02,.32,.021,.014)
if(a)box(g,red,s*.775,1.016,L-.102,.092,.33,.083)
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
box(g,black,0,.021,0,1.91,.013,L*2)
trim(g,i,L,w,h,c)
return g}
function person(id){
let g=group(scene),c=[0xff6135,0x13baaf,0xe89c1d,0x805bf0][id%4],skin=0xd79971
box(g,c,0,1.09,0,.45,.61,.295)
box(g,skin,0,1.565,0,.298,.332,.29)
box(g,black,0,1.727,0,.343,.142,.34);box(g,c,0,1.686,-.19,.33,.042,.167)
box(g,black,0,1.585,-.15,.309,.078,.042)
g.limbs=[]
for(let s of [-1,1]){
let l=group(g,s*.122,.82,0),r=group(g,s*.297,1.32,0);g.limbs.push(l,r)
box(l,0x222c42,0,-.37,0,.195,.73,.208);box(l,white,0,-.735,-.05,.207,.136,.328)
box(r,c,0,-.233,0,.151,.49,.204);box(r,skin,0,-.538,0,.145,.159,.155)
}
g.finger=box(g.limbs[3],skin,0,-.702,0,.052,.219,.057)
cyl(g,0x31343b,0,.008,0,.39,.01)
return g}
function trim(g,i,L,w,h,c){
const metal=0xdce6ea,dark=0x141b24,led=new T.MeshBasicMaterial({color:0xe9fbff}),tail=new T.MeshBasicMaterial({color:0xff3944})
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
if(i===1){box(g,c,0,h-.039,1.85,1.48,.06,.22);rod(g,dark,[-.27,1.134,2.155],[.34,1.175,2.137],.016)}
if(i===0)box(g,glass,0,h+.029,.06,1.17,.012,.51)
for(let z of [L+.05,-L-.078]){
 let y=z>0?.81:.687
 cyl(g,dark,0,y,z,.074,.014).rotation.x=pi/2
 let front=z+Math.sign(z)*.011
 let r=ring(g,0,y,front,.072,.008,metal)
 if(i===2){
  for(let s of [-1,1]){rod(g,metal,[0,y,front],[.032*s,y+.06,front],.007);rod(g,metal,[0,y,front],[.026*s,y-.055,front],.007);rod(g,metal,[.026*s,y-.055,front],[.064*s,y+.022,front],.007)}
 }else{r.scale.x=1.38;ring(g,0,y,front,.055,.006,metal).scale.x=.46;ring(g,0,y+.024,front,.06,.006,metal).scale.y=.38}
}
}
