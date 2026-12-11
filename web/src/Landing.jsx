import React, { useEffect, useRef, useState } from 'react';
import { Aperture, ArrowRight, ArrowUpRight, Bookmark, Clapperboard, Play, Search } from 'lucide-react';
import { getMovies } from './api';

const chapters = [
  { title: 'Find a film.', text: 'Explore what’s playing across Hollywood, Bollywood, and Tollywood.', Icon: Search },
  { title: 'Watch the trailer.', text: 'See a preview before you decide what’s on tonight.', Icon: Clapperboard },
  { title: 'Save it for later.', text: 'Keep favorites and future movie nights in your personal library.', Icon: Bookmark },
];

function CinemaJourney({ films, onAuth }) {
  const sequence = useRef(null);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const section = sequence.current;
    const panels = [...section.querySelectorAll('.journey-chapter')];
    let frame = 0;

    function update() {
      frame = 0;
      const line = window.innerHeight * .60;
      const active = panels.reduce((index, panel, candidate) =>
        panel.getBoundingClientRect().top <= line ? candidate : index, 0);
      const bounds = panels[active].getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (line - bounds.top) / bounds.height));
      section.style.setProperty('--journey-scale', String(1 + progress * .12));
      section.style.setProperty('--journey-shift', `${progress * -3}%`);
      section.style.setProperty('--scope-angle', `${active * 100 + progress * 100}deg`);
      setChapter(active);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <section id="about" className={`cinema-journey side-${chapter % 2}`} ref={sequence} aria-label="Explore BoxDome">
    <div className="journey-stage">
      <div className="journey-projection" aria-hidden="true">
        {chapters.map((item, index) => films[index] && <img key={films[index].id} src={films[index].backdrop} alt="" loading="lazy" className={index === chapter ? 'is-current' : ''} />)}
      </div>
      <div className="orbital-scope" aria-hidden="true"><i /><i /><i /></div>
      <nav className="journey-meter" aria-label="Story chapters">
        {chapters.map((item, index) => <a key={item.title} href={`#story-${index + 1}`} aria-label={item.title} aria-current={index === chapter ? 'step' : undefined} />)}
      </nav>
    </div>
    <div className="wrap journey-chapters">
      {chapters.map(({title, text, Icon}, index) => <article key={title} className="journey-chapter" id={`story-${index + 1}`}>
        <div className="journey-copy">
          <Icon aria-hidden="true" /><h2>{title}</h2><p>{text}</p>
          {films[index] && <div className="chapter-film"><img src={films[index].poster || films[index].backdrop} alt="" loading="lazy" /><span>{films[index].title}</span></div>}
          {index === 1 && <a className="button quiet" href="#preview">Explore trailers <ArrowUpRight aria-hidden="true" /></a>}
          {index === 2 && <button className="button primary" onClick={() => onAuth('signup')}>Create an account <ArrowRight aria-hidden="true" /></button>}
        </div>
      </article>)}
    </div>
  </section>;
}

export function Loading({ children }) {
  return <div className="cinema-loading" role="status"><Aperture aria-hidden="true" /><span>{children}</span></div>;
}

export default function Landing({ onAuth, onTrailer }) {
  const [intro, setIntro] = useState(() => {
    if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try { return !sessionStorage.getItem('boxdome-intro-seen'); } catch { return false; }
  });
  useEffect(() => {
    if (!intro) return;
    function dismiss(event) {
      if (event && event.key !== 'Escape') return;
      try { sessionStorage.setItem('boxdome-intro-seen', '1'); } catch { /* storage can be disabled */ }
      setIntro(false);
    }
    const timer = setTimeout(dismiss, 1650);
    window.addEventListener('keydown', dismiss);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', dismiss);
    };
  }, [intro]);
  const [films, setFilms] = useState([]);
  const [selected, setSelected] = useState(0);
  const featured = films[selected];
  const [loading, setLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [opening, setOpening] = useState(false);
  const openingTimer = useRef(0);
  const hero = films[heroIndex];
  useEffect(() => () => clearTimeout(openingTimer.current), []);
  useEffect(() => {
    if (films.length < 2 || paused) return;
    const timer = setInterval(() => {
      if (!document.hidden && window.scrollY < window.innerHeight * .6 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setHeroIndex(index => (index + 1) % films.length);
      }
    }, 6500);
    return () => clearInterval(timer);
  }, [films.length, paused]);

  function enter(event) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    clearTimeout(openingTimer.current);
    setOpening(true);
    openingTimer.current = setTimeout(() => {
      setOpening(false);
      window.location.hash = 'about';
    }, 650);
  }
  useEffect(() => {
    const request = new AbortController();
    getMovies('/movie/now_playing', {}, request.signal).then(movies => {
      setFilms(movies.filter(movie => movie.backdrop).slice(0, 4));
    }).catch(() => {}).finally(() => {
      if (!request.signal.aborted) setLoading(false);
    });
    return () => request.abort();
  }, []);

  return <>
    {intro && <div className="brand-intro" role="status">
      <span className="visually-hidden">Opening BoxDome</span>
      <div className="intro-wordmark" aria-hidden="true"><span>Box</span><span>Dome</span></div>
      <Aperture aria-hidden="true" />
    </div>}
    <section className="screen-opening" id="top" aria-labelledby="premiere-title">
      {hero && <img key={hero.id} className="screen-opening-art" src={hero.backdrop} alt="" fetchPriority="high" />}
      {opening && <div className="scope-loader" role="status"><Aperture aria-hidden="true" /><span className="visually-hidden">Opening BoxDome</span></div>}
      <div className="screen-opening-content wrap">
        <h1 id="premiere-title">Find your next<br />favorite film.</h1>
        <p>Discover movies, watch trailers, and build your watchlist.</p>
        <div className="actions">
          <a className="button primary screen-enter" href="#about" onClick={enter}>Explore the experience <ArrowUpRight aria-hidden="true" /></a>
          <button className="button quiet" onClick={() => onAuth('signup')}>Create an account <ArrowUpRight aria-hidden="true" /></button>
        </div>
      </div>
      {films.length > 1 && <div className="opening-reel"><span>{hero?.title}</span><div>{films.map((film, index) => <button type="button" key={film.id} aria-pressed={heroIndex === index} aria-label={`Feature ${film.title}`} onClick={() => { setHeroIndex(index); setPaused(true); }} />)}</div><button type="button" className="reel-pause" onClick={() => setPaused(value => !value)}>{paused ? 'Resume' : 'Pause'}</button></div>}
    </section>
    <CinemaJourney films={films} onAuth={onAuth} />
    <section className="premiere theater-preview" id="preview" aria-labelledby="trailer-title">
      <div className="premiere-light" aria-hidden="true" />
      <div className="wrap premiere-layout">
        <div className="premiere-copy">
          <h2 id="trailer-title">The trailer room</h2>
          <p>Select a film and watch its trailer.</p>
        </div>
        <div className="device-stage">
          <div className="device-laptop">
            <div className="device-display">
              {featured && <img src={featured.backdrop} alt="" />}
              {loading ? <Loading>Loading preview…</Loading> : featured ? <div className="device-film">
                <strong>{featured.title}</strong>
                <button className="button primary" onClick={() => onTrailer(featured)}><Play aria-hidden="true" /> Watch trailer</button>
              </div> : <div className="device-film"><span>Trailer preview unavailable</span></div>}
            </div>
            <div className="device-base" aria-hidden="true" />
          </div>
          <div className="device-phone" aria-hidden="true">
            {featured?.poster && <img src={featured.poster} alt="" />}
            <Aperture />
          </div>
        </div>
      </div>
      {films.length > 1 && <div className="wrap premiere-strip" aria-label="Choose a featured trailer">
        {films.map((film, index) => <button key={film.id} className="premiere-frame" aria-pressed={selected === index} onClick={() => { setSelected(index); }}>
          <img src={film.backdrop} alt="" loading="lazy" /><span>{film.title}</span>
        </button>)}
      </div>}
    </section>
    <section className="wrap cinema-finale">
      <div><h2>Find your next favorite.</h2><p>Build a watchlist for the films you want to come back to.</p></div>
      <button className="button primary" onClick={() => onAuth('signup')}>Create an account <ArrowRight aria-hidden="true" /></button>
    </section>
  </>;
}
