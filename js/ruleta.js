/*
  Ruleta de regals
  Copyright (C) 2026 Cartocat

  Aquest programa és programari lliure: el podeu redistribuir i/o modificar
  sota els termes de la GNU Affero General Public License publicada per la
  Free Software Foundation, versió 3 o (a la vostra elecció) qualsevol
  versió posterior. Vegeu el fitxer LICENSE.
*/

'use strict';
// Dibuix de la ruleta en un <canvas>. Defineix COLORS, BULBS i drawWheel().

const COLORS = ['#c62828', '#2e7d32', '#b8860b', '#8e1b1b', '#1b5e3a', '#a06a00'];
// Color de la cinta de cada sector embolicat (vermella sobre els daurats)
const RIBBONS = ['#f6d57a', '#f6d57a', '#c62828', '#f6d57a', '#f6d57a', '#d63434'];
const BULBS = ['#fff3b0', '#ff5252', '#69f0ae', '#ffd740', '#82b1ff'];

function mixColor(hex, to, t) {
  const v = parseInt(hex.slice(1), 16), c = [v >> 16, (v >> 8) & 255, v & 255];
  return `rgb(${c.map((x, i) => Math.round(x + (to[i] - x) * t)).join(',')})`;
}
const lighten = (hex, t) => mixColor(hex, [255, 255, 255], t);
const darken = (hex, t) => mixColor(hex, [0, 0, 0], t);

// Rajoles de paper d'embolicar: ratlles, pics, estrelles i quadres
const wrapTiles = [];
function wrapTile(type) {
  if (wrapTiles[type]) return wrapTiles[type];
  const s = 56, c = document.createElement('canvas');
  c.width = c.height = s;
  const x = c.getContext('2d');
  x.fillStyle = x.strokeStyle = 'rgba(255,255,255,.26)';
  if (type === 0) { // ratlles diagonals
    x.lineWidth = 9;
    for (let k = -s; k <= s; k += s / 2) {
      x.beginPath(); x.moveTo(k, s); x.lineTo(k + s, 0); x.stroke();
    }
  } else if (type === 1) { // pics
    for (const [px, py, pr] of [[14, 14, 7], [42, 42, 7], [42, 14, 3], [14, 42, 3]]) {
      x.beginPath(); x.arc(px, py, pr, 0, 2 * Math.PI); x.fill();
    }
  } else if (type === 2) { // estrelles
    const star = (cx, cy, ro) => {
      x.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? ro * 0.45 : ro;
        x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      x.closePath(); x.fill();
    };
    star(14, 16, 10); star(42, 44, 10);
  } else { // quadres
    x.fillRect(0, 0, s / 2, s / 2); x.fillRect(s / 2, s / 2, s / 2, s / 2);
  }
  return (wrapTiles[type] = c);
}

// Cinta i llaç, dibuixats en el marc del sector (eix x = bisectriu)
function drawRibbon(ctx, R, half, color) {
  const w = R * 0.085, d = R * 0.6, edge = darken(color, 0.3);
  ctx.lineWidth = w; ctx.strokeStyle = color;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, 0); ctx.stroke();
  // Vores de la cinta
  ctx.lineWidth = 2; ctx.strokeStyle = edge;
  for (const o of [-w / 2, w / 2]) {
    ctx.beginPath(); ctx.moveTo(0, o); ctx.lineTo(R, o); ctx.stroke();
  }

  // Llaç
  const L = Math.min(w * 1.9, d * Math.sin(Math.min(half, Math.PI / 2)) * 0.8);
  ctx.save();
  ctx.translate(d, 0);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8;
  ctx.fillStyle = color; ctx.strokeStyle = edge; ctx.lineWidth = 2.5;
  // Cues
  for (const sy of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-L * 0.95, sy * L * 0.55);
    ctx.lineTo(-L * 0.75, sy * L * 0.25);
    ctx.lineTo(-L * 0.95, sy * L * 0.05);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // Baules
  for (const sy of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(L * 0.12, sy * L * 0.55, L * 0.34, L * 0.55, sy * 0.5, 0, 2 * Math.PI);
    ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.ellipse(L * 0.12, sy * L * 0.6, L * 0.13, L * 0.28, sy * 0.5, 0, 2 * Math.PI);
    ctx.fillStyle = edge; ctx.fill();
    ctx.restore();
  }
  // Nus
  ctx.beginPath(); ctx.arc(0, 0, w * 0.6, 0, 2 * Math.PI);
  ctx.fillStyle = lighten(color, 0.15); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// shown: sectors que mostren el nom (la resta, embolicats com un regal);
// lit: sectors il·luminats (la resta s'enfosqueix; null = cap)
function drawWheel(canvas, gifts, shown = [], lit = null) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width, r = size / 2, n = gifts.length, seg = 2 * Math.PI / n;
  const R = r - 38; // radi dels sectors; la resta és la vora daurada
  ctx.clearRect(0, 0, size, size);

  // Vora daurada
  const rim = ctx.createRadialGradient(r, r, R, r, r, r);
  rim.addColorStop(0, '#8a6508'); rim.addColorStop(0.45, '#f6d57a'); rim.addColorStop(1, '#a87d0c');
  ctx.beginPath(); ctx.arc(r, r, r, 0, 2 * Math.PI); ctx.fillStyle = rim; ctx.fill();

  gifts.forEach((g, i) => {
    const base = COLORS[i % COLORS.length];
    const isShown = shown.includes(i);
    ctx.save();
    ctx.translate(r, r);
    ctx.rotate((i + 0.5) * seg);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R, -seg / 2, seg / 2);
    ctx.closePath();
    ctx.clip();

    // Color amb relleu: més clar al centre, més fosc a la vora
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    grad.addColorStop(0, lighten(base, 0.28)); grad.addColorStop(0.65, base); grad.addColorStop(1, darken(base, 0.22));
    ctx.fillStyle = grad;
    ctx.fillRect(-R, -R, 2 * R, 2 * R);

    if (!isShown) { // embolicat: paper estampat, cinta i llaç
      ctx.fillStyle = ctx.createPattern(wrapTile(i % 4), 'repeat');
      ctx.fillRect(-R, -R, 2 * R, 2 * R);
      drawRibbon(ctx, R, seg / 2, RIBBONS[i % RIBBONS.length]);
    }
    if (lit && !lit.includes(i)) { ctx.fillStyle = 'rgba(40,30,25,.6)'; ctx.fillRect(-R, -R, 2 * R, 2 * R); }

    if (isShown) { // Text radial, llegible des de fora cap al centre
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      const label = g.n.length > 18 ? g.n.slice(0, 17) + '…' : g.n;
      let fs = n <= 3 ? 46 : 40;
      ctx.font = `600 ${fs}px system-ui, sans-serif`;
      const maxW = R * 0.66;
      while (ctx.measureText(label).width > maxW && fs > 22) {
        fs -= 2; ctx.font = `600 ${fs}px system-ui, sans-serif`;
      }
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 6;
      ctx.fillText(label, R - 40, 0);
    }
    ctx.restore();
  });

  // Separadors i cercle interior daurats
  ctx.save();
  ctx.translate(r, r);
  for (const [lw, col] of [[9, '#7a5a06'], [4, '#f6d57a']]) {
    ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(i * seg) * R, Math.sin(i * seg) * R); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 2 * Math.PI); ctx.stroke();
  }

  // Clavilles a cada separació (hi topa la fletxa)
  const pr = R - 16;
  for (let i = 0; i < n; i++) {
    const x = Math.cos(i * seg) * pr, y = Math.sin(i * seg) * pr;
    const pg = ctx.createRadialGradient(x - 4, y - 4, 1, x, y, 12);
    pg.addColorStop(0, '#fffbe6'); pg.addColorStop(0.5, '#e8b923'); pg.addColorStop(1, '#7a5a06');
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, 2 * Math.PI); ctx.fillStyle = pg; ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Bombetes a la vora
  const nb = 24;
  for (let b = 0; b < nb; b++) {
    const a = (b / nb) * 2 * Math.PI;
    const x = r + Math.cos(a) * (r - 19), y = r + Math.sin(a) * (r - 19);
    ctx.save();
    ctx.shadowColor = BULBS[b % BULBS.length]; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 2 * Math.PI);
    ctx.fillStyle = BULBS[b % BULBS.length]; ctx.fill();
    ctx.restore();
  }
}
