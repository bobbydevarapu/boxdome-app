import React, { useState } from 'react';

function tilt(event) {
  if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stage = event.currentTarget;
  const rect = stage.getBoundingClientRect();
  stage.style.setProperty('--turn-x', `${(0.5 - (event.clientY - rect.top) / rect.height) * 7}deg`);
  stage.style.setProperty('--turn-y', `${((event.clientX - rect.left) / rect.width - 0.5) * 9}deg`);
}

export function Scene({ movies, onTrailer, onDetails }) {
  const [index, setIndex] = useState(0);
  const movie = movies[index % movies.length];
  const move = (delta) => setIndex(current => (current + delta + movies.length) % movies.length);
  const resetTilt = (event) => {
    event.currentTarget.style.removeProperty('--turn-x');
    event.currentTarget.style.removeProperty('--turn-y');
  };

  return (
    <section className="scene" aria-label="Featured movies">
      <div className="scene-background" aria-hidden="true">
        {movie?.backdrop && <img key={movie.id} src={movie.backdrop} alt="" />}
      </div>
      <div className="scene-inner wrap">
        <div className="scene-content" key={movie?.id || 'welcome'}>
          {movie && <p className="eyebrow"><span /> Featured · Now playing</p>}
          <h1>{movie?.title || 'Find your next film.'}</h1>
          {movie && <p className="scene-meta">{[movie.year, movie.rating && `★ ${movie.rating} / 10`].filter(Boolean).join('  ·  ')}</p>}
          <p className="scene-summary">{movie?.description || 'Explore films, watch trailers, and build a watchlist for your next movie night.'}</p>
          <div className="actions">
            {movie ? <>
              <button className="button primary" onClick={() => onTrailer(movie)}>Watch trailer <span aria-hidden="true">↗</span></button>
              <button className="button quiet" onClick={() => onDetails(movie)}>Movie details</button>
            </> : <a className="button primary" href="#browse">Browse movies <span aria-hidden="true">↓</span></a>}
          </div>
        </div>

        <div className="projection" aria-hidden="true" onPointerMove={tilt} onPointerLeave={resetTilt}>
          <div className="projection-volume">
            <div className="projection-orbit" />
            {movie ? movies.map((item, i) => {
              const difference = (i - index + movies.length) % movies.length;
              const position = difference === 0 ? 'active' : difference === 1 ? 'next' : difference === movies.length - 1 ? 'previous' : 'outside';
              return <div key={item.id} className={`projection-card ${position}`}>
                {item.poster ? <img src={item.poster} alt="" loading={position === 'outside' ? 'lazy' : 'eager'} /> : <div className="art-placeholder">{item.title}</div>}
              </div>;
            }) : <div className="projection-card active projection-empty"><img src="/boxdome.svg" alt="" /></div>}
          </div>
        </div>
      </div>

      {movies.length > 1 && <div className="scene-controls wrap" aria-label="Featured movie controls">
        <button className="icon-button" onClick={() => move(-1)} aria-label="Previous featured movie">‹</button>
        <div className="scene-progress">
          {movies.map((item, i) => <button key={item.id} onClick={() => setIndex(i)} aria-label={`Feature ${item.title}`} aria-current={i === index ? 'true' : undefined} />)}
        </div>
        <button className="icon-button" onClick={() => move(1)} aria-label="Next featured movie">›</button>
      </div>}
    </section>
  );
}

export function Shelf({ id, title, movies, message, onSelect }) {
  const row = React.useRef(null);
  const scroll = (direction) => row.current?.scrollBy({
    left: direction * row.current.clientWidth * 0.83,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
  return <section id={id} className="shelf" aria-labelledby={`${id}-title`}>
    <div className="shelf-head">
      <h2 id={`${id}-title`}>{title}</h2>
      {movies?.length > 1 && <div className="shelf-controls">
        <button className="icon-button" onClick={() => scroll(-1)} aria-label={`Previous ${title} films`}>‹</button>
        <button className="icon-button" onClick={() => scroll(1)} aria-label={`Next ${title} films`}>›</button>
      </div>}
    </div>
    {movies?.length ? <div className="shelf-row" ref={row} tabIndex={0} role="region" aria-label={`${title} films`}>
      {movies.map(movie => <button key={movie.id} className="film-card" onClick={() => onSelect(movie)} aria-label={`Details for ${movie.title}`}>
        <div className="film-poster">
          {movie.poster ? <img src={movie.poster} alt="" loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }} /> : <span className="art-placeholder">{movie.title}</span>}
          {movie.rating && <span className="film-rating">★ {movie.rating}</span>}
        </div>
        <strong>{movie.title}</strong>
        {movie.year && <span className="film-year">{movie.year}</span>}
      </button>)}
    </div> : <p className="empty-state" role="status">{message}</p>}
  </section>;
}
