import assert from 'node:assert/strict';
import { createDisplacementMap } from '../dist/assets/vendor/liquid-glass/lens.js';

let captured, calls = 0;
function mockCanvas(failure) {
  return {
    getContext(type) {
      assert.equal(type, '2d');
      if (failure === 'context') return null;
      return {
        createImageData(width, height) { return { width, height, data: new Uint8ClampedArray(width * height * 4) }; },
        putImageData(image) { captured = image; }
      };
    },
    toDataURL(type) {
      assert.equal(type, 'image/png');
      if (failure === 'encoding') throw new Error('Encoding unavailable');
      return failure === 'empty' ? 'data:,' : 'data:image/png;base64,fixture';
    }
  };
}
let failure;
globalThis.document = { createElement(tag) { assert.equal(tag, 'canvas'); calls++; return mockCanvas(failure); } };
function pixel(x, y) {
  const start = (y * captured.width + x) * 4;
  return [...captured.data.slice(start, start + 4)];
}

for (const box of [[0, 64, 20], [320, -1, 0], [NaN, 64, 20], [320, 64, Infinity]]) {
  assert.equal(createDisplacementMap(...box), null);
}
assert.equal(calls, 0, 'Invalid CSS bounds never allocate a map');

const result = createDisplacementMap(600, 64, 22);
assert.equal(result.scale, 24);
assert.equal(result.url, 'data:image/png;base64,fixture');
assert.deepEqual(pixel(300, 32), [128, 128, 128, 255], 'The reading area is neutral');
assert.deepEqual(pixel(0, 0), [128, 128, 128, 255], 'Outside rounded corners stays neutral');
const left = pixel(1, 32), right = pixel(598, 31);
const top = pixel(300, 1), bottom = pixel(299, 62);
assert.ok(left[0] < 64 && right[0] > 192, 'The side rims bend the backdrop sideways');
assert.ok(top[1] < 64 && bottom[1] > 192, 'The top and bottom rims bend it vertically');
assert.ok(Math.abs(left[1] - 128) < 8 && Math.abs(top[0] - 128) < 8, 'Tangential ripple is subtler than normal displacement');
for (const [a, b] of [[left, right], [top, bottom]]) {
  for (const channel of [0, 1]) assert.ok(Math.abs(a[channel] + b[channel] - 255) <= 1, 'Opposite positions encode opposite directions');
}
const peak = Math.max(...Array.from({ length: 16 }, (_, x) => Math.abs((pixel(x, 32)[0] / 255 - 0.5) * result.scale)));
assert.ok(peak >= 8 && peak <= 12, 'The actual encoded rim reaches the requested CSS-pixel displacement');
assert.ok(Math.abs(pixel(12, 32)[0] - 128) < Math.abs(left[0] - 128), 'Rim distortion decays toward the interior');

createDisplacementMap(2400, 320, 200);
assert.deepEqual([captured.width, captured.height], [768, 128]);
assert.deepEqual(pixel(384, 64), [128, 128, 128, 255]);
assert.ok(pixel(100, 0)[1] < 128, 'Non-uniform map resizing preserves the long horizontal top edge');
const small = createDisplacementMap(12, 12, 9999);
assert.ok(small.scale < 6 && pixel(6, 6)[0] === 128, 'Small circles cap their displacement');

for (const mode of ['context', 'encoding', 'empty']) {
  failure = mode;
  assert.equal(createDisplacementMap(320, 64, 20), null);
}
console.log('Glass optics: directional refraction, neutral interior, rounded mask, symmetry, falloff, CSS-pixel limits, bounded map dimensions, and failure fallback passed.');
