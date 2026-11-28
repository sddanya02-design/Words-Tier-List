import { FONT_OPTIONS } from '../constants';
import { getContrastTextColor, isLightColor } from './color';

const EXPORT_WIDTH = 1200;
const OUTER_PAD_X = 32;
const OUTER_PAD_Y = 32;
const LABEL_WIDTH = 156;
const MIN_ROW_HEIGHT = 92;
const ITEMS_PAD_X = 14;
const ITEMS_PAD_Y = 14;
const ITEM_GAP_X = 10;
const ITEM_GAP_Y = 10;
const CHIP_PAD_X = 16;
const CHIP_PAD_Y = 10;

function getFontConfig(fontId) {
  return FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0];
}

function wrapTextLines(ctx, text, maxWidth) {
  if (!text) return [''];
  const words = text.split(/(\s+)/);
  const lines = [];
  let current = '';

  const pushWrappedToken = (token) => {
    for (const ch of token) {
      const next = current + ch;
      if (ctx.measureText(next).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = next;
      }
    }
  };

  for (const part of words) {
    if (!part) continue;
    const candidate = current + part;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else if (current.trim() === '' && ctx.measureText(part).width > maxWidth) {
      pushWrappedToken(part);
    } else {
      if (current.trim().length > 0) {
        lines.push(current.trimEnd());
      }
      current = part.trimStart();
      if (ctx.measureText(current).width > maxWidth) {
        const overflow = current;
        current = '';
        pushWrappedToken(overflow);
      }
    }
  }
  if (current.length > 0) {
    lines.push(current.trimEnd());
  }
  return lines.length > 0 ? lines : [''];
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function createAngleGradient(ctx, x, y, w, h, angleDeg, fromColor, toColor) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const halfLen = (Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))) / 2 || 1;
  const dx = Math.cos(rad) * halfLen;
  const dy = Math.sin(rad) * halfLen;
  const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  grad.addColorStop(0, fromColor);
  grad.addColorStop(1, toColor);
  return grad;
}

async function ensureFontsLoaded(items) {
  if (typeof document === 'undefined' || !document.fonts) return;
  const usedFontIds = new Set(['inter', ...items.map((item) => item.fontId || 'inter')]);
  const loads = [];
  for (const id of usedFontIds) {
    const cfg = getFontConfig(id);
    loads.push(document.fonts.load(`${cfg.weight} 22px ${cfg.canvasFamily}`));
  }
  loads.push(document.fonts.load('800 34px Inter'));
  await Promise.allSettled(loads);
  await document.fonts.ready;
}

export async function exportTierListToPng({ title, boardBgColor, tiers, items }) {
  await ensureFontsLoaded(items);

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');

  const boardWidth = EXPORT_WIDTH - OUTER_PAD_X * 2;
  const itemsAreaWidth = boardWidth - LABEL_WIDTH;
  const maxItemsRowWidth = itemsAreaWidth - ITEMS_PAD_X * 2;

  // 1. Measure Title
  const cleanTitle = (title || '').trim();
  let titleLines = [];
  const titleLineHeight = 42;
  let titleBlockHeight = 0;
  if (cleanTitle) {
    mCtx.font = '800 34px Inter, sans-serif';
    titleLines = wrapTextLines(mCtx, cleanTitle, boardWidth - 16);
    titleBlockHeight = titleLines.length * titleLineHeight + 22;
  }

  // 2. Layout each tier row
  const rowLayouts = tiers.map((tier) => {
    mCtx.font = '800 21px Inter, sans-serif';
    const labelLines = wrapTextLines(mCtx, tier.name || '', LABEL_WIDTH - 24);
    const labelLineHeight = 27;
    const labelContentHeight = labelLines.length * labelLineHeight + 24;

    const tierItems = items.filter((item) => item.containerId === tier.id);
    const placedItems = [];
    let cursorX = 0;
    let cursorY = 0;
    let lineMaxHeight = 0;

    for (const item of tierItems) {
      const fontCfg = getFontConfig(item.fontId);
      const fontSize = fontCfg.id === 'caveat' ? 24 : 20;
      const lineHeight = fontCfg.id === 'caveat' ? 28 : 26;
      const fontSpec = `${fontCfg.weight} ${fontSize}px ${fontCfg.canvasFamily}, sans-serif`;
      mCtx.font = fontSpec;

      const maxTextWidth = maxItemsRowWidth - CHIP_PAD_X * 2;
      const textLines = wrapTextLines(mCtx, item.text || '', maxTextWidth);
      const textWidth = Math.max(
        ...textLines.map((line) => mCtx.measureText(line).width),
        12
      );
      const chipWidth = Math.min(maxItemsRowWidth, Math.ceil(textWidth) + CHIP_PAD_X * 2);
      const chipHeight = textLines.length * lineHeight + CHIP_PAD_Y * 2;

      if (cursorX > 0 && cursorX + chipWidth > maxItemsRowWidth) {
        cursorX = 0;
        cursorY += lineMaxHeight + ITEM_GAP_Y;
        lineMaxHeight = 0;
      }

      placedItems.push({
        item,
        fontSpec,
        lineHeight,
        textLines,
        x: cursorX,
        y: cursorY,
        w: chipWidth,
        h: chipHeight,
      });

      cursorX += chipWidth + ITEM_GAP_X;
      lineMaxHeight = Math.max(lineMaxHeight, chipHeight);
    }

    const itemsContentHeight =
      placedItems.length > 0 ? cursorY + lineMaxHeight + ITEMS_PAD_Y * 2 : 0;
    const rowHeight = Math.max(MIN_ROW_HEIGHT, labelContentHeight, itemsContentHeight);

    return {
      tier,
      labelLines,
      labelLineHeight,
      placedItems,
      rowHeight,
    };
  });

  const rowsTotalHeight = rowLayouts.reduce((sum, r) => sum + r.rowHeight, 0);
  const totalHeight = OUTER_PAD_Y * 2 + titleBlockHeight + rowsTotalHeight;

  // 3. Render onto high-DPI canvas
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = EXPORT_WIDTH * dpr;
  canvas.height = totalHeight * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // Fill background
  ctx.fillStyle = boardBgColor || '#18181b';
  ctx.fillRect(0, 0, EXPORT_WIDTH, totalHeight);

  const lightBoard = isLightColor(boardBgColor);
  const dividerColor = lightBoard ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.14)';
  const rowSurface = lightBoard ? 'rgba(15, 23, 42, 0.035)' : 'rgba(255, 255, 255, 0.03)';

  // Draw Title
  let currentY = OUTER_PAD_Y;
  if (cleanTitle) {
    ctx.font = '800 34px Inter, sans-serif';
    ctx.fillStyle = getContrastTextColor(boardBgColor);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    titleLines.forEach((line, idx) => {
      const y = currentY + titleLineHeight / 2 + idx * titleLineHeight;
      ctx.fillText(line, EXPORT_WIDTH / 2, y);
    });
    currentY += titleBlockHeight;
  }

  // Draw Tier Board Container
  const boardX = OUTER_PAD_X;
  const boardY = currentY;

  ctx.save();
  drawRoundedRect(ctx, boardX, boardY, boardWidth, rowsTotalHeight, 12);
  ctx.clip();

  let rowY = boardY;
  rowLayouts.forEach((row, idx) => {
    const { tier, labelLines, labelLineHeight, placedItems, rowHeight } = row;

    // Row subtle surface
    ctx.fillStyle = rowSurface;
    ctx.fillRect(boardX + LABEL_WIDTH, rowY, itemsAreaWidth, rowHeight);

    // Tier label box
    ctx.fillStyle = tier.color;
    ctx.fillRect(boardX, rowY, LABEL_WIDTH, rowHeight);

    // Tier label text
    ctx.font = '800 21px Inter, sans-serif';
    ctx.fillStyle = getContrastTextColor(tier.color);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const totalLabelTextH = labelLines.length * labelLineHeight;
    const labelStartY = rowY + (rowHeight - totalLabelTextH) / 2 + labelLineHeight / 2;
    labelLines.forEach((line, lineIdx) => {
      ctx.fillText(line, boardX + LABEL_WIDTH / 2, labelStartY + lineIdx * labelLineHeight);
    });

    // Vertical divider between label and items
    ctx.fillStyle = dividerColor;
    ctx.fillRect(boardX + LABEL_WIDTH, rowY, 2, rowHeight);

    // Items
    const itemsOriginX = boardX + LABEL_WIDTH + ITEMS_PAD_X;
    const itemsOriginY = rowY + ITEMS_PAD_Y;

    for (const placed of placedItems) {
      const chipX = itemsOriginX + placed.x;
      const chipY = itemsOriginY + placed.y;

      if (placed.item.bgEnabled) {
        drawRoundedRect(ctx, chipX, chipY, placed.w, placed.h, 10);
        ctx.fillStyle = placed.item.bgColor || '#27272a';
        ctx.fill();
      }

      ctx.font = placed.fontSpec;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (placed.item.fillType === 'gradient' && placed.item.gradient) {
        ctx.fillStyle = createAngleGradient(
          ctx,
          chipX + CHIP_PAD_X,
          chipY + CHIP_PAD_Y,
          placed.w - CHIP_PAD_X * 2,
          placed.h - CHIP_PAD_Y * 2,
          placed.item.gradient.angle ?? 90,
          placed.item.gradient.from || '#ff6b6b',
          placed.item.gradient.to || '#feca57'
        );
      } else {
        ctx.fillStyle = placed.item.color || '#ffffff';
      }

      const totalTextH = placed.textLines.length * placed.lineHeight;
      const textStartY = chipY + (placed.h - totalTextH) / 2 + placed.lineHeight / 2;
      placed.textLines.forEach((line, lineIdx) => {
        ctx.fillText(line, chipX + placed.w / 2, textStartY + lineIdx * placed.lineHeight);
      });
    }

    // Horizontal divider between rows
    if (idx < rowLayouts.length - 1) {
      ctx.fillStyle = dividerColor;
      ctx.fillRect(boardX, rowY + rowHeight - 2, boardWidth, 2);
    }

    rowY += rowHeight;
  });

  ctx.restore();

  // Outer border around board
  drawRoundedRect(ctx, boardX, boardY, boardWidth, rowsTotalHeight, 12);
  ctx.strokeStyle = dividerColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const slug = (cleanTitle || 'tier-list')
    .toLowerCase()
    .replace(/[^a-z0-9а-яіїєґ\s-]/gi, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 40) || 'tier-list';
  const filename = `${slug}.png`;

  return { blob, filename };
}
