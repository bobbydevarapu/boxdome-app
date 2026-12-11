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
  const [featured, setFeatured] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    getMovies('/movie/now_playing', {}, request.signal).then(movies => {
      setFeatured(movies.find(movie => movie.backdrop) || null);
    }).catch(() => {}).finally(() => {
      if (!request.signal.aborted) setLoading(false);
    });
    return () => request.abort();
  }, []);

  return <>
    <section className="premiere" id="top" aria-labelledby="premiere-title">
      {featured && <img className="premiere-backdrop" src={featured.backdrop} alt="" />}
      <div className="premiere-light" aria-hidden="true" />
      <div className="wrap premiere-layout">
        <div className="premiere-copy">
          <h1 id="premiere-title">Make it a<br /><em>movie night.</em></h1>
          <p>Find your next film, watch the trailer, and keep a shortlist for later.</p>
          <div className="actions">
            <button className="button primary" onClick={() => onAuth('signup')}>Create an account <ArrowRight aria-hidden="true" /></button>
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
    </section>
    <section className="wrap cinema-about" id="about" aria-labelledby="about-title">
      <h2 id="about-title">Discover, preview, save</h2>
      <div className="cinema-features">
        {features.map(({Icon, title, text}) => <article className="cinema-feature" key={title}>
          <Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p>
        </article>)}
      </div>
    </section>
  </>;
}
