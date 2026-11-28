import React, { useState, useEffect } from 'react';
import { X, Trash2, Check } from 'lucide-react';
import { MAX_TEXT_LENGTH } from '../constants';
import WordChip from './WordChip';
import WordStyleControls from './WordStyleControls';

export default function WordEditModal({ item, tiers, onSave, onDelete, onClose }) {
  const [draft, setDraft] = useState(item);

  useEffect(() => {
    setDraft(item);
  }, [item]);

  if (!item || !draft) return null;

  const trimmed = draft.text.trim();
  const canSave = trimmed.length > 0 && trimmed.length <= MAX_TEXT_LENGTH;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSave) return;
    onSave({ ...draft, text: draft.text.slice(0, MAX_TEXT_LENGTH).trim() });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Редагувати слово"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>Редагувати слово</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрити">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="preview-stage">
            <WordChip item={{ ...draft, text: draft.text || 'Приклад' }} isGhost />
          </div>

          <div className="field-block">
            <div className="field-label-row">
              <label htmlFor="edit-word-input">Текст</label>
              <span className="char-counter">
                {draft.text.length}/{MAX_TEXT_LENGTH}
              </span>
            </div>
            <input
              id="edit-word-input"
              type="text"
              className="text-input"
              maxLength={MAX_TEXT_LENGTH}
              value={draft.text}
              onChange={(e) =>
                setDraft({ ...draft, text: e.target.value.slice(0, MAX_TEXT_LENGTH) })
              }
              placeholder="Введіть текст..."
            />
          </div>

          <WordStyleControls styleValue={draft} onChange={setDraft} compact />

          <div className="field-block">
            <label htmlFor="edit-word-tier">Розташування</label>
            <select
              id="edit-word-tier"
              className="select-input"
              value={draft.containerId}
              onChange={(e) => setDraft({ ...draft, containerId: e.target.value })}
            >
              <option value="bank">Банк слів</option>
              {tiers.map((tier) => (
                <option key={tier.id} value={tier.id}>
                  Рівень: {tier.name}
                </option>
              ))}
            </select>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => onDelete(item.id)}
            >
              <Trash2 size={16} />
              <span>Видалити</span>
            </button>
            <button type="submit" className="btn btn--primary" disabled={!canSave}>
              <Check size={16} />
              <span>Зберегти</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
