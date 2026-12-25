
export const background = '#090b13';
export const random = (max = 1) => Math.random() * max;
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const ink = (hue, offset = 0, light = 64, alpha = 1) =>
  `hsl(${hue + offset} 86% ${light}% / ${alpha})`;

export function clear({ ctx, width, height }, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;
}

export function line(ctx, x, y, endX, endY) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.stroke();
}

export function dot(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function stepper(step, update) {
  let pending = 0;
  return dt => {
    pending += dt;
    while (pending >= step) {
      update();
      pending -= step;
    }
  };
}
