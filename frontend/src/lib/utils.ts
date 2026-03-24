export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map((segment) => segment[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function formatLabel(value: string): string {
  return value
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function formatChannelLabel(value: string): string {
  if (value === 'website_chat') {
    return 'Website chat';
  }
  return formatLabel(value);
}

export function formatClock(value: string): string {
  const date = new Date(value);

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDateLabel(value: string): string {
  const date = new Date(value);

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatDateTimeLabel(value: string): string {
  const date = new Date(value);

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDurationMinutes(milliseconds: number): string {
  if (milliseconds <= 0) {
    return '0m';
  }

  const minutes = milliseconds / 60000;

  if (minutes >= 1) {
    return `${minutes.toFixed(1)}m`;
  }

  return `${Math.round(milliseconds / 1000)}s`;
}

export function getConfidenceBand(confidence: number): 'high' | 'moderate' | 'watch' {
  if (confidence >= 0.85) {
    return 'high';
  }

  if (confidence >= 0.7) {
    return 'moderate';
  }

  return 'watch';
}
