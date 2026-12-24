import { useLayoutEffect, useRef } from 'react'
import {
  BrowserRouter as Router, Routes, Route, Navigate,
  useLocation, useNavigationType, useSearchParams,
} from 'react-router-dom'
import Home from './pages/Home'
import About from './pages/AboutJourney'
import Research from './pages/Research'
import ResearchPaper from './pages/ResearchPaper'
import ProjectDetail from './pages/ProjectDetail'
import { findPage } from './constants/pages'
import './App.css'

function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  const action = useNavigationType()
  const previous = useRef(null)

  useLayoutEffect(() => {
    document.title = (findPage(pathname) ?? findPage('/')).title
  }, [pathname])

  useLayoutEffect(() => {
    const from = previous.current
    previous.current = pathname
    // About and Mochileros share one scroll position. A change of chapter
    // replaces the URL, while a direct visit starts at the requested scene.
    if (action === 'REPLACE' && [from, pathname].every(path => /^\/(about|mxc)\/?$/.test(path))) return
    if (/^\/mxc\/?$/.test(pathname)) {
      // WebKit can still be sizing the mobile viewport during React's commit.
      const frame = requestAnimationFrame(() => {
        const canyon = document.querySelector('.about-canyon')
        if (canyon) window.scrollTo({ top: canyon.getBoundingClientRect().top + window.scrollY, behavior: 'instant' })
      })
      return () => cancelAnimationFrame(frame)
    }
    const onDesk = pathname === '/' && from === '/'
    const smooth = onDesk && action === 'PUSH' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior = smooth ? 'smooth' : 'instant'
    if (pathname === '/' && (hash === '#side-projects' || hash === '#work')) {
      document.getElementById('side-projects-title')?.focus({ preventScroll: true })
      document.getElementById('side-projects')?.scrollIntoView({ behavior, block: 'start' })
      return
    }
    if (pathname === '/research' && from?.startsWith('/research/')) {
      const entry = document.getElementById(from.split('/').pop())
      if (entry) {
        entry.scrollIntoView({ behavior: 'instant', block: 'center' })
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior })
  }, [pathname, hash, key, action])

  return null
}

function ProjectsRedirect() {
  const [params] = useSearchParams()
  return <Navigate replace to={params.get('filter') === 'published' ? '/research' : '/#side-projects'} />
}

function AppLayout() {
  return (
    <div className="App">
      <ScrollManager />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/mxc" element={<About />} />
        <Route path="/about-copy-preview" element={<About />} />
        <Route path="/research" element={<Research />} />
        <Route path="/research/teaching-the-agent" element={<Navigate to="/research" replace />} />
        <Route path="/research/:id" element={<ResearchPaper />} />
        <Route path="/projects" element={<ProjectsRedirect />} />
        <Route path="/lucas-times/*" element={<Navigate to="/#side-projects" replace />} />
        <Route path="/projects/lucas-times" element={<Navigate to="/#side-projects" replace />} />
        {import.meta.env.DEV && (
          <Route path="/projects/hips-dont-lie-preview" element={<Navigate to="/projects/hips-dont-lie" replace />} />
        )}
        <Route path="/projects/:slug" element={<ProjectDetail />} />
        <Route path="/blog/teaching-the-agent" element={<Navigate to="/research" replace />} />
        <Route path="/blog/:id" element={<ResearchPaper />} />
      </Routes>
    </div>
  )
}

function App() {
  return (
    <Router>
      <AppLayout />
    </Router>
  )
}

export default App
