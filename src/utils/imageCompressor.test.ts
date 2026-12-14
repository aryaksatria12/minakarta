import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateConstrainedDimensions } from './imageCompressor';

test('calculateConstrainedDimensions preserves aspect ratio within 1000px max dimension', () => {
  // Wide landscape image
  assert.deepEqual(calculateConstrainedDimensions(2000, 1000, 1000), {
    width: 1000,
    height: 500,
  });

  // Tall portrait image
  assert.deepEqual(calculateConstrainedDimensions(900, 1800, 1000), {
    width: 500,
    height: 1000,
  });

  // Already smaller than 1000px
  assert.deepEqual(calculateConstrainedDimensions(800, 600, 1000), {
    width: 800,
    height: 600,
  });
});
