const MEDALS = ['🥇', '🥈', '🥉'];

function getMedal(index) {
  return MEDALS[index] || `#${index + 1}`;
}

function formatStat(value, decimals = 1) {
  if (value == null) return '—';
  if (typeof value === 'number') return value.toFixed(decimals);
  return String(value);
}

function formatPercent(value) {
  if (value == null) return '—';
  return `${(value * 100).toFixed(1)}%`;
}

function formatDuration(seconds) {
  if (!seconds) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatNumber(n) {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

module.exports = { getMedal, formatStat, formatPercent, formatDuration, formatNumber };
