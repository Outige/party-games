
import { clear, ink, random, stepper } from '../shared.js';

const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export default function maze(scene) {
  const { ctx, width, height } = scene;
  const size = Math.max(13, width / 48, height / 34);
  const cols = Math.max(1, Math.floor(width * .9 / size));
  const rows = Math.max(1, Math.floor(height * .8 / size));
  const count = cols * rows;
  const left = (width - cols * size) / 2;
  const top = (height - rows * size) / 2;
  const walls = new Uint8Array(count);
  const visited = new Uint8Array(count);
  const parent = new Int32Array(count);
  let stack, queue, front, path, target, pause;

  function reset() {
    walls.fill(15);
    visited.fill(0);
    visited[0] = 1;
    parent.fill(-1);
    stack = [0];
    queue = [];
    front = 0;
    path = [];
    target = -1;
    pause = 0;
  }
  reset();

  function neighbors(cell) {
    const x = cell % cols, y = Math.floor(cell / cols);
    return directions.flatMap(([dx, dy], direction) => {
      const nx = x + dx, ny = y + dy;
      return nx >= 0 && nx < cols && ny >= 0 && ny < rows
        ? [{ cell: ny * cols + nx, direction }] : [];
    });
  }

  const interval = Math.min(.026, 5 / count);
  const advance = stepper(interval, () => {
    if (pause) {
      if (--pause === 0) reset();
      return;
    }
    if (stack.length) {
      const current = stack.at(-1);
      const options = neighbors(current).filter(option => !visited[option.cell]);
      if (options.length) {
        const { cell, direction } = options[Math.floor(random(options.length))];
        walls[current] &= ~(1 << direction);
        walls[cell] &= ~(1 << ((direction + 2) % 4));
        visited[cell] = 1;
        stack.push(cell);
      } else {
        stack.pop();
        if (!stack.length) { queue.push(0); parent[0] = 0; }
      }
    } else if (target >= 0) {
      path.push(target);
      if (target === 0) pause = Math.ceil(2 / interval);
      else target = parent[target];
    } else {
      const current = queue[front++];
      if (current === count - 1) {
        target = current;
        return;
      }
      for (const { cell, direction } of neighbors(current)) {
        if (parent[cell] >= 0 || (walls[current] & (1 << direction))) continue;
        parent[cell] = current;
        queue.push(cell);
      }
    }
  });

  function fillCell(cell) {
    ctx.fillRect(left + cell % cols * size + 2, top + Math.floor(cell / cols) * size + 2, size - 4, size - 4);
  }

  return dt => {
    advance(dt);
    clear(scene);
    ctx.fillStyle = ink(scene.hue, 0, 49, .26);
    for (const cell of stack) fillCell(cell);
    for (const cell of queue) fillCell(cell);
    ctx.fillStyle = ink(scene.hue, 115, 67);
    for (const cell of path) fillCell(cell);
    if (stack.length) fillCell(stack.at(-1));
    ctx.strokeStyle = ink(scene.hue, 0, 61, .63);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const x = left + i % cols * size, y = top + Math.floor(i / cols) * size;
      if (walls[i] & 1) { ctx.moveTo(x + size, y); ctx.lineTo(x + size, y + size); }
      if (walls[i] & 2) { ctx.moveTo(x, y + size); ctx.lineTo(x + size, y + size); }
      if (i % cols === 0) { ctx.moveTo(x, y); ctx.lineTo(x, y + size); }
      if (i < cols) { ctx.moveTo(x, y); ctx.lineTo(x + size, y); }
    }
    ctx.stroke();
  };
}
