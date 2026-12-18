import { dragonfly as copy } from '../ui/copy.js';
import { W, H, rng, circ, ell, glow, vgrad } from '../engine/rendering.js';
export default {
  ...copy,
  L: 1,
  draw,
  w: {
    bright: .25,
    sharp: .2,
    color: .45,
    zones: .3,
    view: .25
  },
  need: {
    A: .3,
    dorsalAperture: .72,
    col: 5,
    pos: 10
  },
  spot: s => s.A >= .25 && s.bright >= .7 && s.fov >= 264,
  real: {
    type: 'compound',
    ap: 2,
    vr: 0,
    density: 2,
    multi: 1,
    len: 0,
    col: 5,
    bio: 0,
    tap: 0,
    pos: 10
  },
};
function draw(c, l) {
  const R = rng(9),
    lilies = [[300, 360], [470, 410], [560, 345], [380, 440], [640, 430]];
  if (l === 'base') {
    c.fillStyle = vgrad(c, 0, 300, ['#5aa9e6', '#dff1fb']);
    c.fillRect(0, 0, W, 300);
    glow(c, 680, 60, 120, 'rgba(255,250,215,.8)');
    circ(c, 680, 60, 28, '#fffbe6');
    for (let i = 0; i < 40; i++) circ(c, R() * W, 250 + R() * 30, 18 + R() * 26, i % 2 ? '#4d8a45' : '#3f7a3c');
    c.fillStyle = vgrad(c, 290, H, ['#6fb6d2', '#2f6f8f']);
    c.fillRect(0, 290, W, H - 290);
    c.strokeStyle = 'rgba(255,255,255,.35)';
    c.lineWidth = 2;
    for (let i = 0; i < 30; i++) {
      const x = R() * W,
        y = 300 + R() * 170;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 20 + R() * 30, y);
      c.stroke();
    }
    lilies.forEach(([x, y], i) => {
      ell(c, x, y, 34, 13, '#4f9a3f');
      c.fillStyle = '#6fb6d2';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 34, y - 4);
      c.lineTo(x + 34, y + 4);
      c.fill();
      if (i % 2 === 0) {
        for (let p = 0; p < 6; p++) ell(c, x + Math.cos(p) * 7, y - 8 + Math.sin(p) * 3, 8, 4, '#f49ac1', p);
        circ(c, x, y - 8, 4, '#f6d24a');
      }
    });
    for (const [x0, x1] of [[0, 160], [640, W]]) for (let i = 0; i < 26; i++) {
      const x = x0 + R() * (x1 - x0),
        top = 120 + R() * 150;
      c.strokeStyle = i % 2 ? '#5e8f3a' : '#4b7a2e';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x, H);
      c.quadraticCurveTo(x + 8, (top + H) / 2, x + (R() - .5) * 20, top);
      c.stroke();
      if (i % 4 === 0) ell(c, x + (R() - .5) * 4, top + 18, 5, 16, '#6b4226');
    }
    const fly = (x, y) => {
      ell(c, x - 3, y - 3, 5, 3, 'rgba(255,255,255,.75)', -.5);
      ell(c, x + 3, y - 3, 5, 3, 'rgba(255,255,255,.75)', .5);
      ell(c, x, y, 4, 2, '#222');
    };
    for (let i = 0; i < 9; i++) fly(70 + R() * 60, 130 + R() * 50);
    fly(735, 110);
    fly(420, 180);
  }
  if (l === 'uv') {
    lilies.forEach(([x, y], i) => {
      if (i % 2 === 0) {
        glow(c, x, y - 8, 22, 'rgba(190,80,255,.9)');
        circ(c, x, y - 8, 5, '#3a0a5a');
      }
    });
  }
}
