import { useState, useRef, useEffect, useCallback } from 'react';
import { applyBoldToText } from '../utils/editorFormatting';

/**
 * Custom hook providing robust undo/redo history and bold formatting for text areas.
 *
 * Guarantees:
 * 1. Undo reverses recent typing bursts and formatting changes.
 * 2. Redo restores undone states.
 * 3. Any new edit after undo clears invalid future redo history (no history loops).
 * 4. Section isolation via sectionKey to prevent cross-section history pollution.
 * 5. Selection and cursor preservation after undo/redo/bold.
 */
export function useEditorHistory({
  initialValue = '',
  onValueChange,
  textareaRef,
  sectionKey = 'default',
  maxHistory = 50
}) {
  // Map of sectionKey -> { history: Array, pointer: number }
  const sectionHistoryMapRef = useRef({});

  // Active section tracking
  const currentSectionKeyRef = useRef(sectionKey);

  // Latest value ref to avoid stale closures
  const currentValueRef = useRef(initialValue);

  // History stack for the current section
  const historyRef = useRef([{ value: initialValue, cursor: { start: 0, end: 0 } }]);
  const pointerRef = useRef(0);

  // State to trigger UI re-renders for disabled states
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Typing debounce timer
  const typingTimerRef = useRef(null);
  const isTypingSessionRef = useRef(false);

  const updateFlags = useCallback(() => {
    setCanUndo(pointerRef.current > 0);
    setCanRedo(pointerRef.current < historyRef.current.length - 1);
  }, []);

  // Helper to focus and set cursor on textarea
  const restoreCursor = useCallback((cursor) => {
    const el = textareaRef?.current;
    if (!el) return;

    // Use requestAnimationFrame or setTimeout to ensure DOM is updated
    requestAnimationFrame(() => {
      try {
        el.focus();
        if (cursor && typeof cursor.start === 'number' && typeof cursor.end === 'number') {
          const safeStart = Math.min(cursor.start, el.value.length);
          const safeEnd = Math.min(cursor.end, el.value.length);
          el.setSelectionRange(safeStart, safeEnd);
        }
      } catch (e) {
        // Ignore focus errors if element unmounted
      }
    });
  }, [textareaRef]);

  const initialValueRef = useRef(initialValue);
  initialValueRef.current = initialValue;

  // Handle sectionKey change (e.g., user switches between Mataleeb in Step 4)
  useEffect(() => {
    if (sectionKey === currentSectionKeyRef.current) return;

    // 1. Flush any pending typing in previous section
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    // 2. Save previous section state
    sectionHistoryMapRef.current[currentSectionKeyRef.current] = {
      history: [...historyRef.current],
      pointer: pointerRef.current,
      value: currentValueRef.current
    };

    // 3. Switch section key
    currentSectionKeyRef.current = sectionKey;

    // 4. Restore or initialize new section state
    const existing = sectionHistoryMapRef.current[sectionKey];
    if (existing && Array.isArray(existing.history) && existing.history.length > 0) {
      historyRef.current = existing.history;
      pointerRef.current = existing.pointer;
      currentValueRef.current = existing.value;
    } else {
      const fallbackVal = initialValueRef.current;
      historyRef.current = [{ value: fallbackVal, cursor: { start: 0, end: 0 } }];
      pointerRef.current = 0;
      currentValueRef.current = fallbackVal;
    }

    isTypingSessionRef.current = false;
    updateFlags();
  }, [sectionKey, updateFlags]);

  // Flush any pending typing edits before committing an explicit action
  const flushPendingTyping = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    isTypingSessionRef.current = false;
  }, []);

  /**
   * Push an immediate snapshot (formatting, footnote, branch, or paste)
   */
  const pushImmediateChange = useCallback((newValue, cursor) => {
    flushPendingTyping();

    const currentSnapshot = historyRef.current[pointerRef.current];
    if (currentSnapshot && currentSnapshot.value === newValue) {
      return;
    }

    // Truncate redo history after current pointer
    const truncated = historyRef.current.slice(0, pointerRef.current + 1);

    // Limit history length
    if (truncated.length >= maxHistory) {
      truncated.shift();
    }

    truncated.push({
      value: newValue,
      cursor: cursor || { start: newValue.length, end: newValue.length }
    });

    historyRef.current = truncated;
    pointerRef.current = truncated.length - 1;
    currentValueRef.current = newValue;

    updateFlags();
    onValueChange?.(newValue);
    if (cursor) {
      restoreCursor(cursor);
    }
  }, [flushPendingTyping, maxHistory, onValueChange, restoreCursor, updateFlags]);

  /**
   * Handle text changes from typing
   */
  const handleContentChange = useCallback((newValue) => {
    currentValueRef.current = newValue;
    onValueChange?.(newValue);

    const el = textareaRef?.current;
    const cursor = el && typeof el.selectionStart === 'number'
      ? { start: el.selectionStart, end: el.selectionEnd }
      : { start: newValue.length, end: newValue.length };

    // If new typing occurs, truncate redo stack immediately so invalid redo is cleared
    if (pointerRef.current < historyRef.current.length - 1) {
      historyRef.current = historyRef.current.slice(0, pointerRef.current + 1);
    }

    // Debounce typing into snapshots (500ms)
    if (!isTypingSessionRef.current) {
      // Start a new typing session snapshot
      isTypingSessionRef.current = true;
      historyRef.current.push({ value: newValue, cursor });
      pointerRef.current = historyRef.current.length - 1;
      updateFlags();
    } else {
      // Update top snapshot during active typing
      historyRef.current[pointerRef.current] = { value: newValue, cursor };
    }

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }

    typingTimerRef.current = setTimeout(() => {
      isTypingSessionRef.current = false;
      updateFlags();
    }, 500);
  }, [onValueChange, textareaRef, updateFlags]);

  /**
   * Undo: Reverses the most recent editing action
   */
  const undo = useCallback(() => {
    flushPendingTyping();

    if (pointerRef.current <= 0) return;

    pointerRef.current -= 1;
    const target = historyRef.current[pointerRef.current];
    if (!target) return;

    currentValueRef.current = target.value;
    updateFlags();
    onValueChange?.(target.value);
    restoreCursor(target.cursor);
  }, [flushPendingTyping, onValueChange, restoreCursor, updateFlags]);

  /**
   * Redo: Restores the previously undone action
   */
  const redo = useCallback(() => {
    flushPendingTyping();

    if (pointerRef.current >= historyRef.current.length - 1) return;

    pointerRef.current += 1;
    const target = historyRef.current[pointerRef.current];
    if (!target) return;

    currentValueRef.current = target.value;
    updateFlags();
    onValueChange?.(target.value);
    restoreCursor(target.cursor);
  }, [flushPendingTyping, onValueChange, restoreCursor, updateFlags]);

  /**
   * Apply / toggle bold formatting on current selection
   */
  const handleBold = useCallback(() => {
    const el = textareaRef?.current;
    const text = currentValueRef.current || '';

    let start = text.length;
    let end = text.length;

    if (el && typeof el.selectionStart === 'number') {
      start = el.selectionStart;
      end = el.selectionEnd ?? el.selectionStart;
    }

    const { newText, newStart, newEnd } = applyBoldToText(text, start, end);
    pushImmediateChange(newText, { start: newStart, end: newEnd });
  }, [pushImmediateChange, textareaRef]);

  /**
   * Standard keyboard shortcut handler:
   * - Ctrl+B / Cmd+B -> Bold
   * - Ctrl+Z / Cmd+Z -> Undo
   * - Ctrl+Y / Cmd+Y or Ctrl+Shift+Z -> Redo
   */
  const handleKeyDown = useCallback((e) => {
    const isMod = e.ctrlKey || e.metaKey;
    if (!isMod) return;

    const key = e.key.toLowerCase();

    if (key === 'b') {
      e.preventDefault();
      handleBold();
      return;
    }

    if (key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
      return;
    }

    if (key === 'y' || (key === 'z' && e.shiftKey)) {
      e.preventDefault();
      redo();
      return;
    }
  }, [handleBold, undo, redo]);

  /**
   * Force reset history (e.g., when resetting content or applying new AI generation)
   */
  const resetHistory = useCallback((newValue, newKey = sectionKey) => {
    flushPendingTyping();
    const val = String(newValue ?? '');
    historyRef.current = [{ value: val, cursor: { start: 0, end: 0 } }];
    pointerRef.current = 0;
    currentValueRef.current = val;
    currentSectionKeyRef.current = newKey;
    sectionHistoryMapRef.current[newKey] = {
      history: historyRef.current,
      pointer: 0,
      value: val
    };
    updateFlags();
  }, [flushPendingTyping, sectionKey, updateFlags]);

  /**
   * Initialize or restore history for a section.
   * If existing history exists for this sectionKey, restore it without wiping.
   * If not, initialize with the provided value.
   */
  const initSection = useCallback((newValue, key = sectionKey) => {
    flushPendingTyping();
    const val = String(newValue ?? '');
    const existing = sectionHistoryMapRef.current[key];
    if (existing && Array.isArray(existing.history) && existing.history.length > 0) {
      historyRef.current = existing.history;
      pointerRef.current = existing.pointer;
      currentValueRef.current = existing.value;
      currentSectionKeyRef.current = key;
      updateFlags();
      return;
    }
    historyRef.current = [{ value: val, cursor: { start: 0, end: 0 } }];
    pointerRef.current = 0;
    currentValueRef.current = val;
    currentSectionKeyRef.current = key;
    sectionHistoryMapRef.current[key] = {
      history: historyRef.current,
      pointer: 0,
      value: val
    };
    updateFlags();
  }, [flushPendingTyping, sectionKey, updateFlags]);

  return {
    canUndo,
    canRedo,
    undo,
    redo,
    handleBold,
    handleContentChange,
    handleKeyDown,
    pushImmediateChange,
    resetHistory,
    initSection,
    currentValue: currentValueRef.current
  };
}

export default useEditorHistory;
