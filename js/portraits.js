/**
 * 武将头像、写实风半身立绘与五维能力雷达图（纯本地 SVG 生成，零外部依赖）
 */
import { FACTIONS } from './config.js';

const PALETTES = {
  wei: { bg1: '#152538', bg2: '#0b131e', accent: '#60a5fa', robe: '#1e3a5f', trim: '#93c5fd' },
  shu: { bg1: '#142d20', bg2: '#09150f', accent: '#4ade80', robe: '#1b4332', trim: '#86efac' },
  wu: { bg1: '#381518', bg2: '#1a090b', accent: '#f87171', robe: '#5c1a1e', trim: '#fca5a5' },
  yuan: { bg1: '#332411', bg2: '#171007', accent: '#fbbf24', robe: '#523a18', trim: '#fde68a' },
  lvbu: { bg1: '#2a1638', bg2: '#120919', accent: '#c084fc', robe: '#441f60', trim: '#d8b4fe' },
  neutral: { bg1: '#1f2629', bg2: '#0f1314', accent: '#94a3b8', robe: '#334155', trim: '#cbd5e1' },
};

function roleOf(officer) {
  const { might, intel } = officer.stats;
  if (might >= 85 && intel < 75) return 'warrior';
  if (intel >= 88 && might < 65) return 'strategist';
  return 'commander';
}

function headgearSvg(officer, pal, role) {
  if (officer.id === 'lvbu') {
    return `
      <path d="M84,48 Q70,12 52,6 Q68,26 88,52 Z" fill="#c084fc" opacity="0.9"/>
      <path d="M116,48 Q130,12 148,6 Q132,26 112,52 Z" fill="#c084fc" opacity="0.9"/>
      <path d="M78,56 L100,36 L122,56 L116,66 L84,66 Z" fill="#bba477" stroke="#e6e1d3" stroke-width="1.5"/>
    `;
  }
  if (officer.id === 'guanyu') {
    return `
      <path d="M76,62 Q100,44 124,62 L120,70 Q100,60 80,70 Z" fill="#1b4332" stroke="#bba477" stroke-width="1.5"/>
      <rect x="94" y="48" width="12" height="10" rx="2" fill="#bba477"/>
    `;
  }
  if (officer.id === 'zhugeliang' || role === 'strategist') {
    return `
      <path d="M78,62 L84,38 Q100,32 116,38 L122,62 Z" fill="#1e293b" stroke="#bba477" stroke-width="1.4"/>
      <path d="M76,60 Q100,54 124,60" stroke="#bba477" stroke-width="2" fill="none"/>
      <circle cx="100" cy="48" r="3" fill="#e6e1d3"/>
    `;
  }
  if (officer.id === 'caocao' || officer.id === 'liubei' || officer.id === 'sunquan' || officer.id === 'yuanshao') {
    return `
      <path d="M76,62 L82,36 L118,36 L124,62 Z" fill="#27272a" stroke="#bba477" stroke-width="1.8"/>
      <rect x="74" y="34" width="52" height="6" rx="2" fill="#bba477"/>
      <circle cx="100" cy="49" r="3.5" fill="#e6e1d3"/>
    `;
  }
  if (role === 'warrior') {
    return `
      <path d="M74,66 Q100,32 126,66 L122,74 Q100,62 78,74 Z" fill="#475569" stroke="#bba477" stroke-width="1.6"/>
      <path d="M100,34 L100,20" stroke="${pal.accent}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="100" cy="20" r="3.5" fill="${pal.accent}"/>
    `;
  }
  return `
    <path d="M77,64 Q100,40 123,64 Z" fill="#334155" stroke="#bba477" stroke-width="1.5"/>
    <rect x="95" y="46" width="10" height="8" fill="#bba477"/>
  `;
}

function beardSvg(officer, role) {
  if (officer.id === 'guanyu') {
    return `<path d="M88,108 Q100,116 112,108 L108,158 Q100,168 92,158 Z" fill="#18181b" opacity="0.92"/>`;
  }
  if (officer.id === 'zhangfei') {
    return `<path d="M78,96 Q100,126 122,96 L118,128 Q100,138 82,128 Z" fill="#18181b" opacity="0.95"/>`;
  }
  if (officer.id === 'diaochan' || officer.id === 'zhaoyun' || officer.id === 'zhouyu' || officer.id === 'lvbu') {
    return '';
  }
  if (role === 'strategist' || officer.stats.pol >= 85) {
    return `<path d="M92,108 Q100,114 108,108 L104,136 Q100,142 96,136 Z" fill="#27272a" opacity="0.88"/>`;
  }
  return `<path d="M88,106 Q100,114 112,106 L108,124 Q100,130 92,124 Z" fill="#27272a" opacity="0.85"/>`;
}

/**
 * 生成武将头像（优先尝试加载本地 assets/portraits/<id>.png，失败时无缝回退至水墨 SVG）
 */
export function officerAvatar(officer, size = 44) {
  if (!officer) return '';
  const svg = officerAvatarSvg(officer, size);
  return `<span class="officer-media officer-media-avatar" style="width:${size}px;height:${size}px"><img src="./assets/portraits/${officer.id}.webp" alt="${officer.name}" width="${size}" height="${size}" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span class="officer-fallback" style="display:none">${svg}</span></span>`;
}

function officerAvatarSvg(officer, size = 44) {
  const pal = PALETTES[officer.faction] || PALETTES.neutral;
  const role = roleOf(officer);
  const uid = `av_${officer.id}_${Math.random().toString(36).slice(2, 6)}`;

  return `
    <svg class="officer-avatar" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="${uid}_bg" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="${pal.bg1}"/>
          <stop offset="100%" stop-color="${pal.bg2}"/>
        </radialGradient>
        <linearGradient id="${uid}_armor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${pal.robe}"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <rect width="200" height="200" rx="6" fill="url(#${uid}_bg)"/>
      <circle cx="100" cy="86" r="68" fill="${pal.accent}" opacity="0.12"/>
      <path d="M36,200 Q44,134 100,128 Q156,134 164,200 Z" fill="url(#${uid}_armor)" stroke="#bba477" stroke-width="2"/>
      <path d="M74,132 L100,162 L126,132" fill="none" stroke="${pal.trim}" stroke-width="2.5" opacity="0.8"/>
      <ellipse cx="100" cy="86" rx="25" ry="30" fill="#d6b694"/>
      <path d="M84,78 Q90,74 96,78 M104,78 Q110,74 116,78" stroke="#1f2937" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="90" cy="83" r="2.2" fill="#111827"/>
      <circle cx="110" cy="83" r="2.2" fill="#111827"/>
      <path d="M94,100 Q100,103 106,100" stroke="#7c5338" stroke-width="2" fill="none"/>
      ${beardSvg(officer, role)}
      ${headgearSvg(officer, pal, role)}
      <rect x="3" y="3" width="194" height="194" rx="5" fill="none" stroke="${pal.accent}" stroke-opacity="0.55" stroke-width="3"/>
    </svg>
  `;
}

/**
 * 生成武将半身写实风立绘（优先尝试加载本地 assets/portraits/<id>.png，失败时无缝回退至水墨 SVG）
 */
export function officerPortrait(officer) {
  if (!officer) return '';
  const svg = officerPortraitSvg(officer);
  return `<div class="officer-media officer-media-portrait"><img src="./assets/portraits/${officer.id}.webp" alt="${officer.name}立绘" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><div class="officer-fallback" style="display:none">${svg}</div></div>`;
}

function officerPortraitSvg(officer) {
  const pal = PALETTES[officer.faction] || PALETTES.neutral;
  const faction = FACTIONS[officer.faction] || FACTIONS.neutral;
  const role = roleOf(officer);
  const uid = `pt_${officer.id}_${Math.random().toString(36).slice(2, 6)}`;

  // 武器/配饰
  const weapon = role === 'warrior'
    ? `<path d="M164,240 L178,26 L186,44 L172,240 Z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1" opacity="0.85"/>`
    : role === 'strategist'
      ? `<path d="M138,186 Q168,144 182,118 Q166,108 134,148 Z" fill="#e6e1d3" stroke="#bba477" stroke-width="1.5" opacity="0.9"/>`
      : `<path d="M34,240 L48,90 L53,90 L42,240 Z" fill="#bba477" opacity="0.8"/>`;

  return `
    <svg class="officer-portrait" viewBox="0 0 200 240" aria-label="${officer.name}立绘">
      <defs>
        <radialGradient id="${uid}_bg" cx="50%" cy="32%" r="72%">
          <stop offset="0%" stop-color="${pal.bg1}"/>
          <stop offset="100%" stop-color="${pal.bg2}"/>
        </radialGradient>
        <linearGradient id="${uid}_cape" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${pal.robe}"/>
          <stop offset="100%" stop-color="#090d10"/>
        </linearGradient>
      </defs>
      <rect width="200" height="240" fill="url(#${uid}_bg)"/>
      <!-- 背后水墨光轮与势力印记 -->
      <circle cx="100" cy="88" r="76" fill="${pal.accent}" opacity="0.1"/>
      <circle cx="100" cy="88" r="54" fill="none" stroke="${pal.accent}" stroke-opacity="0.25" stroke-dasharray="4 4"/>
      ${weapon}
      <!-- 披风与肩甲 -->
      <path d="M22,240 Q32,140 100,126 Q168,140 178,240 Z" fill="url(#${uid}_cape)" stroke="#bba477" stroke-width="2"/>
      <path d="M46,144 Q64,126 84,136 L76,162 Q52,164 46,144 Z" fill="#334155" stroke="#bba477" stroke-width="1.5"/>
      <path d="M154,144 Q136,126 116,136 L124,162 Q148,164 154,144 Z" fill="#334155" stroke="#bba477" stroke-width="1.5"/>
      <path d="M72,134 L100,174 L128,134" fill="none" stroke="${pal.trim}" stroke-width="2.5" opacity="0.85"/>
      <!-- 颈部与面部 -->
      <rect x="89" y="108" width="22" height="24" rx="6" fill="#c7a17d"/>
      <ellipse cx="100" cy="84" rx="25" ry="30" fill="#d6b694"/>
      <path d="M84,76 Q90,72 96,76 M104,76 Q110,72 116,76" stroke="#1f2937" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="90" cy="82" r="2.3" fill="#111827"/>
      <circle cx="110" cy="82" r="2.3" fill="#111827"/>
      <path d="M98,84 L97,94 L102,95" stroke="#a67c58" stroke-width="1.6" fill="none"/>
      <path d="M93,100 Q100,103 107,100" stroke="#7c5338" stroke-width="2" fill="none"/>
      ${beardSvg(officer, role)}
      ${headgearSvg(officer, pal, role)}
      <!-- 篆书势力印章 -->
      <g transform="translate(14,14)">
        <rect width="26" height="26" rx="2" fill="#8b261d" stroke="#d4c299" stroke-width="1.2"/>
        <text x="13" y="18" text-anchor="middle" fill="#e6e1d3" font-size="14" font-family="KaiTi, SimSun, serif" font-weight="bold">${faction.shortName}</text>
      </g>
    </svg>
  `;
}

/**
 * 五维能力雷达图 SVG（统帅、武力、智力、政治、魅力）
 */
export function statsRadarSvg(stats, color = '#bba477') {
  const keys = [
    ['lead', '统帅'],
    ['might', '武力'],
    ['intel', '智力'],
    ['pol', '政治'],
    ['cha', '魅力'],
  ];
  const cx = 110, cy = 105, r = 68;
  const pointAt = (idx, ratio) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
    return [cx + Math.cos(angle) * r * ratio, cy + Math.sin(angle) * r * ratio];
  };

  const rings = [0.25, 0.5, 0.75, 1].map(ratio => {
    const pts = keys.map((_, i) => pointAt(i, ratio).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="rgba(187,164,119,0.22)" stroke-width="1"/>`;
  }).join('');

  const axes = keys.map((_, i) => {
    const [x, y] = pointAt(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(187,164,119,0.2)" stroke-width="1"/>`;
  }).join('');

  const valuePts = keys.map(([k], i) => pointAt(i, Math.max(0.08, (stats[k] || 0) / 100)).join(',')).join(' ');

  const labels = keys.map(([k, label], i) => {
    const [x, y] = pointAt(i, 1.24);
    return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="#d4c299" font-size="11">${label} ${stats[k]}</text>`;
  }).join('');

  return `
    <svg class="stats-radar" viewBox="0 0 220 210" aria-label="五维能力雷达图">
      ${rings}
      ${axes}
      <polygon points="${valuePts}" fill="${color}" fill-opacity="0.3" stroke="${color}" stroke-width="2"/>
      ${labels}
    </svg>
  `;
}
