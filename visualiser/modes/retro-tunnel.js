import { clear, ink } from '../shared.js';

export default function retroTunnel(scene) {
  const { ctx, width, height } = scene;
  const span = Math.max(width, height);
  const sides = 10;
  let time = 0;
  return dt => {
    time += dt;
    clear(scene);
    const travel = time * 2.15;
    const rings = [];
    for (let i = 35; i >= 0; i--) {
      const z = i + 1.2 - travel % 1;
      const depth = 1 / z;
      const world = Math.floor(travel) + i;
      const twist = .27 * Math.sin(world * .22) + time * .12;
      const x = width / 2 + span * .19 * Math.sin(world * .24) * Math.min(1, depth * 3);
      const y = height / 2 + span * .13 * Math.cos(world * .19) * Math.min(1, depth * 3);
      const radius = span * depth * .94;
      rings.push({
        tint: world * 11, opacity: Math.min(1, depth * 15),
        points: Array.from({ length: sides }, (_, side) => {
          const a = side * Math.PI * 2 / sides + twist;
          return [x + radius * Math.cos(a), y + radius * Math.sin(a)];
        }),
      });
    }
    for (let i = 1; i < rings.length; i++) {
      const far = rings[i - 1], near = rings[i];
      for (let side = 0; side < sides; side++) {
        const j = (side + 1) % sides;
        ctx.beginPath();
        ctx.moveTo(...far.points[side]);
        ctx.lineTo(...far.points[j]);
        ctx.lineTo(...near.points[j]);
        ctx.lineTo(...near.points[side]);
        ctx.closePath();
        ctx.fillStyle = ink(scene.hue, near.tint + side * 7, 11 + (side % 2) * 8, near.opacity);
        ctx.fill();
        ctx.strokeStyle = ink(scene.hue, near.tint + side * 7, 58, near.opacity * .75);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  };
}
