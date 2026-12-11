import React, { useEffect, useState } from 'react';
import { Aperture, ArrowDown, ArrowRight, Bookmark, Clapperboard, Play, Search } from 'lucide-react';
import { getMovies } from './api';

const features = [
  { Icon: Search, title: 'Find a film', text: 'Browse what’s playing or find a title across Hollywood, Bollywood, and Tollywood.' },
  { Icon: Clapperboard, title: 'Watch a trailer', text: 'Get a feel for a film before choosing what to watch next.' },
  { Icon: Bookmark, title: 'Keep a shortlist', text: 'Save favorites and pick up your watch-later list on any device.' },
];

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
    <section className="premiere" id="top" aria-labelledby="premiere-title">
      {featured && <img key={featured.id} className="premiere-backdrop" src={featured.backdrop} alt="" fetchPriority="high" />}
      <div className="premiere-light" aria-hidden="true" />
      <div className="wrap premiere-layout">
        <div className="premiere-copy">
          <h1 id="premiere-title">Your night.<br /><em>Your cinema.</em></h1>
          <p>Find your next film, watch the trailer, and keep a shortlist for later.</p>
          <div className="actions">
            <button className="button primary" onClick={() => onAuth('signup')}><span>Create an account</span><ArrowRight aria-hidden="true" /></button>
            <a className="button quiet" href="#preview">See the preview <ArrowDown aria-hidden="true" /></a>
          </div>
        </div>
        <div className="device-stage" id="preview">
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
    <section className="wrap cinema-about" id="about" aria-labelledby="about-title">
      <h2 id="about-title">From first look<br />to <em>watch later.</em></h2>
      <div className="cinema-features">
        {features.map(({Icon, title, text}, index) => <article className="cinema-feature" key={title}>
          <div className="feature-art" aria-hidden="true">
            {films[index]?.backdrop && <img src={films[index].backdrop} alt="" loading="lazy" />}
            <Icon />
          </div>
          <div className="feature-copy"><h3>{title}</h3><p>{text}</p></div>
        </article>)}
      </div>
    </section>
    <section className="wrap cinema-finale">
      <div><h2>Find your next favorite.</h2><p>Build a watchlist for the films you want to come back to.</p></div>
      <button className="button primary" onClick={() => onAuth('signup')}>Create an account <ArrowRight aria-hidden="true" /></button>
    </section>
  </>;
}
