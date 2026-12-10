// 离线自制线性图标，沿用同一笔触与尺寸。
const paths = {
  seal: '<path d="M5 4h14v16H5zM9 8h6M9 12h6M12 8v8M8 16h8"/>',
  sword: '<path d="m5 20 5-5M4 14l6 6M8 14 18 4h3v3L11 17M15 7l3 3"/>',
  scroll: '<path d="M7 4h12v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3h10a3 3 0 0 0 6 0M7 4a2 2 0 0 0-4 0v3h4v10M10 8h6M10 12h6"/>',
  fan: '<path d="m12 20-9-9c3-8 15-8 18 0l-9 9ZM12 20 8 7M12 20V5M12 20 16 7"/>',
  flag: '<path d="M5 21V3M5 4h14l-3 4 3 4H5"/>',
  book: '<path d="M12 5C9 3 5 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15M6 8h3M15 8h3M6 12h3M15 12h3"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M9 9h6v6H9z"/>',
  grain: '<path d="M12 21V4M12 9C5 9 5 5 5 5s7-1 7 4ZM12 14c-7 0-7-4-7-4s7-1 7 4ZM12 18c7 0 7-4 7-4s-7-1-7 4ZM12 10c7 0 7-4 7-4s-7-1-7 4Z"/>',
  army: '<path d="M5 21v-7M12 21V10M19 21v-7M2 18h6M9 15h6M16 18h6"/><circle cx="5" cy="10" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="19" cy="10" r="2"/>',
  city: '<path d="M3 21V9h4v3h3V9h4v3h3V9h4v12H3ZM9 21v-5h6v5M7 9V5h10v4M5 5h14M12 2v3"/>',
  overview: '<path d="m3 12 9-8 9 8-9 8-9-8ZM3 16l9 8 9-8M12 4v16"/>',
  battle: '<path d="M3 19 8 9l4 6 4-10 5 14H3ZM3 4h5M5 2v4"/>',
  terrain: '<path d="m2 20 7-14 4 8 3-5 6 11H2ZM6 12l3 2 3-2"/>',
  locate: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4V9ZM17 8c3 2 3 6 0 8M19 4c6 4 6 12 0 16"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4V9ZM17 9l5 6M22 9l-5 6"/>',
  play: '<path d="m8 4 12 8-12 8V4Z"/>',
  pause: '<path d="M7 4h3v16H7zM15 4h3v16h-3z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  chevron: '<path d="m8 5 7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  wind: '<path d="M3 8h13c5 0 5-6 1-6M3 12h16c5 0 5 6 1 6M3 16h8c4 0 4 5 0 5"/>',
};
export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.flag}</svg>`;
}
