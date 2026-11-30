import React from 'react';

/**
 * Toggles or applies bold formatting (**text**) to selected text.
 *
 * @param {string} text - The full content string
 * @param {number} selectionStart - Start offset of selection
 * @param {number} selectionEnd - End offset of selection
 * @returns {{ newText: string, newStart: number, newEnd: number, action: string }}
 */
export function applyBoldToText(text = '', selectionStart = 0, selectionEnd = 0) {
  const currentText = String(text ?? '');
  const start = Math.max(0, Math.min(selectionStart, currentText.length));
  const end = Math.max(start, Math.min(selectionEnd, currentText.length));

  // Case 1: No selection (cursor only).
  // Insert placeholder **** and place cursor inside so typing immediately produces bold text.
  if (start === end) {
    const before = currentText.slice(0, start);
    const after = currentText.slice(start);
    return {
      newText: `${before}****${after}`,
      newStart: start + 2,
      newEnd: start + 2,
      action: 'insert_placeholder'
    };
  }

  const selectedText = currentText.slice(start, end);

  // Case 2: Selected text is already wrapped directly in **...**
  if (selectedText.startsWith('**') && selectedText.endsWith('**') && selectedText.length >= 4) {
    const unwrapped = selectedText.slice(2, -2);
    const newText = currentText.slice(0, start) + unwrapped + currentText.slice(end);
    return {
      newText,
      newStart: start,
      newEnd: start + unwrapped.length,
      action: 'unwrap'
    };
  }

  // Case 3: The selection is directly enclosed by ** before and after
  if (
    start >= 2 &&
    end + 2 <= currentText.length &&
    currentText.slice(start - 2, start) === '**' &&
    currentText.slice(end, end + 2) === '**'
  ) {
    const newText = currentText.slice(0, start - 2) + selectedText + currentText.slice(end + 2);
    return {
      newText,
      newStart: start - 2,
      newEnd: start - 2 + selectedText.length,
      action: 'unwrap_surrounding'
    };
  }

  // Case 4: Handle potential leading or trailing whitespace in the selection (e.g., double-clicking a word)
  const leadingWsMatch = selectedText.match(/^\s*/);
  const trailingWsMatch = selectedText.match(/\s*$/);
  const leadingWs = leadingWsMatch ? leadingWsMatch[0] : '';
  const trailingWs = trailingWsMatch ? trailingWsMatch[0] : '';
  const core = selectedText.slice(leadingWs.length, selectedText.length - trailingWs.length);

  if (!core) {
    // Only whitespace selected
    const newText = currentText.slice(0, start) + `**${selectedText}**` + currentText.slice(end);
    return {
      newText,
      newStart: start,
      newEnd: start + selectedText.length + 4,
      action: 'wrap'
    };
  }

  // If the trimmed core is already wrapped with **
  if (core.startsWith('**') && core.endsWith('**') && core.length >= 4) {
    const unwrappedCore = core.slice(2, -2);
    const newSelected = `${leadingWs}${unwrappedCore}${trailingWs}`;
    const newText = currentText.slice(0, start) + newSelected + currentText.slice(end);
    return {
      newText,
      newStart: start + leadingWs.length,
      newEnd: start + leadingWs.length + unwrappedCore.length,
      action: 'unwrap_core'
    };
  }

  // Apply bold formatting to the core selection
  const wrappedCore = `**${core}**`;
  const newSelected = `${leadingWs}${wrappedCore}${trailingWs}`;
  const newText = currentText.slice(0, start) + newSelected + currentText.slice(end);
  return {
    newText,
    newStart: start + leadingWs.length,
    newEnd: start + leadingWs.length + wrappedCore.length,
    action: 'wrap'
  };
}

/**
 * Parses inline bold markdown/HTML tags and returns React elements.
 * Preserves text without bold markers with zero overhead.
 */
export function renderInlineFormatting(text) {
  if (!text || typeof text !== 'string') return text;

  // Regex matches **bold**, <b>bold</b>, or <strong>bold</strong>
  const boldRegex = /(?:\*\*(.+?)\*\*|<b>(.+?)<\/b>|<strong>(.+?)<\/strong>)/gs;
  if (!boldRegex.test(text)) {
    return text;
  }
  boldRegex.lastIndex = 0;

  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = boldRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const boldContent = match[1] ?? match[2] ?? match[3];
    parts.push(
      React.createElement('strong', { key: match.index, style: { fontWeight: 'bold' } }, boldContent)
    );
    lastIndex = boldRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

/**
 * Strips formatting tokens (**...**, <b>...</b>) for accurate physical width measurement.
 */
export function stripFormattingForMeasurement(text = '') {
  if (!text || typeof text !== 'string') return '';
  return text.replace(/\*\*/g, '').replace(/<\/?(?:b|strong)>/gi, '');
}
