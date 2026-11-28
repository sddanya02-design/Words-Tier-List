import React, { useState, useEffect } from 'react';
import { X, Trash2, Check, ArrowUp, ArrowDown } from 'lucide-react';
import { MAX_TEXT_LENGTH, TIER_COLOR_PALETTE } from '../constants';
import { getContrastTextColor } from '../utils/color';

export default function TierEditModal({
  tier,
  index,
  totalTiers,
  onSave,
  onMove,
  onDelete,
  onClose,
}) {
  const [name, setName] = useState(tier?.name || '');
  const [color, setColor] = useState(tier?.color || '#ff7f7f');

  useEffect(() => {
    if (tier) {
      setName(tier.name);
      setColor(tier.color);
    }
  }, [tier]);

  if (!tier) return null;

  const canSave = name.trim().length > 0 && name.trim().length <= MAX_TEXT_LENGTH;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSave) return;
    onSave(tier.id, { name: name.slice(0, MAX_TEXT_LENGTH).trim(), color });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Налаштування рівня"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>Налаштування рівня</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрити">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="tier-preview-box">
            <div
              className="tier-preview-badge"
              style={{
                backgroundColor: color,
                color: getContrastTextColor(color),
              }}
            >
              {name || 'Рівень'}
            </div>
          </div>

          <div className="field-block">
            <div className="field-label-row">
              <label htmlFor="tier-name-input">Назва рівня (оцінка)</label>
              <span className="char-counter">
                {name.length}/{MAX_TEXT_LENGTH}
              </span>
            </div>
            <input
              id="tier-name-input"
              type="text"
              className="text-input"
              maxLength={MAX_TEXT_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, MAX_TEXT_LENGTH))}
              placeholder="Наприклад: S, Топ, Норм..."
            />
          </div>

          <div className="field-block">
            <label>Колір рівня</label>
            <div className="swatch-row">
              {TIER_COLOR_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Колір ${hex}`}
                  className={`swatch ${color.toLowerCase() === hex.toLowerCase() ? 'is-selected' : ''}`}
                  style={{ backgroundColor: hex }}
                  onClick={() => setColor(hex)}
                />
              ))}
              <label className="color-picker-btn" title="Свій колір рівня">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
                <span>Свій</span>
              </label>
            </div>
          </div>

          <div className="field-block">
            <label>Порядок рівня</label>
            <div className="tier-order-actions">
              <button
                type="button"
                className="btn btn--secondary"
                disabled={index <= 0}
                onClick={() => onMove(index, index - 1)}
              >
                <ArrowUp size={16} />
                <span>Вгору</span>
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                disabled={index >= totalTiers - 1}
                onClick={() => onMove(index, index + 1)}
              >
                <ArrowDown size={16} />
                <span>Вниз</span>
              </button>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn--danger"
              disabled={totalTiers <= 1}
              onClick={() => onDelete(tier.id)}
              title={totalTiers <= 1 ? 'Потрібен хоча б 1 рівень' : 'Видалити рівень'}
            >
              <Trash2 size={16} />
              <span>Видалити</span>
            </button>
            <button type="submit" className="btn btn--primary" disabled={!canSave}>
              <Check size={16} />
              <span>Застосувати</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
