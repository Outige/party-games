import { clear, ink, random, stepper } from '../shared.js';

export default function particleLife(scene) {
  const { ctx, width, height } = scene;
  const species = 6;
  const particles = Array.from({ length: 390 }, (_, i) => ({
    x: random(width), y: random(height), vx: 0, vy: 0, kind: i % species,
  }));
  const rules = Array.from({ length: species * species }, () => random(2) - 1);
  const radius = Math.min(width, height) * .15;
  const cols = Math.max(1, Math.floor(width / radius)), rows = Math.max(1, Math.floor(height / radius));
  const buckets = Array.from({ length: cols * rows }, () => []);
  let time = 0;
  const advance = stepper(1 / 45, () => {
    time += 1 / 45;
    for (const bucket of buckets) bucket.length = 0;
    for (const p of particles) {
      p.col = Math.floor(p.x / width * cols);
      p.row = Math.floor(p.y / height * rows);
      buckets[p.row * cols + p.col].push(p);
    }
    const drift = Math.sin(time * .09) * .24;
    for (const p of particles) {
      let fx = 0, fy = 0;
      for (let y = -1; y <= 1; y++) {
        for (let x = -1; x <= 1; x++) {
          const col = (p.col + x + cols) % cols, row = (p.row + y + rows) % rows;
          for (const q of buckets[row * cols + col]) {
            let dx = q.x - p.x, dy = q.y - p.y;
            dx -= Math.round(dx / width) * width;
            dy -= Math.round(dy / height) * height;
            const squared = dx * dx + dy * dy;
            if (squared === 0 || squared >= radius * radius) continue;
            const distance = Math.sqrt(squared);
            const fraction = distance / radius;
            const force = fraction < .25 ? (fraction / .25 - 1) * 2 :
              (rules[p.kind * species + q.kind] + drift) * (1 - Math.abs(2 * fraction - 1.25) / .75);
            fx += force * dx / distance;
            fy += force * dy / distance;
          }
        }
      }
      p.vx = p.vx * .87 + fx * radius * .044;
      p.vy = p.vy * .87 + fy * radius * .044;
    }
    for (const p of particles) {
      p.x = ((p.x + p.vx / 45) % width + width) % width;
      p.y = ((p.y + p.vy / 45) % height + height) % height;
    }
  });
  return dt => {
    advance(dt);
    clear(scene, 1 - Math.exp(-9 * dt));
    for (let kind = 0; kind < species; kind++) {
      ctx.fillStyle = ink(scene.hue, kind * 54, 67);
      ctx.beginPath();
      for (let i = kind; i < particles.length; i += species) {
        const p = particles[i];
        ctx.moveTo(p.x + 2.4, p.y);
        ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  };
}
