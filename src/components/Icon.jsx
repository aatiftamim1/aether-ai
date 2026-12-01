// Minimal inline SVG icons (no external icon dependency).
const PATHS = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  bot: 'M12 3v2M8 7h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 12h.01M15 12h.01M9 16h6',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  code: 'M8 8l-4 4 4 4M16 8l4 4-4 4M13 5l-2 14',
  chart: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-9',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  image: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M9 9.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z',
  library: 'M5 4h3v16H5zM10 4h3v16h-3zM15 5l3 .6-3.5 14-3-.6z',
  history: 'M12 8v4l3 2M3 12a9 9 0 1 0 3-6.7M3 4v4h4',
  bookmark: 'M6 4h12v17l-6-4-6 4z',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1l-.3-2.5h-4l-.3 2.5a7 7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5a7 7 0 0 0 .1-1z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  x: 'M6 6l12 12M18 6L6 18',
  'chevron-right': 'M9 6l6 6-6 6',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-left': 'M15 6l-6 6 6 6',
  paperclip: 'M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18',
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  send: 'M5 12l14-7-7 14-2-5z',
  sparkles: 'M12 4l1.8 4.2L18 10l-4.2 1.8L12 16l-1.8-4.2L6 10l4.2-1.8zM19 14l.8 1.8L21.5 16.5l-1.7.7L19 19l-.8-1.8L16.5 16.5l1.7-.7z',
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  sun: 'M12 4v2M12 18v2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z',
  crown: 'M3 8l4 4 5-7 5 7 4-4-1.5 10h-15zM5 20h14',
  star: 'M12 3l2.6 5.3 5.4.8-3.9 3.8.9 5.4L12 16.9 7 18.3l.9-5.4L4 9.1l5.4-.8z',
  check: 'M5 12l4 4 10-10',
  zap: 'M13 3L5 13h6l-1 8 8-10h-6z',
  user: 'M12 8a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  message: 'M4 5h16v11H8l-4 4z',
  pin: 'M12 2l3 3-1 5 3 3H9l3-3-1-5z M12 13v9',
  copy: 'M9 9h10v10H9zM5 15V5h10',
  edit: 'M4 20h4L18 10l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  upload: 'M12 21V9M7 14l5-5 5 5M4 3h16',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  key: 'M15 7a4 4 0 1 0-3.9 5L7 18H4v3h3l1-1h2v-2h2l1.9-3.1A4 4 0 0 0 15 7z',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21a2 2 0 0 0 4 0',
  wand: 'M15 4l5 5-9 9-5-5zM4 20l3-3M9 5l1-2M15 5l-1-2M5 9l-2-1M19 9l2-1',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  layout: 'M3 5h18v14H3zM3 9h18M9 9v10',
  chart2: 'M4 20V4M4 20h16',
  database: 'M4 6c0-2 16-2 16 0v12c0 2-16 2-16 0zM4 6c0 2 16 2 16 0M4 12c0 2 16 2 16 0',
  store: 'M3 10h18l-2-6H5zM5 10v10h14V10M9 20v-6h6v6',
  'arrow-up-right': 'M7 17L17 7M8 7h9v9',
  'arrow-up': 'M12 19V5M5 12l7-7 7 7',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6',
};

export default function Icon({ name, size = 18, strokeWidth = 1.7, className = '', ...rest }) {
  const d = PATHS[name] || PATHS.sparkles;
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true" {...rest}
    >
      <path d={d} />
    </svg>
  );
}
