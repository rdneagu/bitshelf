// Games moved to the shared player in public/player. The rest are standalone HTML files.
const shared=['titus']
export const games = [
 ['titus','Titus the Fox','Platformer','Jump across the rooftops and dodge trouble on the road to Marrakech.','Enter to start · Jump to leap · Space for action'],
 ['supaplex','Supaplex','Puzzle','Collect Infotrons and find your way out of a circuit board filled with falling rocks.','Space to start · Blue arrows move · Amber arrows clear'],
 ['bumpy','Bumpy’s Arcade Fantasy','Platformer','Time your bounces across tiny platforms to collect treats and unlock the exit.','Space at title · Enter for Play · Hold Space to bounce higher'],
 ['stone','Stone Age','Puzzle','Slide stone blocks into place and guide a little dinosaur to the exit.','Space skips the intro · F1 starts play'],
 ['volfied','Volfied','Arcade','Carve out territory and close the loop before enemies touch your trail.','Enter at the grid · Space at title · Hold Space to cut'],
 ['krypton','Krypton Egg','Brick breaker','Keep the ball in play as you smash bricks, grab bonuses and blast enemies.','Down then Enter for Play · Space launches · Ctrl shoots']
].map(([id,name,genre,description,help])=>({id,name,genre,description,help,src:shared.includes(id)?'./player/player.html?game='+id:'./games/'+id+'.html'}))
