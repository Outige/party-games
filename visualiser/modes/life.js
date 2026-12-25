
import { clear, ink, random, stepper } from '../shared.js';

export default function life(scene) {
  const { ctx, width, height } = scene;
  const size = Math.max(5, width / 180, height / 110);
  const cols = Math.ceil(width / size), rows = Math.ceil(height / size);
  let cells = new Uint8Array(cols * rows);
  let next = cells.slice();
  let generation = 0;
  function seed() {
    for (let i = 0; i < cells.length; i++) cells[i] = random() < .27 ? 1 : 0;
  }
  seed();

  const advance = stepper(.095, () => {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const left = (x + cols - 1) % cols, right = (x + 1) % cols;
        const up = ((y + rows - 1) % rows) * cols, down = ((y + 1) % rows) * cols;
        const row = y * cols;
        const neighbors = Number(!!cells[up + left]) + !!cells[up + x] + !!cells[up + right] +
          !!cells[row + left] + !!cells[row + right] + !!cells[down + left] +
          !!cells[down + x] + !!cells[down + right];
        const age = cells[row + x];
        next[row + x] = neighbors === 3 || (age && neighbors === 2) ? Math.min(age + 1, 4) : 0;
      }
    }
    [cells, next] = [next, cells];
    if (++generation % 330 === 0) seed();
  });

  return dt => {
    advance(dt);
    clear(scene);
    for (let age = 1; age <= 4; age++) {
      ctx.fillStyle = ink(scene.hue, age * 19, 79 - age * 10);
      ctx.beginPath();
      for (let i = 0; i < cells.length; i++) {
        if (cells[i] === age) ctx.rect(i % cols * size, Math.floor(i / cols) * size, size - 1, size - 1);
      }
      ctx.fill();
    }
  };
}
