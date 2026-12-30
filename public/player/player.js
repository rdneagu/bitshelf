// Shared DOS player. Each game page provides the markup, loads this file and then calls play().
const $=s=>document.querySelector(s), cv=$('canvas')
const wasmUrl=new URL('wdosbox.wasm',document.currentScript.src)

const ARROWS=[[37,'Left'],[39,'Right'],[38,'Up'],[40,'Down']]
$('#pad').innerHTML=ARROWS.map(([key,name])=>`<button data-key="${key}" aria-label="${name}"></button>`).join('')
$('#keyboard')?.replaceWith(...['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(keys=>{
 const row=document.createElement('div')
 row.className='row'
 row.innerHTML=[...keys].map(k=>`<button data-key="${k.charCodeAt(0)}">${k}</button>`).join('')
 return row
}))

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
// files     file names next to the game page
// hold      shortest press in ms for a touch button, so the game does not miss quick taps
// id        folder name, used to store saves
// saves     DOS files to keep in the browser between visits
// started   called once DOSBox is running
let game
function play(options){
 game={joystick:'auto',saves:[],hold:()=>88,...options}
 // Names such as TECH'S need escaping in a URL.
 game.data=Promise.all([wasm,...game.files.map(name=>load(encodeURIComponent(name)))]).then(([,...data])=>Object.fromEntries(game.files.map((name,i)=>[name,new Uint8Array(data[i])])))
 game.data.catch(fail)
}
async function run(){
 // The launcher clicks #boot as soon as the page loads, so the downloads may still be going.
 const files=await game.data
 restoreSaves(files)
 Dos(cv,{cycles:game.cycles,joystick:game.joystick,onprogress:()=>{},onerror:console.error}).ready((fs,main)=>{
  for(const [name,data] of Object.entries(files))fs.createFile('/'+game.folder+'/'+name,data)
  if(game.saves.length)watchSaves(fs.fs)
  main(['-c','cd '+game.folder,'-c',game.command]).then(c=>{window.ci=c;game.started?.()})
 })
}

// Saves are kept in localStorage as {file name: base64}, copied from the DOS files while the game runs.
const encode=data=>btoa(Array.from(data,x=>String.fromCharCode(x)).join(''))
const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0))
let saved={},replacing=false,keepSaves=()=>{}
const saveKey=()=>'bitshelf-save-'+game.id
function restoreSaves(files){
 let stored={}
 try{stored=JSON.parse(localStorage.getItem(saveKey()))||{}}catch{}
 for(const name of game.saves){
  try{
   const data=decode(stored[name]??'')
   // A file that comes with the game always keeps its size, so anything else is damaged.
   if(data.length&&(!files[name]||files[name].length===data.length))files[name]=data
  }catch{}
  if(files[name])saved[name]=encode(files[name])
 }
}
function watchSaves(dos){
 const last={}
 keepSaves=leaving=>{
  if(replacing)return
  let changed=false
  for(const name of game.saves){
   let data
   try{data=encode(dos.readFile('/'+game.folder+'/'+name))}catch{continue}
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
  if(save.type!=='bitshelf-save'||save.version!==1)throw new Error('Not a save file')
  if(save.game!==game.id)return alert('This save is for a different game.')
  for(const name of game.saves)if(save.files[name]){
   if(!decode(save.files[name]).length)throw new Error(name+' is empty')
   files[name]=save.files[name]
  }
  if(!Object.keys(files).length)throw new Error('No saves in file')
 }catch(e){console.error(e);return alert('This is not a valid BitShelf save file.')}
 if(!confirm('Replace your '+game.title+' save with this file? The game will restart.'))return
 try{localStorage.setItem(saveKey(),JSON.stringify(files))}catch{return alert('This browser is not allowing saves to be stored.')}
 replacing=true // so the running game does not overwrite the import while the page closes
 location.reload()
}
if($('#export')){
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
size.oninput=()=>{setSize();extras?.classList.add('sizing');try{localStorage.setItem('bitshelf-control-size',size.value)}catch{}}
size.onpointerup=size.onpointercancel=size.onblur=()=>extras?.classList.remove('sizing')

// DOSBox handles keys on the whole page, which would block the arrow keys on a slider.
for(const slider of document.querySelectorAll('input[type=range]'))slider.onkeydown=slider.onkeyup=e=>e.stopPropagation()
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
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('main').requestFullscreen();cv.focus()}
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'Exit full':'Full screen'
const extras=$('#more')
if(extras){
 $('#settings').onclick=()=>{releaseAll();extras.hidden=!extras.hidden;$('#settings').setAttribute('aria-expanded',!extras.hidden)}
 $('#close').onclick=()=>{extras.hidden=true;$('#settings').setAttribute('aria-expanded','false');cv.focus()}
 $('#fade').oninput=e=>$('#panel').style.setProperty('--alpha',e.target.value/100)
 $('#view').onclick=()=>{releaseAll();const off=$('#panel').hidden=!$('#panel').hidden;$('#view').setAttribute('aria-pressed',!off);$('#view').textContent=off?'Show':'Hide'}
}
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
 const r=$('#pad').getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
 if(Math.hypot(x,y)<.12||Math.max(Math.abs(x),Math.abs(y))>.76)return
 const code=Math.abs(x)>=Math.abs(y)?(x<0?37:39):(y<0?38:40)
 return $('#pad [data-key="'+code+'"]')
}
function bind(el){
 const pad=el.id==='pad'
 el.oncontextmenu=e=>e.preventDefault()
 el.onpointerdown=e=>{
  e.preventDefault();el.setPointerCapture(e.pointerId)
  change(e.pointerId,pad?direction(e):el)
 }
 if(pad)el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))change(e.pointerId,direction(e),true)}
 el.onpointerup=e=>change(e.pointerId)
 el.onpointercancel=el.onlostpointercapture=e=>change(e.pointerId,undefined,true)
}
for(const b of document.querySelectorAll('[data-key]')){
 if(!b.closest('#pad'))bind(b)
 b.onclick=e=>{if(!e.detail&&window.ci)ci.simulateKeyPress(+b.dataset.key)}
}
bind($('#pad'))
function releaseAll(){
 active.clear();timers.forEach(clearTimeout)
 document.querySelectorAll('.held').forEach(b=>send(b,false))
}
// Look up releaseAll on each event because a game may replace it.
window.addEventListener('resize',()=>releaseAll())
window.addEventListener('blur',()=>releaseAll())
document.addEventListener('visibilitychange',()=>releaseAll())
