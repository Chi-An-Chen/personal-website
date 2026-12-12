// Optical model adapted from dashersw/liquid-glass-js (MIT). See SOURCE.md and LICENSE.
const NEUTRAL = 128;
const MAX_MAP_WIDTH = 768;
const MAX_MAP_HEIGHT = 128;

function smoothstep(low, high, value) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

function encode(displacement, scale) {
  if (Math.abs(displacement) < scale / 510) return NEUTRAL;
  return Math.max(0, Math.min(255, Math.round((0.5 + displacement / scale) * 255)));
}

export function createDisplacementMap(width, height, radius) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || !Number.isFinite(radius) || width < 1 || height < 1) return null;
  const shortSide = Math.min(width, height);
  const r = Math.max(0, Math.min(radius, shortSide / 2));
  const strength = Math.min(12, shortSide * 0.23);
  const scale = strength * 2;
  const halfWidth = width / 2, halfHeight = height / 2;
  const readingZone = Math.min(23, shortSide * 0.40);
  const sum = [0, 0];

  function sample(x, y) {
    const px = x - halfWidth, py = y - halfHeight;
    const qx = Math.abs(px) - (halfWidth - r), qy = Math.abs(py) - (halfHeight - r);
    const cx = Math.max(qx, 0), cy = Math.max(qy, 0);
    const cornerLength = Math.sqrt(cx * cx + cy * cy);
    // The upstream roundedRectDistance SDF, evaluated in CSS pixels for non-square surfaces.
    const distance = cornerLength + Math.min(Math.max(qx, qy), 0) - r;
    const depth = Math.max(0, -distance);
    if (distance >= 1 || depth >= readingZone) return;

    let nx = 0, ny = 0;
    if (cornerLength > 0) {
      nx = cx / cornerLength * Math.sign(px);
      ny = cy / cornerLength * Math.sign(py);
    } else if (qx > qy) nx = Math.sign(px);
    else ny = Math.sign(py);

    const edge = Math.exp(-depth * 0.115);
    const rim = Math.exp(-depth * 0.75);
    const cornerDistance = Math.max(Math.min(x, width - x), Math.min(y, height - y));
    const cornerBoost = Math.exp(-cornerDistance * 0.30);
    const refraction = strength * (0.68 * edge + 0.41 * rim + 0.07 * cornerBoost);
    const ripple = strength * 0.10 * Math.sin(depth / shortSide * 25) * rim;
    const mask = (1 - smoothstep(-1, 1, distance)) * (1 - smoothstep(readingZone * 0.65, readingZone, depth));
    sum[0] += (nx * refraction - ny * ripple) * mask;
    sum[1] += (ny * refraction + nx * ripple) * mask;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(MAX_MAP_WIDTH, Math.ceil(width));
    canvas.height = Math.min(MAX_MAP_HEIGHT, Math.ceil(height));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return null;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const stepX = width / canvas.width, stepY = height / canvas.height;
    let byte = 0;
    for (let row = 0; row < canvas.height; row++) {
      const y1 = (row + 0.25) * stepY, y2 = (row + 0.75) * stepY;
      for (let column = 0; column < canvas.width; column++) {
        const x1 = (column + 0.25) * stepX, x2 = (column + 0.75) * stepX;
        // Average the vectors before quantizing to keep the rounded rim smooth on a bounded map.
        sum[0] = sum[1] = 0;
        sample(x1, y1); sample(x2, y1); sample(x1, y2); sample(x2, y2);
        image.data[byte++] = encode(sum[0] * 0.25, scale);
        image.data[byte++] = encode(sum[1] * 0.25, scale);
        image.data[byte++] = NEUTRAL;
        image.data[byte++] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    const url = canvas.toDataURL('image/png');
    return url.startsWith('data:image/png;') ? { url, scale } : null;
  } catch {
    return null;
  }
}
