import { dragonfish as copy } from '../ui/copy.js';
import { W, H, rng, circ, ell, glow, vgrad } from '../engine/rendering.js';
export default {
  ...copy,
  L: .0562,
  optics: { fullOpening: true, crowding: 12.5, aperturePower: .58 },
  draw,
  w: {
    bright: .5,
    red: .3,
    sharp: .1,
    view: .1
  },
  need: {
    A: .3,
    pos: 6
  },
  spot: s => s.searchlight && s.E >= .4,
  real: {
    type: 'camera',
    ap: 7,
    vr: 0,
    density: 5,
    mix: 4,
    len: 8,
    col: 0,
    bio: 1,
    tap: 1,
    pos: 6
  },
};
function shrimp(c, x, y, col, hi) {
  for (let i = 0; i < 7; i++) {
    const a = -.3 + i * .32;
    circ(c, x - Math.cos(a) * i * 9, y + Math.sin(a) * i * 7, 11 - i * 1.2, col);
  }
  c.strokeStyle = col;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(x + 6, y - 6);
  c.quadraticCurveTo(x + 60, y - 40, x + 110, y - 20);
  c.moveTo(x + 6, y - 3);
  c.quadraticCurveTo(x + 50, y - 10, x + 95, y + 18);
  c.stroke();
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(x - i * 8, y + 8);
    c.lineTo(x - i * 8 - 4, y + 20);
    c.stroke();
  }
  if (hi) circ(c, x + 4, y - 4, 2.4, hi);
}
function draw(c, l) {
  const R = rng(11);
  if (l === 'base') {
    c.fillStyle = vgrad(c, 0, H, ['#0b1631', '#020409']);
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(190,205,225,.5)';
    for (let i = 0; i < 170; i++) c.fillRect(R() * W, R() * H, 1.5, 1.5);
    [[620, 160, 1], [170, 110, -1], [690, 390, 1]].forEach(([x, y, d]) => {
      ell(c, x, y, 42, 14, '#18233a');
      c.fillStyle = '#18233a';
      c.beginPath();
      c.moveTo(x - 38 * d, y);
      c.lineTo(x - 58 * d, y - 12);
      c.lineTo(x - 58 * d, y + 12);
      c.fill();
      for (let i = 0; i < 6; i++) {
        const px = x - 25 * d + i * 9 * d;
        glow(c, px, y + 8, 9, 'rgba(92,200,255,.9)');
        circ(c, px, y + 8, 1.8, '#bfeaff');
      }
    });
    glow(c, 560, 86, 70, 'rgba(95,255,208,.35)');
    c.strokeStyle = '#5fffd0';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(560, 92, 24, Math.PI, 0);
    c.stroke();
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(540 + i * 8, 92);
      c.quadraticCurveTo(536 + i * 8, 130, 546 + i * 8, 170);
      c.stroke();
    }
    shrimp(c, 470, 285, '#1d1215');
  }
  if (l === 'red') {
    const g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(255,40,30,.5)');
    g.addColorStop(1, 'rgba(255,40,30,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 255);
    c.lineTo(W, 140);
    c.lineTo(W, 430);
    c.lineTo(0, 290);
    c.fill();
    shrimp(c, 470, 285, '#ff4a3a', '#fff');
  }
}
