/** Content for the Research catalog and Side Projects pages. */

const protegeDemo = {
  heading: 'Learning by Debugging',
  paragraphs: [
    'Start with the agent’s buggy solution. Figure out why it fails, then teach the agent how to fix it with an explanation or a runnable example.',
  ],
  figure: {
    src: '/blogs/teaching-the-agent/learning_by_debugging.gif',
    alt: 'Animated demonstration of the Learning by Debugging prototype',
  },
  links: [{ label: 'Try the Protégé prototype', url: 'https://protege.augi.ca/' }],
}

const valuesSummary =
  'We present an interactive system for value-guided decision-making in constrained optimization problems, enabling users to discover, articulate, and refine their personal values through conversational reflection and visual feedback.'

const thesisSummary =
  "Can music consumption track economic sentiment? We created high-dimensional embeddings of Colombia's daily top charts to quantify acoustic patterns over time. Our results show that shifts in musical preferences are strongly correlated with the Consumer Confidence Index, explaining over 80% of its variance."

export const RESEARCH_WORKS = [
  {
    id: 'ignorance-is-hard-to-build',
    aliases: ['benchmark'],
    year: 2026,
    venue: 'Work in progress',
    shortTitle: 'Ignorance Is Hard to Build',
    title:
      'Ignorance Is Hard to Build: Benchmarking and Building Reconfigurable LLM Teachable Agents',
    topics: ['Teachable Agents', 'Learning by Teaching'],
    leadImage: '/research/ignorance-fidelity23.png',
    leadImageAlt:
      'Scatter plot of abstention accuracy versus misconception accuracy for 23 models. Gemini 4 Carbon is labeled near the top. An arrow shows the improvement from the combined workflow for Gemma 4 26B.',
    leadImageCaption:
      'Figure 2. Abstention and misconception accuracy for 23 models, including Gemini 4 Carbon, Hydrogen, and Neon. The star marks Gemma 4 26B with the combined workflow.',
    tldr: 'LLMs are **terrible at pretending not to know something** — a big problem when you want a teachable agent that learns from students instead of leaking the answers. We built a **126-case Python benchmark** to test how well 23 models pretend to be students, then proposed a modular framework that makes open-weight models **136% more faithful** to their assigned knowledge gaps without retraining.',
    abstract: [
      'Teachable agents act as students, enabling people to learn by teaching them.',
      'Their responses should reflect the knowledge and misconceptions assigned by activity designers, but agents based on large language models can instead supply answers they are meant to learn.',
      'We develop a methodology for measuring how faithfully agents follow their assigned knowledge, a property called *reconfigurability*.',
      'By comparing responses to the same question under different knowledge assignments, we separately measure respect for knowledge gaps, adherence to misconceptions, and use of correct knowledge.',
      'We implement this methodology in a **Python benchmark with 126 evaluation cases** informed by research on student misconceptions.',
      'For **22 of the 23 closed and open-weight models, respecting knowledge gaps was harder than reproducing misconceptions**.',
      'Models also sometimes explained a problem using the assigned misconception but then gave the objectively correct answer.',
      'To address these failures, we evaluate a **modular system** that checks whether the assigned knowledge is sufficient and separates reasoning from answer selection.',
      'We test it on ten open-weight models because schools can host them locally to retain control over student data.',
      'Without retraining, the system **increased their mean reconfigurability score**, combining gap and misconception adherence, **by 136%**.',
      'For Gemma 4 26B, the score rose from 0.299 to 0.674, surpassing all ten open-weight baselines at an average cost of 2.2 additional seconds per API response.',
      'Together, the methodology and benchmark support evaluating how faithfully teachable agents reflect their assigned knowledge and using those measurements to guide targeted improvements.',
    ].join(' '),
  },
  {
    id: 'explain-it-or-show-it',
    aliases: ['classroom'],
    year: 2026,
    venue: 'Work in progress',
    shortTitle: 'Explain It or Show It?',
    title:
      'Explain It or Show It? Designing Teachable AI Agents for Debugging and Self-Assessment',
    topics: ['Teachable Agents', 'Learning by Teaching'],
    leadImage: '/research/protege-teach-space.webp',
    leadImageAlt:
      'Protégé Teach Space interface showing peer chat, Your Solution editor, Agent Solution editor, and runnable Demonstration Space',
    tldr: 'We deployed **Protégé**, a customizable teachable agent, in a five-week intro Python course (49 students) to compare two teaching policies. Requiring **written explanations** helped students explain why code broke — and tell which problems they understood from the ones they didn’t — better than making code examples. We also tracked a separate AI assistant alongside the activity: **asking questions beyond the task** correlated with higher scores and more accurate self-assessment, while *asking for finished answers or to verify their work* hurt both their scores and how accurately they judged their own answers.',
    abstract: [
      'Learning by teaching can help students recognize gaps in their understanding, yet students often leave these gaps unresolved.',
      'To encourage students to work through these gaps, we developed **Protégé**, a learning-by-teaching environment that allows instructors to specify what students must explain or demonstrate before an agent accepts a correction.',
      'We conducted a **five-week randomized between-subjects experiment with 49 students** in an introductory Python course, comparing two knowledge update policies requiring *written explanations* or *code demonstrations*.',
      'The policies shaped how students taught both within and beyond the platform.',
      'Although overall programming performance did not differ significantly, **students assigned to Written Explanation better explained why bugs occurred and more accurately judged their relative performance across questions**.',
      'We further examined how students sought assistance from a separate AI assistant while learning by teaching.',
      '**Requests for finished answers and verification of existing work** were associated with poorer programming performance and distinct difficulties in self-assessment.',
      'Our findings highlight the importance of designing learning-by-teaching activities for AI-mediated environments, where cognitive and metacognitive offloading may undermine the very opportunities for reasoning and self-assessment that these activities seek to create.',
    ].join(' '),
    sections: [protegeDemo],
  },
  {
    id: 'what-learners-bring',
    aliases: ['lab'],
    year: 2026,
    venue: 'Work in progress',
    shortTitle: 'What Learners Bring Into Teaching',
    title:
      'What Learners Bring Into Teaching: How Preparation and Teaching Processes Relate to Learning and Calibration with an AI Teachable Agent',
    topics: ['Teachable Agents', 'Learning by Teaching'],
    leadImage: '/research/lab-main-knowledge.webp',
    leadImageAlt:
      'Two-panel coefficient plot showing knowledge accuracy differences across preparation and teaching phases and higher accuracy when students constructed their own test cases and evidence',
    tldr: 'In a 53-student study of a conversational teachable agent, students showed **clearer learning gains when solving the problem beforehand** than while teaching — yet *felt more confident after both*. Switching them to **teach a different approach** helped them assess their own knowledge more accurately on related problems, and real learning during teaching showed up when students **wrote their own test cases** to expose the agent’s mistake instead of reusing AI-generated ones.',
    abstract: [
      'Conversational teachable agents let students explain solutions, investigate questions, and consult resources during learning by teaching.',
      'Designing these activities requires attention to what learners develop before teaching and what they must still work out while explaining.',
      'We examined this relationship in a **mixed-methods laboratory study with 53 computer-science students** randomly assigned to prepare one programming approach and then teach an AI agent either that approach or another approach to the same problem.',
      '**Assigning an approach to preparation without teaching increased later knowledge of it**, while *preparation or teaching increased confidence*.',
      'The additional knowledge benefit of teaching remained uncertain.',
      'Participants described developing a working solution during preparation and revisiting its reasons and assumptions while teaching.',
      'Those who **constructed or adapted the evidence supporting their explanations** had higher knowledge of the taught approach than those who used evidence supplied by the agent or system.',
      '**Teaching a different approach reduced retrospective overestimation** on a related, unpracticed approach, while knowledge-building dialogue was associated with confidence that better distinguished correct from incorrect answers about it.',
      'Participants also valued questions expressing a specific need for help and responses showing how the agent used their contributions.',
      'These findings inform the design of preparation for agent teaching: developing a solution that learners can subsequently question, justify, and test, while evaluating their understanding independently of the agent’s success.',
    ].join(' '),
    sections: [protegeDemo],
  },
  {
    id: 'values-in-the-loop',
    aliases: ['value-elicitation'],
    year: 2025,
    venue: 'CUI Demo',
    shortTitle: 'Values in the Loop',
    title:
      'Values in the Loop: Designing Interactive Optimization with Conversational Feedback',
    authors: 'Lucas Gómez-Tobón & Edith Law',
    topics: ['Value Elicitation'],
    stackImage: '/values_in_the_loop_interface.png',
    leadImage: '/values_in_the_loop_interface.png',
    leadImageAlt:
      'Values in the Loop interface showing a map of carpool candidates, ranked match cards, adjustable Efficiency and Social Compatibility value bubbles, and a conversational feedback chat',
    indexSummary: [valuesSummary],
    sections: [
      {
        paragraphs: [valuesSummary],
      },
    ],
    links: [
      { label: 'Paper (ACM DL)', url: 'https://dl.acm.org/doi/abs/10.1145/3719160.3735655' },
      { label: 'GitHub Code', url: 'https://github.com/lgomezt/Values-in-the-Loop' },
    ],
  },
  {
    id: 'social-agentics',
    aliases: [],
    year: 2025,
    venue: 'COMPASS & CASCON Workshops',
    shortTitle: 'Social Agentics',
    title: 'Social Agentics',
    authors: 'Lucas Gómez-Tobón',
    topics: ['Multi-Agent Systems'],
    stackImage: '/social_agentics_theoffice.jpeg',
    leadImage: '/social_agentics_theoffice.jpeg',
    leadImageAlt: 'Two AI workplace secretary agents inspired by The Office negotiating calendars and emails',
    leadImageCaption:
      'We used workplace scheduling to explore how an AI assistant could take relationships and team norms into account.',
    facts: [
      { label: 'Framework', value: 'Activity Theory + MemGPT' },
      { label: 'Testbed', value: 'Coordination Laboratory' },
      { label: 'ACM COMPASS 2025', value: 'Workshop position paper' },
      { label: 'IEEE CASCON 2025', value: 'Workshop demo' },
    ],
    indexSummary: [
      'Should your AI assistant accept an urgent work meeting when you’re away for the weekend? An open calendar slot tells it little about the relationship or what counts as urgent on your team.',
      'We proposed a way to represent that context in a COMPASS workshop paper and explored scheduling decisions in the Coordination Laboratory, a prototype we presented at CASCON.',
    ],
    paragraphs: [
      'We are exploring how AI assistants might represent us in everyday workplace decisions such as scheduling a meeting.',
    ],
    sections: [
      {
        heading: 'Navigating Social Ambiguity at Work',
        paragraphs: [
          'Imagine a colleague asks for an urgent meeting while you’re on a weekend trip. How you respond might depend on who’s asking, what’s at stake, and how your team handles requests outside working hours. We use scheduling to explore what an assistant would need to know to make that call on your behalf.',
        ],
        callout:
          'Our goal is to help assistants learn how a team works and update that understanding as people and relationships change.',
      },
      {
        heading: 'Activity Theory and Dynamic Colleague Personas',
        paragraphs: [
          'Our position paper draws on **Activity Theory** to describe who does what on a team and which tools and informal rules shape the work. We propose that assistants could build up profiles of colleagues from ordinary workplace communication and retrieve relevant details when they face a decision.',
        ],
        figure: {
          src: '/blogs/social-agentics/activity_theory.png',
          width: 850,
          height: 620,
          alt: 'Activity Theory triangle mapping Subject, Tools, Rules, Community, Division of Labor, Object, Motive, and Outcome',
          caption:
            'Activity Theory provides a structured lens for modeling workplace motives, norms, tools, and colleague relationships.',
        },
      },
      {
        heading: 'The Coordination Laboratory',
        paragraphs: [
          'We built the **Coordination Laboratory** to explore what happens when assistants schedule a meeting with incomplete information. One setup lets people compare an agent’s decision with the choice they would make themselves. In another, agents based on characters from *The Office* negotiate a meeting with each other.',
        ],
        figure: {
          src: '/blogs/social-agentics/the_office_agentics_demo.gif',
          alt: 'Animated demonstration of the Coordination Laboratory playground inspired by The Office',
          caption:
            'In the Coordination Laboratory demo, AI assistants representing two colleagues negotiate a meeting.',
        },
        links: [
          { label: 'GitHub Code', url: 'https://github.com/lgomezt/social-agentics' },
        ],
      },
      {
        heading: 'Workshops',
        timeline: [
          {
            date: 'Jul 23, 2025',
            title: 'ACM COMPASS 2025',
            location: 'University of Toronto, Toronto, Canada',
            description:
              'Lucy Lu, Lucas Gómez Tobón, and Edith Law co-authored the workshop position paper “How Work Really Gets Done: Activity Theory and Persona-Based Social Reasoning for AI Agents.”',
            url: 'https://sites.google.com/view/social-agentics/events/acm-compass',
            pdf: '/blogs/social-agentics/HowWorkReallyGetsDone_PositionPaper_COMPASS2025_SocialAgentics.pdf',
            pdfLabel: 'Position paper PDF',
          },
          {
            date: 'Nov 12, 2025',
            title: 'IEEE CASCON 2025',
            location: 'Second Student Centre, York University, Toronto, Canada',
            description:
              'Presented the Coordination Laboratory demo at the Social Agentics workshop.',
            url: 'https://conf.researchr.org/details/cascon-2025/workshops-track/8/Social-Agentics-Situating-Agentic-AI-Within-Social-Organizational-Contexts',
          },
        ],
      },
    ],
    links: [
      { label: 'GitHub Code', url: 'https://github.com/lgomezt/social-agentics' },
      {
        label: 'COMPASS position paper PDF',
        url: '/blogs/social-agentics/HowWorkReallyGetsDone_PositionPaper_COMPASS2025_SocialAgentics.pdf',
      },
    ],
  },
  {
    id: 'modelling-underreported-crime',
    aliases: [],
    year: 2023,
    venue: 'PLOS ONE',
    shortTitle: 'Modelling underreported spatio-temporal crime events',
    title: 'Modelling underreported spatio-temporal crime events',
    authors:
      'Álvaro J. Riascos Villegas, Jose Sebastian Ñungo, Lucas Gómez Tobón, Mateo Dulce Rubio, Francisco Gómez',
    topics: ['Multi-Armed Bandits', 'Crime'],
    stackImage: '/modelling_underreported_crime.png',
    leadImage: '/modelling_underreported_crime.png',
    leadImageAlt:
      'Grid maps of Bogotá showing estimates of crime incidence and underreporting alongside the comparison data',
    indexSummary: ["Official crime statistics are often biased by underreporting, creating a 'dark figure' that misleads security planning. We use a combinatorial Multi-Armed Bandit framework that combines police records with citizen emergency calls to reconstruct true crime rates, validating the approach with data from Bogotá."],
    links: [
      { label: 'Paper (PLOS ONE)', url: 'https://doi.org/10.1371/journal.pone.0287776' },
      {
        label: 'PDF',
        url: '/pdf/Modelling underreported spatio-temporal crime events (PlosONE, 2023).pdf',
      },
      { label: 'Talk (YouTube)', url: 'https://www.youtube.com/watch?v=ae74kxqFQVY' },
      {
        label: 'GitHub Code',
        url: 'https://github.com/lgomezt/Modelling-underreported-crime',
      },
    ],
  },
  {
    id: 'hips-dont-lie',
    aliases: ['perreology'],
    year: 2022,
    venue: 'Master’s Thesis',
    shortTitle: 'Hips don’t lie: Leveraging Music in Statistical Analysis',
    title: "Hips don't lie: Leveraging Music in Statistical Analysis",
    authors: 'Lucas Gómez-Tobón',
    topics: ['Music Information Retrieval'],
    indexSummary: [thesisSummary],
    sections: [
      {
        paragraphs: [thesisSummary],
        figure: {
          src: '/spectogram.gif',
          alt: 'Animated audio spectrogram',
        },
      },
    ],
    links: [
      {
        label: 'Thesis (Uniandes)',
        url: 'https://repositorio.uniandes.edu.co/handle/1992/58861',
      },
      {
        label: 'Talk (YouTube)',
        url: 'https://www.youtube.com/watch?v=ZcpSlVNnq0M&t=2s',
      },
    ],
  },
]

export function findResearchEntry(id) {
  if (!id) return null
  return (
    RESEARCH_WORKS.find(
      (item) => item.id === id || (item.aliases && item.aliases.includes(id))
    ) || null
  )
}

export const SIDE_PROJECTS = [
  {
    slug: 'hips-dont-lie',
    aliases: ['hips', 'perreology'],
    theme: 'hips',
    category: 'Work in progress',
    title: "Hips don't lie, baby!",
    tagline: 'A daily emotion index by country',
    description:
      'Did you know we can use music to measure how hard it was for Argentinians to lose the World Cup? And how much happiness it brought to Spain?',
    heroNote:
      'I analyzed the emotional content of the music streamed in Spain and Argentina during the World Cup to track how each country felt around the final.',
    indexSummary: ['I’m building a daily emotion index by country based on what people listen to.'],
    evidenceType: 'image',
    evidenceImage: '/spectogram.gif',
    evidenceAlt: 'Audio spectrogram of a song from Colombia’s Top 50',
  },
  {
    slug: 'parcheh',
    aliases: ['patch'],
    theme: 'parcheh',
    category: 'Unlock AI collaboration',
    title: 'Parcheh',
    tagline: 'AI helps anyone build. Parcheh helps them build together.',
    description: 'AI helps anyone build. Parcheh helps them build together.',
    heroNote: 'If Figma and GitHub had a kid.',
    links: [
      { label: 'Try Parcheh', url: 'https://parcheh.augi.ca/', external: true },
      { label: 'See Parcheh on GitHub', url: 'https://github.com/lgomezt/parcheh', external: true },
    ],
    evidenceType: 'video',
    evidenceParagraphs: [
      'We started [Futures Lab](https://uwfutureslab.ca/) with Google because we wanted to see what would happen when people from any background could build with AI. We were excited about what that could change about how we learn and work. Across workshops with more than 150 students, we kept seeing the same pattern. **After three weeks, 73% had stopped vibe coding.** On many teams, one person kept building while the others made suggestions.',
      'A student could ask AI to build something on their own. Joining a teammate’s project was harder. How do I get my AI to work on that project? Can I try a different direction and come back to the version everyone’s using? Students who knew GitHub had a way to do that. For many of the others, this was where they stopped building.',
      'That’s why we built Parcheh to plug into the coding tools people already use. You stay in your own AI chat, and your agent can pick up what the team has already built. Whether you start from a blank page or an existing project, everyone sees changes live on the same canvas. You can try a different version while your teammates keep building.',
    ],
    evidenceVideo: {
      src: '/projects/parcheh-demo.mp4',
      poster: '/projects/parcheh-demo-poster.jpg',
      width: 1920,
      height: 1080,
      label: 'Parcheh demo: Lucas and Edith build a drawing app together',
    },
    evidenceImage: '/projects/parcheh-preview.png',
    evidenceAlt: 'A shared Parcheh canvas preview with pen, eraser, star, heart, and sparkle tools',
    evidenceCaption:
      'In the demo, Lucas and Edith use their own coding agents to build the same drawing app.',
  },
]

export function findSideProject(slug) {
  if (!slug) return null
  return (
    SIDE_PROJECTS.find(
      (proj) => proj.slug === slug || (proj.aliases && proj.aliases.includes(slug))
    ) || null
  )
}
