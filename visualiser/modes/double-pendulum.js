
import { clear, dot, ink, line, stepper } from '../shared.js';

export default function doublePendulum(scene) {
  const { ctx, width, height } = scene;
  const arm = Math.min(width * .22, height * .23);
  const ox = width / 2, oy = height * .46;
  const g = 10;
  const step = 1 / 360;
  let a = 2.1, b = 2.5, va = 0, vb = 0;
  const trail = [];
  const advance = stepper(step, () => {
    const difference = a - b;
    const divisor = 3 - Math.cos(2 * difference);
    const accelerationA = (-3 * g * Math.sin(a) - g * Math.sin(a - 2 * b) -
      2 * Math.sin(difference) * (vb ** 2 + va ** 2 * Math.cos(difference))) / divisor;
    const accelerationB = 2 * Math.sin(difference) *
      (2 * va ** 2 + 2 * g * Math.cos(a) + vb ** 2 * Math.cos(difference)) / divisor;
    va += accelerationA * step;
    vb += accelerationB * step;
    a += va * step;
    b += vb * step;
  });

  return dt => {
    advance(dt);
    const x = ox + arm * Math.sin(a), y = oy + arm * Math.cos(a);
    const endX = x + arm * Math.sin(b), endY = y + arm * Math.cos(b);
    if (dt > 0) trail.push({ x: endX, y: endY, age: 0 });
    for (const point of trail) point.age += dt;
    while (trail[0]?.age > 3) trail.shift();

    clear(scene);
    ctx.lineWidth = 2;
    for (let i = 1; i < trail.length; i++) {
      const p = trail[i], previous = trail[i - 1];
      ctx.strokeStyle = ink(scene.hue, p.age * 45, 65, 1 - p.age / 3);
      line(ctx, previous.x, previous.y, p.x, p.y);
    }
    ctx.strokeStyle = '#a0abc9';
    line(ctx, ox, oy, x, y);
    line(ctx, x, y, endX, endY);
    ctx.fillStyle = ink(scene.hue);
    dot(ctx, ox, oy, 4);
    dot(ctx, x, y, 6);
    dot(ctx, endX, endY, 8);
  };
}
