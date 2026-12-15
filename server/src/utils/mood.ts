export const MOODS: Record<number, { emoji: string; label: string }> = {
  1: { emoji: '😭', label: 'Very Bad' },
  2: { emoji: '😔', label: 'Bad' },
  3: { emoji: '😐', label: 'Neutral' },
  4: { emoji: '😁', label: 'Good' },
  5: { emoji: '🥳', label: 'Amazing' },
};

export function getMood(value: number) {
  return MOODS[value] || MOODS[3];
}
