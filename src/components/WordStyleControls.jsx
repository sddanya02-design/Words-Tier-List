import React, { useState } from 'react';
import { Type, Palette, Square, Ban } from 'lucide-react';
import {
  FONT_OPTIONS,
  GRADIENT_PRESETS,
  TEXT_COLOR_PRESETS,
  CHIP_BG_PRESETS,
} from '../constants';

const GRADIENT_ANGLES = [
  { angle: 90, label: '→' },
  { angle: 135, label: '↘' },
  { angle: 180, label: '↓' },
];

export default function WordStyleControls({ styleValue, onChange, compact = false }) {
  const [activeTab, setActiveTab] = useState('color');

  const update = (patch) => {
    onChange({ ...styleValue, ...patch });
  };

  const updateGradient = (patch) => {
    onChange({
      ...styleValue,
      fillType: 'gradient',
      gradient: { ...(styleValue.gradient || GRADIENT_PRESETS[0]), ...patch },
    });
  };

  const grad = styleValue.gradient || GRADIENT_PRESETS[0];

  return (
    <div className={`style-controls ${compact ? 'style-controls--compact' : ''}`}>
      <div className="style-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'color'}
          className={`style-tab ${activeTab === 'color' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('color')}
        >
          <Palette size={15} />
          <span>Колір тексту</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'font'}
          className={`style-tab ${activeTab === 'font' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('font')}
        >
          <Type size={15} />
          <span>Шрифт</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bg'}
          className={`style-tab ${activeTab === 'bg' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('bg')}
        >
          <Square size={15} />
          <span>Фон тексту</span>
        </button>
      </div>

      <div className="style-panel">
        {activeTab === 'color' && (
          <div className="style-panel__group">
            <div className="segmented">
              <button
                type="button"
                className={`segmented__btn ${styleValue.fillType === 'solid' ? 'is-active' : ''}`}
                onClick={() => update({ fillType: 'solid' })}
              >
                Один колір
              </button>
              <button
                type="button"
                className={`segmented__btn ${styleValue.fillType === 'gradient' ? 'is-active' : ''}`}
                onClick={() => update({ fillType: 'gradient' })}
              >
                Градієнт
              </button>
            </div>

            {styleValue.fillType === 'solid' ? (
              <div className="swatch-row">
                {TEXT_COLOR_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Колір ${hex}`}
                    className={`swatch ${styleValue.color === hex ? 'is-selected' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => update({ color: hex, fillType: 'solid' })}
                  />
                ))}
                <label className="color-picker-btn" title="Обрати свій колір">
                  <input
                    type="color"
                    value={styleValue.color || '#ffffff'}
                    onChange={(e) => update({ color: e.target.value, fillType: 'solid' })}
                  />
                  <span>Свій</span>
                </label>
              </div>
            ) : (
              <div className="gradient-controls">
                <div className="swatch-row">
                  {GRADIENT_PRESETS.map((preset) => {
                    const isActive =
                      grad.from.toLowerCase() === preset.from.toLowerCase() &&
                      grad.to.toLowerCase() === preset.to.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.label}
                        className={`swatch swatch--wide ${isActive ? 'is-selected' : ''}`}
                        style={{
                          backgroundImage: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`,
                        }}
                        onClick={() =>
                          updateGradient({ from: preset.from, to: preset.to, angle: preset.angle })
                        }
                      />
                    );
                  })}
                </div>
                <div className="gradient-custom-row">
                  <label className="color-picker-btn">
                    <input
                      type="color"
                      value={grad.from}
                      onChange={(e) => updateGradient({ from: e.target.value })}
                    />
                    <span>Початок</span>
                  </label>
                  <label className="color-picker-btn">
                    <input
                      type="color"
                      value={grad.to}
                      onChange={(e) => updateGradient({ to: e.target.value })}
                    />
                    <span>Кінець</span>
                  </label>
                  <div className="angle-pills">
                    {GRADIENT_ANGLES.map((item) => (
                      <button
                        key={item.angle}
                        type="button"
                        className={`angle-pill ${
                          (grad.angle ?? 90) === item.angle ? 'is-active' : ''
                        }`}
                        onClick={() => updateGradient({ angle: item.angle })}
                        title={`Кут ${item.angle}°`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'font' && (
          <div className="font-grid">
            {FONT_OPTIONS.map((font) => (
              <button
                key={font.id}
                type="button"
                className={`font-pill ${styleValue.fontId === font.id ? 'is-selected' : ''}`}
                style={{ fontFamily: font.family }}
                onClick={() => update({ fontId: font.id })}
              >
                {font.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'bg' && (
          <div className="style-panel__group">
            <div className="segmented">
              <button
                type="button"
                className={`segmented__btn ${styleValue.bgEnabled ? 'is-active' : ''}`}
                onClick={() => update({ bgEnabled: true })}
              >
                З фоном
              </button>
              <button
                type="button"
                className={`segmented__btn ${!styleValue.bgEnabled ? 'is-active' : ''}`}
                onClick={() => update({ bgEnabled: false })}
              >
                <Ban size={13} />
                <span>Без фону</span>
              </button>
            </div>

            {styleValue.bgEnabled ? (
              <div className="swatch-row">
                {CHIP_BG_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Фон ${hex}`}
                    className={`swatch ${styleValue.bgColor === hex ? 'is-selected' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => update({ bgColor: hex, bgEnabled: true })}
                  />
                ))}
                <label className="color-picker-btn" title="Свій колір фону">
                  <input
                    type="color"
                    value={styleValue.bgColor || '#27272a'}
                    onChange={(e) => update({ bgColor: e.target.value, bgEnabled: true })}
                  />
                  <span>Свій</span>
                </label>
              </div>
            ) : (
              <p className="style-hint">
                Фон прибрано — на зображенні відображатиметься лише стилізований текст.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
