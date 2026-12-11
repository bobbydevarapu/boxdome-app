import React from 'react';

const paths = {
  eye: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  hidden: 'm3 3 18 18 M10.5 6.1c.5-.1 1-.1 1.5-.1 6.4 0 10 6 10 6a18 18 0 0 1-3.3 3.5 M6.2 7.9A17 17 0 0 0 2 12s3.6 6 10 6c1.4 0 2.7-.3 3.8-.8',
  play: 'm8 5 12 7-12 7Z',
  pause: 'M9 5v14m6-14v14',
  back: 'm15 6-6 6 6 6',
  next: 'm9 6 6 6-6 6',
  external: 'M13 5h6v6m0-6-9 9 M9 5H5v14h14v-4',
  library: 'M5 4h14v16l-7-4-7 4Z',
  browse: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  close: 'm6 6 12 12M18 6 6 18',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
};

export function Icon({ name }) {
  return <svg className="ui-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}
