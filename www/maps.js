const choice=$('#choice'),board=$('#board'),studio=$('#studio'),pen=board.getContext('2d')
let selected=new URLSearchParams(location.search).get('map')||'parking',draft=[],historyMap=[],tool=0,working=false
const palette=['Pachołek','Bariera ↔','Bariera ↕','Opony','Linia','Okręgi','Gumka']
async function fetchJSON(url,options){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error(r.status===429?'Spróbuj za kilka sekund.':r.status===400?'Sprawdź nazwę i obiekty.':'Serwer map jest niedostępny.')
 return r.json()
}
function mapLink(id){let url=new URL(location.href);url.searchParams.set('map',id);return url.href}
function remember(id){selected=id;history.replaceState(null,'',mapLink(id))}
async function refresh(){
 if(working)return
 working=true;choice.disabled=$('#join').disabled=$('#edit').disabled=true
 try{
  let list=await fetchJSON('maps')
  if(selected.length===24&&!list.some(t=>t.ID===selected)){
   $('#err').textContent='Wczytuję zapisane mapy…'
   for(let i=0;i<4&&!list.some(t=>t.ID===selected);i++){await new Promise(ok=>setTimeout(ok,1400));list=await fetchJSON('maps')}
  }
  choice.replaceChildren()
  for(let m of list){
   let tag=m.ID.length===24?' · '+m.ID.slice(0,5):''
   choice.add(new Option(m.Title+tag+'　'+m.Online+'/10',m.ID))
  }
  choice.value=selected
  if(!choice.value){choice.selectedIndex=0;$('#err').textContent='Nie znaleziono mapy. Odśwież listę po uruchomieniu serwera.'}
  else $('#err').textContent='Wybierz tę samą mapę co znajomi lub wyślij im link.'
 }catch(e){$('#err').textContent=e.message}
 finally{working=false;choice.disabled=$('#join').disabled=$('#edit').disabled=false}
}
choice.onchange=()=>remember(choice.value)
$('#share').onclick=async()=>{let u=mapLink(choice.value);try{await navigator.clipboard.writeText(u);$('#err').textContent='Link do mapy skopiowany.'}catch{prompt('Skopiuj link do mapy',u)}}
$('#refresh').onclick=refresh
$('#back').onclick=()=>{releaseAll();location.assign(mapLink(selected))}
$('#edit').onclick=async()=>{
 if(working)return
 let id=choice.value
 try{
  let src=await fetchJSON('maps?id='+encodeURIComponent(id))
  draft=src.items;historyMap=[];$('#trackName').value=id==='open'?'':(src.title.slice(0,23)+' • kopia')
  $('#note').textContent='Mapa będzie publiczna. Oryginał zostanie bez zmian.'
  studio.hidden=false;studio.scrollTop=0;drawMap()
 }catch(e){$('#err').textContent=e.message}
}
$('#closeMap').onclick=()=>{studio.hidden=true}
function drawMap(){
 pen.save();pen.scale(10,10);pen.translate(50,40);pen.fillStyle='#283547';pen.fillRect(-50,-40,100,80)
 pen.fillStyle='#354559'
 for(let i=-50;i<50;i+=5)pen.fillRect(i,-40,.12,80)
 for(let i=-40;i<40;i+=5)pen.fillRect(-50,i,100,.12)
 pen.fillStyle='#445c40';pen.fillRect(-10,18,20,16);pen.fillStyle='#c6ff46';pen.font='bold 2px Arial';pen.textAlign='center';pen.fillText('START ↑',0,31)
 for(let j=0;j<3;j++){pen.fillStyle=['#b96b45','#379eff','#141822'][j];pen.fillRect(j*4-5,21,2.4,5)}
 for(let b of draft)paintItem(pen,b,true)
 pen.restore();$('#meter').textContent=draft.length+' / 160';$('#undo').disabled=!historyMap.length
}
palette.forEach((name,i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>{tool=i;for(let el of $('#tools').children)el.classList.toggle('chosen',el===b)};$('#tools').appendChild(b);if(!i)b.click()})
function checkpoint(){historyMap.push(draft.slice());if(historyMap.length>60)historyMap.shift()}
$('#undo').onclick=()=>{if(historyMap.length)draft=historyMap.pop();drawMap()}
$('#empty').onclick=()=>{checkpoint();draft=[];drawMap()}
board.onpointerdown=e=>{
 e.preventDefault()
 let r=board.getBoundingClientRect(),x=Math.round((e.clientX-r.left)*100/r.width-50),z=Math.round((e.clientY-r.top)*80/r.height-40)
 if(tool===6){
  let best=3,index=-1
  draft.forEach(([,a,b],i)=>{let d=Math.hypot(a-x,b-z);if(d<=best){best=d;index=i}})
  if(index>=0){checkpoint();draft.splice(index,1)}
 }else{
  if(Math.abs(x)>47||Math.abs(z)>37||(Math.abs(x)<10&&z>=18&&z<=33)){$('#guide').textContent='Zostaw wolny start i margines przy krawędzi.';return}
  if(draft.length>=160){$('#guide').textContent='Limit 160 obiektów. Użyj gumki.';return}
  if(draft.some(([k,a,b])=>k===tool&&a===x&&b===z))return
  checkpoint();draft.push([tool,x,z])
 }
 $('#guide').textContent='Gumką usuń obiekt, dotykając jego środka.';drawMap()
}
$('#saveTrack').onclick=async()=>{
 let title=$('#trackName').value.trim(),note=$('#note')
 if(title.length<2){note.textContent='Wpisz nazwę mapy (2–32 znaki).';return}
 $('#saveTrack').disabled=true;note.textContent='Zapisuję na serwerze…'
 try{
  let m=await fetchJSON('maps',{method:'POST',headers:{'X-Game':'1','Content-Type':'application/json'},body:JSON.stringify({title,items:draft})})
  remember(m.id);studio.hidden=true;await refresh()
  if(choice.value!==m.id){choice.add(new Option(m.title,m.id));choice.value=m.id}
  $('#err').textContent='Zapisano mapę. Kliknij GRAJ lub skopiuj link.'
 }catch(e){note.textContent=e.message+' Sprawdź listę przed ponownym zapisem.'}
 finally{$('#saveTrack').disabled=false}
}
$('form').onsubmit=async e=>{
 e.preventDefault();if(working)return
 $('#nick').blur();$('#join').disabled=true;$('#err').textContent='Wczytuję trasę…'
 try{
  let track=await fetchJSON('maps?id='+encodeURIComponent(choice.value))
  remember(track.id);installMap(track.items);poll()
 }catch(e){$('#err').textContent=e.message;$('#join').disabled=false}
}
refresh()
