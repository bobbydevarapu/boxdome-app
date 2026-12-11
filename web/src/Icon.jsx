import React from 'react';
import { ArrowRight, Bookmark, ChevronLeft, ChevronRight, ExternalLink, Eye, EyeOff, LayoutGrid, Pause, Play, X } from 'lucide-react';

const icons = {
  eye: Eye, hidden: EyeOff, play: Play, pause: Pause, back: ChevronLeft, next: ChevronRight,
  external: ExternalLink, library: Bookmark, browse: LayoutGrid, close: X, arrow: ArrowRight,
};

export function Icon({ name }) {
  const Glyph = icons[name];
  return <Glyph className="ui-icon" size={20} strokeWidth={1.7} aria-hidden="true" />;
}
