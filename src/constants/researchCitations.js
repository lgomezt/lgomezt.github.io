const crimeTitle = 'Modelling underreported spatio-temporal crime events'
const crimeDoi = '10.1371/journal.pone.0287776'
const crimeAuthors = 'Riascos Villegas, Álvaro J. and Ñungo, Jose Sebastian and Gómez Tobón, Lucas and Dulce Rubio, Mateo and Gómez, Francisco'

const valuesTitle = 'Values in the Loop: Designing Interactive Optimization with Conversational Feedback'
const valuesVenue = 'Proceedings of the 7th ACM Conference on Conversational User Interfaces'
const valuesDoi = '10.1145/3719160.3735655'

const thesisTitle = "Hips don't lie: Leveraging Music in Statistical Analysis"
const thesisUrl = 'https://repositorio.uniandes.edu.co/handle/1992/58861'

const workshopTitle = 'How Work Really Gets Done: Activity Theory and Persona-Based Social Reasoning for AI Agents'
const workshopVenue = 'Social Agentics Workshop, ACM COMPASS'
const workshopPdf = 'https://lgomezt.github.io/blogs/social-agentics/HowWorkReallyGetsDone_PositionPaper_COMPASS2025_SocialAgentics.pdf'

function bibtex(type, key, fields) {
  const lines = Object.entries(fields).map(([name, value]) => `  ${name} = {${value}}`)
  return `@${type}{${key},\n${lines.join(',\n')}\n}`
}

export const RESEARCH_CITATIONS = {
  'modelling-underreported-crime': {
    text: `Riascos Villegas, Á. J., Ñungo, J. S., Gómez Tobón, L., Dulce Rubio, M., & Gómez, F. (2023). ${crimeTitle}. PLOS ONE, 18(7), e0287776. https://doi.org/${crimeDoi}`,
    bibtex: bibtex('article', 'riascosvillegas2023underreporting', {
      author: crimeAuthors,
      title: crimeTitle,
      journal: 'PLOS ONE',
      year: 2023,
      volume: 18,
      number: 7,
      pages: 'e0287776',
      doi: crimeDoi,
    }),
  },
  'values-in-the-loop': {
    text: `Gomez Tobon, L., & Law, E. (2025). ${valuesTitle}. In ${valuesVenue} (Article 31, pp. 1–5). ACM. https://doi.org/${valuesDoi}`,
    bibtex: bibtex('inproceedings', 'gomeztobon2025values', {
      author: 'Gomez Tobon, Lucas and Law, Edith',
      title: valuesTitle,
      booktitle: 'Proceedings of the 7th {ACM} Conference on Conversational User Interfaces',
      publisher: 'Association for Computing Machinery',
      year: 2025,
      articleno: 31,
      pages: '1--5',
      doi: valuesDoi,
    }),
  },
  'hips-dont-lie': {
    text: `Gómez-Tobón, L. (2022). ${thesisTitle} [Master’s thesis, Universidad de los Andes]. ${thesisUrl}`,
    bibtex: bibtex('mastersthesis', 'gomeztobon2022hips', {
      author: 'Gómez-Tobón, Lucas',
      title: thesisTitle,
      school: 'Universidad de los Andes',
      year: 2022,
      url: thesisUrl,
    }),
  },
  'social-agentics': {
    text: `Lu, L., Gomez Tobon, L., & Law, E. (2025). ${workshopTitle} [Position paper]. ${workshopVenue}. ${workshopPdf}`,
    bibtex: bibtex('misc', 'lu2025socialreasoning', {
      author: 'Lu, Lucy and Gomez Tobon, Lucas and Law, Edith',
      title: 'How Work Really Gets Done: Activity Theory and Persona-Based Social Reasoning for {AI} Agents',
      year: 2025,
      howpublished: 'Position paper, Social Agentics Workshop, {ACM COMPASS}',
      url: workshopPdf,
    }),
  },
}
