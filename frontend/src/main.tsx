import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Moon, Sun } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import '@fontsource-variable/manrope'
import '@fontsource-variable/golos-text'
import '@fontsource/ibm-plex-mono/500.css'
import './styles.css'
import { Button } from './components/ui/button'
import { Loading } from './components/common'
import { Landing } from './features/landing'

const AuthPage = lazy(() => import('./features/auth-page').then(module => ({ default: module.AuthPage })))
const Workspace = lazy(() => import('./features/workspace').then(module => ({ default: module.Workspace })))

const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })
function initialTheme() {
  try { return localStorage.getItem('cyberlab.theme') === 'light' ? 'light' : 'dark' }
  catch { return 'dark' }
}
function App() {
  const [theme, setTheme] = useState(initialTheme)
  const { pathname, hash } = useLocation()
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('cyberlab.theme', theme) } catch { /* Theme still applies in memory. */ }
  }, [theme])
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  const themeControl = <Button variant="ghost" className="icon-button theme-toggle"
    aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</Button>
  return <><a className="skip-link" href="#main">К основному содержимому</a><Suspense fallback={<Loading />}><Routes>
    <Route path="/" element={<Landing themeControl={themeControl} />} />
    <Route path="/auth" element={<AuthPage themeControl={themeControl} />} />
    <Route path="*" element={<Workspace themeControl={themeControl} />} />
  </Routes></Suspense></>
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}><BrowserRouter><App /></BrowserRouter></QueryClientProvider>,
)
