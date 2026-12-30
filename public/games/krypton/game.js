// Krypton Egg writes its scores only when you quit from its menu, so this quits, keeps the file and restarts.
$('#save').onclick=async()=>{
 if(!window.ci)return
 // Escape quits from the menu, but during a level it costs a racket.
 if(!confirm('Are you at the Krypton Egg menu? This saves your scores and restarts the game. During a level it costs you a racket instead.'))return
 const pause=ms=>new Promise(done=>setTimeout(done,ms))
 const written=()=>{try{return +dos.stat('/KRYPTON/KE_SCORE.LST').mtime}catch{return 0}}
 const before=written()
 $('#save').disabled=true
 ci.simulateKeyPress(27)
 for(let i=0;i<20;i++){
  await pause(250)
  if(written()===before)continue
  await pause(300);keepSaves()
  await pause(300);keepSaves()
  return location.reload()
 }
 $('#save').disabled=false
 alert('Scores can only be saved from the Krypton Egg menu. Go back to it, then try again.')
}
