// The six cabinets of the Museum of Small Things. Each scene is drawn twice
// from the same code: the left panel with an empty diff set, the right panel
// with every diff id active. A diff is a small, fair change planted by the
// drawing code itself (a colour swapped, an object missing, one extra pearl),
// so the two pictures can never drift apart anywhere else.
// Panel space is 580 x 470 for every cabinet.

export const PANEL_W = 580;
export const PANEL_H = 470;

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function poly(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}
// Deterministic scatter so both panels share identical texture.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function cabinet(g, top, bottom, wood) {
  const grad = g.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, top); grad.addColorStop(1, bottom);
  g.fillStyle = grad; g.fillRect(0, 0, PANEL_W, PANEL_H);
  // wallpaper diamonds
  g.save(); g.globalAlpha = 0.07; g.strokeStyle = '#ffffff'; g.lineWidth = 1;
  for (let x = -PANEL_H; x < PANEL_W; x += 46) { line(g, x, 0, x + PANEL_H, PANEL_H); line(g, x + PANEL_H, 0, x, PANEL_H); }
  g.restore();
  // frame + shelves
  g.strokeStyle = wood; g.lineWidth = 14; g.strokeRect(7, 7, PANEL_W - 14, PANEL_H - 14);
  g.fillStyle = wood;
  for (const y of [158, 308]) { g.fillRect(16, y, PANEL_W - 32, 12); g.fillRect(16, y + 12, PANEL_W - 32, 4); }
  g.fillRect(16, PANEL_H - 26, PANEL_W - 32, 12);
  // brass corner plates
  g.fillStyle = '#c9a24b';
  for (const [x, y] of [[18, 18], [PANEL_W - 34, 18], [18, PANEL_H - 34], [PANEL_W - 34, PANEL_H - 34]]) {
    rr(g, x, y, 16, 16, 3); g.fill();
    g.fillStyle = '#7a5c1e'; circ(g, x + 8, y + 8, 2.4); g.fill(); g.fillStyle = '#c9a24b';
  }
}

function labelCard(g, x, y, stripe) {
  g.fillStyle = '#f3ead2'; rr(g, x, y, 54, 30, 3); g.fill();
  g.strokeStyle = 'rgba(90,70,40,.5)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = stripe; g.fillRect(x + 5, y + 5, 44, 5);
  g.fillStyle = 'rgba(90,70,40,.65)';
  g.fillRect(x + 5, y + 15, 36, 3); g.fillRect(x + 5, y + 21, 27, 3);
}

function jar(g, x, y, w, h, fill, lid = '#8a6a3b') {
  g.fillStyle = 'rgba(210,235,240,.35)'; rr(g, x, y, w, h, 8); g.fill();
  g.fillStyle = fill; rr(g, x + 4, y + h * 0.34, w - 8, h * 0.6, 6); g.fill();
  g.strokeStyle = 'rgba(240,250,255,.75)'; g.lineWidth = 2; rr(g, x, y, w, h, 8); g.stroke();
  g.fillStyle = lid; rr(g, x + w * 0.18, y - 9, w * 0.64, 11, 3); g.fill();
  g.fillStyle = 'rgba(255,255,255,.5)'; rr(g, x + 7, y + 8, 7, h * 0.5, 3); g.fill();
}

function shell(g, x, y, s, color, flip = 1) {
  g.save(); g.translate(x, y); g.scale(flip * s, s);
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, 14);
  g.bezierCurveTo(-26, 6, -24, -20, 0, -24);
  g.bezierCurveTo(24, -20, 26, 6, 0, 14); g.fill();
  g.strokeStyle = 'rgba(120,70,40,.45)'; g.lineWidth = 2;
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) line(g, 0, 12, Math.sin(a) * 23, 12 - Math.cos(a) * 34);
  g.restore();
}

function starfish(g, x, y, s, color, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 11 : 26, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)';
  for (const [dx, dy] of [[0, -14], [-11, 6], [11, 6], [0, 0], [-6, -6], [6, -6]]) { circ(g, dx, dy, 2.2); g.fill(); }
  g.restore();
}

function bookRow(g, x, y, n, seed, skip = -1, tallAt = -1) {
  const cols = ['#7d3b3b', '#2e5e4e', '#33526e', '#8a6a2f', '#5b3a6e', '#94422e', '#3f6b6b'];
  const r = rng(seed);
  let cx = x;
  for (let i = 0; i < n; i++) {
    const w = 17 + r() * 9, h = (i === tallAt ? 96 : 68 + r() * 22);
    if (i !== skip) {
      g.fillStyle = cols[i % cols.length]; rr(g, cx, y - h, w, h, 2); g.fill();
      g.fillStyle = 'rgba(255,230,170,.8)';
      g.fillRect(cx + 3, y - h + 9, w - 6, 3); g.fillRect(cx + 3, y - 14, w - 6, 3);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(cx + w - 4, y - h, 4, h);
    }
    cx += w + 3;
  }
  return cx;
}

function plant(g, x, y, s, pot, leaf, blooms = 0, bloomColor = '#e58bb1') {
  g.fillStyle = pot; poly(g, [[x - 20 * s, y], [x + 20 * s, y], [x + 14 * s, y + 30 * s], [x - 14 * s, y + 30 * s]]); g.fill();
  g.fillRect(x - 23 * s, y - 6 * s, 46 * s, 8 * s);
  const r = rng(Math.round(x * 7 + y));
  g.strokeStyle = leaf; g.lineWidth = 3 * s;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.34, len = (44 + r() * 30) * s;
    const tx = x + Math.cos(a) * len, ty = y - 4 * s + Math.sin(a) * len;
    g.beginPath(); g.moveTo(x, y - 4 * s);
    g.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y - len * 0.55, tx, ty); g.stroke();
    g.fillStyle = leaf; ell(g, tx, ty, 10 * s, 5 * s, a); g.fill();
  }
  for (let i = 0; i < blooms; i++) {
    const bx = x + (r() - 0.5) * 70 * s, by = y - (38 + r() * 34) * s;
    g.fillStyle = bloomColor;
    for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; ell(g, bx + Math.cos(a) * 6 * s, by + Math.sin(a) * 6 * s, 6 * s, 4 * s, a); g.fill(); }
    g.fillStyle = '#f6d365'; circ(g, bx, by, 3.4 * s); g.fill();
  }
}

function clockFace(g, x, y, r, hour, minute, ring = '#8a6a3b') {
  g.fillStyle = ring; circ(g, x, y, r); g.fill();
  g.fillStyle = '#f6efdc'; circ(g, x, y, r - 6); g.fill();
  g.fillStyle = '#4a3a26';
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    circ(g, x + Math.sin(a) * (r - 13), y - Math.cos(a) * (r - 13), i % 3 ? 1.8 : 3); g.fill();
  }
  g.strokeStyle = '#4a3a26'; g.lineCap = 'round';
  const ha = ((hour % 12) + minute / 60) / 12 * Math.PI * 2;
  const ma = minute / 60 * Math.PI * 2;
  g.lineWidth = 5; line(g, x, y, x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5);
  g.lineWidth = 3; line(g, x, y, x + Math.sin(ma) * r * 0.72, y - Math.cos(ma) * r * 0.72);
  g.fillStyle = '#b03a3a'; circ(g, x, y, 4); g.fill();
}

function fish(g, x, y, s, color, flip = 1, stripes = true) {
  g.save(); g.translate(x, y); g.scale(flip * s, s);
  g.fillStyle = color;
  ell(g, 0, 0, 34, 17); g.fill();
  poly(g, [[-30, 0], [-52, -18], [-52, 18]]); g.fill();
  poly(g, [[-4, -15], [12, -26], [18, -12]]); g.fill();
  if (stripes) {
    g.save(); ell(g, 0, 0, 34, 17); g.clip();
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.fillRect(-14, -18, 9, 36); g.fillRect(8, -18, 7, 36);
    g.restore();
  }
  g.fillStyle = '#fff'; circ(g, 20, -4, 5); g.fill();
  g.fillStyle = '#222'; circ(g, 21.5, -4, 2.6); g.fill();
  g.restore();
}

function lampGlow(g, x, y, r, color) {
  const grad = g.createRadialGradient(x, y, 4, x, y, r);
  grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(255,210,120,0)');
  g.fillStyle = grad; circ(g, x, y, r); g.fill();
}

// ---------------------------------------------------------------- cabinets
const seashell = {
  name: 'Cabinet I · Seashells', sub: 'Collected on seven quiet beaches',
  diffs: [
    { x: 118, y: 104, r: 34, label: 'the starfish changed colour' },
    { x: 300, y: 96, r: 34, label: 'a shell vanished from the jar' },
    { x: 468, y: 118, r: 30, label: 'the label stripe changed colour' },
    { x: 150, y: 252, r: 36, label: 'the coral lost a branch' },
    { x: 356, y: 238, r: 30, label: 'an extra pearl appeared' },
    { x: 492, y: 262, r: 32, label: 'the little shell flipped over' },
    { x: 268, y: 392, r: 40, label: 'the big shell lost its stripes' },
  ],
  draw(g, D) {
    cabinet(g, '#274b5c', '#16303e', '#5d4630');
    lampGlow(g, 290, 70, 210, 'rgba(255,214,140,.20)');
    starfish(g, 118, 104, 1.15, D.has(0) ? '#7d5ba6' : '#e07a3f', 0.4);
    shell(g, 196, 116, 0.95, '#e8b4a0');
    shell(g, 238, 124, 0.7, '#cfe0e8', -1);
    jar(g, 272, 58, 56, 92, 'rgba(232,180,160,.85)');
    if (!D.has(1)) shell(g, 300, 96, 0.62, '#f2d5b8');
    jar(g, 344, 74, 44, 76, 'rgba(140,190,200,.8)');
    shell(g, 416, 120, 0.8, '#d9c7e7');
    labelCard(g, 441, 103, D.has(2) ? '#3f7d5c' : '#b03a3a');
    // middle shelf: coral, pearls, small shells
    g.strokeStyle = '#e2725b'; g.lineCap = 'round';
    const branches = D.has(3) ? 4 : 5;
    for (let i = 0; i < branches; i++) {
      const bx = 118 + i * 17;
      g.lineWidth = 9 - i * 0.6;
      g.beginPath(); g.moveTo(150, 306);
      g.quadraticCurveTo(bx, 272, bx + (i - 2) * 9, 232 + Math.abs(i - 2) * 12); g.stroke();
      g.fillStyle = '#f2a18e'; circ(g, bx + (i - 2) * 9, 232 + Math.abs(i - 2) * 12, 5); g.fill();
    }
    g.fillStyle = '#8a6a3b'; ell(g, 150, 304, 42, 9); g.fill();
    // open oyster with pearls
    g.fillStyle = '#9db4bd'; ell(g, 356, 262, 52, 20); g.fill();
    g.fillStyle = '#c8d8de'; ell(g, 356, 256, 46, 16); g.fill();
    const pearls = D.has(4) ? 4 : 3;
    for (let i = 0; i < pearls; i++) {
      const px = 330 + i * 18, py = 250 - (i % 2) * 7;
      const pg = g.createRadialGradient(px - 3, py - 3, 1, px, py, 9);
      pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#cbb8d8');
      g.fillStyle = pg; circ(g, px, py, 8.5); g.fill();
    }
    shell(g, 492, 262, 0.85, '#f0c987', D.has(5) ? -1 : 1);
    shell(g, 440, 282, 0.55, '#a8c8b8');
    // small bottles and a shell garland fill the middle shelf
    jar(g, 238, 248, 34, 58, 'rgba(168,200,184,.85)');
    jar(g, 452, 196, 30, 50, 'rgba(217,199,231,.85)');
    g.strokeStyle = 'rgba(243,234,210,.65)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(40, 176); g.quadraticCurveTo(290, 216, 540, 176); g.stroke();
    for (let i = 0; i < 9; i++) {
      const t = i / 8, gx = 52 + t * 476, gy = 178 + Math.sin(t * Math.PI) * 26;
      shell(g, gx, gy + 12, 0.34, ['#e8b4a0', '#cfe0e8', '#f0c987', '#d9c7e7'][i % 4], i % 2 ? -1 : 1);
    }
    // bottom shelf
    bookRow(g, 52, 444, 4, 41);
    g.save(); g.translate(268, 392);
    g.fillStyle = '#e8c39a';
    g.beginPath(); g.moveTo(-58, 34); g.bezierCurveTo(-70, -30, -20, -58, 22, -44);
    g.bezierCurveTo(66, -30, 62, 26, 20, 40); g.closePath(); g.fill();
    if (!D.has(6)) {
      g.strokeStyle = 'rgba(160,90,50,.55)'; g.lineWidth = 7;
      for (const dx of [-38, -14, 12, 36]) { g.beginPath(); g.moveTo(dx, -46 + Math.abs(dx) * 0.5); g.quadraticCurveTo(dx + 8, 0, dx, 38); g.stroke(); }
    }
    g.fillStyle = 'rgba(120,70,40,.5)'; ell(g, 44, 6, 13, 20, 0.4); g.fill();
    g.restore();
    jar(g, 392, 356, 50, 84, 'rgba(240,201,135,.85)');
    starfish(g, 492, 402, 0.8, '#d96a6a', -0.3);
    labelCard(g, 452, 322, '#33526e');
  },
};

const clockmaker = {
  name: 'Cabinet II · The Clockmaker', sub: 'Every hour, kept twice',
  diffs: [
    { x: 130, y: 92, r: 44, label: 'the big clock tells another time' },
    { x: 330, y: 108, r: 32, label: 'a gear lost a tooth' },
    { x: 478, y: 84, r: 34, label: 'the small clock lost its ring colour' },
    { x: 118, y: 248, r: 34, label: 'the pendulum ball changed colour' },
    { x: 292, y: 262, r: 38, label: 'one book is missing' },
    { x: 470, y: 246, r: 34, label: 'the hourglass has more sand' },
    { x: 300, y: 388, r: 42, label: 'the cuckoo bird vanished' },
  ],
  draw(g, D) {
    cabinet(g, '#4a3428', '#2c1e16', '#3d2a1c');
    clockFace(g, 130, 92, 56, D.has(0) ? 7 : 4, D.has(0) ? 20 : 50);
    // gears
    const gear = (g, x, y, r, teeth, color, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = color;
      for (let i = 0; i < teeth; i++) {
        g.save(); g.rotate(i / teeth * Math.PI * 2); g.fillRect(-5, -r - 8, 10, 14); g.restore();
      }
      circ(g, 0, 0, r); g.fill();
      g.fillStyle = '#2c1e16'; circ(g, 0, 0, r * 0.42); g.fill();
      g.fillStyle = color; circ(g, 0, 0, 6); g.fill();
      g.restore();
    };
    gear(g, 262, 96, 34, 9, '#c9a24b', 0.3);
    gear(g, 330, 108, 26, D.has(1) ? 7 : 8, '#9a9aa8', 0.9);
    gear(g, 386, 82, 20, 8, '#b0763f', 0.1);
    clockFace(g, 478, 84, 40, 11, 5, D.has(2) ? '#3f6b6b' : '#8a3b3b');
    labelCard(g, 452, 130, '#8a6a2f');
    // pendulum clock
    g.fillStyle = '#5d4630'; rr(g, 78, 196, 80, 108, 8); g.fill();
    clockFace(g, 118, 228, 30, 6, 0);
    g.strokeStyle = '#c9a24b'; g.lineWidth = 4; line(g, 118, 252, 104, 292);
    g.fillStyle = D.has(3) ? '#7d5ba6' : '#c9a24b'; circ(g, 102, 296, 11); g.fill();
    bookRow(g, 196, 308, 8, 77, D.has(4) ? 4 : -1);
    // hourglass
    g.strokeStyle = '#8a6a3b'; g.lineWidth = 5;
    g.fillStyle = '#6e5233'; rr(g, 438, 196, 64, 10, 3); g.fill(); rr(g, 438, 288, 64, 10, 3); g.fill();
    g.fillStyle = 'rgba(210,235,240,.3)';
    poly(g, [[446, 206], [494, 206], [474, 246], [494, 288], [446, 288], [466, 246]]); g.fill();
    g.fillStyle = '#e8c987';
    const sand = D.has(5) ? 30 : 16;
    poly(g, [[452, 212], [488, 212], [472, 240], [468, 240]]); g.fill();
    poly(g, [[470 - sand / 2, 288], [470 + sand / 2, 288], [470, 288 - sand * 0.62]]); g.fill();
    // cuckoo house
    g.fillStyle = '#6e4a2f'; rr(g, 238, 352, 124, 92, 6); g.fill();
    g.fillStyle = '#4a2f1e'; poly(g, [[228, 356], [300, 306], [372, 356]]); g.fill();
    clockFace(g, 300, 408, 26, 12, 0);
    g.fillStyle = '#2c1e16'; rr(g, 282, 330, 36, 34, 14); g.fill();
    if (!D.has(6)) {
      g.fillStyle = '#e8b13f'; ell(g, 300, 350, 11, 13); g.fill();
      circ(g, 300, 336, 8); g.fill();
      g.fillStyle = '#b03a3a'; poly(g, [[306, 336], [318, 339], [306, 342]]); g.fill();
      g.fillStyle = '#222'; circ(g, 302, 334, 2); g.fill();
    }
    plant(g, 104, 402, 0.9, '#7d3b3b', '#4e7d4a', 3, '#e8b13f');
    jar(g, 452, 362, 48, 78, 'rgba(201,162,75,.8)');
    gear(g, 520, 392, 24, 8, '#9a9aa8', 0.5);
  },
};

const greenhouse = {
  name: 'Cabinet III · The Greenhouse', sub: 'Watered every Sunday',
  diffs: [
    { x: 120, y: 96, r: 38, label: 'the tall plant gained a bloom' },
    { x: 310, y: 112, r: 34, label: 'the watering can changed colour' },
    { x: 476, y: 100, r: 36, label: 'a butterfly appeared' },
    { x: 140, y: 256, r: 36, label: 'the cactus lost an arm' },
    { x: 330, y: 252, r: 38, label: 'the pot pattern changed' },
    { x: 492, y: 262, r: 32, label: 'the snail moved' },
    { x: 290, y: 396, r: 44, label: 'the sunflower lost petals' },
  ],
  draw(g, D) {
    cabinet(g, '#2e5240', '#1a3328', '#4a3a26');
    lampGlow(g, 470, 60, 200, 'rgba(255,230,160,.18)');
    plant(g, 120, 112, 1.05, '#a85f3d', '#5da05a', D.has(0) ? 5 : 4);
    plant(g, 208, 122, 0.8, '#33526e', '#4e8d5a', 2, '#f2d5e0');
    // watering can
    g.fillStyle = D.has(1) ? '#b03a3a' : '#3f7d8c';
    rr(g, 282, 96, 58, 46, 8); g.fill();
    poly(g, [[282, 128], [248, 104], [240, 114], [282, 142]]); g.fill();
    g.strokeStyle = D.has(1) ? '#b03a3a' : '#3f7d8c'; g.lineWidth = 7;
    g.beginPath(); g.arc(340, 112, 20, -1.2, 1.2); g.stroke();
    g.fillStyle = '#c9d4d8'; ell(g, 240, 108, 9, 13, 0.7); g.fill();
    plant(g, 420, 118, 0.85, '#8a6a2f', '#6db06a', 3, '#c9a2e8');
    if (D.has(2)) {
      g.fillStyle = '#e58bb1';
      ell(g, 464, 92, 15, 9, -0.6); g.fill(); ell(g, 488, 92, 15, 9, 0.6); g.fill();
      ell(g, 466, 108, 11, 7, 0.5); g.fill(); ell(g, 486, 108, 11, 7, -0.5); g.fill();
      g.fillStyle = '#4a3428'; ell(g, 476, 100, 4, 13); g.fill();
    }
    // cactus
    g.fillStyle = '#4e8d5a';
    rr(g, 126, 206, 28, 96, 14); g.fill();
    if (!D.has(3)) { rr(g, 96, 232, 16, 40, 8); g.fill(); rr(g, 96, 258, 34, 14, 7); g.fill(); }
    rr(g, 168, 224, 16, 44, 8); g.fill(); rr(g, 150, 254, 34, 14, 7); g.fill();
    g.fillStyle = '#e58bb1'; circ(g, 140, 202, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)';
    const r = rng(9);
    for (let i = 0; i < 26; i++) { circ(g, 104 + r() * 76, 214 + r() * 82, 1.6); g.fill(); }
    g.fillStyle = '#a85f3d'; poly(g, [[112, 300], [168, 300], [158, 308], [122, 308]]); g.fill();
    // patterned pot with fern
    plant(g, 330, 266, 0.95, '#e8ddc8', '#4e7d4a', 0);
    g.fillStyle = D.has(4) ? '#33526e' : '#b03a3a';
    if (D.has(4)) { for (let i = 0; i < 4; i++) g.fillRect(312 + i * 11, 268, 5, 26); }
    else { g.fillRect(308, 274, 44, 6); g.fillRect(310, 286, 40, 6); }
    // snail on a leaf
    g.fillStyle = '#5da05a'; ell(g, 492, 282, 52, 16, -0.15); g.fill();
    const sx = D.has(5) ? 516 : 472;
    g.fillStyle = '#e8c39a'; ell(g, sx, 268, 20, 9); g.fill();
    g.fillStyle = '#c97b4a'; circ(g, sx - 8, 256, 14); g.fill();
    g.strokeStyle = '#8a4a26'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(sx - 8, 256, 8, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(sx - 8, 256, 3.5, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#e8c39a'; g.lineWidth = 3;
    line(g, sx + 14, 262, sx + 22, 248); line(g, sx + 10, 262, sx + 14, 247);
    g.fillStyle = '#4a3428'; circ(g, sx + 22, 247, 2.6); g.fill(); circ(g, sx + 14, 246, 2.6); g.fill();
    // sunflower bottom
    g.strokeStyle = '#4e7d4a'; g.lineWidth = 8; line(g, 290, 444, 290, 400);
    g.fillStyle = '#5da05a'; ell(g, 262, 424, 24, 10, -0.5); g.fill(); ell(g, 318, 416, 24, 10, 0.5); g.fill();
    const petals = D.has(6) ? 9 : 12;
    g.fillStyle = '#f2b13f';
    for (let i = 0; i < petals; i++) {
      const a = i / 12 * Math.PI * 2;
      ell(g, 290 + Math.cos(a) * 34, 372 + Math.sin(a) * 34, 17, 8, a); g.fill();
    }
    g.fillStyle = '#6e4a2f'; circ(g, 290, 372, 26); g.fill();
    g.fillStyle = '#4a2f1e';
    const r2 = rng(31);
    for (let i = 0; i < 30; i++) { const a = r2() * 6.28, d = r2() * 20; circ(g, 290 + Math.cos(a) * d, 372 + Math.sin(a) * d, 2.4); g.fill(); }
    plant(g, 96, 404, 0.9, '#5b3a6e', '#5da05a', 4, '#f2e3a0');
    plant(g, 486, 406, 0.9, '#94422e', '#4e8d5a', 3);
    labelCard(g, 180, 330, '#3f7d5c');
  },
};

const toyTheatre = {
  name: 'Cabinet IV · Toy Theatre', sub: 'Curtain up at half past six',
  diffs: [
    { x: 120, y: 100, r: 38, label: 'the moon changed phase' },
    { x: 300, y: 92, r: 34, label: 'a star is missing from the backdrop' },
    { x: 474, y: 108, r: 36, label: 'the curtain tie changed colour' },
    { x: 150, y: 262, r: 38, label: 'the dancer’s skirt changed colour' },
    { x: 330, y: 256, r: 36, label: 'the drum lost a stripe' },
    { x: 486, y: 268, r: 34, label: 'the toy horse gained a saddle' },
    { x: 290, y: 396, r: 42, label: 'the ticket price changed' },
  ],
  draw(g, D) {
    cabinet(g, '#3a2a52', '#211736', '#4a2f3d');
    // stage backdrop stars
    const r = rng(123);
    g.fillStyle = '#f6e3a0';
    for (let i = 0; i < 46; i++) {
      const x = 40 + r() * 500, y = 30 + r() * 250, s = 1.5 + r() * 2.5;
      if (D.has(1) && Math.abs(x - 300) < 26 && Math.abs(y - 92) < 26) continue;
      circ(g, x, y, s); g.fill();
    }
    // moon
    g.fillStyle = '#f6e8b8'; circ(g, 120, 100, 34); g.fill();
    if (!D.has(0)) { g.fillStyle = '#33254a'; circ(g, 138, 90, 30); g.fill(); }
    g.fillStyle = 'rgba(190,160,90,.5)';
    circ(g, 108, 112, 6); g.fill(); circ(g, 126, 86, 4); g.fill();
    // curtains
    for (const side of [0, 1]) {
      const x0 = side ? PANEL_W - 86 : 16;
      g.fillStyle = '#8e2f45';
      g.beginPath(); g.moveTo(x0, 16);
      g.lineTo(x0 + 70, 16);
      g.bezierCurveTo(x0 + (side ? 6 : 64), 150, x0 + (side ? 26 : 44), 300, x0 + (side ? 4 : 66), 444);
      g.lineTo(x0, 444); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 5;
      for (let i = 1; i < 4; i++) {
        g.beginPath(); g.moveTo(x0 + i * 17, 20);
        g.bezierCurveTo(x0 + i * 15, 180, x0 + i * 16, 320, x0 + i * 16, 440); g.stroke();
      }
    }
    g.fillStyle = '#8e2f45'; g.fillRect(16, 16, PANEL_W - 32, 34);
    g.fillStyle = '#c9a24b';
    for (let x = 34; x < PANEL_W - 30; x += 34) { circ(g, x, 54, 5); g.fill(); }
    // curtain tie (right)
    g.strokeStyle = D.has(2) ? '#3f7d8c' : '#c9a24b'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(508, 92); g.quadraticCurveTo(474, 118, 442, 100); g.stroke();
    g.fillStyle = D.has(2) ? '#3f7d8c' : '#c9a24b'; circ(g, 474, 112, 8); g.fill();
    // dancer
    g.fillStyle = '#f2c9a0'; circ(g, 150, 216, 14); g.fill();
    g.fillStyle = '#4a2f1e'; g.beginPath(); g.arc(150, 210, 14, Math.PI, 0); g.fill();
    circ(g, 150, 196, 7); g.fill();
    g.fillStyle = D.has(3) ? '#3f7d8c' : '#e58bb1';
    poly(g, [[150, 232], [112, 292], [188, 292]]); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 7; i++) { circ(g, 126 + i * 8, 280 - Math.abs(i - 3) * 3, 2.6); g.fill(); }
    g.strokeStyle = '#f2c9a0'; g.lineWidth = 7; g.lineCap = 'round';
    line(g, 146, 240, 116, 218); line(g, 154, 240, 186, 224);
    line(g, 144, 292, 138, 306); line(g, 158, 292, 168, 304);
    // drum
    g.fillStyle = '#b03a3a'; rr(g, 292, 232, 76, 58, 8); g.fill();
    g.fillStyle = '#f3ead2'; ell(g, 330, 234, 38, 10); g.fill();
    g.strokeStyle = '#f3ead2'; g.lineWidth = 4;
    const stripes = D.has(4) ? 3 : 4;
    for (let i = 0; i < stripes; i++) {
      const x = 304 + i * (52 / Math.max(1, stripes - 1));
      line(g, x, 242, x + 12, 282);
    }
    g.strokeStyle = '#c9a24b'; g.lineWidth = 5;
    line(g, 312, 196, 330, 228); line(g, 352, 196, 336, 228);
    g.fillStyle = '#f3ead2'; circ(g, 310, 194, 6); g.fill(); circ(g, 354, 194, 6); g.fill();
    // toy horse on wheels
    g.fillStyle = '#e8ddc8'; ell(g, 486, 262, 40, 22); g.fill();
    poly(g, [[516, 250], [540, 216], [524, 208], [500, 240]]); g.fill();
    g.fillStyle = '#8a6a3b'; poly(g, [[524, 208], [506, 238], [496, 232], [514, 204]]); g.fill();
    g.fillStyle = '#222'; circ(g, 528, 222, 3); g.fill();
    if (D.has(5)) { g.fillStyle = '#b03a3a'; rr(g, 464, 238, 44, 18, 6); g.fill(); }
    g.strokeStyle = '#e8ddc8'; g.lineWidth = 9; g.lineCap = 'round';
    line(g, 462, 278, 456, 298); line(g, 510, 278, 516, 298);
    g.fillStyle = '#4a3428'; circ(g, 456, 302, 8); g.fill(); circ(g, 516, 302, 8); g.fill();
    // ticket booth sign
    g.fillStyle = '#f3ead2'; rr(g, 216, 356, 148, 80, 8); g.fill();
    g.strokeStyle = '#8e2f45'; g.lineWidth = 4; rr(g, 216, 356, 148, 80, 8); g.stroke();
    g.fillStyle = '#8e2f45'; g.font = 'bold 21px Georgia, serif'; g.textAlign = 'center';
    g.fillText('ADMIT ONE', 290, 388);
    g.font = 'bold 26px Georgia, serif'; g.fillStyle = '#4a3428';
    g.fillText(D.has(6) ? '5¢' : '10¢', 290, 420);
    bookRow(g, 96, 444, 3, 55);
    jar(g, 446, 368, 44, 72, 'rgba(229,139,177,.8)');
  },
};

const mapRoom = {
  name: 'Cabinet V · The Map Room', sub: 'Here be small dragons',
  diffs: [
    { x: 140, y: 104, r: 44, label: 'an island appeared on the map' },
    { x: 330, y: 96, r: 34, label: 'the compass rose turned' },
    { x: 478, y: 110, r: 34, label: 'the globe tilted the other way' },
    { x: 130, y: 256, r: 36, label: 'the ship lost a sail' },
    { x: 320, y: 262, r: 38, label: 'the route gained a stop' },
    { x: 484, y: 254, r: 34, label: 'the telescope changed colour' },
    { x: 296, y: 392, r: 42, label: 'the dragon changed colour' },
  ],
  draw(g, D) {
    cabinet(g, '#5c4a30', '#3d2f1e', '#3d2a1c');
    // big parchment map
    g.fillStyle = '#e8d9b0'; rr(g, 52, 36, 300, 116, 6); g.fill();
    g.strokeStyle = '#a88a55'; g.lineWidth = 3; rr(g, 52, 36, 300, 116, 6); g.stroke();
    g.strokeStyle = 'rgba(140,110,60,.4)'; g.lineWidth = 1;
    for (let x = 82; x < 352; x += 30) line(g, x, 38, x, 150);
    for (let y = 56; y < 152; y += 24) line(g, 54, y, 350, y);
    g.fillStyle = '#b8c49a';
    ell(g, 118, 84, 46, 28, 0.3); g.fill(); ell(g, 170, 118, 34, 20, -0.2); g.fill();
    ell(g, 268, 66, 40, 22, 0.15); g.fill(); ell(g, 300, 122, 30, 17, 0.4); g.fill();
    if (D.has(0)) { g.fillStyle = '#b8c49a'; ell(g, 140, 104, 17, 11, 0.5); g.fill(); }
    g.strokeStyle = '#b03a3a'; g.lineWidth = 2.5; g.setLineDash([6, 5]);
    g.beginPath(); g.moveTo(84, 132); g.quadraticCurveTo(180, 60, 322, 118); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#b03a3a';
    g.font = 'bold 20px Georgia, serif'; g.textAlign = 'center'; g.fillText('×', 322, 126);
    // compass rose
    g.save(); g.translate(330, 96); g.rotate(D.has(1) ? 0.6 : 0);
    for (let i = 0; i < 8; i++) {
      g.save(); g.rotate(i / 8 * Math.PI * 2);
      g.fillStyle = i % 2 ? '#a88a55' : '#7d3b3b';
      poly(g, [[0, -30], [6, 0], [-6, 0]]); g.fill(); g.restore();
    }
    g.fillStyle = '#f3ead2'; circ(g, 0, 0, 7); g.fill();
    g.restore();
    // globe
    g.save(); g.translate(478, 104); g.rotate(D.has(2) ? 0.42 : -0.42);
    g.fillStyle = '#7db3c8'; circ(g, 0, 0, 42); g.fill();
    g.fillStyle = '#8fbf7d';
    ell(g, -14, -12, 20, 13, 0.4); g.fill(); ell(g, 16, 14, 17, 11, -0.3); g.fill(); ell(g, 20, -20, 11, 8, 0.2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5;
    ell(g, 0, 0, 42, 14); g.stroke(); ell(g, 0, 0, 15, 42); g.stroke();
    g.restore();
    g.strokeStyle = '#8a6a3b'; g.lineWidth = 5;
    g.beginPath(); g.arc(478, 104, 50, 0.4, 2.2); g.stroke();
    line(g, 478, 154, 478, 168); g.fillStyle = '#8a6a3b'; rr(g, 448, 166, 60, 8, 3); g.fill();
    // ship in a bottle
    jar(g, 66, 216, 128, 84, 'rgba(125,179,200,.55)');
    g.fillStyle = '#6e4a2f'; poly(g, [[92, 282], [168, 282], [154, 296], [104, 296]]); g.fill();
    g.strokeStyle = '#4a3428'; g.lineWidth = 4; line(g, 130, 282, 130, 228);
    g.fillStyle = '#f3ead2';
    poly(g, [[134, 232], [134, 258], [160, 258]]); g.fill();
    if (!D.has(3)) poly(g, [[126, 238], [126, 262], [104, 262]]); g.fill();
    poly(g, [[134, 262], [134, 280], [154, 280]]); g.fill();
    g.fillStyle = '#b03a3a'; poly(g, [[130, 228], [148, 233], [130, 238]]); g.fill();
    // route chart
    g.fillStyle = '#e8d9b0'; rr(g, 238, 214, 164, 88, 6); g.fill();
    g.strokeStyle = '#a88a55'; g.lineWidth = 3; rr(g, 238, 214, 164, 88, 6); g.stroke();
    const stops = D.has(4) ? 5 : 4;
    g.strokeStyle = '#33526e'; g.lineWidth = 3; g.setLineDash([7, 5]);
    g.beginPath(); g.moveTo(262, 282);
    g.quadraticCurveTo(320, 226, 378, 276); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < stops; i++) {
      const t = i / (stops - 1);
      const x = (1 - t) * (1 - t) * 262 + 2 * (1 - t) * t * 320 + t * t * 378;
      const y = (1 - t) * (1 - t) * 282 + 2 * (1 - t) * t * 226 + t * t * 276;
      g.fillStyle = '#b03a3a'; circ(g, x, y, 6); g.fill();
      g.fillStyle = '#fff'; circ(g, x, y, 2.4); g.fill();
    }
    // telescope
    g.save(); g.translate(484, 254); g.rotate(-0.5);
    g.fillStyle = D.has(5) ? '#3f6b6b' : '#c9a24b';
    rr(g, -52, -11, 104, 22, 9); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; rr(g, 30, -11, 12, 22, 4); g.fill(); rr(g, -52, -11, 10, 22, 4); g.fill();
    g.restore();
    g.strokeStyle = '#6e5233'; g.lineWidth = 6; g.lineCap = 'round';
    line(g, 484, 262, 458, 304); line(g, 484, 262, 512, 304); line(g, 484, 262, 484, 306);
    // dragon
    const dc = D.has(6) ? '#7d5ba6' : '#3f8d5a';
    g.fillStyle = dc;
    ell(g, 296, 404, 62, 30); g.fill();
    g.beginPath(); g.moveTo(240, 404); g.quadraticCurveTo(196, 396, 188, 362);
    g.quadraticCurveTo(222, 372, 248, 388); g.closePath(); g.fill();
    poly(g, [[272, 382], [316, 330], [330, 384]]); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; poly(g, [[284, 378], [314, 342], [322, 378]]); g.fill();
    g.fillStyle = dc; circ(g, 362, 388, 22); g.fill();
    poly(g, [[376, 396], [402, 402], [374, 408]]); g.fill();
    g.fillStyle = '#f2d5a0';
    poly(g, [[350, 370], [342, 348], [360, 364]]); g.fill();
    poly(g, [[368, 368], [366, 346], [380, 362]]); g.fill();
    g.fillStyle = '#fff'; circ(g, 368, 384, 6); g.fill();
    g.fillStyle = '#222'; circ(g, 370, 384, 3); g.fill();
    g.fillStyle = 'rgba(246,227,160,.9)'; ell(g, 296, 418, 44, 15); g.fill();
    g.strokeStyle = 'rgba(120,90,40,.5)'; g.lineWidth = 2;
    for (const dx of [-28, -10, 8, 26]) { g.beginPath(); g.arc(296 + dx, 418, 10, 0.2, 2.9); g.stroke(); }
    bookRow(g, 64, 444, 4, 99);
    labelCard(g, 452, 356, '#7d3b3b');
    jar(g, 470, 392, 42, 50, 'rgba(232,217,176,.85)');
  },
};

const aquarium = {
  name: 'Cabinet VI · Night Aquarium', sub: 'The fish are dreaming',
  diffs: [
    { x: 140, y: 100, r: 40, label: 'the big fish lost its stripes' },
    { x: 330, y: 84, r: 32, label: 'a bubble is missing' },
    { x: 472, y: 112, r: 36, label: 'the seahorse changed colour' },
    { x: 126, y: 256, r: 36, label: 'the castle lost a flag' },
    { x: 316, y: 262, r: 38, label: 'the treasure chest opened' },
    { x: 486, y: 252, r: 34, label: 'an extra starfish appeared' },
    { x: 290, y: 396, r: 44, label: 'the turtle lost a spot' },
  ],
  draw(g, D) {
    cabinet(g, '#1d3a5c', '#10233c', '#2c3a4a');
    lampGlow(g, 290, 40, 260, 'rgba(140,200,255,.16)');
    // god rays
    g.save(); g.globalAlpha = 0.06; g.fillStyle = '#bfe4ff';
    for (const x of [90, 210, 340, 460]) poly(g, [[x, 16], [x + 44, 16], [x + 96, 444], [x + 8, 444]]), g.fill();
    g.restore();
    fish(g, 140, 100, 1.25, '#e8873f', 1, !D.has(0));
    fish(g, 248, 140, 0.7, '#e58bb1', -1);
    // bubbles
    g.strokeStyle = 'rgba(200,235,255,.8)'; g.lineWidth = 2;
    const bubbles = [[306, 128, 7], [322, 104, 10], [330, 84, 13], [348, 58, 8], [314, 150, 5]];
    bubbles.forEach(([x, y, r], i) => {
      if (D.has(1) && i === 2) return;
      circ(g, x, y, r); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; circ(g, x - r * 0.35, y - r * 0.35, r * 0.22); g.fill();
    });
    // seahorse
    const sc = D.has(2) ? '#7d5ba6' : '#f2c14e';
    g.strokeStyle = sc; g.lineCap = 'round'; g.lineWidth = 17;
    g.beginPath(); g.moveTo(472, 78);
    g.bezierCurveTo(448, 104, 492, 122, 474, 148);
    g.bezierCurveTo(462, 166, 486, 172, 488, 158); g.stroke();
    g.fillStyle = sc; circ(g, 472, 74, 15); g.fill();
    rr(g, 482, 70, 24, 9, 4); g.fill();
    poly(g, [[462, 62], [454, 44], [470, 54]]); g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)';
    ell(g, 452, 112, 7, 16, 0.5); g.fill();
    g.fillStyle = '#222'; circ(g, 476, 72, 3); g.fill();
    // seaweed
    g.strokeStyle = '#3f8d5a'; g.lineCap = 'round';
    for (const [x, h, ph] of [[60, 130, 0], [84, 96, 2], [520, 120, 1], [544, 88, 3], [206, 74, 4]]) {
      g.lineWidth = 9; g.beginPath(); g.moveTo(x, 444);
      g.bezierCurveTo(x + Math.sin(ph) * 18, 444 - h * 0.4, x - Math.sin(ph) * 18, 444 - h * 0.7, x + Math.sin(ph + 1) * 12, 444 - h);
      g.stroke();
    }
    // castle
    g.fillStyle = '#8a93a8';
    rr(g, 84, 248, 84, 60, 4); g.fill();
    rr(g, 76, 216, 30, 92, 4); g.fill(); rr(g, 146, 216, 30, 92, 4); g.fill();
    g.fillStyle = '#6e7690';
    for (const x of [76, 146]) for (let i = 0; i < 3; i++) g.fillRect(x + i * 11, 206, 8, 12);
    g.fillStyle = '#2c3448'; rr(g, 114, 272, 24, 36, 11); g.fill();
    circ(g, 91, 240, 6); g.fill(); circ(g, 161, 240, 6); g.fill();
    g.strokeStyle = '#4a3428'; g.lineWidth = 3; line(g, 91, 206, 91, 186); line(g, 161, 206, 161, 186);
    g.fillStyle = '#b03a3a'; poly(g, [[91, 186], [113, 192], [91, 198]]); g.fill();
    if (!D.has(3)) { g.fillStyle = '#33526e'; poly(g, [[161, 186], [183, 192], [161, 198]]); g.fill(); }
    // treasure chest
    g.fillStyle = '#6e4a2f'; rr(g, 262, 268, 108, 42, 6); g.fill();
    if (D.has(4)) {
      g.save(); g.translate(262, 268); g.rotate(-0.62);
      g.fillStyle = '#7d5636'; rr(g, 0, -26, 108, 28, 12); g.fill();
      g.fillStyle = '#c9a24b'; g.fillRect(46, -26, 14, 28); g.restore();
      g.fillStyle = '#f6d365';
      ell(g, 316, 266, 46, 13); g.fill();
      const r = rng(7);
      for (let i = 0; i < 16; i++) { circ(g, 282 + r() * 68, 258 + r() * 10, 5); g.fill(); }
    } else {
      g.fillStyle = '#7d5636'; g.beginPath(); g.arc(316, 270, 54, Math.PI, 0); g.fill();
      g.fillStyle = '#c9a24b'; g.fillRect(309, 222, 14, 88);
    }
    g.fillStyle = '#c9a24b'; rr(g, 304, 282, 24, 20, 4); g.fill();
    g.fillStyle = '#4a3428'; circ(g, 316, 290, 4); g.fill(); g.fillRect(314, 290, 4, 8);
    fish(g, 452, 196, 0.62, '#5db8c8', -1);
    starfish(g, 486, 282, 0.75, '#e07a3f', 0.5);
    if (D.has(5)) starfish(g, 486, 226, 0.6, '#e58bb1', -0.4);
    // turtle
    g.fillStyle = '#5da05a'; ell(g, 356, 396, 24, 15, 0.4); g.fill();
    circ(g, 368, 384, 13); g.fill();
    g.fillStyle = '#222'; circ(g, 374, 382, 2.6); g.fill();
    ell(g, 238, 428, 22, 11, 0.5); g.fill(); ell(g, 330, 430, 22, 11, -0.4); g.fill();
    g.fillStyle = '#3f7d4a'; ell(g, 290, 396, 68, 42); g.fill();
    g.fillStyle = '#5da05a'; ell(g, 290, 390, 58, 34); g.fill();
    g.strokeStyle = 'rgba(30,70,40,.55)'; g.lineWidth = 3;
    ell(g, 290, 390, 30, 20); g.stroke();
    for (const [x, y] of [[252, 376], [328, 376], [252, 406], [328, 406]]) { ell(g, x, y, 15, 11); g.stroke(); }
    if (!D.has(6)) { g.fillStyle = '#f6e3a0'; circ(g, 290, 390, 9); g.fill(); }
    // sand + shells
    g.fillStyle = 'rgba(232,217,176,.85)';
    g.beginPath(); g.moveTo(16, 444);
    g.quadraticCurveTo(160, 424, 300, 440); g.quadraticCurveTo(440, 454, 564, 438);
    g.lineTo(564, 444); g.closePath(); g.fill();
    shell(g, 110, 428, 0.55, '#e8b4a0');
    shell(g, 470, 432, 0.5, '#cfe0e8', -1);
  },
};

export const SCENES = [seashell, clockmaker, greenhouse, toyTheatre, mapRoom, aquarium];
