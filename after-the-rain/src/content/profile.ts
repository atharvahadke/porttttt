import raw from './portfolio.json'
export type Picture = { src: string; alt: string }
export type Project = {
  title: string
  description: string
  technologies: string[]
  screenshots: Picture[]
  demo: string
  repository: string
}
export type RecordEntry = {
  title: string
  date: string
  description: string
  institution: string
  image?: Picture
  url?: string
}
export type Category = { category: string; items: string[]; details: string }
export type Portfolio = {
  name: string
  title: string
  introduction: string
  background: string
  interests: string[]
  personality: string
  projects: Project[]
  skills: Category[]
  education: RecordEntry[]
  certificates: RecordEntry[]
  achievements: RecordEntry[]
  goals: string
  learning: string[]
  contact: {
    email: string
    github: string
    linkedin: string
    social: { name: string; url: string }[]
    resume: string
  }
}
export const profile: Portfolio = raw

// Local media can be used both in the reader and in a same-origin GPU texture.
export function portfolioFile(raw: string) {
  const path = raw.trim()
  if (!/^(?:\.\/|\/)?portfolio\/[a-z0-9 _()./-]+$/i.test(path) || path.includes('..')) return ''
  return './' + path.replace(/^\.?\//, '')
}
