
import { clamp, clear, dot, ink, line, random, stepper } from '../shared.js';

export default function pong(scene) {
  const { ctx, width, height } = scene;
  const edge = width * .065;
  const paddle = height * .14;
  const radius = Math.min(8, width * .025, height * .03);
  const step = 1 / 120;
  const scores = [0, 0], positions = [height / 2, height / 2];
  let x, y, vx, vy, time = 0;
  function serve(direction) {
    x = width / 2;
    y = height / 2;
    vx = direction * width * .36;
    vy = (random() - .5) * height * .65;
  }
  serve(1);

  const advance = stepper(step, () => {
    time += step;
    for (let i = 0; i < 2; i++) {
      const incoming = i === 0 ? vx < 0 : vx > 0;
      const target = incoming ? y + Math.sin(time * 3 + i) * paddle * .38 : height / 2;
      const stride = height * .66 * step;
      positions[i] = clamp(positions[i] + clamp(target - positions[i], -stride, stride), paddle / 2, height - paddle / 2);
    }

    const previousX = x;
    x += vx * step;
    y += vy * step;
    if ((y <= radius && vy < 0) || (y >= height - radius && vy > 0)) {
      vy *= -1;
      y = clamp(y, radius, height - radius);
    }
    const side = vx < 0 ? 0 : 1;
    const contact = side === 0 ? edge + radius : width - edge - radius;
    const crossed = side === 0 ? previousX >= contact && x <= contact : previousX <= contact && x >= contact;
    const offset = (y - positions[side]) / (paddle / 2);
    if (crossed && Math.abs(offset) <= 1 + radius / (paddle / 2)) {
      x = contact;
      vx = (side === 0 ? 1 : -1) * Math.min(Math.abs(vx) * 1.08, width * .94);
      vy = height * clamp(offset * .88 + (random() - .5) * .18, -1.1, 1.1);
    }
    if (x < -radius || x > width + radius) {
      scores[1 - side]++;
      serve(side === 0 ? -1 : 1);
    }
  });

  return dt => {
    advance(dt);
    clear(scene);
    ctx.strokeStyle = '#ffffff35';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 10]);
    line(ctx, width / 2, height * .05, width / 2, height * .95);
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.max(1, Math.min(68, width * .095, height * .13))}px monospace`;
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = ink(scene.hue, i * 120);
      ctx.fillText(scores[i], width * (.38 + i * .24), height * .24);
      const paddleWidth = Math.min(7, width * .035);
      ctx.fillRect((i === 0 ? edge : width - edge) - paddleWidth / 2,
        positions[i] - paddle / 2, paddleWidth, paddle);
    }
    ctx.fillStyle = '#fff';
    dot(ctx, x, y, radius);
  };
}
