const touch=document.querySelector('#touch'),touchKeys=new Map()
let locked=false,look=null
function showInputs(){
 for(const b of touch.querySelectorAll('button')){
  let down=[...touchKeys.values()].includes(b.dataset.key)||(b.dataset.key==='lock'&&locked)
  b.classList.toggle('down',down)
  if(b.dataset.key==='lock'){b.textContent=locked?'AUTO • ON':'AUTO • OFF';b.setAttribute('aria-pressed',String(locked))}
 }
}
function releaseAll(){
 keys.clear();touchKeys.clear();action='';locked=false;look=null;showInputs()
}
function switchControls(driving){
 releaseAll()
 document.body.classList.toggle('driving',driving)
 document.body.classList.add('playing')
}
function inputState(){
 const pressed=code=>keys.has(code)||[...touchKeys.values()].includes(code)
 const brake=pressed('KeyB'),hand=pressed('Space'),reverse=pressed('KeyS')
 if((reverse||brake)&&locked){locked=false;showInputs()}
 return ((locked||pressed('KeyW'))&&!reverse&&!brake?'w':'')+(pressed('KeyA')?'a':'')+(reverse&&!brake?'s':'')+(pressed('KeyD')?'d':'')+(hand?'h':'')+(pressed('ShiftLeft')?'r':'')+(brake?'b':'')
}
for(const button of touch.querySelectorAll('button')){
 const code=button.dataset.key
 button.onpointerdown=e=>{
  e.preventDefault()
  button.setPointerCapture(e.pointerId)
  if(code==='lock'){locked=!locked;inputState()}
  else if(code.length===1){action=code}
  else{
   if(['KeyS','KeyB'].includes(code))locked=false
   touchKeys.set(e.pointerId,code)
  }
  showInputs()
 }
 function end(e){touchKeys.delete(e.pointerId);showInputs()}
 button.onpointerup=button.onlostpointercapture=end
 button.onpointercancel=()=>releaseAll()
}
window.addEventListener('blur',releaseAll)
window.addEventListener('pagehide',releaseAll)
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()})
window.addEventListener('contextmenu',e=>{if(online)e.preventDefault()})
const view=renderer.domElement
view.onpointerdown=e=>{if(!online||look)return;view.setPointerCapture(e.pointerId);look={id:e.pointerId,x:e.clientX}}
view.onpointermove=e=>{if(look?.id!==e.pointerId)return;let d=(e.clientX-look.x)*.009;look.x=e.clientX;if(mode<0)yaw+=d;else orbit+=d}
view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>{if(look?.id===e.pointerId)look=null}
for(const [id,k] of [['lights','l'],['hazard','v']]){
 const b=document.getElementById(id)
 b.onclick=()=>{if(mode>=0)signals.push(k);b.blur()}
}
