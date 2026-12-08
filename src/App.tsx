import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { useDocumentMeta } from './lib/useDocumentMeta'
import { useReveal } from './lib/useReveal'
import { About } from './pages/About'
import { Contact } from './pages/Contact'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { ProjectPage } from './pages/Project'
import { Services } from './pages/Services'
import { Work } from './pages/Work'
import { useRouter } from './router'
import { matchRoute, metaFor, type RouteMatch } from './routes'

function Page({ match }: { match: RouteMatch }) {
  switch (match.page) {
    case 'home':
      return <Home />
    case 'work':
      return <Work />
    case 'project':
      return <ProjectPage slug={match.slug} />
    case 'services':
      return <Services />
    case 'about':
      return <About />
    case 'contact':
      return <Contact />
    case 'not-found':
      return <NotFound />
  }
}

export function App() {
  const { location } = useRouter()
  const match = matchRoute(location.pathname)
  useDocumentMeta(metaFor(match, location.pathname))
  useReveal(location.pathname)
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="page" key={location.pathname}>
        <Page match={match} />
      </main>
      <Footer />
    </>
  )
}
