
import { clear, dot, ink, line } from '../shared.js';

export default function waves(scene) {
  const { ctx, width, height } = scene;
  const count = 19;
  const spacing = width * .79 / (count - 1);
  const start = width * .105;
  const top = height * .24;
  let time = 0;

  return dt => {
    time = (time + dt) % 30;
    clear(scene);
    ctx.strokeStyle = '#747f9c';
    ctx.lineWidth = 2;
    line(ctx, start, top, width - start, top);
    for (let i = 0; i < count; i++) {
      const pivot = start + i * spacing;
      const angle = .76 * Math.cos(time * Math.PI * 2 * (11 + i) / 30);
      const length = height * (.52 - i * .011);
      const x = pivot + length * Math.sin(angle) * .28;
      const y = top + length * Math.cos(angle);
      ctx.lineWidth = 1;
      ctx.strokeStyle = ink(scene.hue, i * 9, 64, .53);
      line(ctx, pivot, top, x, y);
      ctx.fillStyle = ink(scene.hue, i * 9);
      dot(ctx, x, y, Math.min(10, spacing * .41));
    }
  };
}
