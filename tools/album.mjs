// Package the reviewed captures as a portable, self-contained HTML album.
// This file and the images in verification/ are separate from the website.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { marked } from 'marked'

const out = resolve(process.env.ARTIFACTS || 'test-results')
mkdirSync(out, { recursive: true })
const dataURL = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`
const font = name => {
  const file = readdirSync('dist/assets').find(
    file => file.startsWith(name + '-latin-') && file.endsWith('woff2')
  )
  if (!file) throw Error('Run npm run build before producing the gallery.')
  return dataURL('dist/assets/' + file, 'font/woff2')
}
const images = [
  ['lakeside', 'Lake Vesper', 'A first look at the shore'],
  ['opening', 'Lake Vesper', 'Approaching the town'],
  ['walking', 'Lakeside Path', 'Walking'],
  ['sprinting', 'Lakeside Path', 'Sprinting'],
  ['jumping', 'Lakeside Path', 'Jumping beneath the maple'],
  ['map', 'Wayfinding', 'The world map'],
  ['house', 'Lakeside House', 'At the glass doors'],
  ['notebook', 'Lakeside House', 'The oak desk'],
  ['photographs', 'Lakeside House', 'Photographs'],
  ['workshop', 'The Workshop', 'A former industrial workshop'],
  ['lifeos', 'The Workshop', 'LifeOS'],
  ['flywheel', 'The Workshop', 'The working flywheel'],
  ['laboratory', 'Laboratory', 'Across the courtyard'],
  ['glassware', 'Laboratory', 'Glassware'],
  ['microscope', 'Laboratory', 'At the microscope'],
  ['archive', 'Archive', 'The reading room'],
  ['collection', 'Archive', 'Framed records'],
  ['stairs', 'The Observatory', 'The hillside steps'],
  ['terrace', 'The Observatory', 'Looking back over the rooftops'],
  ['telescope', 'The Observatory', 'Under the dome'],
  ['summit', 'The Observatory', 'The summit view'],
  ['bridge', 'The Lighthouse', 'Lantern Bridge'],
  ['radio', 'The Lighthouse', 'The radio'],
  ['whale', 'By the lake', 'The bronze whale'],
  ['vertical', 'Lakeside Path', 'A tall viewport'],
  ['mobile-portrait', 'Touch controls', 'On the lakeside path'],
  ['mobile-landscape', 'Touch controls', 'At the laboratory'],
  ['mobile-map', 'Touch controls', 'Choosing a destination'],
  ['mobile-interaction', 'Touch controls', 'Exploring a room'],
  ['quick', 'Portfolio', 'Quick Portfolio'],
  ['preferences', 'Portfolio', 'Settings'],
  ['portfolio-1280', 'Portfolio', 'The HTML edition'],
  ['unsupported', 'Portfolio', 'Reading without WebGL']
]
const sources = images.map(([id, where, title]) => ({
  id,
  where,
  title,
  src: dataURL(`verification/screenshots/${id}.jpg`, 'image/jpeg')
}))
const credits = marked
  .parse(readFileSync('ASSETS.md', 'utf8'), { async: false })
  .replace(
    /href="\.\/public\/licenses\/([^"/]+)"/g,
    (_, name) => `download="${name}" href="${dataURL('public/licenses/' + name, 'text/plain')}"`
  )
const icon = readFileSync('public/interface/mark.svg', 'utf8')
const arrow =
  '<svg viewBox="0 0 22 22" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 11h16m-7-7 7 7-7 7"/></svg>'
const html = `<!DOCTYPE html><html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>After the Rain · Lake Vesper in ${images.length} screenshots</title>
<style>
@font-face{font-family:Newsreader;src:url(${font('newsreader')});font-weight:200 800}
@font-face{font-family:Manrope;src:url(${font('manrope')});font-weight:200 800}
*{box-sizing:border-box}
:root{color-scheme:dark;--ink:#f4f1e8;--gilt:#f2d298;--line:#ffffff28;--pad:clamp(16px,3vw,55px)}
body{margin:0;background:#101917;color:var(--ink);font:600 14px/1.45 Manrope,system-ui,sans-serif}
main{height:100vh;height:100dvh;min-height:300px;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto}
button,a{color:inherit;font:inherit}
button{cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;border:0;background:transparent;padding:0}
button:hover,a:hover{color:var(--gilt)}
:focus-visible{outline:2px solid var(--gilt);outline-offset:3px}
header,nav,.controls,.brand,footer{display:flex;align-items:center;gap:22px}
header,.controls{justify-content:space-between;padding:14px var(--pad)}
header{border-bottom:1px solid var(--line)}
.brand{gap:13px}
.brand svg{width:39px}
strong,h1,h2{font:450 clamp(22px,2vw,32px)/1.1 Newsreader,Georgia,serif;letter-spacing:-.02em;margin:0}
small{font-weight:700;font-size:10px;letter-spacing:.17em;color:var(--gilt);text-transform:uppercase;display:block}
.brand small{letter-spacing:.2em;font-size:9px}
header button{font-size:13px;min-height:40px}
#browse,#exit,#dismiss{padding:8px 16px;border:1px solid var(--line);border-radius:24px}
#browse svg{width:15px;height:15px}
figure{margin:0;min-height:0;display:grid;position:relative;place-items:center;background:#090e0e;overflow:hidden;touch-action:pan-y pinch-zoom}
#large{position:absolute;width:100%;height:100%;object-fit:contain;cursor:zoom-in}
.controls{gap:15px}
.leg{min-width:0}
.leg small{margin-bottom:6px}
h1{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
footer{gap:10px}
#count{font-variant-numeric:tabular-nums;white-space:nowrap;font-size:13px;margin-right:15px;color:#d8dad3}
#prev,#next{border-radius:50%;border:1px solid var(--line);height:46px;width:46px}
#prev svg{transform:rotate(180deg)}
#prev:hover,#next:hover{border-color:var(--gilt)}
.strip{display:flex;gap:8px;overflow:auto;padding:3px var(--pad) 13px;scrollbar-width:thin;scrollbar-color:#53635d transparent}
.thumb{position:relative;min-width:72px;height:45px;opacity:.62;overflow:hidden;border-radius:3px;flex:none}
.thumb:hover,.thumb[aria-current=true]{opacity:1}
.thumb[aria-current=true]{outline:2px solid var(--gilt);outline-offset:1px}
.thumb img,.grid img{height:100%;width:100%;object-fit:cover;display:block}
.zoom figure{position:fixed;inset:0;z-index:2}
.zoom #large{cursor:zoom-out}
dialog{padding:0;border:1px solid var(--line);background:#111e1c;border-radius:14px;max-width:min(1140px,95vw);width:100%;height:89vh;color:var(--ink)}
dialog::backdrop{background:#060906bd}
dialog header{position:sticky;top:0;z-index:1;background:#111e1c}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(214px,100%),1fr));gap:24px 18px;padding:24px var(--pad)}
.grid button{min-width:0;flex-direction:column;align-items:start;text-align:left;font-size:13px}
.grid img{aspect-ratio:1.6;height:auto;border-radius:4px}
article{max-width:840px;margin:0 auto;padding:30px var(--pad) 55px;overflow-wrap:anywhere;font-weight:500;line-height:1.7}
article a{color:var(--gilt)}
article table{border-collapse:collapse;font-size:13px;table-layout:fixed;width:100%}
article td,article th{border-bottom:1px solid var(--line);padding:7px 4px;text-align:left}
article h1{display:none}
article h2{margin:1.6em 0 .5em}
@media(max-width:620px){
 header,.controls{padding:11px 15px;gap:8px}
 .brand,.controls,footer,nav{gap:8px}
 .brand svg{width:28px}
 .brand small,small{font-size:8px}
 header button,#count{font-size:11px}
 #browse{padding:6px 9px}
 #browse svg{display:none}
 #next,#prev{height:38px;width:38px}
 #count{margin-right:1px}
 h1{font-size:19px}
 strong{font-size:21px}
 .thumb{min-width:68px;height:42px}
}
@media(max-width:370px){.brand svg{display:none}#count{display:none}}
@media(max-height:530px){
 .strip{display:none}header,.controls{padding:4px var(--pad)}main{grid-template-rows:auto minmax(0,1fr) auto}
 h1{font-size:19px}.leg small,.brand small{display:none}
 #prev,#next{width:35px;height:35px}.brand svg{width:26px}
}
</style></head>
<body>
<main>
<header><div class="brand">${icon}<div><strong>After the Rain</strong><small>Atharva Hadke</small></div></div>
<nav aria-label="Gallery"><button id="credits">Credits</button><button id="browse"><svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M0 0h6v6H0zm8 0h6v6H8zM0 8h6v6H0zm8 0h6v6H8z"/></svg>All views</button></nav></header>
<figure id="stage"><img id="large" tabindex="0" role="button" aria-label="Toggle larger view" alt=""></figure>
<div class="controls"><div class="leg" aria-live="polite"><small id="where"></small><h1 id="title"></h1></div>
<footer><span id="count"></span><button id="prev" aria-label="Previous view">${arrow}</button><button id="next" aria-label="Next view">${arrow}</button></footer></div>
<nav class="strip" aria-label="Filmstrip"></nav>
</main>
<dialog id="index" aria-labelledby="index-title"><header><h2 id="index-title">All ${images.length} views</h2><button id="exit">Close</button></header><div class="grid"></div></dialog>
<dialog id="sources" aria-labelledby="credit-title"><header><h2 id="credit-title">Credits and licences</h2><button id="dismiss">Close</button></header><article>
<p>These are browser screenshots of the portfolio. The touch views use Chromium device emulation. The tall view and desktop destinations use the High graphics setting.</p>${credits}
</article></dialog>
<script>
const items=${JSON.stringify(sources)}
const $=s=>document.querySelector(s)
let position=0,down=0
const big=$('#large'), index=$('#index'), credit=$('#sources')
const strip=$('.strip'), grid=$('.grid')
const btns=[]
function select(i){
  position=(i+items.length)%items.length
  const item=items[position]
  big.src=item.src
  big.alt=item.where+' — '+item.title
  $('#where').textContent=item.where
  $('#title').textContent=item.title
  $('#count').textContent=String(position+1).padStart(2,'0')+' / '+items.length
  btns.forEach((el,n)=>el.setAttribute('aria-current',String(n===position)))
  const button=btns[position]
  strip.scrollLeft=button.offsetLeft+(button.offsetWidth-strip.clientWidth)/2
}
items.forEach((item,i)=>{
 for(const dest of [strip,grid]){
  const button=document.createElement('button'), img=new Image()
  button.setAttribute('aria-label',item.where+' — '+item.title)
  img.loading='lazy'
  img.alt=''
  img.src=item.src
  button.append(img)
  if(dest===strip){button.className='thumb';btns.push(button)}
  else button.append(String(i+1).padStart(2,'0')+' · '+item.title)
  button.onclick=()=>{if(index.open)index.close();select(i)}
  dest.append(button)
 }
})
$('#prev').onclick=()=>select(position-1)
$('#next').onclick=()=>select(position+1)
$('#browse').onclick=()=>index.showModal()
$('#credits').onclick=()=>credit.showModal()
$('#exit').onclick=()=>index.close()
$('#dismiss').onclick=()=>credit.close()
const zoom=()=>{
 const on=document.body.classList.toggle('zoom')
 for(const node of document.querySelectorAll('main>header,.controls,.strip'))node.inert=on
 big.setAttribute('aria-pressed',String(on))
}
big.onclick=zoom
big.ontouchstart=ev=>{down=ev.touches.length===1?ev.touches[0].clientX:NaN}
big.ontouchend=ev=>{
 const dx=ev.changedTouches[0].clientX-down
 if(Math.abs(dx)>42){ev.preventDefault();select(position-Math.sign(dx))}
}
window.onkeydown=ev=>{
 if(index.open||credit.open||ev.altKey||ev.metaKey||ev.ctrlKey)return
 if(ev.key==='ArrowRight')select(position+1)
 else if(ev.key==='ArrowLeft')select(position-1)
 else if(ev.key==='Home')select(0)
 else if(ev.key==='End')select(items.length-1)
 else if(ev.key==='Escape'&&document.body.classList.contains('zoom'))zoom()
 else if((ev.key===' '||ev.key==='Enter')&&ev.target===big)zoom()
 else return
 ev.preventDefault()
}
select(0)
</script></body></html>`
const target = resolve(out, 'after-the-rain-gallery.html')
writeFileSync(target, html)
console.log('Saved', images.length, 'captures in', target)
