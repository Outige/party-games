import { clear, ink, random, stepper } from '../shared.js';

export default function attractors(scene) {
  const { ctx, width, height } = scene;
  const scale = Math.min(width, height) / 70;
  const points = Array.from({ length: 360 }, () => ({
    x: random(22) - 11, y: random(22) - 11, z: 15 + random(17),
  }));
  let time = 0;
  const advance = stepper(.006, () => {
    for (const p of points) {
      const { x, y, z } = p;
      p.x += .006 * 10 * (y - x);
      p.y += .006 * (x * (28 - z) - y);
      p.z += .006 * (x * y - 8 / 3 * z);
    }
  });
  return dt => {
    time += dt;
    advance(dt);
    clear(scene, 1 - Math.exp(-1.6 * dt));
    const angle = time * .13, cos = Math.cos(angle), sin = Math.sin(angle);
    for (let group = 0; group < 6; group++) {
      ctx.fillStyle = ink(scene.hue, group * 19 + time * 3, 64, .66);
      ctx.beginPath();
      for (let i = group; i < points.length; i += 6) {
        const p = points[i];
        const depth = p.x * sin - p.y * cos;
        const lens = 1 + depth / 115;
        const x = width / 2 + (p.x * cos + p.y * sin) * scale * lens;
        const y = height / 2 + (24 - p.z + depth * .16) * scale * lens;
        const r = Math.max(.5, lens * 1.6);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  };
}
