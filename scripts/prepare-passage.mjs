// Run with node scripts/prepare-passage.mjs after replacing story photographs.
// Requires libwebp's cwebp and fonttools. The site serves the checked-in output.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../public/passage/', import.meta.url)))
mkdirSync('web', { recursive: true })

// Widths account for the zoom at the end of each shot. Zero keeps source size.
const photos = {
  gorge: 0, falls: 804, 'raft.jpg': 660, paddle: 1296,
  shop: 780, game: 960, market: 1380,
  'hands.jpg': 0, 'forest.jpg': 660, craft: 1080,
  'field.jpg': 0, 'mural.jpg': 0, 'paint.jpg': 0, 'friends.jpg': 900,
  festival: 768, boat: 548, red: 960, dress: 1200, dance: 0,
  coast: 0, 'almejal.png': 630, 'pack.jpg': 600,
  canoe: 2200, sky: 0, waterfall: 1008, sunset: 720, swimmers: 0, visit: 0,
}
function encode(source, width, quality) {
  const name = source.split('/').pop().split('.')[0]
  const resize = width ? ['-resize', String(width), '0'] : []
  execFileSync('cwebp', ['-quiet', '-mt', '-m', '5', '-q', String(quality),
    ...resize, source, '-o', 'web/' + name + '.webp'])
}
encode('media/water.webp', 1792, 78)
encode('media/titanic.webp', 1344, 80)
for (const [name, width] of Object.entries(photos)) {
  encode('media/' + (name.includes('.') ? name : name + '.webp'), width, 82)
}
for (const name of ['canopy', 'stall', 'ocean', 'breach', 'swell']) {
  encode('art/' + name + '.webp', 1920, 81)
}

// Extract the five luminance masks in use, byte for byte, so each shot can
// fetch its own mask without parsing the entire original collection.
const masks = JSON.parse(readFileSync('masks.js', 'utf8').match(/{.*}/s)[0])
for (const name of ['paddle', 'market', 'paint', 'dress', 'dance']) {
  writeFileSync('web/' + name + '-mask.png', Buffer.from(masks[name].split(',')[1], 'base64'))
}
execFileSync('fonttools', ['ttLib.woff2', 'compress', 'InstrumentSans.ttf', '-o', 'web/InstrumentSans.woff2'])
