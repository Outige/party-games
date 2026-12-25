
import { clear } from './shared.js';
import bouncingLogo from './modes/bouncing-logo.js';
import pipes from './modes/pipes.js';
import doublePendulum from './modes/double-pendulum.js';
import life from './modes/life.js';
import sand from './modes/sand.js';
import boids from './modes/boids.js';
import flow from './modes/flow.js';
import waves from './modes/waves.js';
import maze from './modes/maze.js';
import pong from './modes/pong.js';
import fire from './modes/fire.js';
import mandelbrot from './modes/mandelbrot.js';
import pixelSpace from './modes/pixel-space.js';
import pixelSnow from './modes/pixel-snow.js';
import particleLife from './modes/particle-life.js';
import slime from './modes/slime.js';
import attractors from './modes/attractors.js';
import retroTunnel from './modes/retro-tunnel.js';
import pixelCampfire from './modes/pixel-campfire.js';
import metaballs from './modes/metaballs.js';
import pixelLandscape from './modes/pixel-landscape.js';

const modes = [
  ['Bouncing Logo', bouncingLogo], ['Pipes', pipes], ['Double Pendulum', doublePendulum],
  ["Conway's Game of Life", life], ['Falling Sand', sand], ['Boids', boids],
  ['Flow Fields', flow], ['Pendulum Waves', waves], ['Maze', maze],
  ['Self-Playing Pong', pong], ['Pixel Fire', fire],
  ['Mandelbrot Zoom', mandelbrot], ['Pixel Space Voyage', pixelSpace],
  ['Pixel Snowfall', pixelSnow], ['Particle Life', particleLife],
  ['Slime Mould', slime], ['Strange Attractors', attractors],
  ['Infinite Retro Tunnel', retroTunnel], ['Pixel Campfire', pixelCampfire],
  ['Metaballs', metaballs], ['Infinite Pixel Landscape', pixelLandscape],
];
const canvas = document.querySelector('canvas');
const mode = document.querySelector('#mode');
const speed = document.querySelector('#speed');
const colour = document.querySelector('#colour');
const cycle = document.querySelector('#cycle');
const fullscreen = document.querySelector('#fullscreen');
const toggle = document.querySelector('#controls-toggle');
const controls = document.querySelector('#controls');
const status = document.querySelector('#status');
const scene = { ctx: canvas.getContext('2d', { alpha: false }), width: 1, height: 1, hue: 0 };
let render;
let last;
let elapsed = 0;

for (const [index, [name]] of modes.entries()) mode.add(new Option(name, index));

function startMode() {
  elapsed = 0;
  scene.ctx.lineCap = 'butt';
  scene.ctx.imageSmoothingEnabled = true;
  clear(scene);
  render = modes[Number(mode.value)][1](scene);
}

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  scene.width = Math.max(1, canvas.clientWidth);
  scene.height = Math.max(1, canvas.clientHeight);
  canvas.width = Math.round(scene.width * ratio);
  canvas.height = Math.round(scene.height * ratio);
  scene.ctx.setTransform(canvas.width / scene.width, 0, 0, canvas.height / scene.height, 0, 0);
  startMode();
}

function applyColour() {
  const [r, g, b] = colour.value.match(/[\da-f]{2}/gi).map(hex => parseInt(hex, 16) / 255);
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  scene.hue = range === 0 ? 0 : 60 * (max === r ? (g - b) / range :
    max === g ? 2 + (b - r) / range : 4 + (r - g) / range);
  startMode();
}

function frame(now) {
  const dt = Math.min(0.05, (now - (last ?? now)) / 1000);
  last = now;
  if (cycle.checked && (elapsed += dt) >= 30) {
    mode.selectedIndex = (mode.selectedIndex + 1) % modes.length;
    startMode();
  }
  render(dt * Number(speed.value));
  requestAnimationFrame(frame);
}

mode.addEventListener('change', startMode);
colour.addEventListener('input', applyColour);
cycle.addEventListener('change', () => { elapsed = 0; });
window.addEventListener('resize', resize);
toggle.addEventListener('click', () => {
  controls.hidden = !controls.hidden;
  toggle.textContent = controls.hidden ? 'Show controls' : 'Hide controls';
  toggle.setAttribute('aria-expanded', String(!controls.hidden));
});

async function toggleFullscreen() {
  status.textContent = '';
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    status.textContent = 'Fullscreen is unavailable in this browser or window.';
  }
}

fullscreen.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
});
document.addEventListener('keydown', event => {
  if (event.key.toLowerCase() === 'f' && !event.repeat && !event.ctrlKey && !event.metaKey &&
      !event.altKey && !event.target.closest('input, select, button')) toggleFullscreen();
});

resize();
applyColour();
requestAnimationFrame(frame);
