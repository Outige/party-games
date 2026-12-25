import { ink, random } from '../shared.js';
import { noise, raster } from '../raster.js';

export default function pixelSnow(scene) {
  const view = raster(scene, 400, true);
  const { ctx, width, height } = view;
  const ground = Float64Array.from({ length: width }, (_, x) => height * (.77 + .14 * noise(x / 54, 12)));
  const snow = new Float64Array(width);
  const flakes = Array.from({ length: 360 }, () => ({
    x: random(width), y: random(height), layer: 1 + Math.floor(random(3)), phase: random(6.28),
  }));
  let time = 0;
  return dt => {
    time += dt;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, ink(scene.hue, 30, 10));
    sky.addColorStop(1, ink(scene.hue, 5, 43));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#e7effc';
    const moon = Math.max(2, Math.floor(height * .065));
    for (let y = -moon; y <= moon; y++) {
      const span = Math.floor(Math.sqrt(moon * moon - y * y));
      ctx.fillRect(Math.floor(width * .74) - span, Math.floor(height * .19) + y, span * 2 + 1, 1);
    }
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = ink(scene.hue, 15 - layer * 8, 24 - layer * 8);
      for (let x = 0; x < width; x++) {
        const y = Math.floor(height * (.49 + layer * .15 + .23 * noise(x / (50 - layer * 15), 3 + layer)));
        ctx.fillRect(x, y, 1, height - y);
      }
    }
    for (let x = 8; x < width; x += 11) {
      const base = Math.floor(ground[x]);
      const tall = Math.max(2, Math.round(height * (.09 + .17 * noise(x, 9))));
      for (let y = 0; y < tall; y++) {
        const span = Math.floor(y / 4 * (y % 7 < 4 ? .68 : 1));
        ctx.fillStyle = y % 7 < 2 ? ink(scene.hue, 4, 67) : ink(scene.hue, -18, 22);
        ctx.fillRect(x - span, base - tall + y, 2 * span + 1, 1);
      }
    }
    for (let x = 0; x < width; x++) {
      snow[x] *= Math.exp(-dt / 46);
      const y = Math.floor(ground[x] - Math.min(height * .06, snow[x]));
      ctx.fillStyle = ink(scene.hue, 5, 83);
      ctx.fillRect(x, y, 1, height - y);
      ctx.fillStyle = ink(scene.hue, 14, 70);
      ctx.fillRect(x, y + 4, 1, height - y - 4);
    }
    for (const p of flakes) {
      p.x = (p.x + (5 + 9 * Math.sin(time * .4 + p.phase)) * p.layer * dt + width * 10) % width;
      p.y += (5 + p.layer * 7) * dt;
      const x = Math.floor(p.x);
      if (p.y >= ground[x] - Math.min(height * .06, snow[x])) {
        for (let offset = -2; offset <= 2; offset++) {
          const column = (x + offset + width * 2) % width;
          snow[column] += .32 - Math.abs(offset) * .09;
        }
        p.y = -random(14);
        p.x = random(width);
      }
      ctx.fillStyle = ink(scene.hue, 10, 93, .23 + .22 * p.layer);
      const size = p.layer === 3 ? 2 : 1;
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y), size, size);
    }
    view.present();
  };
}
