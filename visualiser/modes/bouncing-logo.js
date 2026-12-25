
import { clamp, clear, dot, ink, random } from '../shared.js';

export default function bouncingLogo(scene) {
  const { ctx, width, height } = scene;
  const w = Math.min(180, width * .46);
  const h = Math.min(w * .47, height * .45);
  let x = (width - w) * .31;
  let y = (height - h) * .38;
  let vx = Math.max(100, width / 6);
  let vy = Math.max(85, height / 5);
  let tint = 0;
  let particles = [];

  return dt => {
    x += vx * dt;
    y += vy * dt;
    const hitX = x <= 0 || x >= width - w;
    const hitY = y <= 0 || y >= height - h;
    if (hitX) { vx *= -1; x = clamp(x, 0, width - w); }
    if (hitY) { vy *= -1; y = clamp(y, 0, height - h); }
    if (hitX || hitY) tint += 67;
    const atCorner = (hitX && Math.min(y, height - h - y) < 8) ||
      (hitY && Math.min(x, width - w - x) < 8);
    if (atCorner) {
      particles = Array.from({ length: 100 }, () => ({
        x: x + w / 2, y: y + h / 2, vx: random(600) - 300,
        vy: random(600) - 300, life: 1 + random(), colour: random(360),
      }));
    }

    clear(scene);
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      p.life -= dt;
      ctx.fillStyle = ink(scene.hue, p.colour, 65, clamp(p.life, 0, 1));
      dot(ctx, p.x, p.y, 3);
    }
    ctx.fillStyle = ink(scene.hue, tint);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(16, h / 4));
    ctx.fill();
    ctx.fillStyle = '#090b13';
    ctx.font = `900 ${Math.max(1, h * .54)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PARTY', x + w / 2, y + h / 2, w * .85);
  };
}
