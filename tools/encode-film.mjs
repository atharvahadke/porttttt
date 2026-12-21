// Optional motion sample. Encode individual renders at their simulation times.
// Mix the same local score and nature recordings with the captured foot contacts.
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const out = resolve(process.env.ARTIFACTS || 'test-results')
const dir = resolve(out, 'walk-film')
const destination = resolve(out, 'after-the-rain-walk.mp4')
const { fps, length, steps } = JSON.parse(readFileSync(resolve(dir, 'steps.json'), 'utf8'))
assert.ok(steps.length > 0)
for (let i = 0; i < fps * length; i++) {
  const path = resolve(dir, String(i).padStart(4, '0') + '.jpg')
  assert.ok(existsSync(path), 'Missing frame ' + path)
}

const credits = readFileSync('ASSETS.md', 'utf8')
  .split('## Character and trees')[1]
  .split('## Poly Haven')[0]
  .trim()
const tracks = ['between-showers', 'water', 'canopy', 'soles']
const variants = { asphalt: 0, stone: 3, timber: 6, grass: 9, metal: 6 }
const effects = [
  '[1:a]volume=0.79[music]',
  '[2:a]pan=stereo|c0=0.34*c0|c1=0.18*c0,afade=t=out:st=11.8:d=4[shore]',
  '[3:a]volume=0.24,afade=t=out:st=13.2:d=4[forest]',
  `[4:a]asplit=${steps.length}` + steps.map((_, i) => `[src${i}]`).join('')
]
let inputs = '[music][shore][forest]'
for (const [i, { time, force, surface, left }] of steps.entries()) {
  assert.ok(surface in variants && time >= 0 && time < length)
  const offset = (variants[surface] + [1, 0, 2, 1, 2, 0][i % 6]) * 0.5
  const pan = left ? 'c0=0.80*c0|c1=0.61*c0' : 'c0=0.61*c0|c1=0.80*c0'
  const delay = Math.max(0, Math.round((time - 1 / fps) * 1000))
  effects.push(
    `[src${i}]atrim=start=${offset}:duration=0.493,asetpts=PTS-STARTPTS,volume=${force * 0.85},pan=stereo|${pan},adelay=${delay}:all=1[step${i}]`
  )
  inputs += `[step${i}]`
}
effects.push(
  `${inputs}amix=inputs=${3 + steps.length}:normalize=0:duration=longest,atrim=duration=${length},afade=t=in:d=0.4,afade=t=out:st=${length - 0.84}:d=0.84,alimiter=limit=0.95:level=0:latency=1[audio]`
)
execFileSync(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-nostdin',
    '-y',
    '-framerate',
    String(fps),
    '-start_number',
    '0',
    '-i',
    resolve(dir, '%04d.jpg'),
    ...tracks.flatMap(id => ['-i', resolve('public/audio', id + '.mp3')]),
    '-filter_complex',
    effects.join(';'),
    '-map',
    '0:v',
    '-map',
    '[audio]',
    '-vf',
    'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-threads',
    '2',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '17',
    '-c:a',
    'aac',
    '-ar',
    '48000',
    '-b:a',
    '192k',
    '-t',
    String(length),
    '-movflags',
    '+faststart',
    '-metadata',
    'title=After the Rain | A walk at Lake Vesper',
    '-metadata',
    'comment=Frames captured individually in the browser. Audio mixed from the game tracks and simulated footsteps. Adaptation credits follow.\n\n' +
      credits,
    destination
  ],
  { stdio: 'inherit' }
)
console.log('Encoded', destination)
