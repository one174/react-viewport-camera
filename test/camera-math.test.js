import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_ZOOM, MIN_ZOOM, boundCamera, zoomAt } from '../src/camera-math.js';

const almostEqual = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);

test('zoom keeps the plane point under an off-center cursor fixed', () => {
  const before = { zoom: 1.4, x: 83, y: -54 };
  const anchor = { x: 217, y: 119 };
  const after = zoomAt(before, 2.7, anchor);

  almostEqual((anchor.x - before.x) / before.zoom, (anchor.x - after.x) / after.zoom);
  almostEqual((anchor.y - before.y) / before.zoom, (anchor.y - after.y) / after.zoom);

  const restored = zoomAt(after, before.zoom, anchor);
  almostEqual(restored.x, before.x);
  almostEqual(restored.y, before.y);
});

test('camera stays within the configured zoom range and pan bounds', () => {
  const size = { width: 800, height: 620 };
  const bounded = boundCamera({ zoom: 99, x: 1e8, y: -1e8 }, size, size);

  assert.equal(bounded.zoom, MAX_ZOOM);
  almostEqual(bounded.x, 1224);
  almostEqual(bounded.y, -923.8);
  assert.equal(zoomAt({ zoom: 1, x: 0, y: 0 }, 0.1).zoom, MIN_ZOOM);
});
