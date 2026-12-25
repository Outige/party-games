import { ink, random } from '../shared.js';
import { noise, raster } from '../raster.js';

export default function pixelCampfire(scene) {
  const view = raster(scene, 400, true);
  const { ctx, width, height } = view;
  const x = Math.floor(width / 2), y = Math.floor(height * .74);
  const scale = Math.max(1, Math.min(width, height) / 100);
  const embers = Array.from({ length: 130 }, (_, i) => ({ age: i / 38, phase: random(10) }));
  const campHue = scene.hue - 185;
  let time = 0;
  return dt => {
    time += dt;
    ctx.fillStyle = '#0a0e1d';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = ink(scene.hue, 5, 84, .29 + .25 * noise(time * .6, i));
      ctx.fillRect(Math.floor(width * noise(i, 41)), Math.floor(height * .62 * noise(i, 53)), 1, 1);
    }
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = ink(scene.hue, -12 + layer * 9, 15 - layer * 3);
      for (let col = 0; col < width; col++) {
        const ridge = Math.floor(height * (.48 + layer * .12 + .14 * noise(col / 32, layer + 22)));
        ctx.fillRect(col, ridge, 1, height - ridge);
      }
    }
    const glow = ctx.createRadialGradient(x, y - 4 * scale, 0, x, y - 4 * scale, scale * 43);
    glow.addColorStop(0, ink(campHue, 12, 55, .56));
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    for (const [offset, length] of [[-14, 24], [-8, 24]]) {
      ctx.fillStyle = '#452421';
      ctx.fillRect(Math.round(x + offset * scale), y, Math.round(length * scale), Math.ceil(4 * scale));
      ctx.fillStyle = '#93543c';
      ctx.fillRect(Math.round(x + offset * scale), y, Math.ceil(3 * scale), Math.ceil(3 * scale));
    }

    for (const p of embers) {
      p.age += dt;
      const lifetime = 1.2 + p.phase * .35;
      if (p.age > lifetime) { p.age %= lifetime; p.phase = random(10); }
      const smoke = p.phase > 3.2;
      const drift = Math.sin(p.age * 1.7 + p.phase) * (4 + p.age * 4);
      const px = Math.floor(x + (drift + p.age * p.age) * scale);
      const py = Math.floor(y - (7 + p.age * (smoke ? 14 : 23)) * scale);
      const size = Math.ceil((smoke ? 2 + p.age * 2 : .75) * scale);
      ctx.fillStyle = smoke ? ink(scene.hue, 37, 67, .095 * (1 - p.age / lifetime)) :
        ink(campHue, 31, 69, 1 - p.age / lifetime);
      ctx.fillRect(px, py, size, size);
    }
    for (let row = 0; row < 32 * scale; row++) {
      const heightFraction = row / (32 * scale);
      const shift = (noise(time * 4 - row / (7 * scale), 64) - .47) * row * .66;
      const span = Math.floor(scale * 13 * (1 - heightFraction) ** 1.4 *
        (.48 + noise(time * 5 - row / (5 * scale), 11)));
      if (!span) continue;
      const left = Math.floor(x + shift - span);
      ctx.fillStyle = ink(campHue, 3 + heightFraction * 21, 49 + heightFraction * 18);
      ctx.fillRect(left, y - row, span * 2, 1);
      ctx.fillStyle = ink(campHue, 34, 74 + heightFraction * 12);
      ctx.fillRect(left + Math.floor(span * .42), y - row, Math.ceil(span * 1.04), 1);
    }
    view.present();
  };
}
