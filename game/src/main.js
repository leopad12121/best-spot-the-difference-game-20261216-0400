// The Twin Cabinets — Museum of Small Things.
// A spot-the-difference game: six illustrated cabinets, each shown twice with
// seven planted differences on the right-hand twin. Click either picture to
// mark a find. Mistakes cost 5 seconds, hints pulse and cost 10, the
// magnifier (M) zooms whichever panel you hover. Streaks multiply score.
import { SCENES, PANEL_W, PANEL_H } from './scenes.js';
import { sfx } from './audio.js';

const cv = document.getElementById('game');
const g = cv.getContext('2d');
const W = 1280, H = 720;
const PANELS = [{ x: 36, y: 118 }, { x: 664, y: 118 }]; // panel tops; 580x470 each
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title',        // title | levels | play | win
  level: 0,
  found: new Set(),
  hints: 3,
  hintPulse: null,        // {idx, t0}
  mistakes: 0,
  streak: 0,
  bestStreak: 0,
  score: 0,
  startAt: 0,
  penalty: 0,             // seconds added by mistakes and hints
  finishedAt: 0,
  lens: false,
  mouse: { x: -99, y: -99 },
  rings: [],              // expanding find rings {x,y,t0}
  shake: 0,
  flash: null,            // {x,y,t0,ok}
  message: '',
  messageUntil: 0,
  unlocked: Number(localStorage.getItem('twin-cabinets-unlocked') || 1),
  best: JSON.parse(localStorage.getItem('twin-cabinets-best') || '{}'),
};

const scene = () => SCENES[state.level];
const remaining = () => scene().diffs.length - state.found.size;
const elapsed = () => (state.finishedAt || performance.now()) - state.startAt;
const clockSeconds = () => Math.floor(elapsed() / 1000) + state.penalty;
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function startLevel(i) {
  state.level = i;
  state.screen = 'play';
  state.found = new Set();
  state.hints = 3;
  state.hintPulse = null;
  state.mistakes = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.score = 0;
  state.penalty = 0;
  state.finishedAt = 0;
  state.rings = [];
  state.flash = null;
  state.startAt = performance.now();
  say(`${scene().name} — find ${scene().diffs.length} differences`);
}

function say(text, ms = 2600) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

function finishLevel() {
  state.finishedAt = performance.now();
  state.screen = 'win';
  const secs = clockSeconds();
  const stars = secs <= 75 && state.mistakes <= 2 ? 3 : secs <= 150 ? 2 : 1;
  state.stars = stars;
  const prev = state.best[state.level];
  if (!prev || secs < prev) {
    state.best[state.level] = secs;
    localStorage.setItem('twin-cabinets-best', JSON.stringify(state.best));
  }
  state.unlocked = Math.min(SCENES.length, Math.max(state.unlocked, state.level + 2));
  localStorage.setItem('twin-cabinets-unlocked', String(state.unlocked));
  sfx.win();
}

function useHint() {
  if (state.screen !== 'play' || state.hints <= 0 || remaining() === 0) return;
  const left = scene().diffs.map((d, i) => i).filter((i) => !state.found.has(i));
  const idx = left[Math.floor(Math.random() * left.length)];
  state.hints--;
  state.penalty += 10;
  state.hintPulse = { idx, t0: performance.now() };
  say('Hint: watch the pulsing ring (+10s)');
  sfx.hint();
}

function panelAt(x, y) {
  for (let p = 0; p < 2; p++) {
    const { x: px, y: py } = PANELS[p];
    if (x >= px && x < px + PANEL_W && y >= py && y < py + PANEL_H) {
      return { panel: p, lx: x - px, ly: y - py };
    }
  }
  return null;
}

function clickPlay(x, y) {
  const hit = panelAt(x, y);
  if (!hit) return;
  const diffs = scene().diffs;
  let bestIdx = -1, bestDist = 1e9;
  diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot(d.x - hit.lx, d.y - hit.ly);
    if (dist < d.r + 14 && dist < bestDist) { bestDist = dist; bestIdx = i; }
  });
  if (bestIdx >= 0) {
    state.found.add(bestIdx);
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = 100 + (state.streak - 1) * 25;
    state.score += gained;
    for (const p of PANELS) state.rings.push({ x: p.x + diffs[bestIdx].x, y: p.y + diffs[bestIdx].y, t0: performance.now() });
    state.flash = { x, y, t0: performance.now(), ok: true };
    say(`Found: ${diffs[bestIdx].label}  +${gained}${state.streak > 1 ? `  (streak ×${state.streak})` : ''}`);
    sfx.found(state.streak);
    if (remaining() === 0) setTimeout(finishLevel, 650);
  } else {
    state.mistakes++;
    state.streak = 0;
    state.penalty += 5;
    state.shake = performance.now();
    state.flash = { x, y, t0: performance.now(), ok: false };
    say('Not a difference — 5 seconds added');
    sfx.wrong();
  }
}

// ---------------------------------------------------------------- drawing
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function text(str, x, y, size, color, align = 'center', font = 'Georgia, serif', weight = 'bold') {
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(str, x, y);
}

function drawBackdrop() {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2c2140'); grad.addColorStop(1, '#17121f');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.05; g.fillStyle = '#f6e3a0';
  for (let x = 30; x < W; x += 64) for (let y = 26; y < H; y += 64) {
    g.beginPath(); g.arc(x + ((y / 64) % 2) * 32, y, 2.2, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

function drawPanel(p, withDiffs) {
  const { x, y } = PANELS[p];
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  g.fillStyle = '#000'; rr(x - 6, y - 6, PANEL_W + 12, PANEL_H + 12, 14); g.fill();
  g.restore();
  g.save();
  rr(x, y, PANEL_W, PANEL_H, 10); g.clip();
  g.translate(x, y);
  const D = withDiffs ? new Set(scene().diffs.map((_, i) => i)) : new Set();
  scene().draw(g, D);
  g.restore();
  // found markers on both twins
  for (const i of state.found) {
    const d = scene().diffs[i];
    g.strokeStyle = '#ffd75e'; g.lineWidth = 4;
    g.beginPath(); g.arc(x + d.x, y + d.y, d.r * 0.82, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,215,94,.35)'; g.lineWidth = 9;
    g.beginPath(); g.arc(x + d.x, y + d.y, d.r * 0.82 + 5, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffd75e';
    g.beginPath(); g.arc(x + d.x + d.r * 0.58, y + d.y - d.r * 0.58, 11, 0, Math.PI * 2); g.fill();
    text('✓', x + d.x + d.r * 0.58, y + d.y - d.r * 0.58 + 5, 14, '#4a3428');
  }
}

function drawHud(now) {
  text('THE TWIN CABINETS', 36, 44, 27, '#f6e3a0', 'left');
  text(scene().name, 36, 74, 19, '#cfc4e8', 'left', 'Georgia, serif', 'normal');
  // remaining counter — the number the whole game turns on
  g.fillStyle = 'rgba(246,227,160,.12)'; rr(452, 18, 376, 76, 16); g.fill();
  g.strokeStyle = 'rgba(246,227,160,.55)'; g.lineWidth = 2; rr(452, 18, 376, 76, 16); g.stroke();
  text(`${remaining()}`, 540, 76, 52, '#ffd75e');
  text(remaining() === 1 ? 'difference\nremaining' : 'differences\nremaining', 640, 48, 19, '#f3ead2', 'left', 'Georgia, serif', 'normal');
  // progress dots
  scene().diffs.forEach((_, i) => {
    g.fillStyle = state.found.has(i) ? '#ffd75e' : 'rgba(255,255,255,.25)';
    g.beginPath(); g.arc(712 + i * 17, 78, 6, 0, Math.PI * 2); g.fill();
  });
  text(`⏱ ${fmt(clockSeconds())}`, 1244, 44, 26, '#f3ead2', 'right');
  text(`score ${state.score}   streak ×${Math.max(1, state.streak)}`, 1244, 74, 18, '#cfc4e8', 'right', 'Georgia, serif', 'normal');
  // footer controls
  const foot = [
    ['💡 Hint (H)', `×${state.hints}`],
    ['🔍 Magnifier (M)', state.lens ? 'on' : 'off'],
    ['▦ Cabinets (Esc)', ''],
    [sfx.muted ? '🔇 Sound (S)' : '🔊 Sound (S)', ''],
  ];
  foot.forEach(([label, val], i) => {
    const x = 36 + i * 300;
    g.fillStyle = 'rgba(255,255,255,.07)'; rr(x, 606, 272, 52, 12); g.fill();
    g.strokeStyle = 'rgba(246,227,160,.3)'; g.lineWidth = 1.5; rr(x, 606, 272, 52, 12); g.stroke();
    text(`${label}  ${val}`, x + 136, 640, 20, '#f3ead2');
  });
  if (now < state.messageUntil) {
    g.fillStyle = 'rgba(23,18,31,.82)'; rr(340, 664, 600, 40, 20); g.fill();
    text(state.message, 640, 691, 19, '#ffd75e', 'center', 'Georgia, serif', 'normal');
  }
}

function drawPlay(now) {
  drawBackdrop();
  const shakeAge = now - state.shake;
  g.save();
  if (shakeAge < 260) g.translate(Math.sin(shakeAge / 18) * 5 * (1 - shakeAge / 260), 0);
  drawPanel(0, false);
  drawPanel(1, true);
  g.restore();
  text('THE ORIGINAL', PANELS[0].x + PANEL_W / 2, 108, 15, '#9d8fc0');
  text('THE TWIN — seven things changed', PANELS[1].x + PANEL_W / 2, 108, 15, '#ffd75e');
  // hint pulse on both panels
  if (state.hintPulse && now - state.hintPulse.t0 < 2400) {
    const d = scene().diffs[state.hintPulse.idx];
    const t = (now - state.hintPulse.t0) / 2400;
    for (const p of PANELS) {
      g.strokeStyle = `rgba(120,220,255,${0.9 * (1 - t)})`;
      g.lineWidth = 5;
      g.beginPath(); g.arc(p.x + d.x, p.y + d.y, 18 + t * 52, 0, Math.PI * 2); g.stroke();
    }
  }
  // find rings
  state.rings = state.rings.filter((r) => now - r.t0 < 700);
  for (const r of state.rings) {
    const t = (now - r.t0) / 700;
    g.strokeStyle = `rgba(255,215,94,${1 - t})`; g.lineWidth = 6 - t * 4;
    g.beginPath(); g.arc(r.x, r.y, 16 + t * 58, 0, Math.PI * 2); g.stroke();
  }
  if (state.flash && now - state.flash.t0 < 420) {
    const f = state.flash;
    g.strokeStyle = f.ok ? '#8fe388' : '#ff7a6b'; g.lineWidth = 4;
    g.beginPath(); g.arc(f.x, f.y, 15, 0, Math.PI * 2); g.stroke();
    if (!f.ok) {
      g.beginPath();
      g.moveTo(f.x - 9, f.y - 9); g.lineTo(f.x + 9, f.y + 9);
      g.moveTo(f.x + 9, f.y - 9); g.lineTo(f.x - 9, f.y + 9); g.stroke();
    }
  }
  drawHud(now);
  if (state.lens) drawLens();
}

function drawLens() {
  const { x, y } = state.mouse;
  const hit = panelAt(x, y);
  if (!hit) return;
  const R = 96, zoom = 2.1;
  g.save();
  g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#000'; g.fillRect(x - R, y - R, R * 2, R * 2);
  g.translate(x, y); g.scale(zoom, zoom); g.translate(-hit.lx, -hit.ly);
  const D = hit.panel === 1 ? new Set(scene().diffs.map((_, i) => i)) : new Set();
  scene().draw(g, D);
  g.restore();
  g.strokeStyle = '#c9a24b'; g.lineWidth = 7;
  g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#8a6a3b'; g.lineWidth = 13; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x + R * 0.72, y + R * 0.72); g.lineTo(x + R * 1.25, y + R * 1.25); g.stroke();
}

function button(x, y, w, h, label, sub = '') {
  g.fillStyle = '#8e2f45'; rr(x, y, w, h, 16); g.fill();
  g.strokeStyle = '#ffd75e'; g.lineWidth = 2.5; rr(x, y, w, h, 16); g.stroke();
  text(label, x + w / 2, y + h / 2 + (sub ? -2 : 8), 26, '#fff7e0');
  if (sub) text(sub, x + w / 2, y + h / 2 + 26, 16, '#f0c9d4', 'center', 'Georgia, serif', 'normal');
  return { x, y, w, h };
}
const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
let clickTargets = [];

function drawTitle(now) {
  drawBackdrop();
  // hero: first cabinet, both twins, two finds already marked
  const keepLevel = state.level, keepFound = state.found;
  state.level = 0; state.found = new Set([0, 4]);
  g.save(); g.translate(168, 176); g.scale(0.72, 0.72);
  g.translate(-PANELS[0].x, -PANELS[0].y); drawPanel(0, false); g.restore();
  g.save(); g.translate(694, 176); g.scale(0.72, 0.72);
  g.translate(-PANELS[1].x, -PANELS[1].y); drawPanel(1, true); g.restore();
  // brass "not equal" medallion between the twins
  g.fillStyle = '#8e2f45'; g.beginPath(); g.arc(640, 345, 34, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ffd75e'; g.lineWidth = 3; g.beginPath(); g.arc(640, 345, 34, 0, Math.PI * 2); g.stroke();
  text('≠', 640, 360, 42, '#ffd75e');
  state.level = keepLevel; state.found = keepFound;
  text('THE TWIN CABINETS', 640, 118, 64, '#f6e3a0');
  text('— Museum of Small Things —', 640, 162, 26, '#cfc4e8', 'center', 'Georgia, serif', 'italic');
  text('Six cabinets, each kept twice. Seven small things changed in every twin.', 640, 528, 22, '#f3ead2', 'center', 'Georgia, serif', 'normal');
  text('Click either picture to mark a find · mistakes +5s · hints +10s · M for the magnifier', 640, 562, 18, '#9d8fc0', 'center', 'Georgia, serif', 'normal');
  clickTargets = [
    { ...button(440, 592, 400, 76, '▶  Open the museum'), act: () => { state.screen = 'levels'; sfx.click(); } },
  ];
}

function drawLevels() {
  drawBackdrop();
  text('CHOOSE A CABINET', 640, 84, 44, '#f6e3a0');
  text('Seven differences hide in every twin', 640, 120, 20, '#cfc4e8', 'center', 'Georgia, serif', 'italic');
  clickTargets = [];
  SCENES.forEach((s, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 56 + col * 404, y = 152 + row * 262, w = 368, h = 232;
    const locked = i >= state.unlocked;
    g.fillStyle = 'rgba(255,255,255,.06)'; rr(x, y, w, h, 16); g.fill();
    g.strokeStyle = locked ? 'rgba(255,255,255,.15)' : 'rgba(246,227,160,.55)';
    g.lineWidth = 2; rr(x, y, w, h, 16); g.stroke();
    // thumbnail of the cabinet (left/original)
    g.save(); rr(x + 16, y + 14, w - 32, 138, 10); g.clip();
    g.translate(x + 16, y + 14); g.scale((w - 32) / PANEL_W, 138 / PANEL_H);
    s.draw(g, new Set());
    g.restore();
    if (locked) {
      g.fillStyle = 'rgba(23,18,31,.62)'; rr(x + 16, y + 14, w - 32, 138, 10); g.fill();
      text('🔒', x + w / 2, y + 96, 40, '#fff');
    }
    text(s.name, x + w / 2, y + 184, 21, locked ? '#8d82a8' : '#f6e3a0');
    const best = state.best[i];
    text(locked ? 'Finish the cabinet before it' : best ? `best ${fmt(best)} · 7 differences` : s.sub,
      x + w / 2, y + 212, 16, '#cfc4e8', 'center', 'Georgia, serif', 'normal');
    if (!locked) clickTargets.push({ x, y, w, h, act: () => { startLevel(i); sfx.click(); } });
  });
}

function drawWin(now) {
  drawPlay(now);
  g.fillStyle = 'rgba(23,18,31,.72)'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2c2140'; rr(390, 128, 500, 464, 24); g.fill();
  g.strokeStyle = '#ffd75e'; g.lineWidth = 3; rr(390, 128, 500, 464, 24); g.stroke();
  text('CABINET COMPLETE', 640, 200, 38, '#f6e3a0');
  text(scene().name, 640, 236, 20, '#cfc4e8', 'center', 'Georgia, serif', 'italic');
  for (let i = 0; i < 3; i++) {
    text(i < (state.stars || 1) ? '★' : '☆', 580 + i * 60, 308, 56, i < (state.stars || 1) ? '#ffd75e' : '#6b5f8a');
  }
  text(`time ${fmt(clockSeconds())}    mistakes ${state.mistakes}    best streak ×${state.bestStreak}`, 640, 360, 21, '#f3ead2', 'center', 'Georgia, serif', 'normal');
  text(`score ${state.score}`, 640, 398, 30, '#ffd75e');
  clickTargets = [];
  if (state.level < SCENES.length - 1) {
    clickTargets.push({ ...button(470, 424, 340, 64, 'Next cabinet ▶'), act: () => startLevel(state.level + 1) });
  }
  clickTargets.push({ ...button(470, 424 + (state.level < SCENES.length - 1 ? 78 : 0), 340, 56, '▦ All cabinets'),
    act: () => { state.screen = 'levels'; } });
}

function frame(now) {
  if (state.screen === 'title') drawTitle(now);
  else if (state.screen === 'levels') drawLevels();
  else if (state.screen === 'win') drawWin(now);
  else drawPlay(now);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- input
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
cv.addEventListener('mousemove', (e) => { state.mouse = toGame(e); });
cv.addEventListener('click', (e) => {
  const { x, y } = toGame(e);
  if (state.screen === 'play') {
    // footer buttons
    if (y > 606 && y < 658) {
      const i = Math.floor((x - 36) / 300);
      if (i === 0) useHint();
      else if (i === 1) { state.lens = !state.lens; sfx.click(); }
      else if (i === 2) state.screen = 'levels';
      else if (i === 3) sfx.toggleMute();
      return;
    }
    clickPlay(x, y);
    return;
  }
  for (const t of clickTargets) if (inRect(t, x, y)) { t.act(); return; }
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'm') state.lens = !state.lens;
  else if (k === 's') sfx.toggleMute();
  else if (k === 'escape') state.screen = state.screen === 'play' || state.screen === 'win' ? 'levels' : 'title';
  else if (k >= '1' && k <= '6' && state.screen === 'levels') {
    const i = Number(k) - 1;
    if (i < state.unlocked) startLevel(i);
  } else if (k === 'enter' && state.screen === 'title') state.screen = 'levels';
});

// Screenshot staging: ?shot=title|levels|play|win poses a representative frame.
if (shot === 'levels') { state.unlocked = 6; state.screen = 'levels'; }
else if (shot === 'play' || shot === 'win') {
  state.unlocked = 6;
  startLevel(shot === 'play' ? Number(params.get('level') || 0) : 3);
  state.found = new Set([0, 2, 4]);
  state.score = 375; state.streak = 3; state.bestStreak = 3;
  state.startAt = performance.now() - 64000;
  state.penalty = 5;
  if (shot === 'win') {
    state.found = new Set(scene().diffs.map((_, i) => i));
    state.score = 925; state.mistakes = 1;
    finishLevel();
  }
}
requestAnimationFrame(frame);
