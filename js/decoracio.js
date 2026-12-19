/*
  Ruleta de regals
  Copyright (C) 2026 Cartocat

  Aquest programa és programari lliure: el podeu redistribuir i/o modificar
  sota els termes de la GNU Affero General Public License publicada per la
  Free Software Foundation, versió 3 o (a la vostra elecció) qualsevol
  versió posterior. Vegeu el fitxer LICENSE.
*/

'use strict';
// Garlanda de llums i neu. Depèn de BULBS (js/ruleta.js).
(() => {
  const $ = (id) => document.getElementById(id);
  // ---------- Decoració nadalenca ----------
  function initGarland() {
    const w = Math.max(window.innerWidth, 320), n = Math.round(w / 46);
    const sag = 14, step = w / n;
    let path = `M 0 4`;
    let bulbs = '';
    for (let i = 0; i < n; i++) {
      const x0 = i * step, x1 = x0 + step, xm = x0 + step / 2;
      path += ` Q ${xm} ${4 + sag * 2} ${x1} 4`;
      const c = BULBS[i % BULBS.length];
      const by = 4 + sag; // punt més baix de cada arc
      bulbs += `<g class="bulb" style="animation-delay:${(i % 4) * 0.4}s">
        <rect x="${xm - 3}" y="${by - 2}" width="6" height="5" rx="1" fill="#555"/>
        <ellipse cx="${xm}" cy="${by + 10}" rx="6" ry="9" fill="${c}" style="filter:drop-shadow(0 0 6px ${c})"/></g>`;
    }
    $('garland').innerHTML = `<svg viewBox="0 0 ${w} 44" preserveAspectRatio="none">
      <path d="${path}" stroke="#1f3b2a" stroke-width="2.5" fill="none"/>${bulbs}</svg>`;
  }
  function initSnow() {
    const c = $('snow'), ctx = c.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W, H, flakes;
    function resize() {
      const dpr = window.devicePixelRatio || 1;
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * dpr; c.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(120, W * H / 9000));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: 1 + Math.random() * 2.6, s: 0.3 + Math.random() * 0.9,
        d: Math.random() * Math.PI * 2, o: 0.5 + Math.random() * 0.5,
      }));
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(255,255,255,${f.o})`; ctx.fill();
      }
    }
    function tick() {
      for (const f of flakes) {
        f.d += 0.01; f.y += f.s; f.x += Math.sin(f.d) * 0.4;
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      }
      draw();
      requestAnimationFrame(tick);
    }
    resize();
    window.addEventListener('resize', () => { resize(); initGarland(); if (reduce) draw(); });
    if (reduce) draw(); else requestAnimationFrame(tick);
  }
  // Pluja de confeti i estrelles des d'un punt de la pantalla (x, y)
  const CONFETTI = ['#f6d57a', '#ffd740', '#c62828', '#ff5252', '#2e7d32', '#69f0ae', '#ffffff'];
  function celebrate(x, y) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1, W = window.innerWidth, H = window.innerHeight;
    c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
    c.width = W * dpr; c.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    document.body.appendChild(c);
    const parts = Array.from({ length: 170 }, () => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5, v = 6 + Math.random() * 11;
      return {
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.35,
        w: 6 + Math.random() * 6, h: 9 + Math.random() * 8,
        shape: Math.random() < 0.25 ? 'star' : 'rect',
        color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
        flip: Math.random() * 6.3,
      };
    });
    const t0 = performance.now();
    function star(s) {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? s * 0.45 : s;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
    }
    function frame(now) {
      const t = now - t0;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.max(0, Math.min(1, (5000 - t) / 1000)); // s'esvaeix al final
      let alive = false;
      for (const p of parts) {
        p.vy += 0.3; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.flip += 0.12;
        if (p.y > H + 30) continue;
        alive = true;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'star') star(p.w * 0.9);
        else { ctx.scale(1, Math.cos(p.flip)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); } // gira com un paperet
        ctx.restore();
      }
      if (alive && t < 5000) requestAnimationFrame(frame); else c.remove();
    }
    requestAnimationFrame(frame);
  }
  window.celebrate = celebrate;

  initGarland();
  initSnow();
})();
