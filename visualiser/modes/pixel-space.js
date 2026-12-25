import { ink, random } from '../shared.js';
import { raster } from '../raster.js';

export default function pixelSpace(scene) {
  const view = raster(scene, 420, true);
  const { ctx, width, height } = view;
  const focal = Math.max(width, height) * .65;
  const reach = 620;
  const stars = Array.from({ length: 590 }, (_, i) => ({
    x: random(1000) - 500, y: random(720) - 360, z: 8 + random(reach),
    type: i < 8 ? 'planet' : i < 60 ? 'rock' : 'star', tint: random(90) - 45,
  }));
  let time = 0;
  return dt => {
    time += dt;
    const driftX = Math.sin(time * .23) * 26, driftY = Math.cos(time * .17) * 14;
    ctx.fillStyle = '#070918';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 5; i++) {
      const x = width * (.5 + .28 * Math.sin(i * 1.8 + time * .07)) - driftX * .2;
      const y = height * (.5 + .31 * Math.cos(i * 2 + time * .04)) - driftY * .2;
      const radius = Math.max(1, width * .26);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, ink(scene.hue, 58 + i * 22, 43, .19));
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }
    for (const p of stars) {
      p.z -= dt * 68;
      if (p.z <= 7) {
        p.z += reach;
        p.x = random(1000) - 500;
        p.y = random(720) - 360;
      }
    }
    stars.sort((a, b) => b.z - a.z);
    for (const p of stars) {
      const projection = focal / p.z;
      const x = Math.round(width / 2 + (p.x - driftX) * projection);
      const y = Math.round(height / 2 + (p.y - driftY) * projection);
      const r = Math.min(40, Math.max(1, Math.round(projection * (p.type === 'planet' ? 19 : p.type === 'rock' ? 5 : .65))));
      if (x + r < 0 || x - r >= width || y + r < 0 || y - r >= height) continue;
      if (p.type === 'star') {
        ctx.fillStyle = ink(scene.hue, p.tint, 83, Math.min(1, .22 + projection));
        ctx.fillRect(x, y, r, r);
        continue;
      }
      for (let row = -r; row <= r; row++) {
        const span = Math.floor(Math.sqrt(r * r - row * row) * (p.type === 'rock' && row % 3 === 0 ? .76 : 1));
        ctx.fillStyle = ink(scene.hue, p.tint + 50, 36 + 17 * Math.cos(row / r * 1.6) + 7 * Math.sin(row * 1.2));
        ctx.fillRect(x - span, y + row, span * 2 + 1, 1);
        ctx.fillStyle = '#080a205c';
        ctx.fillRect(x + Math.floor(span * .33), y + row, Math.ceil(span * .67), 1);
      }
    }
    view.present();
  };
}
