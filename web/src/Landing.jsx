import React, { useEffect, useRef, useState } from 'react';
import { Aperture, ArrowRight, Bookmark, Clapperboard, Play, Search } from 'lucide-react';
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

  return <section id="about" className="cinema-journey" ref={sequence} aria-label="Explore BoxDome">
    <div className="journey-stage" aria-hidden="true">
      <div className="journey-projection">
        {chapters.map((item, index) => films[index] && <img key={films[index].id} src={films[index].backdrop} alt="" loading="lazy" className={index === chapter ? 'is-current' : ''} />)}
      </div>
      <div className="journey-meter">
        {chapters.map(item => <i key={item.title} />)}
        <span style={{ '--chapter': chapter }} />
      </div>
    </div>
    <div className="wrap journey-chapters">
      {chapters.map(({title, text, Icon}, index) => <article key={title} className="journey-chapter">
        <div className="journey-copy">
          <Icon aria-hidden="true" /><h2>{title}</h2><p>{text}</p>
          {index === 1 && <a className="button quiet" href="#preview">Explore trailers</a>}
          {index === 2 && <button className="button primary" onClick={() => onAuth('signup')}>Create an account <ArrowRight aria-hidden="true" /></button>}
        </div>
      </article>)}
    </div>
  </section>;
}

export function Loading({ children }) {
  return <div className="cinema-loading" role="status"><Aperture aria-hidden="true" /><span>{children}</span></div>;
}

export default function Landing({ onAuth, Trailer }) {
  const [films, setFilms] = useState([]);
  const [selected, setSelected] = useState(0);
  const featured = films[selected];
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);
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
    <section className="screen-opening" id="top" aria-labelledby="premiere-title">
      {featured && <img className="screen-opening-art" src={featured.backdrop} alt="" fetchPriority="high" />}
      <div className="screen-opening-content wrap">
        <h1 id="premiere-title">Box<span>Dome</span></h1>
        <p>Find your next film. Watch the trailer. Save it for later.</p>
        <div className="actions">
          <a className="button primary screen-enter" href="#about"><Play aria-hidden="true" /> Enter BoxDome</a>
          <a className="button quiet" href="#preview">Skip to trailers <ArrowRight aria-hidden="true" /></a>
        </div>
      </div>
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
            <div className={`device-display${playing ? ' is-playing' : ''}`}>
              {featured && <img src={featured.backdrop} alt="" />}
              {playing && featured ? <div className="device-playback"><Trailer movie={featured} /><button className="button quiet" onClick={() => setPlaying(false)}>Close trailer</button></div> : loading ? <Loading>Loading preview…</Loading> : featured ? <div className="device-film">
                <strong>{featured.title}</strong>
                <button className="button primary" onClick={() => setPlaying(true)}><Play aria-hidden="true" /> Watch trailer</button>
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
        {films.map((film, index) => <button key={film.id} className="premiere-frame" aria-pressed={selected === index} onClick={() => { setSelected(index); setPlaying(false); }}>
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
