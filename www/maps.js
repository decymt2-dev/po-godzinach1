const choice=$('#choice'),board=$('#board'),studio=$('#studio'),pen=board.getContext('2d')
let selected=new URLSearchParams(location.search).get('map')||'marki',draft=[],historyMap=[],tool=0,working=false
const palette=['Pachołek','Bariera ↔','Bariera ↕','Opony','Linia','Okręgi','Rampa','Skocznia','Kontener','Rondo','Start / meta','Bramka','Gumka']
let orientation=0
function kind(){return [0,1,2,3,4,5,6+orientation,10+orientation,14+orientation%2,16,17+orientation%2,19+orientation%2,-1][tool]}
function rotLabel(){let b=$('#rotate');b.disabled=![6,7,8,10,11].includes(tool);b.textContent=b.disabled?'Wybierz obiekt do obrotu':'Obróć ↻　'+(tool<=7?'↑→↓←'[orientation]:'↔↕'[orientation%2]);$('#guide').textContent=tool===10||tool===11?'Dodaj jedną metę i przynajmniej jedną bramkę. Kolejność ustawienia bramek wyznacza trasę.':tool===12?'Dotknij środka obiektu, żeby go usunąć.':'Dotknij planu, aby dodać obiekt. Zielone pole zostaw dla aut.'}
$('#rotate').onclick=()=>{orientation=(orientation+1)%4;rotLabel()}
async function fetchJSON(url,options){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error(r.status===429?'Spróbuj za kilka sekund.':r.status===400?'Sprawdź nazwę i obiekty.':'Serwer map jest niedostępny.')
 return r.json()
}
const cycle=$('#timeOfDay')
cycle.value=new URLSearchParams(location.search).get('time')|| (selected==='dusk'?'night':'day')
if(!cycle.value)cycle.value='day'
const weather=$('#weather')
weather.value=new URLSearchParams(location.search).get('weather')==='rain'?'rain':'dry'
weather.onchange=()=>remember(choice.value)
cycle.onchange=()=>remember(choice.value)
function mapLink(id){let url=new URL(location.href);url.searchParams.set('map',id);url.searchParams.set('time',cycle.value);url.searchParams.set("weather",weather.value);return url.href}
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
  else mapStatus()
 }catch(e){$('#err').textContent=e.message}
 finally{working=false;choice.disabled=$('#join').disabled=false;$('#edit').disabled=choice.value==='marki'}
}
function mapStatus(){
 let here=choice.value==='marki'
 $('#sprintRow').hidden=!here;$('#cityCredit').hidden=!here;$('#edit').disabled=here
 $('#err').textContent=(here?'Start przy ALDI. Czas od Szpitalnej do parkingu przy Zabranieckiej 37. Turkusowa linia do pracy, różowa do Kauflandu. Dotknij mapy raz, by zobaczyć Marki, drugi raz, by zobaczyć całą trasę. ':'')+'Ranking jest publiczny. Użyj pseudonimu.'
}
choice.onchange=()=>{remember(choice.value);mapStatus()}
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
 pen.save();pen.scale(5,5);pen.translate(100,80);pen.fillStyle='#283547';pen.fillRect(-100,-80,200,160)
 pen.fillStyle='#354559'
 for(let i=-100;i<100;i+=10)pen.fillRect(i,-80,.25,160)
 for(let i=-80;i<80;i+=10)pen.fillRect(-100,i,200,.25)
 pen.fillStyle='#445c40';pen.fillRect(-10,18,20,16);pen.fillStyle='#c6ff46';pen.font='bold 2px Arial';pen.textAlign='center';pen.fillText('START ↑',0,31)
 for(let j=0;j<3;j++){pen.fillStyle=['#b96b45','#379eff','#141822'][j];pen.fillRect(j*4-5,21,2.4,5)}
 let n=0;for(let b of draft)paintItem(pen,b,true,b[0]>=19?++n:0)
 pen.restore();$('#meter').textContent=draft.length+' / 160';$('#undo').disabled=!historyMap.length
}
palette.forEach((name,i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>{tool=i;rotLabel();for(let el of $('#tools').children)el.classList.toggle('chosen',el===b)};$('#tools').appendChild(b);if(!i)b.click()})
function checkpoint(){historyMap.push(draft.slice());if(historyMap.length>60)historyMap.shift()}
$('#undo').onclick=()=>{if(historyMap.length)draft=historyMap.pop();drawMap()}
$('#empty').onclick=()=>{checkpoint();draft=[];drawMap()}
board.onpointerdown=e=>{
 e.preventDefault()
 let r=board.getBoundingClientRect(),x=Math.round((e.clientX-r.left)*200/r.width-100),z=Math.round((e.clientY-r.top)*160/r.height-80)
 let obj=kind();if(obj===-1){
  let best=5,index=-1
  draft.forEach(([,a,b],i)=>{let d=Math.hypot(a-x,b-z);if(d<=best){best=d;index=i}})
  if(index>=0){checkpoint();draft.splice(index,1)}
 }else{
  if(Math.abs(x)>97||Math.abs(z)>77||(Math.abs(x)<10&&z>=18&&z<=33)){$('#guide').textContent='Zostaw wolny start i margines przy krawędzi.';return}
  if(obj>=6){
    let margin=obj===16?14:obj>=17?8:6
    if(Math.abs(x)>100-margin||Math.abs(z)>80-margin||Math.abs(x)<8+margin&&z>19-margin&&z<32+margin){$('#guide').textContent='Przesuń obiekt dalej od startu lub krawędzi.';return}
    if((obj===17||obj===18)&&draft.some(([k])=>k===17||k===18)){$('#guide').textContent='Na mapie jest już meta. Usuń ją gumką.';return}
  }
  if(draft.length>=160){$('#guide').textContent='Limit 160 obiektów. Użyj gumki.';return}
  if(draft.some(([k,a,b])=>k===obj&&a===x&&b===z))return
  checkpoint();draft.push([obj,x,z])
 }
 rotLabel();drawMap()
}
$('#saveTrack').onclick=async()=>{
 let title=$('#trackName').value.trim(),note=$('#note')
 if(draft.some(([k])=>k===17||k===18)!==draft.some(([k])=>k>=19)){note.textContent='Do czasówki potrzebujesz mety i co najmniej jednej bramki.';return}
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
  wet=weather.value==='rain'
  let track=await fetchJSON('maps?id='+encodeURIComponent(choice.value))
  if(track.id==='marki'&&!city){
   const [base,more]=await Promise.all([fetchJSON('marki.json?v=11'),fetchJSON('streets.json?v=11')])
   base.roads.push(...more);startCity(base)
  }
  remember(track.id);installMap(track.items);setEvening(cycle.value==='night');poll()
 }catch(e){$('#err').textContent=e.message;$('#join').disabled=false}
}
refresh()
$('#returnRank').onclick=()=>$('#leaders').close()
$('#ranking').onclick=()=>leadersFor(false)
$('#sprint').onclick=()=>leadersFor(true)
async function leadersFor(isRace){
 const list=$('#scores'),key=isRace?'sprint37':choice.value
 $('#leaders small').textContent=isRace?'DO PRACY / TOP 20':'DRIFT / TOP 20'
 $('#leaders p').textContent=isRace?'Najlepszy czas każdego nicku. Start na Szpitalnej, meta na parkingu 37. Zapis co 5 sekund.':'Najlepsza sesja każdego nicku na tej mapie. Zapis co 5 sekund.'
 $('#boardTitle').textContent=choice.selectedOptions[0]?.textContent.split('　')[0]||'Ranking'
 list.textContent='Wczytuję…';$('#leaders').showModal()
 try{
  let res=await fetchJSON('ranking?map='+encodeURIComponent(key))
  list.replaceChildren()
  if(!res.length)list.textContent=isRace?'Jeszcze bez czasów. Ukończ trasę bez wysiadania.':'Jeszcze bez wyników. Zdobądź pierwsze punkty w drifcie.'
  for(let row of res){
   const li=document.createElement('li'),points=document.createElement('b'),model=document.createElement('div')
   points.textContent=isRace?raceTime((100000000-row.points)/1000):row.points.toLocaleString('pl-PL')+' pkt'
   model.textContent=names[row.model]
   li.append(points,document.createTextNode(row.nick),model);list.append(li)
  }
 }catch{list.textContent='Nie udało się odczytać rankingu. Spróbuj ponownie.'}
}
