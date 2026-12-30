let gates=[],nextTarget=null,targetMarker,trackLayer
function plotObject(g,k,x,z,edit,n){
 g.save();g.translate(x,z)
 if(k<=13){
  g.rotate(((k-6)%4)*Math.PI/2)
  g.fillStyle=k>=10?'#ffa72c':'#16b6bf';g.fillRect(-5.5,-6,11,12)
  g.fillStyle='#192737';g.textAlign='center';g.font='bold 8px Arial';g.fillText('↑',0,2.6)
 }else if(k<=15){
  if(k===15)g.rotate(Math.PI/2)
  g.fillStyle='#de6547';g.fillRect(-6,-1.3,12,2.6);g.fillStyle='#903720'
  for(let j=-5;j<=5;j++)g.fillRect(j,-1,.3,2)
 }else if(k===16){
  for(let [r,c] of [[14,'#a1aabc'],[13.6,'#364452'],[6.4,'#ffeac4'],[6,'#579462']]){
   g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=c;g.fill()
  }
 }else{
  if(k%2===0)g.rotate(Math.PI/2)
  g.fillStyle=k>=19?'#48e2fc':'#c6ff46';g.fillRect(-8,-.52,16,1.04)
  g.fillRect(-8,-1.4,1.4,2.8);g.fillRect(6.6,-1.4,1.4,2.8)
  if(k%2===0)g.rotate(-Math.PI/2)
  g.textAlign='center';g.font='bold 4px Arial';g.fillText(n||'META',0,-2)
 }
 g.restore()
}
function buildObject(g,k,x,z){
 if(k<=13){
  let angle=-(k-6)%4*pi/2,h=k>=10?3.6:1.68,color=k>=10?0xffab29:0x26c4c7
  let a=group(g,x,0,z);a.rotation.y=angle
  let pitch=Math.atan(h/12)
  box(a,0x344459,0,h/2-.08,0,11,.18,Math.hypot(12,h)).rotation.x=pitch
  for(let s of [-1,1]){
   face(a,0x203446,[s*5.5,0,6],[s*5.5,h,-6],[s*5.5,0,-6])
   box(a,color,5.25*s,h/2+.055,0,.4,.1,Math.hypot(12,h)).rotation.x=pitch
   for(let j of [-3,0,3])rod(a,color,[0,(6-j+1)*h/12+.05,j-1],[s*3,(6-j-1)*h/12+.05,j+1],.145)
  }
  box(a,0x203446,0,h/2,-6,11,h,.08)
  for(let m of [...a.children]){m.position.applyAxisAngle(v(0,1,0),angle).add(a.position);m.rotateOnWorldAxis(v(0,1,0),angle);g.add(m)}g.remove(a)
 }else if(k<=15){
  let c=[0xc0492f,0x167380,0x2d6197,0xdb852d][Math.abs(x+z)%4]
  function part(col,u,y,w,l,h,d){if(k===14)box(g,col,x+u,y,z+w,l,h,d);else box(g,col,x+w,y,z+u,d,h,l)}
  part(c,0,1.4,0,12,2.8,2.55)
  for(let s of [-1,1]){
   for(let j=-5.6;j<6;j+=.55)part(c,j,1.4,s*1.285,.12,2.49,.085)
   for(let j of [-.85,.85])part(silver,6*s,1.4,j,.07,2.6,.06)
   for(let y of [.12,2.67])part(black,0,y,s*1.29,12,.14,.08)
  }
 }else if(k===16){
  cyl(g,0xb7bdbe,x,.19,z,6,.38,36);cyl(g,0x528359,x,.4,z,5.62,.12,36)
  for(let r of [6.3,14])put(g,new T.Mesh(new T.RingGeometry(r,r+.17,56),mat(white)),x,.031,z).rotation.x=-pi/2
  for(let i=0;i<20;i++){let t=i*pi/10;box(g,white,x+10*Math.sin(t),.037,z+10*Math.cos(t),1.6,.012,.16).rotation.y=t}
  cyl(g,black,x,1.45,z,.13,2.6,8);cyl(g,0x1971e4,x,2.7,z,.82,.16).rotation.x=pi/2
  for(let s of [-1,1])for(let j=0;j<3;j++){let t=2*pi*j/3;box(g,white,x+.48*Math.sin(t),2.7+.48*Math.cos(t),z+s*.1,.33,.13,.04).rotation.z=-t}
 }else{
  let vertical=k%2===0,light=k<19?0xbfff3b:0x39e8ff
  for(let s of [-1,1]){
   let X=x+(vertical?0:s*8),Z=z+(vertical?s*8:0)
   box(g,black,X,2,Z,.33,4,.33);box(g,light,X,3.8,Z,.5,1.3,.5)
  }
  for(let i=0;i<16;i++)box(g,k<19?(i%2?white:black):light,x+(vertical?0:i-7.5),.041,z+(vertical?i-7.5:0),vertical?.55:1,.03,vertical?1:.55)
 }
}
function raceDisplay(c){
 const panel=$('#race'),goal=c&&gates[me.Next]
 if(city&&c){
  panel.hidden=false
  const msg=me.Next?'⏱ '+raceTime(me.Lap):me.Laps?'META '+raceTime(me.Previous):'START · Szpitalna'
  panel.textContent=msg+' · ⛽ '+Math.ceil(c.Fuel)+'%'
  return
 }
 if(targetMarker)targetMarker.visible=!!goal
 if(!goal){panel.hidden=true;return}
 panel.hidden=false
 let [k,x,z]=goal,dx=x-c.X,dz=z-c.Z,a=Math.atan2(dx,-dz)-c.A
 targetMarker.position.set(x,5.4+.3*Math.sin(performance.now()*.004),z)
 let dir=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/pi)%8+8)%8]
 let msg='<b>'+dir+' '+(me.Next?'BRAMKA '+me.Next+'/'+(gates.length-1):me.Lap?'META':'START')+' · '+Math.round(Math.hypot(dx,dz))+' m</b><br>'+me.Lap.toFixed(1)+' s'+(me.Best?' · Rekord '+me.Best.toFixed(2)+' s':'')
 if(me.Laps)msg+='<br>Okr. '+me.Laps+' · '+me.Previous.toFixed(2)+' s'
 if(msg!==nextTarget){panel.innerHTML=msg;nextTarget=msg}
}
