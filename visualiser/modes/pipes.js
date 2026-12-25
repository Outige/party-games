
import { clear, ink, line, random, stepper } from '../shared.js';

export default function pipes(scene) {
  const { ctx, width, height } = scene;
  const size = Math.max(10, Math.min(width, height) / 24);
  const cols = Math.max(2, Math.floor(width / size));
  const rows = Math.max(2, Math.floor(height / size));
  const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const occupied = new Set();
  const key = (x, y) => y * cols + x;
  let x, y, tint, direction, segments;
  let pause = 0;

  function branch() {
    const joints = [...occupied];
    const seed = joints.length ? joints[Math.floor(random(joints.length))] : 0;
    x = joints.length ? seed % cols : Math.floor(random(cols));
    y = joints.length ? Math.floor(seed / cols) : Math.floor(random(rows));
    occupied.add(key(x, y));
    tint = random(360);
    direction = -1;
    segments = 0;
  }

  branch();
  return stepper(.048, () => {
    if (pause > 0) {
      if (--pause === 0) { clear(scene); occupied.clear(); branch(); }
      return;
    }
    const choices = directions.map(([dx, dy], index) => ({ x: x + dx, y: y + dy, index }))
      .filter(p => p.x >= 0 && p.y >= 0 && p.x < cols && p.y < rows && !occupied.has(key(p.x, p.y)));
    const straight = choices.find(p => p.index === direction);
    const next = straight && random() < .64 ? straight : choices[Math.floor(random(choices.length))];
    if (!next || segments > 22) {
      if (occupied.size >= cols * rows * .62 || ![...occupied].some(cell => {
        const cx = cell % cols, cy = Math.floor(cell / cols);
        return directions.some(([dx, dy]) => cx + dx >= 0 && cx + dx < cols &&
          cy + dy >= 0 && cy + dy < rows && !occupied.has(key(cx + dx, cy + dy)));
      })) pause = 33;
      else branch();
      return;
    }

    ctx.lineCap = 'round';
    for (const [weight, light, offset] of [[.72, 26, 0], [.56, 48, 0], [.17, 77, -.12]]) {
      ctx.lineWidth = size * weight;
      ctx.strokeStyle = ink(scene.hue, tint, light);
      line(ctx, (x + .5 + offset) * size, (y + .5 + offset) * size,
        (next.x + .5 + offset) * size, (next.y + .5 + offset) * size);
    }
    ({ x, y, index: direction } = next);
    occupied.add(key(x, y));
    segments++;
  });
}
