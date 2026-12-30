// Keep the player list between visits. Supaplex stores it in PLAYER.LST.
const PLAYERS='supaplex-v63-players'
function restorePlayers(fs,files){
 try{const saved=localStorage.getItem(PLAYERS);if(saved&&saved.length===3416){const data=Uint8Array.from(atob(saved),c=>c.charCodeAt(0));if(data.length===2560)files['PLAYER.LST']=data}}catch{}
 function keepPlayers(){
  try{
   const data=fs.fs.readFile('/SUPA/PLAYER.LST')
   if(data.length===2560){
    const encoded=btoa(String.fromCharCode(...data))
    if(localStorage.getItem(PLAYERS)!==encoded)localStorage.setItem(PLAYERS,encoded)
   }
  }catch{}
 }
 setInterval(keepPlayers,2000)
 window.addEventListener('pagehide',keepPlayers)
 document.addEventListener('visibilitychange',keepPlayers)
}

// Amber arrows press Space with a direction to clear a tile without moving.
let clearing=false,clearTimer,autoKey=0
function stopClear(){
 clearTimeout(clearTimer)
 if(!clearing)return
 if(autoKey)ci.simulateKeyEvent(autoKey,false)
 ci.simulateKeyEvent(32,false)
 document.querySelectorAll('[data-eat].held').forEach(el=>el.classList.remove('held'))
 clearing=false;autoKey=0
}
function clearTile(b){
 if(!window.ci||clearing)return
 releaseAll()
 clearing=true;b.classList.add('held')
 ci.simulateKeyEvent(32,true)
 autoKey=+b.dataset.eat
 ci.simulateKeyEvent(autoKey,true)
 clearTimer=setTimeout(()=>{
  ci.simulateKeyEvent(autoKey,false)
  autoKey=0
  clearTimer=setTimeout(stopClear,35)
 },120)
}
for(const b of document.querySelectorAll('[data-eat]')){
 b.onpointerdown=e=>{e.preventDefault();clearTile(b)}
 b.oncontextmenu=e=>e.preventDefault()
 b.onclick=e=>{if(!e.detail)clearTile(b)}
}

// Extend the shared controls from player.js.
const sendKey=send,changeKey=change,releaseKeys=releaseAll
send=(b,down)=>{
 // Let go of the D-pad before Space, otherwise Murphy moves.
 if(!down&&b.dataset.key==='32'){
  for(const [id,dir] of active)if(dir.closest('#pad')){active.delete(id);send(dir,false)}
  for(const dir of document.querySelectorAll('#pad .held')){clearTimeout(timers.get(dir));send(dir,false)}
 }
 // The disk count only responds to the right Shift key.
 if(b.dataset.key==='16'){
  if(window.ci)cv.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:'Shift',code:'ShiftRight',keyCode:16,which:16,location:2,bubbles:true,cancelable:true}))
  b.classList.toggle('held',down)
 }else sendKey(b,down)
}
change=(...args)=>{if(!clearing)changeKey(...args)}
releaseAll=()=>{stopClear();releaseKeys()}
