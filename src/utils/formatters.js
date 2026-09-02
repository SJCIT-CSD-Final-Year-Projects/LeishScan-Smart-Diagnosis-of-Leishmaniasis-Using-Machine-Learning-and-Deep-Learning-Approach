export function formatTimestamp(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function formatConfidence(value) {
  return (value * 100).toFixed(1);
}

export function getConfidenceColor(confidence) {
  const pct = confidence * 100;
  if (pct >= 80) return '#059669'; // Emerald / safe
  if (pct >= 60) return '#D97706'; // Amber / warning
  return '#DC2626'; // Crimson / danger
}

export function getConfidenceLabel(confidence) {
  const pct = confidence * 100;
  if (pct >= 80) return 'High Confidence';
  if (pct >= 60) return 'Moderate Confidence';
  return 'Low Confidence';
}
