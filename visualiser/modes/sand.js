
import { clear, ink, random, stepper } from '../shared.js';

export default function sand(scene) {
  const { ctx, width, height } = scene;
  const size = Math.max(3, width / 150, height / 115);
  const cols = Math.ceil(width / size), rows = Math.ceil(height / size);
  const grains = new Uint8Array(cols * rows);
  let tick = 0;
  const advance = stepper(1 / 60, () => {
    tick++;
    for (let y = rows - 2; y >= 0; y--) {
      const row = y * cols;
      const direction = tick % 2 ? 1 : -1;
      for (let i = 0; i < cols; i++) {
        const x = direction === 1 ? i : cols - 1 - i;
        const index = row + x;
        if (!grains[index]) continue;
        let target = index + cols;
        if (grains[target]) {
          const side = random() < .5 ? 1 : -1;
          if (x + side >= 0 && x + side < cols && !grains[target + side]) target += side;
          else if (x - side >= 0 && x - side < cols && !grains[target - side]) target -= side;
          else continue;
        }
        grains[target] = grains[index];
        grains[index] = 0;
      }
    }
    for (let n = 0; n < 15; n++) {
      const x = Math.floor(cols * (.5 + .33 * Math.sin(tick / 95 + n % 3 * 2)) + random(5) - 2);
      if (x >= 0 && x < cols && !grains[x]) grains[x] = 1 + Math.floor((tick + n) / 70) % 7;
    }
    if (tick % 1650 === 0) grains.fill(0);
  });

  return dt => {
    advance(dt);
    clear(scene);
    for (let colour = 1; colour <= 7; colour++) {
      ctx.fillStyle = ink(scene.hue, colour * 22, 51 + colour * 3);
      ctx.beginPath();
      for (let i = 0; i < grains.length; i++) {
        if (grains[i] === colour) ctx.rect(i % cols * size, Math.floor(i / cols) * size, size, size);
      }
      ctx.fill();
    }
  };
}
