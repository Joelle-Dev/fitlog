export function appendSpeechText(base, spoken) {
  const text = String(spoken || '').trim();
  if (!text) return base || '';
  const current = base || '';
  const sep = current && !/[\s，。；、！？.!?]$/.test(current) ? '，' : '';
  return `${current}${sep}${text}`;
}
