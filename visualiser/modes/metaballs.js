import { clamp, random, stepper } from '../shared.js';
import { raster, smooth } from '../raster.js';

export default function metaballs(scene) {
  const view = raster(scene, 220);
  const { ctx, width, height } = view;
  const frame = ctx.createImageData(width, height);
  const unit = Math.min(width, height);
  const bodies = Array.from({ length: 8 }, (_, i) => ({
    phase: random(6.28), speed: .38 + random(.45), radius: unit * (.081 + random(.048)),
    color: [0, 1, 2].map(channel => 134 + 111 * Math.cos(scene.hue * Math.PI / 180 + i * .64 - channel * 2.09)),
  }));
  let time = 0;
  return stepper(1 / 40, () => {
    time += 1 / 40;
    for (const b of bodies) {
      b.x = width * (.5 + .34 * Math.cos(time * b.speed + b.phase));
      b.y = height * (.5 + .32 * Math.sin(time * b.speed * 1.13 + b.phase * 1.8));
    }
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i += 4) {
        let field = 0, red = 0, green = 0, blue = 0;
        for (const b of bodies) {
          const weight = b.radius ** 2 / ((b.x - x) ** 2 + (b.y - y) ** 2 + 1);
          field += weight;
          red += weight * b.color[0];
          green += weight * b.color[1];
          blue += weight * b.color[2];
        }
        const edge = smooth(clamp((field - .87) / .22, 0, 1));
        const glow = .16 * Math.min(1, field ** 2);
        const intensity = (edge * (.62 + .25 * Math.min(1, field / 2)) + glow) / field;
        const highlight = edge * 38 * Math.exp(-14 * Math.abs(field - 1.2));
        frame.data[i] = 8 + red * intensity + highlight;
        frame.data[i + 1] = 9 + green * intensity + highlight;
        frame.data[i + 2] = 18 + blue * intensity + highlight;
        frame.data[i + 3] = 255;
      }
    }
    ctx.putImageData(frame, 0, 0);
    view.present();
  });
}
