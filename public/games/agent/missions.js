// The launcher clicks Play automatically. Let the player pick an episode first.
const launchMission = $('#boot').onclick
$('#boot').onclick = () => {
 $('#boot').hidden = true
 $('#missions').hidden = false
 $('#missions button').focus()
}
function chooseMission(index) {
 if ($('#missions').hidden) return
 $('#missions').hidden = true
 game.command = 'SAM' + index + '.EXE'
 launchMission()
}
document.querySelectorAll('#missions button').forEach((button,i) => {
 button.onclick = () => chooseMission(i+1)
})
window.addEventListener('keydown',event => {
 if (/^[123]$/.test(event.key)) chooseMission(event.key)
})
