/**
 * Computes a lightweight password strength assessment for inline registration hints.
 * Returns { score: 0-4, label: string, tone: 'weak'|'fair'|'good'|'strong', hint: string }.
 */
export function getPasswordStrength(password = '') {
  const value = String(password);
  if (!value) {
    return { score: 0, label: '', tone: 'empty', hint: 'At least 8 characters' };
  }

  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  // Cap at 4 steps for clean UI bars
  const normalized = Math.min(4, value.length < 8 ? Math.min(1, score) : Math.max(1, score - (value.length < 12 && score > 3 ? 1 : 0)));

  if (value.length < 8) {
    return {
      score: 1,
      label: 'Too short',
      tone: 'weak',
      hint: `Add ${8 - value.length} more character${8 - value.length === 1 ? '' : 's'}`,
    };
  }
  if (normalized <= 1) {
    return {
      score: 1,
      label: 'Weak',
      tone: 'weak',
      hint: 'Try adding uppercase letters, numbers, or symbols',
    };
  }
  if (normalized === 2) {
    return {
      score: 2,
      label: 'Fair',
      tone: 'fair',
      hint: 'Good start — add a number or symbol for extra strength',
    };
  }
  if (normalized === 3) {
    return {
      score: 3,
      label: 'Good',
      tone: 'good',
      hint: 'Solid password',
    };
  }
  return {
    score: 4,
    label: 'Strong',
    tone: 'strong',
    hint: 'Strong, hard-to-guess password',
  };
}
