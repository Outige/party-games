import { stepper } from '../shared.js';
import { raster, smooth } from '../raster.js';

const destinations = [
  [-.743643887037151, .13182590420533], [-.101096363845, .956286510809],
  [-1.25066, .02012], [-.7453, .1127], [-.16, 1.0405],
];

export default function mandelbrot(scene) {
  const primary = raster(scene, 240);
  const secondary = raster(scene, 240);
  const { width, height } = primary;
  const frames = [primary, secondary].map(view => view.ctx.createImageData(width, height));
  let time = 0;

  function paint(view, frame, age, destination) {
    const [cx, cy] = destinations[destination % destinations.length];
    const scale = 2.7 * Math.exp(-age * .42) / Math.min(width, height);
    const limit = Math.min(144, 50 + Math.floor(age * 4));
    const channels = new Float64Array(768);
    for (let i = 0; i < 256; i++) {
      const angle = i * .0245 + time * .14 + scene.hue * Math.PI / 180;
      for (let c = 0; c < 3; c++) channels[i * 3 + c] = 128 + 113 * Math.cos(angle + c * 2.09);
    }
    for (let y = 0, i = 0; y < height; y++) {
      const b = cy + (y - height / 2) * scale;
      for (let x = 0; x < width; x++, i += 4) {
        const a = cx + (x - width / 2) * scale;
        let u = 0, v = 0, uu = 0, vv = 0, n = 0;
        const q = (a - .25) ** 2 + b * b;
        if (q * (q + a - .25) <= .25 * b * b || (a + 1) ** 2 + b * b <= .0625) n = limit;
        while (n < limit && uu + vv < 64) {
          v = 2 * u * v + b;
          u = uu - vv + a;
          uu = u * u;
          vv = v * v;
          n++;
        }
        const band = Math.floor(29 * Math.log(1 + Math.max(0, n + 1 - Math.log2(Math.log(Math.hypot(u, v)))))) & 255;
        for (let c = 0; c < 3; c++) frame.data[i + c] = n === limit ? 9 + 4 * c : channels[band * 3 + c];
        frame.data[i + 3] = 255;
      }
    }
    view.ctx.putImageData(frame, 0, 0);
  }

  function draw() {
    const index = Math.floor(time / 24);
    const age = time % 24;
    paint(primary, frames[0], age + 3, index);
    primary.present();
    if (age > 21) {
      paint(secondary, frames[1], age - 21, index + 1);
      secondary.present(smooth((age - 21) / 3));
    }
  }
  draw();
  const advance = stepper(1 / 25, () => { time += 1 / 25; draw(); });
  return advance;
}
