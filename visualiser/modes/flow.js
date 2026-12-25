
import { clamp, clear, ink, random } from '../shared.js';

export default function flow(scene) {
  const { ctx, width, height } = scene;
  const scale = Math.max(30, Math.min(width, height) / 5);
  const phase = random(10);
  const count = Math.round(clamp(width * height / 640, 250, 1500));
  const particles = Array.from({ length: count }, () => ({
    x: random(width), y: random(height), remaining: random(5), speed: 35 + random(60),
  }));
  let time = 0;

  return dt => {
    time += dt;
    clear(scene, 1 - Math.exp(-1.4 * dt));
    ctx.lineWidth = 1.25;
    for (let band = 0; band < 5; band++) {
      ctx.strokeStyle = ink(scene.hue, band * 29 + time * 3, 67, .64);
      ctx.beginPath();
      for (let i = band; i < particles.length; i += 5) {
        const p = particles[i];
        const angle = 2.7 * Math.sin(p.y / scale + time * .38 + phase) +
          2.1 * Math.cos(p.x / scale - time * .29) + Math.sin((p.x + p.y) / scale);
        const x = p.x + Math.cos(angle) * p.speed * dt;
        const y = p.y + Math.sin(angle) * p.speed * dt;
        p.remaining -= dt;
        if (p.remaining <= 0 || x < 0 || x > width || y < 0 || y > height) {
          p.x = random(width);
          p.y = random(height);
          p.remaining = 2 + random(6);
        } else {
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(x, y);
          p.x = x;
          p.y = y;
        }
      }
      ctx.stroke();
    }
  };
}
