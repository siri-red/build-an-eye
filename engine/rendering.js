import { stats, TYPES } from './simulation.js';
export const W = 800,
  H = 480;
/* ---------- drawing helpers ---------- */
export const rng = s => () => {
  s |= 0;
  s = s + 0x6D2B79F5 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
export const circ = (c, x, y, r, col) => {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
export const ell = (c, x, y, rx, ry, col, rot = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, 7);
  c.fill();
};
export const glow = (c, x, y, r, col) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
export const vgrad = (c, y0, y1, stops) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};
const cache = new Map();
export function layers(animal) {
  if (!cache.has(animal)) {
    const images = {};
    for (const layer of ['base', 'red', 'uv']) {
      const canvas = mk();
      animal.draw(canvas.getContext('2d'), layer);
      images[layer] = canvas;
    }
    cache.set(animal, images);
  }
  return cache.get(animal);
}
const mk = (w = W, h = H) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
let work, small;
function pixels(d, p) {
  const {
    cls,
    sat,
    b,
    noise,
    wash
  } = p;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i],
      g = d[i + 1],
      bl = d[i + 2];
    if (cls === 1) {
      r = g = bl = .3 * r + .59 * g + .11 * bl;
    } else {
      if (cls === 2) {
        const r2 = .625 * r + .375 * g,
          g2 = .7 * r + .3 * g,
          b2 = .3 * g + .7 * bl;
        r = r2;
        g = g2;
        bl = b2;
      }
      const y = .3 * r + .59 * g + .11 * bl;
      r = y + (r - y) * sat;
      g = y + (g - y) * sat;
      bl = y + (bl - y) * sat;
    }
    if (noise) {
      const n = (Math.random() - .5) * noise;
      r += n;
      g += n;
      bl += n;
    }
    r *= b;
    g *= b;
    bl *= b;
    if (wash) {
      r += (255 - r) * wash;
      g += (255 - g) * wash;
      bl += (255 - bl) * wash;
    }
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = bl;
  }
}
function blurDraw(o, src, r) {
  if (r < .6) {
    o.drawImage(src, 0, 0);
  } else {
    const s = Math.max(.04, 1 / (1 + r * .9)),
      sw = Math.max(2, Math.round(W * s)),
      sh = Math.max(2, Math.round(H * s));
    const sc = small.getContext('2d');
    sc.imageSmoothingEnabled = true;
    sc.clearRect(0, 0, W, H);
    sc.drawImage(src, 0, 0, sw, sh);
    o.imageSmoothingEnabled = true;
    o.drawImage(small, 0, 0, sw, sh, 0, 0, W, H);
  }
}
function mosaic(o, src, A) {
  const cell = Math.round(6 + (1 - Math.min(1, A / .35)) * 12),
    cw = Math.ceil(W / cell),
    ch = Math.ceil(H / cell);
  const sc = small.getContext('2d');
  sc.clearRect(0, 0, W, H);
  sc.drawImage(src, 0, 0, cw, ch);
  const d = sc.getImageData(0, 0, cw, ch).data;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = (y * cw + x) * 4;
    o.fillStyle = `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`;
    o.beginPath();
    o.arc(x * cell + (y % 2 ? cell / 2 : 0) + cell / 2, y * cell + cell / 2, cell * .52, 0, 7);
    o.fill();
  }
}
function fovMask(o, pos) {
  const f = .55 + pos * .045,
    edge = W * (1 - f) / 2;
  if (edge > 1) {
    for (const side of [0, 1]) {
      const x0 = side ? W - edge - 60 : 0,
        x1 = side ? W : edge + 60;
      const g = o.createLinearGradient(x0, 0, x1, 0);
      if (side) {
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(60 / (edge + 60), 'rgba(0,0,0,.92)');
        g.addColorStop(1, 'rgba(0,0,0,.96)');
      } else {
        g.addColorStop(0, 'rgba(0,0,0,.96)');
        g.addColorStop(1 - 60 / (edge + 60), 'rgba(0,0,0,.92)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
      }
      o.fillStyle = g;
      o.fillRect(x0, 0, x1 - x0, H);
    }
  }
  if (pos > 6) {
    const a = (pos - 6) / 4 * .35,
      g = o.createLinearGradient(W / 2 - 40, 0, W / 2 + 40, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(.5, `rgba(0,0,0,${a})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g;
    o.fillRect(W / 2 - 40, 0, 80, H);
  }
}
export function render(view, A, build, mode) {
  work ??= mk();
  small ??= mk();
  const s = stats(build, A.L, A.optics),
    lay = layers(A),
    real = mode === 'real';
  const t = work.getContext('2d', {
    willReadFrequently: true
  });
  t.globalAlpha = 1;
  t.clearRect(0, 0, W, H);
  t.drawImage(lay.base, 0, 0);
  if (real) {
    t.globalAlpha = .45;
    t.drawImage(lay.red, 0, 0);
    t.globalAlpha = 1;
  } else {
    if (s.searchlight) t.drawImage(lay.red, 0, 0);
    if (s.cls >= 4) t.drawImage(lay.uv, 0, 0);
  }
  const img = t.getImageData(0, 0, W, H);
  pixels(img.data, real ? {
    cls: 3,
    sat: 1,
    b: Math.min(1, A.L * 1.15),
    noise: 0,
    wash: 0
  } : {
    cls: s.cls,
    sat: s.sat,
    b: Math.min(1, s.E),
    noise: s.E < 1 ? 90 * (1 - s.E) * (s.E > .04 ? 1 : .3) : 0,
    wash: s.E > 3 ? Math.min(.85, (s.E - 3) / 6) : 0
  });
  t.putImageData(img, 0, 0);
  const o = view.getContext('2d');
  o.fillStyle = '#000';
  o.fillRect(0, 0, W, H);
  if (real) {
    o.drawImage(work, 0, 0);
    return;
  }
  TYPES[build.type].draw(o, work, {
    blur: blurDraw,
    mosaic,
    r: (1 - s.A) * 10,
    A: s.A
  });
  fovMask(o, build.pos);
}
