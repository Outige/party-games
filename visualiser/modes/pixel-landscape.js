import { ink } from '../shared.js';
import { noise, raster } from '../raster.js';

export default function pixelLandscape(scene) {
  const view = raster(scene, 440, true);
  const { ctx, width, height } = view;
  let distance = 0;

  return dt => {
    distance += dt * 34;
    const season = noise(distance / 2200, 12), day = .5 + .5 * Math.sin(distance / 2100);
    const hue = scene.hue + (season - .5) * 94;
    const sky = ctx.createLinearGradient(0, 0, 0, height * .72);
    sky.addColorStop(0, ink(hue, 20, 9 + 30 * day));
    sky.addColorStop(1, ink(hue, 92, 29 + 41 * day));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const sunX = Math.floor(width * (.56 + .19 * Math.sin(distance / 2500)));
    const sunY = Math.floor(height * (.38 - day * .19));
    const radius = Math.max(1, Math.floor(height * .073));
    ctx.fillStyle = ink(hue, 132, 85 + 9 * day);
    for (let row = -radius; row <= radius; row++) {
      const span = Math.floor(Math.sqrt(radius * radius - row * row));
      ctx.fillRect(sunX - span, sunY + row, span * 2 + 1, 1);
    }

    for (let layer = 0; layer < 5; layer++) {
      const offset = distance * [.10, .21, .38, .64, 1][layer];
      const ridge = world => {
        const coarse = noise(world / (53 + 21 * (4 - layer)), 31 + layer);
        const detail = noise(world / (14 + layer * 3), 56 + layer);
        return Math.floor(height * (.38 + layer * .094 + coarse * (.24 - layer * .025) + detail * .068));
      };
      const terrain = ink(hue, 32 - layer * (13 + 12 * season), 22 + day * 31 - layer * 5);
      ctx.fillStyle = terrain;
      for (let x = 0; x < width; x++) {
        const y = ridge(x + offset);
        ctx.fillRect(x, y, 1, height - y);
      }
      if (layer < 2) continue;
      const spacing = 12 + layer * 5;
      for (let cell = Math.floor((offset - 20) / spacing); cell * spacing < offset + width + 20; cell++) {
        if (noise(cell, 27 + layer) < .34 + season * .24) continue;
        const world = cell * spacing + Math.floor(noise(cell, 70) * spacing * .8);
        const x = Math.floor(world - offset), base = ridge(world);
        const tall = Math.max(2, Math.floor(height * (.032 + .059 * noise(cell, layer)) * (.6 + layer * .2)));
        ctx.fillStyle = ink(hue, -19 - season * 35, 18 + day * 25 - layer * 2);
        ctx.fillRect(x, base - tall, 1, tall + 1);
        for (let row = 0; row < tall * (.52 + season * .4); row++) {
          const span = Math.floor(row * (.24 + season * .15) + (row % 4 === 3 ? 1 : 0));
          ctx.fillRect(x - span, base - tall + row, span * 2 + 1, 1);
        }
      }
    }
    view.present();
  };
}
