
import { clamp, random, stepper } from '../shared.js';

export default function fire(scene) {
  const { ctx, width, height } = scene;
  const size = Math.max(4, width / 200, height / 130);
  const cols = Math.ceil(width / size), rows = Math.ceil(height / size);
  const buffer = document.createElement('canvas');
  buffer.width = cols;
  buffer.height = rows;
  const pixels = buffer.getContext('2d');
  const frame = pixels.createImageData(cols, rows);
  const heat = new Uint8Array(cols * rows);
  const palette = new Uint8ClampedArray(256 * 3);
  const palettePixels = document.createElement('canvas');
  palettePixels.width = 256;
  palettePixels.height = 1;
  const colour = palettePixels.getContext('2d');
  const baseHue = scene.hue - 190;
  for (let i = 0; i < 256; i++) {
    const value = i / 255;
    colour.fillStyle = i === 0 ? '#090b13' :
      `hsl(${baseHue + value * 57} 100% ${Math.max(4, value ** 1.45 * 92)}%)`;
    colour.fillRect(i, 0, 1, 1);
  }
  const colours = colour.getImageData(0, 0, 256, 1).data;
  for (let i = 0; i < 256; i++) palette.set(colours.subarray(i * 4, i * 4 + 3), i * 3);
  let tick = 0;

  return stepper(1 / 32, () => {
    tick++;
    const bottom = (rows - 1) * cols;
    for (let x = 0; x < cols; x++) {
      const wave = Math.sin(x / 8 + tick / 17) * 35 + Math.cos(x / 18 - tick / 27) * 27;
      heat[bottom + x] = clamp(224 + wave + random(60) - 30, 0, 255);
    }
    for (let i = 0; i < bottom; i++) {
      const x = i % cols, below = i + cols;
      const drift = clamp(x + (random() < .38 ? -1 : 0), 0, cols - 1) - x;
      const left = below - (x > 0 ? 1 : 0);
      const right = below + (x < cols - 1 ? 1 : 0);
      const total = heat[below + drift] + heat[left] + heat[right] + heat[Math.min(below + cols, bottom + x)];
      heat[i] = Math.max(0, total / 4 - random(560 / rows));
    }
    for (let i = 0; i < heat.length; i++) {
      const pixel = i * 4, tint = heat[i] * 3;
      frame.data[pixel] = palette[tint];
      frame.data[pixel + 1] = palette[tint + 1];
      frame.data[pixel + 2] = palette[tint + 2];
      frame.data[pixel + 3] = 255;
    }
    pixels.putImageData(frame, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buffer, 0, 0, width, height);
  });
}
