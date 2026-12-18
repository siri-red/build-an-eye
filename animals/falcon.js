import { falcon as copy } from '../ui/copy.js';
import { W, rng, circ, ell, glow, vgrad } from '../engine/rendering.js';
export default {
  ...copy,
  L: 2.44,
  optics: { shadowLight: .101, reflectedDetail: .75 },
  draw,
  w: {
    sharp: .4,
    bright: .3,
    shadow: .35,
    color: .35,
    view: .1
  },
  need: {
    A: .95,
    col: 4,
    pos: 5
  },
  spot: s => s.A >= .8 && s.bright >= .7,
  real: {
    type: 'camera',
    ap: 8,
    vr: 5,
    density: 8,
    mix: 2,
    len: 2,
    col: 4,
    bio: 0,
    tap: 0,
    pos: 5
  },
};
function draw(c, l) {
  const R = rng(5),
    px = 520,
    py = 345;
  if (l === 'base') {
    c.fillStyle = vgrad(c, 0, 255, ['#3f8fd6', '#d6ecf8']);
    c.fillRect(0, 0, W, 255);
    glow(c, 110, 70, 120, 'rgba(255,250,215,.8)');
    circ(c, 110, 70, 30, '#fffbe6');
    [[250, 90], [565, 60], [705, 150]].forEach(([x, y]) => {
      for (let i = 0; i < 6; i++) circ(c, x + (i - 2.5) * 22, y + i % 2 * -10, 22 + i % 3 * 6, 'rgba(255,255,255,.92)');
    });
    const ys = [250, 262, 278, 300, 330, 370, 420, 481],
      cols = ['#8db35b', '#c8b25a', '#6e9a43', '#a9c56e', '#b99b4e', '#7aa84c'];
    for (let r = 0; r < ys.length - 1; r++) {
      let x = -40;
      while (x < W) {
        const w = 60 + R() * 120 + r * 30;
        c.fillStyle = cols[Math.floor(R() * cols.length)];
        c.fillRect(x, ys[r], w, ys[r + 1] - ys[r]);
        x += w;
      }
    }
    c.strokeStyle = '#5fa6cc';
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(0, 300);
    c.bezierCurveTo(220, 270, 360, 430, W, 380);
    c.stroke();
    for (let i = 0; i < 60; i++) circ(c, R() * W, 262 + R() * 210, 2 + R() * 4, '#3f6b2f');
    c.fillStyle = vgrad(c, 240, 300, ['rgba(230,242,250,.75)', 'rgba(230,242,250,0)']);
    c.fillRect(0, 240, W, 60);
    c.fillStyle = '#5d6370';
    c.beginPath();
    c.moveTo(px - 2, py);
    c.lineTo(px - 14, py - 9);
    c.lineTo(px + 2, py - 2);
    c.moveTo(px + 2, py);
    c.lineTo(px + 14, py - 9);
    c.lineTo(px - 2, py - 2);
    c.fill();
    ell(c, px, py, 7, 4, '#8c919c');
    circ(c, px + 6, py - 2, 3, '#6e7a7a');
  }
  if (l === 'uv') {
    glow(c, px, py, 22, 'rgba(200,90,255,.9)');
    c.fillStyle = '#e0a0ff';
    c.fillRect(px - 12, py - 7, 6, 2);
    c.fillRect(px + 6, py - 7, 6, 2);
    for (let i = 0; i < 14; i++) circ(c, 90 + R() * 170, 350 + R() * 60, 2.5, 'rgba(190,80,255,.9)');
  }
}
