import React, { useEffect, useRef, useState } from 'react';
import { api, catalog, getMovies, getTrailer } from './api';
import { Aperture, Bookmark, Clapperboard, House, Info, LogIn, LogOut, UserPlus, UserRound, Search, Heart, X, Menu, Download, Sparkles } from 'lucide-react';
import Landing, { Loading } from './Landing.jsx';
import { Scene, Shelf } from './Scene.jsx';
import { Icon } from './Icon.jsx';
import { AuthForm, Dialog, Profile } from './Account.jsx';

function Brand() {
  return <a href="/" className="brand" aria-label="BoxDome home"><span className="brand-emblem"><Aperture aria-hidden="true" /></span><span>BoxDome</span></a>;
}

function Footer() {
  return <footer><div className="wrap footer-inner">
    <nav aria-label="Social links">
      <a href="https://bobbyd.vercel.app/" aria-label="Bobby’s portfolio" title="Bobby’s portfolio"><span className="footer-monogram" aria-hidden="true">BD</span></a>
      <a href="https://github.com/bobbydevarapu" aria-label="GitHub" title="GitHub"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.86c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03a9.58 9.58 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" /></svg></a>
      <a href="https://www.linkedin.com/in/bobbydevarapu/" aria-label="LinkedIn" title="LinkedIn"><span className="footer-in" aria-hidden="true">in</span></a>
      <a href="https://www.instagram.com/bobby_devarapu/" aria-label="Instagram" title="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.7" r="1" fill="currentColor" stroke="none" /></svg></a>
    </nav>
    <p>Movie data provided by <a href="https://www.themoviedb.org/">TMDB</a>.</p>
  </div></footer>;
}

function Trailer({ movie }) {
  const [result, setResult] = useState({ loading: true });
  useEffect(() => {
    const request = new AbortController();
    getTrailer(movie.id, request.signal).then(key => {
      if (request.signal.aborted) return;
      setResult({ key });
    }).catch(error => {
      if (error.name !== 'AbortError') setResult({ error: error.message });
    });
    return () => request.abort();
  }, [movie.id]);
  if (result.loading) return <Loading>Finding a trailer…</Loading>;
  if (!result.key) return <p role="status">{result.error || 'No trailer is available for this film.'}</p>;
  return <div className="trailer-player"><iframe className="trailer" title={`${movie.title} trailer`} src={`https://www.youtube-nocookie.com/embed/${result.key}?autoplay=1&playsinline=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /><a className="trailer-external" href={`https://www.youtube.com/watch?v=${result.key}`} target="_blank" rel="noreferrer">Open on YouTube <Icon name="external" /></a></div>;
}

function Discovery({ onDetails, onTrailer }) {
  const [sections, setSections] = useState({});
  const [refresh, setRefresh] = useState(0);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState({});

  useEffect(() => {
    const request = new AbortController();
    for (const [id, , path, params] of catalog) {
      getMovies(path, params, request.signal).then(movies => {
        setSections(current => ({ ...current, [id]: { movies } }));
      }).catch(error => {
        if (error.name !== 'AbortError') setSections(current => ({ ...current, [id]: { error: error.message } }));
      });
    }
    return () => request.abort();
  }, [refresh]);

  useEffect(() => {
    if (!search) return;
    const request = new AbortController();
    getMovies('/search/movie', { query: search }, request.signal).then(movies => setResults({ movies })).catch(error => {
      if (error.name !== 'AbortError') setResults({ error: error.message });
    });
    return () => request.abort();
  }, [search]);

  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    if (value !== search) {
      setResults({});
      setSearch(value);
    }
    requestAnimationFrame(() => document.getElementById('film-search-results')?.scrollIntoView({ block: 'start' }));
  }

  return <>
    {!sections.now && <Loading>Loading featured films…</Loading>}
    <Scene movies={sections.now?.movies?.filter(movie => movie.backdrop && movie.poster).slice(0, 5) || []} onTrailer={onTrailer} onDetails={onDetails} />
    <div className="wrap discovery" id="browse">
      <div className="discover-title"><h2>Browse movies</h2></div>
      <div className="discover-bar">
        <form className="search" onSubmit={submitSearch} role="search">
          <label htmlFor="movie-search" className="visually-hidden">Movie title</label>
          <input id="movie-search" type="search" value={query} placeholder="Search movies" onChange={event => {
            setQuery(event.target.value);
            if (!event.target.value.trim()) setSearch('');
          }} />
          <button className="button primary"><Search aria-hidden="true" /> Search</button>
        </form>
        <nav className="categories" aria-label="Movie categories">
          {catalog.map(([id, title]) => <a key={id} href={`#${id}`}>{title}</a>)}
        </nav>
      </div>
      {search && <Shelf id="film-search-results" title={`Results for “${search}”`} movies={results.movies} message={results.error || (results.movies ? 'No movies matched this title.' : 'Searching…')} onSelect={onDetails} />}
      {Object.values(sections).some(section => section.error) && <button className="button quiet" onClick={() => { setSections({}); setRefresh(count => count + 1); }}>Retry movie catalog</button>}
      {catalog.map(([id, title]) => <Shelf key={id} id={id} title={title} movies={sections[id]?.movies} message={sections[id]?.error || (sections[id]?.movies ? 'No movies available.' : 'Loading movies…')} onSelect={onDetails} />)}
    </div>
  </>;
}

function Library({ token, user, setUser, onDetails, refresh, tab }) {
  const [list, setList] = useState({});
  useEffect(() => {
    if (!token || tab !== 'wishlist') return;
    const request = new AbortController();
    setList({});
    api('wishlist', { token, signal: request.signal }).then(data => {
      const items = data.wishlist || [];
      setList({ movies: items.map(item => ({ id: item.movieId, title: item.movieTitle, poster: item.movieImg })) });
    }).catch(error => {
      if (error.name !== 'AbortError') setList({ error: error.message });
    });
    return () => request.abort();
  }, [token, tab, refresh]);

  return <section className="wrap library">
    <div className="library-heading">
      <div className="library-symbol"><Aperture aria-hidden="true" /></div>
      <h1>{tab === 'profile' ? 'Profile' : 'Favorites'}</h1>
      <p>{tab === 'profile' ? 'Update your account details and password.' : 'Find all the films you’ve saved.'}</p>
    </div>
    {tab === 'profile' ? <Profile token={token} user={user} onProfile={setUser} /> :
      <Shelf id="wishlist" title="Saved films" movies={list.movies} message={list.error || (list.movies ? 'You haven’t saved any films yet.' : 'Loading your films…')} onSelect={movie => onDetails(movie, 'wishlist')} />}
  </section>;
}

const sessionMessageKey = 'boxdome-session-message';

function DownloadOptions() {
  const [choice, setChoice] = useState({ quality: '', count: 0 });
  return <details className="download-options">
    <summary><Download aria-hidden="true" /> Download options</summary>
    <div className="download-qualities" role="group" aria-label="Download quality">
      {['144p', '360p', '720p', '1080p'].map(quality => (
        <button type="button" className="button quiet" key={quality} aria-pressed={choice.quality === quality}
          onClick={() => setChoice(previous => ({ quality, count: previous.count + 1 }))}>{quality}</button>
      ))}
    </div>
    <div role="status" className="download-feedback">
      {choice.quality && <p key={choice.count}><Sparkles aria-hidden="true" /> {choice.quality} · Coming soon</p>}
    </div>
  </details>;
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [modal, setModal] = useState(null);
  const [status, setStatus] = useState(() => sessionStorage.getItem(sessionMessageKey) || '');

  useEffect(() => { sessionStorage.removeItem(sessionMessageKey); }, []);
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 6000);
    return () => clearTimeout(timer);
  }, [status]);
  const [refresh, setRefresh] = useState(0);
  const path = window.location.pathname;
  const libraryPage = ['/dashboard.html', '/library'].includes(path);
  const tab = new URLSearchParams(window.location.search).get('view') === 'profile' ? 'profile' : 'wishlist';
  const [section, setSection] = useState('top');
  const destination = useRef('');
  const destinationTimer = useRef(0);
  const [docked, setDocked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const regions = libraryPage ? [] : token ? ['browse'] : ['about', 'preview'];

    function update() {
      frame = 0;
      const line = window.innerHeight * .42;
      let current = 'top';
      for (const id of regions) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= line) current = id;
      }
      setSection(destination.current || current);
      setDocked(window.scrollY > 150);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function completeNavigation() {
      if (!destination.current) return;
      destination.current = '';
      clearTimeout(destinationTimer.current);
      schedule();
    }

    update();
    const events = ['scroll', 'resize', 'hashchange', 'popstate'];
    events.forEach(event => window.addEventListener(event, schedule, { passive: true }));
    window.addEventListener('scrollend', completeNavigation);
    window.addEventListener('wheel', completeNavigation, { passive: true });
    window.addEventListener('touchstart', completeNavigation, { passive: true });
    const resize = new ResizeObserver(schedule);
    const main = document.querySelector('main');
    if (main) resize.observe(main);
    return () => {
      events.forEach(event => window.removeEventListener(event, schedule));
      window.removeEventListener('scrollend', completeNavigation);
      window.removeEventListener('wheel', completeNavigation);
      window.removeEventListener('touchstart', completeNavigation);
      clearTimeout(destinationTimer.current);
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [token, libraryPage]);

  useEffect(() => {
    document.title = token
      ? (libraryPage ? 'My Library | BoxDome' : 'Discover Movies | BoxDome')
      : 'BoxDome | Movie Trailers & Watchlists';
    if (!token && (libraryPage || path === '/home')) window.location.replace('/');
    else if (token && (path === '/' || path === '/index.html')) window.location.replace('/home');
  }, [token, libraryPage, path]);

  const logout = () => endSession('Logged out. You’re back on the landing page.');

  function endSession(message) {
    sessionStorage.setItem(sessionMessageKey, message);
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    window.location.replace('/');
  }

  useEffect(() => {
    if (!token) return;
    const request = new AbortController();
    api('user', { token, signal: request.signal }).then(setUser).catch(error => {
      if (error.status === 401) endSession('Your session expired. Log in again to continue.');
      else if (error.name !== 'AbortError') setStatus(error.message);
    });
    return () => request.abort();
  }, [token]);

  const showAuth = (mode, pending) => {
    setMenuOpen(false);
    setModal({ type: 'auth', mode, pending });
  };
  const showDetails = (movie, list) => setModal({ type: 'details', movie, list });
  const showTrailer = (movie) => setModal({ type: 'trailer', movie });

  async function save(movie, list, session = token) {
    if (!session) { showAuth('login', { movie, list }); return; }
    try {
      await api(list, {
        token: session, method: 'POST',
        body: { movieId: String(movie.id), movieTitle: movie.title, movieImg: movie.poster || '/boxdome.svg' },
      });
      setModal(null);
      setStatus(`Added ${movie.title} to favorites.`);
      setRefresh(value => value + 1);
    } catch (error) { setStatus(error.message); }
  }

  async function remove(movie, list) {
    try {
      await api(list, { token, method: 'DELETE', body: { movieId: String(movie.id) } });
      setModal(null);
      setStatus(`Removed ${movie.title}.`);
      setRefresh(value => value + 1);
    } catch (error) { setStatus(error.message); }
  }

  function sessionStarted(value) {
    localStorage.setItem('token', value);
    setToken(value);
    setModal(null);
    if (modal.pending) save(modal.pending.movie, modal.pending.list, value);
    else {
      sessionStorage.setItem(sessionMessageKey, modal.mode === 'signup'
        ? 'Account created. Welcome to BoxDome!'
        : 'Logged in. Welcome back to BoxDome!');
      window.location.replace('/home');
    }
  }

  return <>
    <header className="cinema-header">
      <div className="wrap cinema-header-inner"><Brand /></div>
      <button className={`mobile-dock-toggle${docked ? ' near-bottom' : ''}`} type="button" aria-controls="main-dock" aria-expanded={menuOpen} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMenuOpen(open => !open)} onKeyDown={event => {
        if (event.key === 'Escape') setMenuOpen(false);
      }}>
        {docked ? (menuOpen ? <X aria-hidden="true" /> : <span className="dock-trigger-dot" aria-hidden="true" />) : <>
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}{menuOpen ? 'Close' : 'Menu'}
        </>}
      </button>
      <nav id="main-dock" className={`cinema-nav${!token ? ' public-dock' : libraryPage ? '' : ' signed-home-dock'}${docked ? ' is-docked' : ''}${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation" onClick={event => {
        const control = event.target.closest('a, button');
        if (!control) return;
        setMenuOpen(false);
        if (!control.hash || control.pathname !== path || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const id = control.hash.slice(1);
        if (!document.getElementById(id)) return;
        destination.current = id;
        setSection(id);
        clearTimeout(destinationTimer.current);
        destinationTimer.current = setTimeout(() => {
          destination.current = '';
          window.dispatchEvent(new Event('scroll'));
        }, 1300);
      }} onKeyDown={event => {
        if (event.key === 'Escape' && menuOpen) { setMenuOpen(false); document.querySelector('.mobile-dock-toggle')?.focus(); }
      }}>
        <a href={libraryPage ? '/home' : '#top'} className="cinema-nav-item" aria-current={!libraryPage && section === 'top' ? 'page' : undefined}><House aria-hidden="true" /><span>Home</span></a>
        {token ? libraryPage ? <>
          <a href="/library" className="cinema-nav-item" aria-current={tab === 'wishlist' ? 'page' : undefined}><Heart aria-hidden="true" /><span>Favorites</span></a>
          <a href="/library?view=profile" className="cinema-nav-item" aria-current={tab === 'profile' ? 'page' : undefined}><UserRound aria-hidden="true" /><span>Profile</span></a>
          <button type="button" className="cinema-nav-item" onClick={logout}><LogOut aria-hidden="true" /><span>Log out</span></button>
        </> : <>
          <a href="/home#browse" className="cinema-nav-item" aria-current={section === 'browse' ? 'location' : undefined}><Clapperboard aria-hidden="true" /><span>Browse</span></a>
          <a href="/library" className="cinema-nav-item"><Bookmark aria-hidden="true" /><span>Library</span></a>
          <a href="/library?view=profile" className="cinema-nav-item mobile-profile-link"><UserRound aria-hidden="true" /><span>Profile</span></a>
          <button type="button" className="cinema-nav-item" onClick={logout}><LogOut aria-hidden="true" /><span>Log out</span></button>
        </> : <>
          <a href="#preview" className="cinema-nav-item" aria-current={section === 'preview' ? 'location' : undefined}><Clapperboard aria-hidden="true" /><span>Preview</span></a>
          <a href="#about" className="cinema-nav-item" aria-current={section === 'about' ? 'location' : undefined}><Info aria-hidden="true" /><span>About</span></a>
          <button type="button" className="cinema-nav-item" onClick={() => showAuth('login')}><LogIn aria-hidden="true" /><span>Log in</span></button>
          <button type="button" className="cinema-nav-item" onClick={() => showAuth('signup')}><UserPlus aria-hidden="true" /><span>Sign up</span></button>
        </>}
      </nav>
    </header>
    <main id={token && !libraryPage ? 'top' : undefined}>
      {!token ? <Landing onAuth={showAuth} onTrailer={showTrailer} /> : libraryPage ?
        <Library token={token} user={user} setUser={setUser} onDetails={showDetails} refresh={refresh} tab={tab} /> :
        <Discovery onDetails={showDetails} onTrailer={showTrailer} />}
    </main>
    <Footer />
    {status && <aside className="notice"><p role="status">{status}</p><button type="button" className="icon-button" onClick={() => setStatus('')} aria-label="Dismiss message">×</button></aside>}
    {modal && <Dialog title={modal.type === 'auth' ? (modal.mode === 'login' ? 'Log in' : 'Create your account') : modal.movie.title} onClose={() => setModal(null)} wide={modal.type === 'trailer'}>
      {modal.type === 'auth' && <AuthForm key={modal.mode} mode={modal.mode} setMode={mode => showAuth(mode, modal.pending)} onSession={sessionStarted} />}
      {modal.type === 'trailer' && <Trailer key={modal.movie.id} movie={modal.movie} />}
      {modal.type === 'details' && <div className="movie-detail-body">
        <div className="movie-detail-summary">
          {modal.movie.poster && <img className="detail-poster" src={modal.movie.poster} alt="" />}
          {modal.movie.description && <p>{modal.movie.description}</p>}
        </div>
        <div className="movie-detail-actions">
          <button className="button primary" onClick={() => showTrailer(modal.movie)}><Icon name="play" /> Watch trailer</button>
          {modal.list ? <button className="button quiet" onClick={() => remove(modal.movie, modal.list)}><Heart aria-hidden="true" /> Remove from favorites</button> :
            <button className="button quiet" onClick={() => save(modal.movie, 'wishlist')}><Heart aria-hidden="true" /> Add to favorites</button>}
        </div>
        <DownloadOptions key={modal.movie.id} />
        <a className="movie-detail-source" href={`https://www.themoviedb.org/movie/${encodeURIComponent(modal.movie.id)}`} target="_blank" rel="noreferrer">View on TMDB <Icon name="external" /></a>
      </div>}
    </Dialog>}
  </>;
}
