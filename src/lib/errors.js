const IGNORABLE_PATTERNS = [
  /ResizeObserver loop/i,
  /Script error/i,
  /AbortError/i,
  /The operation was aborted/i,
  /message channel closed/i,
  /network error/i
];

export function isIgnorableError(error) {
  if (!error) return true;
  const message = String(error.message || error.reason || error || '');
  return IGNORABLE_PATTERNS.some((pattern) => pattern.test(message));
}
