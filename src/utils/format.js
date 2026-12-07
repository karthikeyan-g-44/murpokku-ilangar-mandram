/**
 * Format an ISO timestamp into a readable date and time string.
 */
export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format an ISO timestamp into a short date string.
 */
export function formatShortDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Validate folder name input.
 */
export function validateFolderName(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Folder name is required.' };
  }
  if (trimmed.length > 120) {
    return { valid: false, error: 'Folder name must be 120 characters or less.' };
  }
  return { valid: true, value: trimmed };
}

/**
 * Validate text record title and content input.
 */
export function validateRecordInput(title, content) {
  const trimmedTitle = (title || '').trim();
  const rawContent = content ?? '';

  if (!trimmedTitle) {
    return { valid: false, error: 'Text title is required.' };
  }
  if (trimmedTitle.length > 200) {
    return { valid: false, error: 'Text title must be 200 characters or less.' };
  }
  if (rawContent.length > 200000) {
    return { valid: false, error: 'Text content is too large (max 200,000 characters).' };
  }
  return {
    valid: true,
    title: trimmedTitle,
    content: rawContent,
  };
}

/**
 * Truncate text cleanly for card previews.
 */
export function truncateText(text, maxLength = 140) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}
