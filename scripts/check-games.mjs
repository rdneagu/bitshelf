import assert from 'node:assert/strict'
import {readFile, readdir} from 'node:fs/promises'
import {games} from '../src/games.js'

const root = new URL('../public/games/', import.meta.url)
const ids = games.map(game => game.id)
assert.equal(new Set(ids).size, ids.length, 'Duplicate game ID')
const entries = await readdir(root, {withFileTypes:true})
assert.deepEqual(entries.filter(e=>e.isDirectory()).map(e=>e.name).sort(), [...ids].sort())
assert.deepEqual(entries.filter(e=>e.name.endsWith('.json')).map(e=>e.name).sort(),
  ids.map(id=>id+'.json').sort())

for (const id of ids) {
  const files = await readdir(new URL(id+'/',root))
  const posters = files.filter(name=>name.startsWith('poster.'))
  assert.equal(posters.length,1,id+' needs one poster')
  const [poster] = posters
  const mime = {png:'image/png', gif:'image/gif', jpg:'image/jpeg', webp:'image/webp'}[poster.split('.').pop()]
  assert.ok(mime,id+' unsupported poster format')
  const data = await readFile(new URL(id+'/'+poster,root),'base64')
  const cover = JSON.parse(await readFile(new URL(id+'.json',root),'utf8'))
  assert.ok(data && cover==='data:'+mime+';base64,'+data,id+' cover does not match its poster')
  assert.ok(files.includes('index.html') && files.includes('game.zip'),id+' missing game files')
}
console.log('Checked '+ids.length+' games and covers.')
