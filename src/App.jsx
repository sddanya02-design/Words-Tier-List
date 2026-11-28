import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus,
  Download,
  GripVertical,
  SlidersHorizontal,
  Trash2,
  Palette,
  RotateCcw,
  Sparkles,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
} from 'lucide-react';
import {
  MAX_TEXT_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_TIERS,
  TIER_COLOR_PALETTE,
  BOARD_BG_PRESETS,
  DEFAULT_ITEM_STYLE,
  INITIAL_STATE,
} from './constants';
import { getContrastTextColor, isLightColor } from './utils/color';
import { exportTierListToPng } from './utils/exportTierList';
import WordChip from './components/WordChip';
import WordStyleControls from './components/WordStyleControls';
import WordEditModal from './components/WordEditModal';
import TierEditModal from './components/TierEditModal';

const STORAGE_KEY = 'words-tier-list-state-v1';

function createId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.tiers) || parsed.tiers.length === 0) {
      return INITIAL_STATE;
    }
    return {
      title: typeof parsed.title === 'string' ? parsed.title.slice(0, MAX_TITLE_LENGTH) : INITIAL_STATE.title,
      boardBgColor: parsed.boardBgColor || INITIAL_STATE.boardBgColor,
      tiers: parsed.tiers.slice(0, MAX_TIERS),
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch {
    return INITIAL_STATE;
  }
}

function computeDropPlacement(clientX, clientY, draggedItemId) {
  const containers = Array.from(document.querySelectorAll('[data-drop-container]'));
  let hoveredContainer = null;

  for (const el of containers) {
    const rect = el.getBoundingClientRect();
    if (
      clientX >= rect.left - 8 &&
      clientX <= rect.right + 8 &&
      clientY >= rect.top - 6 &&
      clientY <= rect.bottom + 6
    ) {
      hoveredContainer = el;
      break;
    }
  }

  if (!hoveredContainer) return null;

  const containerId = hoveredContainer.getAttribute('data-drop-container');
  const chipElements = Array.from(
    hoveredContainer.querySelectorAll('[data-item-id]')
  ).filter((el) => el.getAttribute('data-item-id') !== draggedItemId);

  if (chipElements.length === 0) {
    const cRect = hoveredContainer.getBoundingClientRect();
    return {
      containerId,
      index: 0,
      indicator: {
        left: cRect.left + 12,
        top: cRect.top + 12,
        height: Math.min(36, Math.max(28, cRect.height - 24)),
      },
    };
  }

  // Group chips into visual rows by vertical overlap
  const itemsWithRect = chipElements.map((el, idx) => ({
    idx,
    rect: el.getBoundingClientRect(),
  }));

  const rows = [];
  for (const entry of itemsWithRect) {
    const midY = entry.rect.top + entry.rect.height / 2;
    const existingRow = rows.find((r) => Math.abs(r.centerY - midY) < 22);
    if (existingRow) {
      existingRow.entries.push(entry);
      existingRow.centerY =
        existingRow.entries.reduce((s, e) => s + e.rect.top + e.rect.height / 2, 0) /
        existingRow.entries.length;
    } else {
      rows.push({ centerY: midY, entries: [entry] });
    }
  }

  // Find closest row to clientY
  let targetRow = rows[0];
  let bestDist = Math.abs(clientY - rows[0].centerY);
  for (let i = 1; i < rows.length; i++) {
    const d = Math.abs(clientY - rows[i].centerY);
    if (d < bestDist) {
      bestDist = d;
      targetRow = rows[i];
    }
  }

  // Within targetRow, find insertion position
  const rowEntries = targetRow.entries;
  let insertEntry = null;
  for (const entry of rowEntries) {
    const midX = entry.rect.left + entry.rect.width / 2;
    if (clientX < midX) {
      insertEntry = entry;
      break;
    }
  }

  if (insertEntry) {
    return {
      containerId,
      index: insertEntry.idx,
      indicator: {
        left: insertEntry.rect.left - 5,
        top: insertEntry.rect.top,
        height: insertEntry.rect.height,
      },
    };
  }

  const lastInRow = rowEntries[rowEntries.length - 1];
  return {
    containerId,
    index: lastInRow.idx + 1,
    indicator: {
      left: lastInRow.rect.right + 3,
      top: lastInRow.rect.top,
      height: lastInRow.rect.height,
    },
  };
}

export default function App() {
  const initial = loadInitialState();
  const [title, setTitle] = useState(initial.title);
  const [boardBgColor, setBoardBgColor] = useState(initial.boardBgColor);
  const [tiers, setTiers] = useState(initial.tiers);
  const [items, setItems] = useState(initial.items);

  // Word Creator state
  const [newWordText, setNewWordText] = useState('');
  const [creatorStyle, setCreatorStyle] = useState(DEFAULT_ITEM_STYLE);
  const [showCreatorStyles, setShowCreatorStyles] = useState(true);

  // Popovers / Modals
  const [showBoardBgMenu, setShowBoardBgMenu] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [editingTierId, setEditingTierId] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState(null);

  // Drag states
  const [itemDrag, setItemDrag] = useState(null);
  const [tierDrag, setTierDrag] = useState(null);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const tiersRef = useRef(tiers);
  tiersRef.current = tiers;

  const toastTimerRef = useRef(null);
  const boardBgMenuRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ title, boardBgColor, tiers, items })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [title, boardBgColor, tiers, items]);

  // Close board bg popover on outside click
  useEffect(() => {
    if (!showBoardBgMenu) return;
    const handleOutside = (e) => {
      if (boardBgMenuRef.current && !boardBgMenuRef.current.contains(e.target)) {
        setShowBoardBgMenu(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [showBoardBgMenu]);

  // Auto-scroll loop during active drag
  useEffect(() => {
    if (!itemDrag && !tierDrag) return;
    const pointerY = itemDrag ? itemDrag.clientY : tierDrag.clientY;
    let rafId = null;

    const tick = () => {
      const threshold = 72;
      if (pointerY < threshold) {
        window.scrollBy(0, -10);
      } else if (pointerY > window.innerHeight - threshold) {
        window.scrollBy(0, 10);
      }
      rafId = requestAnimationFrame(tick);
    };

    if (pointerY < 72 || pointerY > window.innerHeight - 72) {
      rafId = requestAnimationFrame(tick);
    }
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [itemDrag?.clientY, tierDrag?.clientY, Boolean(itemDrag), Boolean(tierDrag)]);

  // Move item between containers / positions
  const moveItem = useCallback((itemId, targetContainerId, targetIndex) => {
    setItems((prev) => {
      const moving = prev.find((i) => i.id === itemId);
      if (!moving) return prev;

      const withoutMoving = prev.filter((i) => i.id !== itemId);
      const targetSiblings = withoutMoving.filter((i) => i.containerId === targetContainerId);
      const clampedIdx = Math.max(0, Math.min(targetIndex, targetSiblings.length));

      const updatedMoving = { ...moving, containerId: targetContainerId };

      if (targetSiblings.length === 0) {
        return [...withoutMoving, updatedMoving];
      }

      if (clampedIdx === targetSiblings.length) {
        const lastSibling = targetSiblings[targetSiblings.length - 1];
        const insertAfterPos = withoutMoving.findIndex((i) => i.id === lastSibling.id) + 1;
        const next = [...withoutMoving];
        next.splice(insertAfterPos, 0, updatedMoving);
        return next;
      }

      const anchorSibling = targetSiblings[clampedIdx];
      const insertPos = withoutMoving.findIndex((i) => i.id === anchorSibling.id);
      const next = [...withoutMoving];
      next.splice(insertPos, 0, updatedMoving);
      return next;
    });
  }, []);

  // Word item pointer drag handler
  const handleItemPointerDown = useCallback(
    (e, item) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.stopPropagation();

      const targetEl = e.currentTarget;
      const rect = targetEl.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const offsetX = startX - rect.left;
      const offsetY = startY - rect.top;
      let dragging = false;
      let latestDrop = null;

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        if (!dragging && Math.hypot(dx, dy) > 6) {
          dragging = true;
          document.body.classList.add('is-dragging');
        }

        if (dragging) {
          latestDrop = computeDropPlacement(
            moveEvent.clientX,
            moveEvent.clientY,
            item.id
          );
          setItemDrag({
            item,
            x: moveEvent.clientX - offsetX,
            y: moveEvent.clientY - offsetY,
            clientY: moveEvent.clientY,
            width: rect.width,
            drop: latestDrop,
          });
        }
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        document.body.classList.remove('is-dragging');
        setItemDrag(null);
      };

      const onUp = () => {
        const wasDragging = dragging;
        const finalDrop = latestDrop;
        cleanup();
        if (wasDragging) {
          if (finalDrop) {
            moveItem(item.id, finalDrop.containerId, finalDrop.index);
          }
        } else {
          setEditingItemId(item.id);
        }
      };

      const onCancel = () => {
        cleanup();
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    },
    [moveItem]
  );

  // Tier row drag-handle pointer handler
  const handleTierHandlePointerDown = useCallback((e, tier, fromIndex) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const startY = e.clientY;
    let dragging = false;
    let currentTargetIdx = fromIndex;

    const computeTierDrop = (clientY) => {
      const rows = Array.from(document.querySelectorAll('[data-tier-row]'));
      if (rows.length === 0) return null;

      let targetIdx = 0;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i].getBoundingClientRect();
        if (clientY > r.top + r.height / 2) {
          targetIdx = i + 1;
        }
      }

      let indicatorY;
      const firstRect = rows[0].getBoundingClientRect();
      if (targetIdx < rows.length) {
        indicatorY = rows[targetIdx].getBoundingClientRect().top;
      } else {
        indicatorY = rows[rows.length - 1].getBoundingClientRect().bottom;
      }

      return {
        targetIdx,
        indicatorY,
        indicatorLeft: firstRect.left,
        indicatorWidth: firstRect.width,
      };
    };

    const onMove = (moveEvent) => {
      if (!dragging && Math.abs(moveEvent.clientY - startY) > 5) {
        dragging = true;
        document.body.classList.add('is-dragging');
      }
      if (dragging) {
        const placement = computeTierDrop(moveEvent.clientY);
        if (placement) {
          currentTargetIdx = placement.targetIdx;
          setTierDrag({
            tier,
            fromIndex,
            clientX: moveEvent.clientX,
            clientY: moveEvent.clientY,
            ...placement,
          });
        }
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      document.body.classList.remove('is-dragging');
      setTierDrag(null);
    };

    const onUp = () => {
      const wasDragging = dragging;
      const dropIdx = currentTargetIdx;
      cleanup();
      if (wasDragging) {
        const toIndex = dropIdx > fromIndex ? dropIdx - 1 : dropIdx;
        if (toIndex !== fromIndex) {
          setTiers((prev) => {
            const next = [...prev];
            const [moved] = next.splice(fromIndex, 1);
            next.splice(toIndex, 0, moved);
            return next;
          });
        }
      }
    };

    const onCancel = () => cleanup();

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }, []);

  // Create new word item
  const handleCreateWord = (e) => {
    e.preventDefault();
    const cleaned = newWordText.slice(0, MAX_TEXT_LENGTH).trim();
    if (!cleaned) return;

    const newItem = {
      id: createId('word'),
      text: cleaned,
      containerId: 'bank',
      fontId: creatorStyle.fontId,
      fillType: creatorStyle.fillType,
      color: creatorStyle.color,
      gradient: { ...creatorStyle.gradient },
      bgEnabled: creatorStyle.bgEnabled,
      bgColor: creatorStyle.bgColor,
    };

    setItems((prev) => [...prev, newItem]);
    setNewWordText('');
    showToast(`Додано слово «${cleaned}»`);
  };

  const handleSaveEditedWord = (updated) => {
    setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditingItemId(null);
  };

  const handleDeleteWord = (itemId) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
    setEditingItemId(null);
  };

  const handleAddTier = () => {
    if (tiers.length >= MAX_TIERS) {
      showToast(`Максимум ${MAX_TIERS} рівнів`);
      return;
    }
    const nextColor = TIER_COLOR_PALETTE[tiers.length % TIER_COLOR_PALETTE.length];
    const defaultLabels = ['S', 'A', 'B', 'C', 'D', 'E', 'F'];
    const fallbackName =
      tiers.length < defaultLabels.length
        ? defaultLabels[tiers.length]
        : `Рівень ${tiers.length + 1}`;
    const newTier = {
      id: createId('tier'),
      name: fallbackName.slice(0, MAX_TEXT_LENGTH),
      color: nextColor,
    };
    setTiers((prev) => [...prev, newTier]);
    showToast(`Додано рівень «${newTier.name}»`);
  };

  const handleSaveTier = (tierId, patch) => {
    setTiers((prev) => prev.map((t) => (t.id === tierId ? { ...t, ...patch } : t)));
    setEditingTierId(null);
  };

  const handleMoveTier = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= tiers.length) return;
    setTiers((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleDeleteTier = (tierId) => {
    if (tiers.length <= 1) return;
    setTiers((prev) => prev.filter((t) => t.id !== tierId));
    setItems((prev) =>
      prev.map((item) =>
        item.containerId === tierId ? { ...item, containerId: 'bank' } : item
      )
    );
    setEditingTierId(null);
    showToast('Рівень видалено, слова перенесено в банк');
  };

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { blob, filename } = await exportTierListToPng({
        title,
        boardBgColor,
        tiers,
        items,
      });
      if (!blob) throw new Error('Не вдалося створити зображення');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Зображення тир листа збережено!');
    } catch (err) {
      console.error(err);
      showToast('Помилка під час збереження зображення');
    } finally {
      setIsExporting(false);
    }
  };

  const handleReset = () => {
    setTitle(INITIAL_STATE.title);
    setBoardBgColor(INITIAL_STATE.boardBgColor);
    setTiers(INITIAL_STATE.tiers);
    setItems(INITIAL_STATE.items);
    setConfirmReset(false);
    showToast('Тир лист скинуто до початкового стану');
  };

  const lightBoard = isLightColor(boardBgColor);
  const bankItems = items.filter((i) => i.containerId === 'bank');
  const editingItem = items.find((i) => i.id === editingItemId) || null;
  const editingTierIndex = tiers.findIndex((t) => t.id === editingTierId);
  const editingTier = editingTierIndex >= 0 ? tiers[editingTierIndex] : null;

  return (
    <div className="app-shell">
      {/* Top Toolbar */}
      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <div className="brand__badge">S</div>
            <div>
              <h1 className="brand__title">Тир Лист Слів</h1>
              <p className="brand__subtitle">Пиши, стилізуй та перетягуй</p>
            </div>
          </div>

          <div className="topbar__actions">
            <div className="popover-wrap" ref={boardBgMenuRef}>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setShowBoardBgMenu((v) => !v)}
              >
                <span
                  className="color-dot"
                  style={{ backgroundColor: boardBgColor }}
                />
                <Palette size={16} />
                <span className="hide-xs">Фон листа</span>
              </button>

              {showBoardBgMenu && (
                <div className="popover-card">
                  <div className="popover-card__title">Колір фону тир листа</div>
                  <div className="swatch-row">
                    {BOARD_BG_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Фон листа ${hex}`}
                        className={`swatch ${
                          boardBgColor.toLowerCase() === hex.toLowerCase() ? 'is-selected' : ''
                        }`}
                        style={{ backgroundColor: hex }}
                        onClick={() => setBoardBgColor(hex)}
                      />
                    ))}
                    <label className="color-picker-btn">
                      <input
                        type="color"
                        value={boardBgColor}
                        onChange={(e) => setBoardBgColor(e.target.value)}
                      />
                      <span>Свій</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn--secondary"
              onClick={handleAddTier}
              disabled={tiers.length >= MAX_TIERS}
              title={`Додати новий рівень (${tiers.length}/${MAX_TIERS})`}
            >
              <Plus size={16} />
              <span>Рівень</span>
              <span className="count-badge">
                {tiers.length}/{MAX_TIERS}
              </span>
            </button>

            <button
              type="button"
              className="btn btn--primary"
              onClick={handleExport}
              disabled={isExporting}
            >
              <Download size={16} />
              <span>{isExporting ? 'Збереження...' : 'Зберегти фото'}</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost icon-only-sm"
              onClick={() => setConfirmReset(true)}
              title="Скинути тир лист"
              aria-label="Скинути тир лист"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {/* Tier List Board */}
        <section
          className={`tier-board ${lightBoard ? 'tier-board--light' : 'tier-board--dark'}`}
          style={{ backgroundColor: boardBgColor }}
          aria-label="Дошка тир листа"
        >
          <div className="board-title-wrap">
            <div className="board-title-input-box">
              <Pencil size={15} className="board-title-icon" />
              <input
                type="text"
                className="board-title-input"
                value={title}
                maxLength={MAX_TITLE_LENGTH}
                onChange={(e) => setTitle(e.target.value.slice(0, MAX_TITLE_LENGTH))}
                placeholder="Назва тир листа (видно на фото)..."
                aria-label="Назва тир листа"
                style={{ color: getContrastTextColor(boardBgColor) }}
              />
            </div>
          </div>

          <div className="tier-rows-frame">
            {tiers.map((tier, index) => {
              const tierItems = items.filter((item) => item.containerId === tier.id);
              const isDropTarget = itemDrag?.drop?.containerId === tier.id;
              const isBeingDragged = tierDrag?.tier?.id === tier.id;

              return (
                <div
                  key={tier.id}
                  data-tier-row={tier.id}
                  className={[
                    'tier-row',
                    isDropTarget ? 'tier-row--drop-active' : '',
                    isBeingDragged ? 'tier-row--dragging' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <button
                    type="button"
                    data-tier-drag-handle={tier.id}
                    className="tier-drag-handle"
                    onPointerDown={(e) => handleTierHandlePointerDown(e, tier, index)}
                    title="Потягніть вгору або вниз, щоб перемістити рівень"
                    aria-label={`Перемістити рівень ${tier.name}`}
                  >
                    <GripVertical size={16} />
                  </button>

                  <button
                    type="button"
                    className="tier-label-btn"
                    style={{
                      backgroundColor: tier.color,
                      color: getContrastTextColor(tier.color),
                    }}
                    onClick={() => setEditingTierId(tier.id)}
                    title="Натисніть, щоб змінити назву або колір рівня"
                  >
                    <span className="tier-label-btn__text">{tier.name}</span>
                  </button>

                  <div
                    data-drop-container={tier.id}
                    className="tier-items-zone"
                  >
                    {tierItems.length === 0 ? (
                      <span className="tier-empty-hint">Перетягніть слово сюди</span>
                    ) : (
                      tierItems.map((item) => (
                        <WordChip
                          key={item.id}
                          item={item}
                          lightBoard={lightBoard}
                          isDraggingSource={itemDrag?.item?.id === item.id}
                          onPointerDown={(e) => handleItemPointerDown(e, item)}
                        />
                      ))
                    )}
                  </div>

                  <div className="tier-row-actions">
                    <button
                      type="button"
                      className="tier-action-btn"
                      onClick={() => setEditingTierId(tier.id)}
                      title="Налаштувати рівень"
                      aria-label={`Налаштувати рівень ${tier.name}`}
                    >
                      <SlidersHorizontal size={15} />
                    </button>
                    <button
                      type="button"
                      className="tier-action-btn tier-action-btn--danger"
                      onClick={() => handleDeleteTier(tier.id)}
                      disabled={tiers.length <= 1}
                      title={tiers.length <= 1 ? 'Потрібен хоча б 1 рівень' : 'Видалити рівень'}
                      aria-label={`Видалити рівень ${tier.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Word Creator + Bank Section */}
        <section className="creator-panel" aria-label="Створення та банк слів">
          <div className="word-bank-section">
            <div className="word-bank-header">
              <h2>Банк слів</h2>
              <span className="word-bank-hint">
                Перетягніть слово в рівень • Натисніть на слово, щоб змінити або видалити
              </span>
            </div>

            <div
              data-drop-container="bank"
              className={`word-bank-dropzone ${
                itemDrag?.drop?.containerId === 'bank' ? 'is-drop-active' : ''
              }`}
            >
              {bankItems.length === 0 ? (
                <p className="bank-empty-text">
                  Тут з’являтимуться створені слова. Введіть текст нижче та натисніть «Додати».
                </p>
              ) : (
                bankItems.map((item) => (
                  <WordChip
                    key={item.id}
                    item={item}
                    isDraggingSource={itemDrag?.item?.id === item.id}
                    onPointerDown={(e) => handleItemPointerDown(e, item)}
                  />
                ))
              )}
            </div>
          </div>

          <form onSubmit={handleCreateWord} className="creator-form">
            <div className="creator-input-row">
              <div className="creator-input-wrap">
                <input
                  type="text"
                  className="text-input text-input--lg"
                  value={newWordText}
                  maxLength={MAX_TEXT_LENGTH}
                  onChange={(e) => setNewWordText(e.target.value.slice(0, MAX_TEXT_LENGTH))}
                  placeholder="Напишіть слово або фразу (до 32 символів)..."
                  aria-label="Нове слово"
                />
                <span className="input-counter">
                  {newWordText.length}/{MAX_TEXT_LENGTH}
                </span>
              </div>

              <button
                type="submit"
                className="btn btn--primary btn--lg"
                disabled={!newWordText.trim()}
              >
                <Sparkles size={17} />
                <span>Додати</span>
              </button>
            </div>

            <div className="creator-preview-bar">
              <div className="creator-preview-left">
                <span className="muted-label">Вигляд:</span>
                <WordChip
                  item={{
                    id: 'preview',
                    text: newWordText.trim() || 'Ваше слово',
                    ...creatorStyle,
                  }}
                  isGhost
                />
              </div>

              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setShowCreatorStyles((v) => !v)}
              >
                <span>Стиль тексту</span>
                {showCreatorStyles ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
            </div>

            {showCreatorStyles && (
              <WordStyleControls styleValue={creatorStyle} onChange={setCreatorStyle} />
            )}
          </form>
        </section>
      </main>

      {/* Dragging Visual Overlays */}
      {itemDrag?.drop?.indicator && (
        <div
          className="drop-insertion-bar"
          style={{
            left: `${itemDrag.drop.indicator.left}px`,
            top: `${itemDrag.drop.indicator.top}px`,
            height: `${itemDrag.drop.indicator.height}px`,
          }}
        />
      )}

      {itemDrag && (
        <div
          className="drag-ghost-layer"
          style={{
            transform: `translate3d(${itemDrag.x}px, ${itemDrag.y}px, 0)`,
          }}
        >
          <WordChip item={itemDrag.item} isGhost />
        </div>
      )}

      {tierDrag && (
        <>
          <div
            className="tier-drop-line"
            style={{
              left: `${tierDrag.indicatorLeft}px`,
              top: `${tierDrag.indicatorY}px`,
              width: `${tierDrag.indicatorWidth}px`,
            }}
          />
          <div
            className="tier-drag-ghost"
            style={{
              transform: `translate3d(${tierDrag.clientX + 12}px, ${tierDrag.clientY - 22}px, 0)`,
              backgroundColor: tierDrag.tier.color,
              color: getContrastTextColor(tierDrag.tier.color),
            }}
          >
            <GripVertical size={15} />
            <span>{tierDrag.tier.name}</span>
          </div>
        </>
      )}

      {/* Modals */}
      {editingItem && (
        <WordEditModal
          item={editingItem}
          tiers={tiers}
          onSave={handleSaveEditedWord}
          onDelete={handleDeleteWord}
          onClose={() => setEditingItemId(null)}
        />
      )}

      {editingTier && (
        <TierEditModal
          tier={editingTier}
          index={editingTierIndex}
          totalTiers={tiers.length}
          onSave={handleSaveTier}
          onMove={handleMoveTier}
          onDelete={handleDeleteTier}
          onClose={() => setEditingTierId(null)}
        />
      )}

      {confirmReset && (
        <div className="modal-backdrop" onClick={() => setConfirmReset(false)}>
          <div
            className="modal-sheet modal-sheet--sm"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Скинути тир лист?</h3>
            </div>
            <div className="modal-body">
              <p className="confirm-text">
                Усі поточні рівні, слова та стилі будуть замінені на початковий шаблон.
              </p>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setConfirmReset(false)}
                >
                  Скасувати
                </button>
                <button type="button" className="btn btn--danger" onClick={handleReset}>
                  <RotateCcw size={15} />
                  <span>Скинути</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
