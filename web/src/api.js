const movieApiKey = import.meta.env.VITE_TMDB_API_KEY || '4065c93a0ae09813d967f09814854947';

const catalog = [
  ['now', 'Now playing', '/movie/now_playing', {}],
  ['en', 'Hollywood', '/discover/movie', { with_original_language: 'en' }],
  ['hi', 'Bollywood', '/discover/movie', { with_original_language: 'hi' }],
  ['te', 'Tollywood', '/discover/movie', { with_original_language: 'te' }],
];
export { catalog };

const image = (path, size) => /^\/[\w.-]+$/.test(path || '') ? `https://image.tmdb.org/t/p/${size}${path}` : '';
export const movieFrom = (movie) => ({
  id: movie.id,
  title: movie.title || 'Untitled',
  year: movie.release_date?.slice(0, 4),
  rating: movie.vote_average > 0 ? movie.vote_average.toFixed(1) : '',
  description: movie.overview || 'No overview available.',
  poster: image(movie.poster_path, 'w342'),
  backdrop: image(movie.backdrop_path, 'w1280'),
});

async function tmdb(path, params, signal) {
  const query = new URLSearchParams({ language: 'en-US', api_key: movieApiKey, ...params });
  const response = await fetch(`https://api.themoviedb.org/3${path}?${query}`, { signal });
  if (!response.ok) throw new Error('Movie data is temporarily unavailable.');
  const result = await response.json();
  return result.results || [];
}

export async function getMovies(path, params, signal) {
  return (await tmdb(path, params, signal)).map(movieFrom);
}

export async function getTrailer(id, signal) {
  const videos = (await tmdb(`/movie/${encodeURIComponent(id)}/videos`, {}, signal))
    .filter(video => video.site === 'YouTube' && /^[a-zA-Z0-9_-]{11}$/.test(video.key));
  return videos.find(video => video.type === 'Trailer')?.key || videos[0]?.key;
}

export async function api(path, { method = 'GET', token, body, signal } = {}) {
  const form = body instanceof FormData;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !form) headers['Content-Type'] = 'application/json';
  const response = await fetch(`/api/${path}`, {
    method, headers, signal, body: body ? (form ? body : JSON.stringify(body)) : undefined
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.message || 'BoxDome could not complete that request.');
    error.status = response.status;
    throw error;
  }
  return data;
}
