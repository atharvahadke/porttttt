import { portfolioFile, profile as person, type Picture, type Project, type RecordEntry } from './profile'
import { places, type PlaceId } from '../world/plan'

export const esc = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    k => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k]!
  )
export const pending = (label: string) => `<p class="pending">${esc(label)} yet to be added.</p>`
const p = (s: string) => `<p>${esc(s).replace(/\n/g, '<br>')}</p>`
const text = (s: string, label: string) => (s.trim() ? p(s) : pending(label))
function list(data: string[]) {
  return `<ul class="terms">${data.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`
}
function url(raw: string, mail = false) {
  const source = raw?.trim() || ''
  if (!source) return ''
  if (mail) return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(source) ? 'mailto:' + esc(source) : ''
  if (/^https?:\/\/[^/\s]+/i.test(source)) return esc(source)
  return esc(portfolioFile(source))
}
export function link(label: string, to: string, mail = false) {
  const href = url(to, mail)
  return href
    ? `<a class="text-link" href="${href}"${mail ? '' : ' target="_blank" rel="noreferrer"'}>${esc(label)} <span aria-hidden="true">↗</span></a>`
    : ''
}
function picture(pic: Picture) {
  const src = url(pic.src)
  return src
    ? `<a target="_blank" rel="noreferrer" class="photo" href="${src}" aria-label="Enlarge ${esc(pic.alt)}"><img alt="${esc(pic.alt)}" src="${src}" loading="lazy"></a>`
    : ''
}
function records(entries: RecordEntry[], label: string) {
  return entries.length
    ? entries
        .map(
          e => `<section class="record">${e.date ? `<span class="date">${esc(e.date)}</span>` : ''}
    <h4>${esc(e.title)}</h4>${e.institution ? p(e.institution) : ''}${e.image ? picture(e.image) : ''}${p(e.description)}${link('View record', e.url || '')}</section>`
        )
        .join('')
    : pending(label)
}
function project(item: Project) {
  const gallery = item.screenshots.map(picture).join('')
  const links = link('Open live demo', item.demo) + link('GitHub repository', item.repository)
  if (!item.description && !gallery && !links && !item.technologies.length) {
    return pending('Project description, screenshots, technologies and links')
  }
  return `${text(item.description, 'Project description')}${gallery ? `<div class="photos">${gallery}</div>` : ''}
    ${item.technologies.length ? list(item.technologies) : ''}
    ${links ? `<div class="links">${links}</div>` : ''}`
}
export type Page = { title: string; body: string; label?: string }
const { contact } = person
const social = [
  { name: 'GitHub', url: contact.github },
  { name: 'LinkedIn', url: contact.linkedin },
  ...contact.social
]
const profiles = social.map(s => link(s.name, s.url)).join('')
const education = records(person.education, 'Education details')
const interests = person.interests.length ? list(person.interests) : pending('Interests')
const goals = text(person.goals, 'Future goals')
const intro = p(person.introduction)
const labIntro = person.interests.length
  ? 'The laboratory brings my interests in ' +
    new Intl.ListFormat('en').format(
      person.interests.map(v => (v === 'Technology' || v === 'Chemical engineering' ? v.toLowerCase() : v))
    ) +
    ' together.'
  : 'Explore the workstations in my laboratory.'
export const chapters: Record<PlaceId, Page[]> = {
  home: [
    { title: 'About me', body: intro },
    {
      title: 'My background',
      label: 'Notebook',
      body: text(person.background, 'Background') + (person.personality ? p(person.personality) : '')
    },
    { title: 'Interests', label: 'Photographs', body: interests },
    { title: 'Education', label: 'Bookshelf', body: education },
    { title: 'Ambitions', label: 'Field notes', body: goals }
  ],
  workshop: [
    { title: 'Projects', body: person.projects.length ? '' : pending('Projects') },
    ...person.projects.map((item, i) => ({
      title: item.title,
      body: project(item),
      label: 'Project ' + String(i + 1).padStart(2, '0')
    }))
  ],
  lab: [
    { title: 'Skills', body: p(labIntro) },
    ...person.skills.map((c, k) => ({
      title: c.category,
      label: ['Computing bench', 'Glassware', 'Microscope'][k],
      body: (c.details ? p(c.details) : '') + (c.items.length ? list(c.items) : pending('Specific skills'))
    }))
  ],
  archive: [
    { title: 'Education & achievements', body: '' },
    { title: 'Education', label: 'Collection 01', body: education },
    { title: 'Certificates', label: 'Collection 02', body: records(person.certificates, 'Certificates') },
    { title: 'Achievements', label: 'Collection 03', body: records(person.achievements, 'Achievements') }
  ],
  observatory: [
    { title: 'Aspirations', body: '' },
    { title: 'Future goals', label: 'Telescope', body: goals },
    {
      title: 'Currently learning',
      label: 'Observation log',
      body: person.learning.length ? list(person.learning) : pending('Current learning topics')
    }
  ],
  lighthouse: [
    { title: 'Contact', body: '' },
    {
      title: 'Email',
      label: 'Radio',
      body: link(contact.email, contact.email, true) || pending('Email address')
    },
    {
      title: 'Profiles & résumé',
      label: 'Address book',
      body: `<div class="links">${profiles || pending('GitHub, LinkedIn and other social links')}${link('Open résumé', contact.resume) || pending('Résumé')}</div>`
    }
  ]
}
export function fullChapter(id: PlaceId, standalone = false) {
  const [opening, ...items] = chapters[id]
  const visible = items.filter((_, k) => !(id === 'home' && standalone && k > 1))
  if (id === 'lab' && person.skills.every(s => !s.items.length && !s.details))
    return opening.body + list(person.skills.map(s => s.category)) + pending('Individual skills and tools')
  if (
    id === 'archive' &&
    !person.education.length &&
    !person.certificates.length &&
    !person.achievements.length
  )
    return pending('Education details, certificates and achievements')
  return (
    opening.body +
    visible.map(item => `<section class="entry"><h3>${esc(item.title)}</h3>${item.body}</section>`).join('')
  )
}

export const nameplate = `<span class="signature"><span>${esc(person.name)}</span><small>${esc(person.title)}</small></span>`
export function readerHtml() {
  return `<header class="reader-top">
    <a href="./" class="brand"><img width="47" height="42" alt="" src="./interface/mark.svg">${nameplate}</a>
    <a class="backlink" href="./">Explore in 3D <span aria-hidden="true">↗</span></a>
  </header>
  <main id="content" class="folio">
    <aside><div class="folio-nav">
      <p class="kicker">Quick Portfolio</p><h1>${esc(person.name)}</h1>
      <nav aria-label="Portfolio sections">${places.map(p => `<a href="#${p.id}"><small>${p.number}</small>${p.label}</a>`).join('')}</nav>
    </div></aside>
    <article>${places
      .map(
        (p, k) => `<section id="${p.id}" class="reader-entry">
      <img class="folio-art" src="./interface/${p.id}.webp" alt="${esc(p.name)} beside Lake Vesper" ${k ? 'loading="lazy"' : ''}>
      <div class="reading"><p class="kicker">${p.number} &nbsp; / &nbsp; ${p.name}</p><h2>${esc(p.label)}</h2>${fullChapter(p.id, true)}</div>
    </section>`
      )
      .join('')}
    <footer><a class="text-link" href="#content">Back to top ↑</a><a class="text-link" href="./credits.html">Credits</a><a class="text-link" href="./">Explore the lake ↗</a></footer>
    </article>
  </main>`
}
