export function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 24, g: 24, b: 27 };
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (clean.length !== 6) return { r: 24, g: 24, b: 27 };
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return { r: 24, g: 24, b: 27 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function isLightColor(hex) {
  return getRelativeLuminance(hex) > 0.42;
}

export function getContrastTextColor(hex) {
  return isLightColor(hex) ? '#111827' : '#ffffff';
}

export function getFontById(fontId) {
  return fontId;
}
