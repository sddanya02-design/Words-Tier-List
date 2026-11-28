export const MAX_TEXT_LENGTH = 32;
export const MAX_TITLE_LENGTH = 64;
export const MAX_TIERS = 20;

export const FONT_OPTIONS = [
  { id: 'inter', label: 'Inter', family: "'Inter', sans-serif", canvasFamily: 'Inter', weight: '700' },
  { id: 'montserrat', label: 'Montserrat', family: "'Montserrat', sans-serif", canvasFamily: 'Montserrat', weight: '700' },
  { id: 'rubik', label: 'Rubik', family: "'Rubik', sans-serif", canvasFamily: 'Rubik', weight: '700' },
  { id: 'oswald', label: 'Oswald', family: "'Oswald', sans-serif", canvasFamily: 'Oswald', weight: '700' },
  { id: 'playfair', label: 'Playfair Display', family: "'Playfair Display', serif", canvasFamily: '"Playfair Display"', weight: '700' },
  { id: 'jetbrains', label: 'JetBrains Mono', family: "'JetBrains Mono', monospace", canvasFamily: '"JetBrains Mono"', weight: '700' },
  { id: 'comfortaa', label: 'Comfortaa', family: "'Comfortaa', cursive", canvasFamily: 'Comfortaa', weight: '700' },
  { id: 'caveat', label: 'Caveat', family: "'Caveat', cursive", canvasFamily: 'Caveat', weight: '700' },
];

export const GRADIENT_PRESETS = [
  { id: 'sunset', label: 'Захід', from: '#ff6b6b', to: '#feca57', angle: 90 },
  { id: 'ocean', label: 'Океан', from: '#38bdf8', to: '#818cf8', angle: 90 },
  { id: 'neon', label: 'Неон', from: '#f472b6', to: '#22d3ee', angle: 90 },
  { id: 'emerald', label: 'Смарагд', from: '#34d399', to: '#a3e635', angle: 90 },
  { id: 'gold', label: 'Золото', from: '#fde047', to: '#f97316', angle: 90 },
  { id: 'berry', label: 'Ягода', from: '#c084fc', to: '#fb7185', angle: 90 },
  { id: 'fire', label: 'Вогонь', from: '#ef4444', to: '#f59e0b', angle: 135 },
  { id: 'ice', label: 'Лід', from: '#e0f2fe', to: '#60a5fa', angle: 90 },
];

export const TEXT_COLOR_PRESETS = [
  '#ffffff',
  '#111827',
  '#f87171',
  '#fb923c',
  '#facc15',
  '#4ade80',
  '#38bdf8',
  '#a78bfa',
  '#f472b6',
];

export const CHIP_BG_PRESETS = [
  '#27272a',
  '#111827',
  '#1e293b',
  '#3b0764',
  '#14532d',
  '#7f1d1d',
  '#ffffff',
  '#fef3c7',
  '#e0f2fe',
];

export const TIER_COLOR_PALETTE = [
  '#ff7f7f',
  '#ffbf7f',
  '#ffdf7f',
  '#ffff7f',
  '#bfff7f',
  '#7fff7f',
  '#7fffff',
  '#7fbfff',
  '#7f7fff',
  '#ff7fff',
  '#bf7fff',
  '#f472b6',
  '#cbd5e1',
];

export const BOARD_BG_PRESETS = [
  '#18181b',
  '#0f172a',
  '#000000',
  '#1e1b4b',
  '#1c1917',
  '#f1f5f9',
  '#ffffff',
  '#fefce8',
];

export const DEFAULT_TIERS = [
  { id: 'tier-s', name: 'S', color: '#ff7f7f' },
  { id: 'tier-a', name: 'A', color: '#ffbf7f' },
  { id: 'tier-b', name: 'B', color: '#ffdf7f' },
  { id: 'tier-c', name: 'C', color: '#ffff7f' },
  { id: 'tier-d', name: 'D', color: '#bfff7f' },
];

export const DEFAULT_ITEM_STYLE = {
  fontId: 'inter',
  fillType: 'solid',
  color: '#ffffff',
  gradient: { from: '#ff6b6b', to: '#feca57', angle: 90 },
  bgEnabled: true,
  bgColor: '#27272a',
};

export const INITIAL_STATE = {
  title: 'Мій Тир Лист',
  boardBgColor: '#18181b',
  tiers: DEFAULT_TIERS,
  items: [
    {
      id: 'sample-1',
      text: 'Шедевр',
      containerId: 'bank',
      fontId: 'montserrat',
      fillType: 'gradient',
      color: '#ffffff',
      gradient: { from: '#fde047', to: '#f97316', angle: 90 },
      bgEnabled: true,
      bgColor: '#27272a',
    },
    {
      id: 'sample-2',
      text: 'Топ вибір',
      containerId: 'bank',
      fontId: 'inter',
      fillType: 'solid',
      color: '#38bdf8',
      gradient: { from: '#38bdf8', to: '#818cf8', angle: 90 },
      bgEnabled: true,
      bgColor: '#1e293b',
    },
    {
      id: 'sample-3',
      text: 'Без фону',
      containerId: 'bank',
      fontId: 'caveat',
      fillType: 'gradient',
      color: '#ffffff',
      gradient: { from: '#f472b6', to: '#22d3ee', angle: 90 },
      bgEnabled: false,
      bgColor: '#27272a',
    },
  ],
};
