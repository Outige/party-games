
import { clamp, clear, ink, random, stepper } from '../shared.js';

export default function boids(scene) {
  const { ctx, width, height } = scene;
  const radius = Math.min(76, Math.min(width, height) * .26);
  const count = Math.round(clamp(width * height / 6000, 30, 160));
  const flock = Array.from({ length: count }, () => {
    const angle = random(Math.PI * 2);
    return { x: random(width), y: random(height), vx: 65 * Math.cos(angle), vy: 65 * Math.sin(angle) };
  });
  const step = 1 / 60;
  const advance = stepper(step, () => {
    const velocities = flock.map(bird => {
      let dxSum = 0, dySum = 0, vxSum = 0, vySum = 0, repelX = 0, repelY = 0, neighbors = 0;
      for (const other of flock) {
        let dx = other.x - bird.x, dy = other.y - bird.y;
        dx -= width * Math.round(dx / width);
        dy -= height * Math.round(dy / height);
        const d2 = dx * dx + dy * dy;
        if (d2 === 0 || d2 > radius * radius) continue;
        neighbors++;
        dxSum += dx;
        dySum += dy;
        vxSum += other.vx;
        vySum += other.vy;
        if (d2 < 400) {
          repelX -= dx / Math.max(4, d2);
          repelY -= dy / Math.max(4, d2);
        }
      }
      if (!neighbors) return [bird.vx, bird.vy];
      const vx = bird.vx + step * (1.55 * dxSum / neighbors + (vxSum / neighbors - bird.vx) * 2 + repelX * 610);
      const vy = bird.vy + step * (1.55 * dySum / neighbors + (vySum / neighbors - bird.vy) * 2 + repelY * 610);
      const magnitude = Math.hypot(vx, vy) || 1;
      const scale = clamp(magnitude, 38, 104) / magnitude;
      return [vx * scale, vy * scale];
    });
    flock.forEach((bird, i) => {
      [bird.vx, bird.vy] = velocities[i];
      bird.x = (bird.x + bird.vx * step % width + width) % width;
      bird.y = (bird.y + bird.vy * step % height + height) % height;
    });
  });

  return dt => {
    advance(dt);
    clear(scene, 1 - Math.exp(-12 * dt));
    for (const bird of flock) {
      const angle = Math.atan2(bird.vy, bird.vx);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      ctx.fillStyle = ink(scene.hue, angle * 22, 67);
      ctx.beginPath();
      ctx.moveTo(bird.x + dx * 8, bird.y + dy * 8);
      ctx.lineTo(bird.x - dx * 5 + dy * 4, bird.y - dy * 5 - dx * 4);
      ctx.lineTo(bird.x - dx * 3, bird.y - dy * 3);
      ctx.lineTo(bird.x - dx * 5 - dy * 4, bird.y - dy * 5 + dx * 4);
      ctx.fill();
    }
  };
}
