import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFotoIkanStoragePath,
  formatNomorWA,
  getDaysSinceUpdate,
  isStockStaleOver14Days,
  resolveLoginEmailFromInput,
} from './formatters.ts';

test('formatNomorWA strips non-digits and normalizes leading 0 or 8 to 62', () => {
  assert.equal(formatNomorWA('+62 812-3456-7890'), '6281234567890');
  assert.equal(formatNomorWA('0812 3456 7890'), '6281234567890');
  assert.equal(formatNomorWA('812-3456-7890'), '6281234567890');
  assert.equal(formatNomorWA('6281234567890'), '6281234567890');
  assert.equal(formatNomorWA('  '), '');
});

test('resolveLoginEmailFromInput converts WhatsApp inputs to @minakarta.id and preserves admin emails', () => {
  assert.equal(resolveLoginEmailFromInput('0812-3456-7890'), '6281234567890@minakarta.id');
  assert.equal(resolveLoginEmailFromInput('81234567890'), '6281234567890@minakarta.id');
  assert.equal(resolveLoginEmailFromInput('Admin@Purwakarta.go.id '), 'admin@purwakarta.go.id');
  assert.equal(resolveLoginEmailFromInput('0812'), '');
});

test('extractFotoIkanStoragePath extracts object path inside foto-ikan bucket safely', () => {
  assert.equal(
    extractFotoIkanStoragePath(
      'https://xyz.supabase.co/storage/v1/object/public/foto-ikan/profil/p1-170000.jpg?t=123'
    ),
    'profil/p1-170000.jpg'
  );
  assert.equal(extractFotoIkanStoragePath('https://example.com/other/photo.jpg'), null);
  assert.equal(extractFotoIkanStoragePath(null), null);
});

test('isStockStaleOver14Days flags updates older than 14 days', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');
  assert.equal(getDaysSinceUpdate('2026-12-06T12:00:00.000Z', now), 14);
  assert.equal(isStockStaleOver14Days('2026-12-06T12:00:00.000Z', now), false);
  assert.equal(getDaysSinceUpdate('2026-12-05T11:00:00.000Z', now), 15);
  assert.equal(isStockStaleOver14Days('2026-12-05T11:00:00.000Z', now), true);
});
