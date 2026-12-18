import { cat as copy } from '../ui/copy.js';
import { W, H, rng, circ, ell, glow, vgrad } from '../engine/rendering.js';
export default {
  ...copy,
  L: .0457,
  // The aperture slider sets the fully dilated pupil in this habitat.
  optics: { fullOpening: true, contrast: 34, crowding: 15 },
  draw,
  w: {
    bright: .4,
    twilight: .3,
    sharp: .2,
    color: .1,
    view: .2
  },
  need: {
    A: .45,
    col: 2,
    minClasses: 2,
    pos: 2
  },
  spot: s => s.bright >= .8 && s.A >= .35,
  real: {
    type: 'camera',
    ap: 10,
    vr: 6,
    density: 6,
    mix: 3,
    len: 4,
    col: 2,
    bio: 0,
    tap: 1,
    pos: 2
  },
};
function draw(c, l) {
  if (l !== 'base') return;
  const R = rng(3);
  c.fillStyle = vgrad(c, 0, 330, ['#1b2a52', '#5a70a3']);
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#e6ecff';
  for (let i = 0; i < 90; i++) c.fillRect(R() * W, R() * 200, 1.6, 1.6);
  glow(c, 660, 80, 120, 'rgba(255,248,215,.45)');
  circ(c, 660, 80, 30, '#f6f1d6');
  c.fillStyle = '#3b3550';
  c.fillRect(30, 140, 210, 200);
  c.beginPath();
  c.moveTo(15, 146);
  c.lineTo(135, 70);
  c.lineTo(255, 146);
  c.fill();
  c.fillStyle = '#f2c46a';
  c.fillRect(70, 190, 50, 50);
  c.fillRect(160, 190, 50, 50);
  c.fillStyle = '#3b3550';
  [[93, 190, 4, 50], [70, 213, 50, 4], [183, 190, 4, 50], [160, 213, 50, 4]].forEach(r => c.fillRect(...r));
  for (let x = 255, i = 0; x < W; x += 34, i++) {
    c.fillStyle = i % 2 ? '#7d5f42' : '#8b6b4b';
    c.fillRect(x, 215, 30, 125);
    c.beginPath();
    c.moveTo(x, 215);
    c.lineTo(x + 15, 202);
    c.lineTo(x + 30, 215);
    c.fill();
  }
  c.fillStyle = '#6b5038';
  c.fillRect(255, 240, W, 8);
  c.fillRect(255, 300, W, 8);
  c.fillStyle = '#3d7438';
  c.fillRect(0, 330, W, H - 330);
  [[90, 335, 48], [140, 318, 56], [198, 338, 42]].forEach(([x, y, r]) => circ(c, x, y, r, '#2c5e2e'));
  for (let i = 0; i < 28; i++) {
    const x = R() * W,
      y = 348 + R() * 120;
    c.strokeStyle = '#2e5f2a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y + 14);
    c.stroke();
    circ(c, x, y, 4.5, ['#e2414f', '#f3c93b', '#f7f2ea', '#9a5fd6'][i % 4]);
  }
  const mx = 570,
    my = 372;
  c.strokeStyle = '#c9a99c';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(mx - 16, my + 2);
  c.quadraticCurveTo(mx - 30, my + 14, mx - 44, my - 6);
  c.stroke();
  ell(c, mx, my, 17, 10, '#a39d93');
  circ(c, mx + 15, my - 4, 7.5, '#a39d93');
  circ(c, mx + 11, my - 12, 4.8, '#d8b3a8');
  circ(c, mx + 21, my - 6, 1.7, '#111');
  circ(c, mx + 23, my - 2, 1.5, '#e9a0a0');
  c.strokeStyle = '#5f9e4a';
  c.lineWidth = 2;
  for (let i = 0; i < 420; i++) {
    const x = R() * W,
      y = 336 + R() * 150,
      h = 8 + R() * 16;
    if (Math.abs(x - mx) < 26 && Math.abs(y - my) < 14 && R() < .7) continue;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 3, y - h / 2, x + (R() - .5) * 8, y - h);
    c.stroke();
  }
}
