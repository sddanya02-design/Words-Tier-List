import React from 'react';
import { FONT_OPTIONS } from '../constants';

export function getWordChipStyle(item) {
  const fontCfg = FONT_OPTIONS.find((f) => f.id === item.fontId) || FONT_OPTIONS[0];
  const isCaveat = fontCfg.id === 'caveat';

  const containerStyle = {
    fontFamily: fontCfg.family,
    fontWeight: fontCfg.weight,
    fontSize: isCaveat ? '1.18rem' : '0.95rem',
    backgroundColor: item.bgEnabled ? item.bgColor || '#27272a' : 'transparent',
  };

  const textStyle =
    item.fillType === 'gradient' && item.gradient
      ? {
          backgroundImage: `linear-gradient(${item.gradient.angle ?? 90}deg, ${
            item.gradient.from || '#ff6b6b'
          }, ${item.gradient.to || '#feca57'})`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          WebkitTextFillColor: 'transparent',
        }
      : {
          color: item.color || '#ffffff',
        };

  return { containerStyle, textStyle };
}

export default function WordChip({
  item,
  isGhost = false,
  isDraggingSource = false,
  onPointerDown,
  lightBoard = false,
}) {
  const { containerStyle, textStyle } = getWordChipStyle(item);

  return (
    <div
      data-item-id={isGhost ? undefined : item.id}
      onPointerDown={onPointerDown}
      style={containerStyle}
      className={[
        'word-chip',
        item.bgEnabled ? 'word-chip--has-bg' : 'word-chip--no-bg',
        lightBoard && !item.bgEnabled ? 'word-chip--no-bg-light' : '',
        isGhost ? 'word-chip--ghost' : '',
        isDraggingSource ? 'word-chip--dragging-source' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      title="Натисніть, щоб змінити • Перетягніть у рівень"
    >
      <span className="word-chip__text" style={textStyle}>
        {item.text}
      </span>
    </div>
  );
}
