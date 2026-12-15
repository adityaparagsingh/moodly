import { describe, it, expect } from 'vitest';
import { getMood } from './mood.js';

describe('getMood', () => {
  it('returns correct emoji for each level', () => {
    expect(getMood(1).emoji).toBe('😭');
    expect(getMood(3).emoji).toBe('😐');
    expect(getMood(5).emoji).toBe('🥳');
  });

  it('falls back to neutral', () => {
    expect(getMood(99).label).toBe('Neutral');
  });
});
