// Earlier versions stored only the player list, under a different key.
try{
 const old=localStorage.getItem('supaplex-v63-players'),key='bitshelf-save-supaplex'
 if(old&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({'PLAYER.LST':old}))
 localStorage.removeItem('supaplex-v63-players')
}catch{}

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
