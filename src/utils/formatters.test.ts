import test from 'node:test';
import assert from 'node:assert/strict';
import { formatNomorWA, getDaysSinceUpdate, isStockStaleOver14Days } from './formatters.ts';

test('formatNomorWA strips non-digits and normalizes leading 0 or 8 to 62', () => {
  assert.equal(formatNomorWA('+62 812-3456-7890'), '6281234567890');
  assert.equal(formatNomorWA('0812 3456 7890'), '6281234567890');
  assert.equal(formatNomorWA('812-3456-7890'), '6281234567890');
  assert.equal(formatNomorWA('6281234567890'), '6281234567890');
  assert.equal(formatNomorWA('  '), '');
});

test('isStockStaleOver14Days flags updates older than 14 days', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');
  assert.equal(getDaysSinceUpdate('2026-12-06T12:00:00.000Z', now), 14);
  assert.equal(isStockStaleOver14Days('2026-12-06T12:00:00.000Z', now), false);
  assert.equal(getDaysSinceUpdate('2026-12-05T11:00:00.000Z', now), 15);
  assert.equal(isStockStaleOver14Days('2026-12-05T11:00:00.000Z', now), true);
});
