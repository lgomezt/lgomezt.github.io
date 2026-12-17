import { Link, useLocation } from 'react-router-dom'
import './EditorialNav.css'

export default function EditorialNav({ active = '' }) {
  const location = useLocation()

  const isCurrent = (key) => {
    if (active) return active === key
    if (key === 'research') return location.pathname.startsWith('/research') || location.pathname.startsWith('/blog')
    if (key === 'projects') return location.pathname.startsWith('/projects')
    if (key === 'about') return location.pathname.startsWith('/about')
    return location.pathname === '/'
  }

  return (
    <nav className="editorial-nav" aria-label="Primary">
      <Link to="/" className={`editorial-nav-link ${isCurrent('home') ? 'editorial-nav-link--active' : ''}`}>
        Home
      </Link>
      <Link
        to="/research"
        className={`editorial-nav-link ${isCurrent('research') ? 'editorial-nav-link--active' : ''}`}
        aria-current={isCurrent('research') ? 'page' : undefined}
      >
        Research
      </Link>
      <Link
        to="/#side-projects"
        className={`editorial-nav-link ${isCurrent('projects') ? 'editorial-nav-link--active' : ''}`}
        aria-current={isCurrent('projects') ? 'page' : undefined}
      >
        Projects
      </Link>
      <Link
        to="/about"
        className={`editorial-nav-link ${isCurrent('about') ? 'editorial-nav-link--active' : ''}`}
        aria-current={isCurrent('about') ? 'page' : undefined}
      >
        About me
      </Link>
    </nav>
  )
}
