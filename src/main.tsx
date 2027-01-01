import { RouteBoundary } from './ui/RouteBoundary'
import { updateMetadata } from './metadata'
import { Launch } from './share/launch'
import { readHash } from './share/format'
import './share/tools.css'
import {
  useMemo,
  StrictMode,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { Icon, Tool } from './ui/Controls'
const Experiment = lazy(() => import('./merge/Experiment'))
import { example, labPath } from './merge/model'
const Home = lazy(() => import('./pages/Home'))
const Guide = lazy(() => import('./pages/Info').then((m) => ({ default: m.Guide })))
const About = lazy(() => import('./pages/Info').then((m) => ({ default: m.About })))
const NotFound = lazy(() => import('./pages/Info').then((m) => ({ default: m.NotFound })))
import './palette.css'
import './style.css'
import './library/library.css'
import './refine.css'

import type { DataSet } from './simulation/dataset'
import type { AlgorithmId } from './library/catalog'
import { algorithms, libraryPath } from './library/catalog'
const Library = lazy(() => import('./library/Library'))

import type { Board } from './graph/board'
import type { Data, Source, Settings } from './ml/model'
import type { MLId } from './library/catalog'
const Compare = lazy(() => import('./compare/Compare'))
const MachineLab = lazy(() => import('./ml/MachineLab'))
const GraphLab = lazy(() => import('./graph/GraphLab'))
const ArrayLab = lazy(() => import('./arrays/ArrayLab'))

const base = import.meta.env.BASE_URL
const links = [
  { to: '/', name: 'Khám phá' },
  { to: libraryPath, name: 'Thư viện' },
  { to: labPath, name: 'Thực nghiệm' },
  { to: '/huong-dan', name: 'Hướng dẫn' },
  { to: '/gioi-thieu', name: 'Giới thiệu' },
]

function Logo({ light }: { light: boolean }) {
  return (
    <Link to="/" className="brand" aria-label="NVDUY LAB · Trang chủ">
      <img
        src={base + 'brand/logo-' + (light ? 'light' : 'dark') + '.svg'}
        alt="nvduy.lab"
        width="5333"
        height="1000"
      />
    </Link>
  )
}
function Header({ light, switchTheme }: { light: boolean; switchTheme: () => void }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  const location = useLocation()
  const activeLab = algorithms.find(
    (item) => item.path === location.pathname.replace(/\/$/, '').toLowerCase(),
  )
  const [recent, setRecent] = useState(labPath)
  useLayoutEffect(() => {
    if (location.pathname === '/so-sanh') setRecent(location.pathname + location.search)
    else if (activeLab) setRecent(activeLab.path)
  }, [activeLab, location.pathname, location.search])
  useLayoutEffect(() => setOpen(false), [location])
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    const desktop = matchMedia('(min-width: 761px)')
    const close = () => setOpen(false)
    desktop.addEventListener('change', close)
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      desktop.removeEventListener('change', close)
      document.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  return (
    <header ref={header}>
      <div className="wrap flex">
        <Logo light={light} />
        <button
          ref={button}
          className="btn icon hamburger"
          type="button"
          aria-controls="navigation"
          aria-expanded={open}
          aria-label={open ? 'Đóng menu' : 'Mở menu'}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? 'close' : 'menu'} />
        </button>
        <nav aria-label="Điều hướng chính" id="navigation" className={open ? 'open' : ''}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to === labPath ? recent : l.to} end>
              {l.name}
            </NavLink>
          ))}
        </nav>
        <div className="theme">
          <Tool
            name={light ? 'moon' : 'sun'}
            label={light ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
            onClick={switchTheme}
          />
        </div>
      </div>
    </header>
  )
}
function App() {
  const [samples, saveSamples] = useState<Partial<Record<Source, Data>>>({})
  const [params, saveParams] = useState<Partial<Record<MLId, Settings>>>({})
  const [board, setBoard] = useState<Board>()
  const [goals, setGoals] = useState<Partial<Record<AlgorithmId, number>>>({})
  const [inputs, setInputs] = useState<Partial<Record<AlgorithmId, DataSet>>>({})
  const save = (id: AlgorithmId) => (next: DataSet) => setInputs((map) => ({ ...map, [id]: next }))
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === 'light')
  const location = useLocation()
  const request = useMemo(() => {
    if (!location.hash.startsWith('#lab=')) return null
    try {
      return { snapshot: readHash(location.hash, location.pathname), key: location.key }
    } catch {
      return { snapshot: null, key: location.key }
    }
  }, [location.key, location.hash, location.pathname])
  const [applied, mark] = useState<typeof request>(null)
  const [revision, restart] = useState(0)
  const session = request?.snapshot ?? null
  if (request !== applied) {
    mark(request)
    if (session) {
      restart(revision + 1)
      if (session.mode === 'lab') {
        const id = session.picks[0]
        if (session.goal !== undefined) setGoals({ ...goals, [id]: session.goal })
        if (session.numbers) save(id)(session.numbers)
        if (session.board) setBoard(session.board)
        if (session.settings && session.data) {
          saveSamples({ ...samples, [session.group]: session.data })
          saveParams({ ...params, [id]: session.settings })
        }
      }
    }
  }
  const main = useRef<HTMLElement>(null)
  const previous = useRef(location)
  useLayoutEffect(() => {
    updateMetadata(location.pathname)
    if (previous.current.pathname !== location.pathname) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      main.current?.focus({ preventScroll: true })
      previous.current = location
    }
  }, [location])
  function switchTheme() {
    const next = light ? 'dark' : 'light'
    document.documentElement.dataset.theme = next
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', light ? '#0B0E0F' : '#F8FAF8')
    setLight(!light)
    try {
      localStorage.setItem('nvduy-lab.theme', next)
    } catch {
      /* Trình duyệt có thể chặn lưu tuỳ chọn. */
    }
  }
  return (
    <>
      <a className="skip" href="#content">
        Đến nội dung chính
      </a>
      <Header light={light} switchTheme={switchTheme} />
      <main id="content" tabIndex={-1} ref={main}>
        {request && !session && (
          <div className="wrap invalid-link" role="alert">
            Liên kết thí nghiệm không hợp lệ. Lab đã bỏ qua dữ liệu đính kèm.
          </div>
        )}
        <RouteBoundary path={location.pathname}>
          <Launch.Provider value={session}>
            <Suspense
              fallback={
                <div className="wrap route-wait" role="status">
                  Đang tải…
                </div>
              }
            >
              <Routes key={revision}>
                <Route path="/" element={<Home save={save('merge-sort')} />} />
                <Route
                  path={labPath}
                  element={
                    <Experiment
                      data={inputs['merge-sort'] ?? { values: example }}
                      apply={save('merge-sort')}
                    />
                  }
                />
                <Route path={libraryPath} element={<Library />} />
                <Route
                  path="/so-sanh"
                  element={
                    <Suspense
                      fallback={
                        <p className="wrap reading" role="status">
                          Đang mở bảng so sánh…
                        </p>
                      }
                    >
                      <Compare shared={{ board, inputs, samples, params }} />
                    </Suspense>
                  }
                />
                {algorithms.map((item) =>
                  item.id === 'merge-sort' ? null : (
                    <Route
                      key={item.id}
                      path={item.path}
                      element={
                        <Suspense
                          fallback={
                            <p className="wrap reading" role="status">
                              Đang mở {item.name}…
                            </p>
                          }
                        >
                          {item.topic === 'ml' ? (
                            <MachineLab
                              key={item.id}
                              item={item}
                              samples={samples}
                              params={params[item.id]}
                              apply={(source, data) =>
                                saveSamples((old) => ({ ...old, [source]: data }))
                              }
                              configure={(next) =>
                                saveParams((old) => ({ ...old, [item.id]: next }))
                              }
                            />
                          ) : item.topic === 'graph' ? (
                            <GraphLab item={item} data={board} apply={setBoard} />
                          ) : (
                            <ArrayLab
                              key={item.id}
                              item={item}
                              data={inputs[item.id]}
                              goal={goals[item.id]}
                              setGoal={(value) => setGoals((old) => ({ ...old, [item.id]: value }))}
                              apply={save(item.id)}
                            />
                          )}
                        </Suspense>
                      }
                    />
                  ),
                )}
                <Route path="/huong-dan" element={<Guide />} />
                <Route path="/gioi-thieu" element={<About light={light} />} />
                <Route path="/index.html" element={<Navigate to="/" replace />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Launch.Provider>
        </RouteBoundary>
      </main>
      <footer>
        <div className="wrap flex between">
          <Logo light={light} />
          <small>Nguyễn Vũ Duy · Phòng thí nghiệm thuật toán</small>
          <button
            type="button"
            className="to-top flex"
            onClick={() => {
              window.scrollTo({ top: 0 })
              document
                .querySelector<HTMLAnchorElement>('header .brand')
                ?.focus({ preventScroll: true })
            }}
          >
            Lên đầu trang <Icon name="up" />
          </button>
        </div>
      </footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={base.slice(0, -1) || '/'}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
