export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);

export function noise(x, seed) {
  const hash = n => {
    const value = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const i = Math.floor(x);
  return mix(hash(i), hash(i + 1), smooth(x - i));
}

export function raster(scene, resolution, crisp = false) {
  const canvas = document.createElement('canvas');
  const scale = Math.max(1, Math.max(scene.width, scene.height) / resolution);
  canvas.width = Math.ceil(scene.width / scale);
  canvas.height = Math.ceil(scene.height / scale);
  const ctx = canvas.getContext('2d', { alpha: false });
  return {
    ctx, canvas, width: canvas.width, height: canvas.height,
    present(alpha = 1) {
      scene.ctx.imageSmoothingEnabled = !crisp;
      scene.ctx.globalAlpha = alpha;
      scene.ctx.drawImage(canvas, 0, 0, scene.width, scene.height);
      scene.ctx.globalAlpha = 1;
    },
  };
}
