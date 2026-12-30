// Answers the DOS setup screens by looking for their text on the canvas.
function chooseDisplay(){
 const screen=document.querySelector('canvas')
 let attempts=0,pressedAt=0
 const timer=setInterval(()=>{
  if(++attempts>170 || screen.width===320){clearInterval(timer);return}
  if(screen.width!==640||screen.height!==400||!window.ci||performance.now()-pressedAt<480)return
  const ctx=screen.getContext('2d')
  if(!ctx)return
  function ink(x,y,w,h){
   const d=ctx.getImageData(x,y,w,h).data
   let count=0
   for(let i=0;i<d.length;i+=4)if(d[i]>90&&d[i]===d[i+1]&&d[i]===d[i+2])count++
   return count
  }
  if(ink(8,12,190,20)<70||ink(261,158,130,34)<90)return
  const key=ink(260,192,140,32)>95?118:114
  pressedAt=performance.now()
  ci.simulateKeyEvent(key,true)
  setTimeout(()=>ci.simulateKeyEvent(key,false),95)
 },130)
}
