// Shared DOS player. Each game page provides the markup, loads this file and then calls play().
const $=s=>document.querySelector(s), cv=$('canvas')
const wasmUrl=new URL('wdosbox.wasm',document.currentScript.src)

const ARROWS=[[37,'Left'],[39,'Right'],[38,'Up'],[40,'Down']]
$('#pad').innerHTML=ARROWS.map(([key,name])=>`<button data-key="${key}" aria-label="${name}"></button>`).join('')

// Buttons and settings that every game has. A page only lists the keys its own game needs.
const extras=$('#more')
const button=(id,text,more='')=>`<button id="${id}"${more}>${text}</button>`
const keyRow=(keys,style='')=>`<div class="row ${style}">${keys.map(([key,name])=>`<button data-key="${key}">${name}</button>`).join('')}</div>`
const setting=(name,input)=>`<label>${name} <input ${input}></label>`
$('nav').insertAdjacentHTML('beforeend',button('view','Hide',' aria-label="Toggle game controls" aria-pressed="true"')+button('settings','More',' aria-expanded="false"'))
extras.insertAdjacentHTML('afterbegin',`<div class="row">${button('sound','Mute')}${button('full','Full screen')}${button('reset','Restart')}${button('close','Done')}</div><div class="settings">`+
 setting('Volume','id="volume" type="range" min="0" max="100"')+
 setting('Control size','id="size" type="range" min="60" max="150" step="5"')+
 '<div class="toggles">'+setting('Joystick','id="joystick" type="checkbox"')+setting('Pad follows finger','id="follow" type="checkbox"')+'</div>'+
 setting('Control opacity','id="fade" type="range" min="20" max="100"')+'</div>')
$('#keyboard').outerHTML=keyRow([[27,'Esc'],[9,'Tab'],...Array.from({length:12},(_,i)=>[112+i,'F'+(i+1)])],'function')+
 ['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(keys=>keyRow([...keys].map(k=>[k.charCodeAt(0),k]))).join('')+
 keyRow([[8,'Backspace'],[46,'Del'],[32,'Space'],[13,'Enter']])

async function load(url){
 const r=await fetch(url)
 if(!r.ok)throw new Error(url+' returned '+r.status)
 return r.arrayBuffer()
}
function fail(e){
 console.error(e)
 $('main').classList.remove('playing')
 for(const el of document.querySelectorAll('#other,#panel,#more'))el.hidden=true
 $('#launch').hidden=false;$('#boot').textContent='Try again';$('#boot').onclick=()=>location.reload()
 document.querySelectorAll('#launch p').forEach(p=>p.remove())
 $('#launch').insertAdjacentHTML('beforeend','<p role="alert">This game could not be loaded. Check your connection and try again.</p>')
}
const wasm=load(wasmUrl)
exports.instantiateWasm=(imp,done)=>{wasm.then(b=>WebAssembly.instantiate(b,imp)).then(r=>done(r.instance,r.module)).catch(fail);return {}}

// title     used when asking to restart
// folder    DOS directory for the files
// command   starts the game
// cycles    emulator speed
// joystick  DOSBox joysticktype, 'auto' unless set
// archive   local ZIP with a top-level DOS folder, including directory entries
// hold      shortest press in ms for a touch button, so the game does not miss quick taps
// id        folder name, used to store saves
// saveSize  expected byte count when all slots have the same fixed size
// saves     DOS files to keep in the browser between visits, adds Export save and Import save under More
// stick     set to 'mouse' if the joystick should move the DOS mouse, at any angle and speed,
//           instead of pressing one arrow key at a time like the D-pad
// diagonal  let the pad hold two arrow keys at once
// blocked   directions to leave out of the D-pad and joystick, such as ['Up']
// started   called once DOSBox is running
let game
function play(options){
 game={joystick:'auto',saves:[],blocked:[],hold:()=>88,...options}
 for(const name of game.blocked)$('#pad [aria-label="'+name+'"]').hidden=true
 if(game.saves.length){
  addSaveButtons()
  $('#import').disabled=$('#export').disabled=true
 }
 wasm.catch(fail)
}
async function run(){
 await wasm
 Dos(cv,{cycles:game.cycles,joystick:game.joystick,onprogress:()=>{},onerror:console.error}).ready(async (fs,main)=>{
  try{
   await fs.extract(game.archive)
   if(game.saves.length){
    restoreSaves(fs.fs)
    watchSaves(fs.fs)
    $('#import').disabled=$('#export').disabled=false
   }
   window.ci=await main(['-c','cd '+game.folder,'-c',game.command])
   game.started?.()
  }catch(error){fail(error)}
 })
}

// Saves are kept in localStorage as {file name: base64}, copied from the DOS files while the game runs.
const encode=data=>btoa(Array.from(data,x=>String.fromCharCode(x)).join(''))
const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0))
let saved={},replacing=false,keepSaves=()=>{}
const saveKey=()=>'bitshelf-save-'+game.id
const savePath=name=>'/'+game.folder+'/'+name
const packagedSizes=new Map()
function validData(name,text){
 if(typeof text!=='string')throw new Error('Invalid save data')
 const data=decode(text)
 const size=packagedSizes.get(name)??game.saveSize
 if(!data.length||(size!==undefined&&data.length!==size)){
  throw new Error('Unexpected size for '+name)
 }
 return data
}
function restoreSaves(dos){
 let stored={}
 try{stored=JSON.parse(localStorage.getItem(saveKey()))||{}}catch{}
 for(const name of game.saves){
  // Supaplex ships a fixed-size player list. Restore it over the extracted default.
  const path=savePath(name)
  if(dos.analyzePath(path).exists){
   const data=dos.readFile(path)
   packagedSizes.set(name,data.length)
   saved[name]=encode(data)
  }
  if(!stored[name])continue
  try{
   dos.writeFile(path,validData(name,stored[name]))
   saved[name]=stored[name]
  }catch(error){console.warn('Could not restore '+name,error)}
 }
}
function watchSaves(dos){
 const last={}
 keepSaves=leaving=>{
  if(replacing)return
  let changed=false
  for(const name of game.saves){
   let data
   const path=savePath(name)
   if(!dos.analyzePath(path).exists)continue
   try{data=encode(dos.readFile(path))}catch{continue}
   // Wait until two reads match in case the game is halfway through writing.
   const settled=data===last[name]||(leaving&&data.length>=(saved[name]??'').length)
   last[name]=data
   if(!data||!settled||data===saved[name])continue
   saved[name]=data;changed=true
  }
  if(changed)try{localStorage.setItem(saveKey(),JSON.stringify(saved))}catch(e){console.error(e)}
 }
 setInterval(keepSaves,1000)
 window.addEventListener('pagehide',()=>keepSaves(true))
 document.addEventListener('visibilitychange',()=>keepSaves(true))
}
function exportSaves(){
 keepSaves(true)
 if(!Object.keys(saved).length)return alert('There is nothing to export yet.')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({type:'bitshelf-save',version:1,game:game.id,files:saved},null,1)],{type:'application/json'}))
 a.download='bitshelf-'+game.id+'-'+new Date().toLocaleDateString('sv')+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
async function importSaves(file){
 const files={}
 try{
  if(file.size>1e6)throw new Error('File is too large')
  const save=JSON.parse(await file.text())
  if(!save.files||typeof save.files!=='object'||Array.isArray(save.files))throw new Error('Missing files')
  if(save.type!=='bitshelf-save'||save.version!==1)throw new Error('Not a save file')
  if(save.game!==game.id)return alert('This save is for a different game.')
  for(const name of Object.keys(save.files)){
   if(!game.saves.includes(name))throw new Error('Unknown save slot')
   validData(name,save.files[name])
   files[name]=save.files[name]
  }
  if(!Object.keys(files).length)throw new Error('No saves in file')
 }catch(e){console.error(e);return alert('This is not a valid BitShelf save file.')}
 if(!confirm('Replace your '+game.title+' save with this file? The game will restart.'))return
 try{localStorage.setItem(saveKey(),JSON.stringify(files))}catch{return alert('This browser is not allowing saves to be stored.')}
 replacing=true // so the running game does not overwrite the import while the page closes
 location.reload()
}
function addSaveButtons(){
 $('#more .row').insertAdjacentHTML('afterend',`<div class="row">${button('export','Export save')}${button('import','Import save')}</div>`)
 const picker=document.createElement('input')
 picker.type='file';picker.accept='.json,application/json'
 picker.onchange=()=>{if(picker.files[0])importSaves(picker.files[0]);picker.value=''}
 $('#export').onclick=exportSaves
 $('#import').onclick=()=>picker.click()
}

let ac, gain, muted=false
const volume=$('#volume')
try{volume.value=localStorage.getItem('bitshelf-volume')??100}catch{volume.value=100}
function setGain(){
 // Squared because loudness is not linear. This makes the low end of the slider usable.
 if(gain)gain.gain.value=muted?0:(volume.value/100)**2
 $('#sound').textContent=muted?'Unmute':'Mute'
}
volume.oninput=()=>{muted=false;setGain();try{localStorage.setItem('bitshelf-volume',volume.value)}catch{}}
volume.onpointerup=()=>cv.focus()

const size=$('#size')
try{size.value=localStorage.getItem('bitshelf-control-size')??100}catch{size.value=100}
const setSize=()=>$('main').style.setProperty('--size',size.value/100)
setSize()
size.oninput=()=>{setSize();extras.classList.add('sizing');try{localStorage.setItem('bitshelf-control-size',size.value)}catch{}}
size.onpointerup=size.onpointercancel=size.onblur=()=>extras.classList.remove('sizing')

// DOSBox handles keys on the whole page, which would block the arrow keys on a slider and Space on a checkbox.
for(const input of document.querySelectorAll('main input'))input.onkeydown=input.onkeyup=e=>e.stopPropagation()
$('#boot').onclick=()=>{
 $('#launch').hidden=true; $('img').hidden=true; $('#panel').hidden=false
 $('main').classList.add('playing'); $('#other').hidden=false; cv.focus()
 try{
 ac=new AudioContext();ac.resume(); gain=ac.createGain();gain.connect(ac.destination);setGain()
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dest,...rest){return connect.call(this,this.context===ac&&dest===ac.destination&&this!==gain?gain:dest,...rest)}
 window.AudioContext=function(){return ac}
 }catch(e){$('#sound').hidden=volume.parentElement.hidden=true}
 run().catch(()=>{}) // play() reports failed downloads
}
$('#sound').onclick=()=>{muted=!muted;setGain();cv.focus()}
$('#reset').onclick=()=>{if(confirm('Restart '+game.title+'? This ends the current game.')) location.reload();else cv.focus()}
if(!document.fullscreenEnabled)$('#full').hidden=true
// The launcher can also make the game full screen. Only its document knows about both, so ask that one.
const page=window.parent.document
const showFull=()=>$('#full').textContent=page.fullscreenElement?'Exit full':'Full screen'
$('#full').onclick=()=>{(page.fullscreenElement?page.exitFullscreen():$('main').requestFullscreen())?.catch(console.error);cv.focus()}
page.addEventListener('fullscreenchange',showFull)
window.addEventListener('pagehide',()=>page.removeEventListener('fullscreenchange',showFull))
showFull()
$('#settings').onclick=()=>{releaseAll();extras.hidden=!extras.hidden;$('#settings').setAttribute('aria-expanded',!extras.hidden)}
$('#close').onclick=()=>{extras.hidden=true;$('#settings').setAttribute('aria-expanded','false');cv.focus()}
$('#fade').value=getComputedStyle($('#panel')).getPropertyValue('--alpha')*100
$('#fade').oninput=e=>$('#panel').style.setProperty('--alpha',e.target.value/100)
$('#view').onclick=()=>{releaseAll();const off=$('#panel').hidden=!$('#panel').hidden;$('#view').setAttribute('aria-pressed',!off);$('#view').textContent=off?'Show':'Hide'}
cv.oncontextmenu=e=>e.preventDefault()
let frozen=false,waiting=null
// wdosbox.js calls this each time the emulator wakes from a sleep, which is what makes Pause work.
function resumeDos(wakeUp){
 if(frozen)waiting=wakeUp
 else wakeUp()
}
if($('#pause'))$('#pause').onclick=()=>{
 if(!window.ci)return
 releaseAll()
 frozen=!frozen
 if(frozen){ac?.suspend()}
 else{ac?.resume();const wake=waiting;waiting=null;if(wake)setTimeout(()=>resumeDos(wake),0)}
 $('#pause').textContent=frozen?'Resume':'Pause'
 $('#pause').setAttribute('aria-pressed',frozen)
 cv.focus()
}
const active=new Map(),timers=new Map(),started=new Map()
function send(b,down){
 if(frozen&&down)return
 const other=Array.from(document.querySelectorAll('.held')).some(el=>el!==b&&el.dataset.key===b.dataset.key)
 if(window.ci&&!other)ci.simulateKeyEvent(+b.dataset.key,down)
 b.classList.toggle('held',down)
}
function change(id,b,immediate=false){
 const old=active.get(id)
 if(old===b)return
 active.delete(id)
 if(old&&![...active.values()].includes(old)){
  const delay=immediate?0:Math.max(0,game.hold(old)-performance.now()+started.get(old))
  if(delay)timers.set(old,setTimeout(()=>send(old,false),delay))
  else send(old,false)
 }
 if(b){
  clearTimeout(timers.get(b))
  if(!b.classList.contains('held'))send(b,true)
  started.set(b,performance.now())
  active.set(id,b)
 }
}
function direction(e){
 if(movesMouse())return
 const r=$('#pad').getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
 // No outer limit, so a finger that slides off the D-pad keeps steering until it lifts.
 if(Math.hypot(x,y)<.12)return
 const across=[x<0?'Left':'Right',Math.abs(x)],along=[y<0?'Up':'Down',Math.abs(y)]
 const [main,other]=across[1]>=along[1]?[across,along]:[along,across]
 // Slanting into a blocked direction keeps the other one pressed.
 const name=!game.blocked.includes(main[0])?main[0]:other[1]>main[1]*.4&&!game.blocked.includes(other[0])?other[0]:null
 return name?$('#pad [aria-label="'+name+'"]'):undefined
}
function steer(e,immediate=false){
 if(!game.diagonal)return change(e.pointerId,direction(e),immediate)
 // Track each axis independently so crossing a diagonal keeps the held key down.
 const pad=$('#pad'),r=pad.getBoundingClientRect()
 const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
 const threshold=Math.max(.12,Math.max(Math.abs(x),Math.abs(y))*.4)
 const arrow=name=>pad.querySelector('[aria-label="'+name+'"]')
 change(e.pointerId,Math.abs(x)>=threshold?arrow(x<0?'Left':'Right'):undefined,immediate)
 change('vertical'+e.pointerId,Math.abs(y)>=threshold?arrow(y<0?'Up':'Down'):undefined,immediate)
}
function bind(el){
 const pad=el.id==='pad'
 el.oncontextmenu=e=>e.preventDefault()
 el.onpointerdown=e=>{
  e.preventDefault();el.setPointerCapture(e.pointerId)
  if(pad)steer(e);else change(e.pointerId,el)
 }
 if(pad)el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))steer(e,true)}
 function end(e,immediate){
  change(e.pointerId,undefined,immediate)
  if(pad&&game.diagonal)change('vertical'+e.pointerId,undefined,immediate)
 }
 el.onpointerup=e=>end(e,false)
 el.onpointercancel=el.onlostpointercapture=e=>end(e,true)
}
for(const b of document.querySelectorAll('[data-key]')){
 if(extras.contains(b)){
  // Keys under More wait for a full tap, so a drag that starts on one scrolls the panel instead.
  b.onclick=()=>{change('tap',b);change('tap')}
  b.oncontextmenu=e=>e.preventDefault()
  continue
 }
 if(!b.closest('#pad'))bind(b)
 b.onclick=e=>{if(!e.detail&&window.ci)ci.simulateKeyPress(+b.dataset.key)}
}
bind($('#pad'))

// The joystick is drawn over the D-pad, which still presses the arrow keys unless the game wants the mouse.
const stick=$('#joystick'),thumb=document.createElement('div')
thumb.id='thumb'
$('#pad').append(thumb)
const movesMouse=()=>stick.checked&&game.stick==='mouse'
function showStick(){
 $('#pad').classList.toggle('stick',stick.checked)
 $('#pad').setAttribute('aria-label',stick.checked?'Joystick':'D-pad')
}
try{stick.checked=localStorage.getItem('bitshelf-joystick')!=='0'}catch{stick.checked=true}
showStick()
stick.onchange=()=>{releaseAll();showStick();try{localStorage.setItem('bitshelf-joystick',stick.checked?'1':'0')}catch{};cv.focus()}

// mouse is a position on the game screen from 0 to 1, push is how far the stick is held from -1 to 1.
const mouse={x:.5,y:.5},push={x:0,y:0}
let finger=null,last=0
const limit=n=>Math.min(.99,Math.max(.01,n))
// Carry on from wherever a real mouse or a finger on the screen left off.
for(const type of ['pointerdown','pointermove'])cv.addEventListener(type,e=>{
 const r=cv.getBoundingClientRect()
 mouse.x=limit((e.clientX-r.left)/r.width);mouse.y=limit((e.clientY-r.top)/r.height)
})
function moveMouse(now){
 if(finger===null)return
 const time=Math.min(50,now-last)/1000,r=cv.getBoundingClientRect()
 last=now
 // Small pushes are slow for aiming. A full push crosses the screen in about half a second.
 const speed=2*Math.hypot(push.x,push.y)**.8
 if(speed){
  mouse.x=limit(mouse.x+push.x*speed*time)
  mouse.y=limit(mouse.y+push.y*speed*time*r.width/r.height)
  cv.dispatchEvent(new MouseEvent('mousemove',{clientX:r.left+mouse.x*r.width,clientY:r.top+mouse.y*r.height,bubbles:true}))
 }
 requestAnimationFrame(moveMouse)
}
function pushStick(e){
 const r=$('#pad').getBoundingClientRect(),reach=r.width*.36
 const x=(e.clientX-r.left-r.width/2)/reach,y=(e.clientY-r.top-r.height/2)/reach
 const far=Math.hypot(x,y),scale=far<.12?0:1/Math.max(1,far)
 push.x=x*scale;push.y=y*scale
 if(game.blocked.includes(push.x<0?'Left':'Right'))push.x=0
 if(game.blocked.includes(push.y<0?'Up':'Down'))push.y=0
 // The thumb is 34% of the pad, and its translate is relative to its own size.
 thumb.style.translate=push.x*36/.34+'% '+push.y*36/.34+'%'
}
function centreStick(){finger=null;push.x=push.y=0;thumb.style.translate='';$('#pad').classList.remove('held')}
$('#pad').addEventListener('pointerdown',e=>{
 if(!stick.checked||finger!==null)return
 finger=e.pointerId;last=performance.now();$('#pad').classList.add('held')
 pushStick(e)
 if(movesMouse())requestAnimationFrame(moveMouse)
})
$('#pad').addEventListener('pointermove',e=>{if(e.pointerId===finger)pushStick(e)})
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('#pad').addEventListener(type,e=>{if(e.pointerId===finger)centreStick()})

// With "Pad follows finger" on, the pad trails a finger that slides past its edge and goes back when it lifts.
// It moves straight towards the finger, so the direction being pressed does not change.
const follow=$('#follow')
try{follow.checked=localStorage.getItem('bitshelf-follow')==='1'}catch{}
follow.onchange=()=>{try{localStorage.setItem('bitshelf-follow',follow.checked?'1':'0')}catch{};cv.focus()}
let trail=null
function returnPad(){trail=null;$('#pad').style.translate=''}
$('#pad').addEventListener('pointerdown',e=>{if(follow.checked&&!trail)trail={id:e.pointerId,x:0,y:0}})
$('#pad').addEventListener('pointermove',e=>{
 if(trail?.id!==e.pointerId)return
 const r=$('#pad').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const far=Math.hypot(x,y),past=far-r.width/2
 if(past<=0)return
 trail.x+=x/far*past;trail.y+=y/far*past
 $('#pad').style.translate=trail.x+'px '+trail.y+'px'
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('#pad').addEventListener(type,e=>{if(trail?.id===e.pointerId)returnPad()})
function releaseAll(){
 centreStick();returnPad()
 active.clear();timers.forEach(clearTimeout)
 document.querySelectorAll('.held').forEach(b=>send(b,false))
}
// Look up releaseAll on each event because a game may replace it.
window.addEventListener('resize',()=>releaseAll())
window.addEventListener('blur',()=>releaseAll())
document.addEventListener('visibilitychange',()=>releaseAll())
