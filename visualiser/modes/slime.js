import { random, stepper } from '../shared.js';
import { raster } from '../raster.js';

export default function slime(scene) {
  const view = raster(scene, 240);
  const { ctx, width, height } = view;
  let trail = new Float32Array(width * height);
  let next = trail.slice();
  const pixels = ctx.createImageData(width, height);
  const agents = Array.from({ length: 3200 }, () => ({
    x: random(width), y: random(height), angle: random(Math.PI * 2),
  }));
  const wrap = (x, size) => (x % size + size) % size;
  const index = (x, y) => Math.floor(wrap(x, width)) + Math.floor(wrap(y, height)) * width;
  const palette = new Uint8ClampedArray(768);
  const hue = scene.hue * Math.PI / 180;
  for (let i = 0; i < 256; i++) {
    const amount = i / 255;
    for (let c = 0; c < 3; c++) palette[i * 3 + c] =
      8 + c * 3 + 232 * amount * (.66 + .31 * Math.cos(hue + amount * 1.9 - c * 2.09));
  }

  return stepper(1 / 40, () => {
    for (const p of agents) {
      const sensor = angle => trail[index(p.x + 6 * Math.cos(angle), p.y + 6 * Math.sin(angle))];
      const left = sensor(p.angle - .56), center = sensor(p.angle), right = sensor(p.angle + .56);
      if (left > center || right > center) p.angle += (left > right ? -1 : 1) * .36;
      p.angle += random(.35) - .175;
      p.x = wrap(p.x + Math.cos(p.angle) * 1.18, width);
      p.y = wrap(p.y + Math.sin(p.angle) * 1.18, height);
      const i = index(p.x, p.y);
      trail[i] = Math.min(3, trail[i] + .24);
    }
    for (let y = 0; y < height; y++) {
      const above = (y + height - 1) % height * width, below = (y + 1) % height * width;
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const i = row + x;
        const adjacent = trail[above + x] + trail[below + x] +
          trail[row + (x + width - 1) % width] + trail[row + (x + 1) % width];
        next[i] = trail[i] * .65 + adjacent * .07;
        const color = Math.min(255, Math.floor(Math.sqrt(next[i] / 2) * 255)) * 3;
        pixels.data[i * 4] = palette[color];
        pixels.data[i * 4 + 1] = palette[color + 1];
        pixels.data[i * 4 + 2] = palette[color + 2];
        pixels.data[i * 4 + 3] = 255;
      }
    }
    [trail, next] = [next, trail];
    ctx.putImageData(pixels, 0, 0);
    view.present();
  });
}
