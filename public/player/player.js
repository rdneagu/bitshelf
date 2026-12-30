// Shared DOS player. player.html?game=<id> loads ../games/<id>/game.json and the files it lists.
const $=s=>document.querySelector(s), cv=$('canvas')
const id=new URLSearchParams(location.search).get('game')||''
const base='../games/'+id+'/'

async function load(url){
 const r=await fetch(url)
 if(!r.ok)throw new Error(url+' returned '+r.status)
 return r
}
async function loadGame(){
 if(!/^[a-z0-9-]+$/.test(id))throw new Error('Unknown game')
 const game=await (await load(base+'game.json')).json()
 show(game)
 const files=await Promise.all(game.files.map(async name=>[name,await (await load(base+name)).arrayBuffer()]))
 return {game,files}
}
function show(game){
 if(failed)return
 document.title=game.title+' • MS-DOS'
 cv.setAttribute('aria-label',game.title+' DOS game')
 $('img').alt=game.title;$('img').src=base+'poster.png';$('img').hidden=booted
 $('h1').textContent=game.title;$('h2').textContent=game.subtitle
 // Help text may contain markup. game.json is part of this site.
 $('#help').innerHTML=game.help.map(p=>'<p>'+p+'</p>').join('')
 $('#keyboard-help').textContent=game.keyboardHelp
 $('#controls-help').textContent=game.controlsHelp
 for(const {label,key} of game.actions){
  const b=document.createElement('button')
  b.dataset.key=key;b.textContent=label
  $('#actions').append(b);bind(b);bindKey(b)
 }
}
function fail(e){
 console.error(e);failed=true
 $('main').classList.remove('playing');$('#other').hidden=$('#panel').hidden=$('#more').hidden=true
 $('#launch').hidden=false;$('#boot').textContent='Try again';$('#boot').onclick=()=>location.reload()
 $('#help').innerHTML='<p role="alert">This game could not be loaded. Check your connection and try again.</p>'
}
// The launcher clicks #boot as soon as the page loads, so run() waits for these downloads.
let booted=false,failed=false
const wasm=load('wdosbox.wasm').then(r=>r.arrayBuffer())
exports.instantiateWasm=(imp,done)=>{wasm.then(b=>WebAssembly.instantiate(b,imp)).then(r=>done(r.instance,r.module)).catch(fail);return {}}
async function run(){
 const [{game,files}]=await Promise.all([ready,wasm])
 Dos(cv,{cycles:game.cycles,onprogress:()=>{},onerror:console.error}).ready((fs,main)=>{
  for(const [name,data] of files)fs.createFile('/'+game.folder+'/'+name,data)
  main(['-c','cd '+game.folder,'-c',game.command]).then(c=>{window.ci=c})
 })
}
let ac, gain, muted=false
$('#boot').onclick=()=>{
 booted=true
 $('#launch').hidden=true; $('img').hidden=true; $('#panel').hidden=false
 $('main').classList.add('playing'); $('#other').hidden=false; cv.focus()
 try{
 ac=new AudioContext();ac.resume(); gain=ac.createGain();gain.connect(ac.destination)
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dest,...rest){return connect.call(this,this.context===ac&&dest===ac.destination&&this!==gain?gain:dest,...rest)}
 window.AudioContext=function(){return ac}
 }catch(e){$('#sound').hidden=true}
 run().catch(fail)
}
$('#sound').onclick=()=>{muted=!muted;gain.gain.value=muted?0:1;$('#sound').textContent=muted?'Unmute':'Mute';cv.focus()}
$('#reset').onclick=()=>{if(confirm('Restart '+$('h1').textContent+'? This ends the current game.')) location.reload();else cv.focus()}
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('main').requestFullscreen();cv.focus()}
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'Exit full':'Full screen'
const extras=$('#more')
$('#settings').onclick=()=>{releaseAll();extras.hidden=!extras.hidden;$('#settings').setAttribute('aria-expanded',!extras.hidden)}
$('#close').onclick=()=>{extras.hidden=true;$('#settings').setAttribute('aria-expanded','false');cv.focus()}
$('#fade').oninput=e=>$('#panel').style.setProperty('--alpha',e.target.value/100)
$('#view').onclick=()=>{releaseAll();const off=$('#panel').hidden=!$('#panel').hidden;$('#view').setAttribute('aria-pressed',!off);$('#view').textContent=off?'Show':'Hide'}
cv.oncontextmenu=e=>e.preventDefault()
let frozen=false,waiting=null
// wdosbox.js calls this each time the emulator wakes from a sleep, which is what makes Pause work.
function resumeDos(wakeUp){
 if(frozen)waiting=wakeUp
 else wakeUp()
}
$('#pause').onclick=()=>{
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
  const delay=immediate?0:Math.max(0,(old.closest("#panel")?65:100)-performance.now()+started.get(old))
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
function bindKey(b){b.onclick=e=>{if(!e.detail&&window.ci)ci.simulateKeyPress(+b.dataset.key)}}
document.querySelectorAll('#pad,nav [data-key],#more [data-key]').forEach(bind)
document.querySelectorAll('[data-key]').forEach(bindKey)
function releaseAll(){
 active.clear();timers.forEach(clearTimeout)
 document.querySelectorAll('.held').forEach(b=>send(b,false))
}
window.addEventListener('resize',releaseAll)
window.addEventListener('blur',releaseAll)
document.addEventListener('visibilitychange',releaseAll)
const ready=loadGame()
ready.catch(fail)
wasm.catch(fail)
