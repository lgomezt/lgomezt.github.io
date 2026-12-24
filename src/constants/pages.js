import { RESEARCH_WORKS, SIDE_PROJECTS } from './siteContent.js'

/**
 * Every address on the site. The build writes a file for each one (see vite.config.js),
 * so direct links work and shared links show a title, description and image.
 */

const NAME = 'Lucas Gómez-Tobón'
const BIO = 'I’m a Colombian researcher exploring how AI can help us learn and create together.'
const PORTRAIT = '/Lucas_pensativo.png'

// Plain text, cut at the end of a word.
function summary(text) {
  const plain = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*/g, '')
  return plain.length <= 200 ? plain : plain.slice(0, 200).replace(/[\s,;:—]*\s\S*$/, '') + '…'
}

export const PAGES = [
  { path: '/', title: NAME, description: BIO, image: PORTRAIT, also: ['/projects', '/lucas-times', '/projects/lucas-times'] },
  { path: '/about', title: `About · ${NAME}`, description: BIO, image: PORTRAIT },
  {
    path: '/mxc',
    title: `Mochileros x Colombia · ${NAME}`,
    description: 'In 2018, a trip to Quibdó brought a group of friends and me together. We started Mochileros x Colombia to help communities welcome travelers on their own terms.',
    image: '/passage/media/hands.jpg',
  },
  {
    path: '/research',
    title: `Research · ${NAME}`,
    description: BIO,
    image: PORTRAIT,
    also: ['/research/teaching-the-agent', '/blog/teaching-the-agent'],
  },
  ...RESEARCH_WORKS.map((work) => ({
    path: `/research/${work.id}`,
    title: `${work.shortTitle} · ${NAME}`,
    description: summary(work.tldr ?? work.indexSummary[0]),
    image: work.leadImage ?? '/research/spectrogram.jpg',
    also: [work.id, ...work.aliases].flatMap((id) => [`/research/${id}`, `/blog/${id}`]).slice(1),
  })),
  ...SIDE_PROJECTS.map((project) => ({
    path: `/projects/${project.slug}`,
    title: `${project.title} · ${NAME}`,
    description: summary(project.description),
    image: project.evidenceVideo?.poster ?? '/research/spectrogram.jpg',
    also: project.aliases.map((alias) => `/projects/${alias}`),
  })),
]

export function findPage(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  return PAGES.find((page) => page.path === path || page.also?.includes(path))
}
