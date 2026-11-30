import { describe, expect, it } from 'vitest';
import { RECONNECT_BASE_MS, RECONNECT_MAX_MS, reconnectDelay } from '../main/backoff';

const middle = () => 0.5;

describe('reconnectDelay', () => {
  it('doubles from 60 s and stops at 15 min', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 40].map((a) => reconnectDelay(a, middle))).toEqual([
      60_000, 120_000, 240_000, 480_000, 900_000, 900_000, 900_000, 900_000,
    ]);
  });

  it('spreads clients by ±30%', () => {
    expect(reconnectDelay(0, () => 0)).toBe(RECONNECT_BASE_MS * 0.7);
    expect(reconnectDelay(0, () => 0.999999)).toBeCloseTo(RECONNECT_BASE_MS * 1.3, -2);
    expect(reconnectDelay(10, () => 0)).toBe(RECONNECT_MAX_MS * 0.7);
    for (let i = 0; i < 200; i++) {
      const ms = reconnectDelay(3);
      expect(ms).toBeGreaterThanOrEqual(480_000 * 0.7);
      expect(ms).toBeLessThanOrEqual(480_000 * 1.3);
    }
  });

  it('treats odd attempts as the first one', () => {
    expect(reconnectDelay(-2, middle)).toBe(RECONNECT_BASE_MS);
    expect(reconnectDelay(Number.NaN, middle)).toBe(RECONNECT_BASE_MS);
  });
});
