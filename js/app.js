/*
  Ruleta de regals
  Copyright (C) 2026 Cartocat

  Aquest programa és programari lliure: el podeu redistribuir i/o modificar
  sota els termes de la GNU Affero General Public License publicada per la
  Free Software Foundation, versió 3 o (a la vostra elecció) qualsevol
  versió posterior. Vegeu el fitxer LICENSE.
*/

'use strict';
// Lògica de la pàgina: crear la ruleta i girar-la.
// Depèn de js/ruleta.js (drawWheel) i js/decoracio.js.
(() => {
  const MIN = 2, MAX = 6;
  const $ = (id) => document.getElementById(id);

  // ---------- Codificació a l'URL (JSON -> UTF-8 -> base64url) ----------
  function encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(str) {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function validData(d) {
    return d && d.v === 1 && Array.isArray(d.g) && d.g.length >= MIN && d.g.length <= MAX &&
      d.g.every((g) => g && typeof g.n === 'string' && g.n.trim()) &&
      (d.s === undefined || (Number.isInteger(d.s) && d.s >= 1 && d.s < d.g.length));
  }
  // Nombre de tirades (els enllaços antics no en porten: 1)
  const spinsOf = (d) => d.s || 1;
  function safeUrl(u) {
    if (!u) return null;
    try {
      const url = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u);
      return (url.protocol === 'http:' || url.protocol === 'https:') ? url.href : null;
    } catch { return null; }
  }

  // ---------- Mode crear ----------
  function giftRow() {
    const el = document.createElement('div');
    el.className = 'gift';
    el.innerHTML = `
      <div class="gift-head"><strong></strong><button type="button" class="link rm">Treu</button></div>
      <div class="field"><input class="g-name" maxlength="40" placeholder="Què t'agradaria? (obligatori)"></div>
      <div class="row field">
        <input class="g-url" type="url" placeholder="Enllaç a la botiga (opcional)">
        <input class="g-price" maxlength="20" placeholder="Preu aprox.">
      </div>
      <textarea class="g-notes" maxlength="140" rows="1" placeholder="Notes: talla, color, model… (opcional)"></textarea>`;
    el.querySelector('.rm').addEventListener('click', () => { el.remove(); refreshRows(); });
    return el;
  }
  function refreshRows() {
    const rows = [...$('gifts').children];
    rows.forEach((r, i) => {
      r.querySelector('strong').textContent = 'Regal ' + (i + 1);
      r.querySelector('.rm').classList.toggle('hidden', rows.length <= MIN);
    });
    $('add-gift').disabled = rows.length >= MAX;
    // Tirades possibles: d'1 fins a una menys que regals (l'última sempre té almenys 2 opcions)
    const sel = $('spins'), prev = +sel.value || 1;
    sel.innerHTML = '';
    for (let s = 1; s < rows.length; s++) {
      const o = document.createElement('option');
      o.value = s;
      o.textContent = s === 1 ? '1 vegada (no pot tornar a girar)'
        : `${s} vegades (pot tornar a girar ${s - 1} ${s === 2 ? 'cop' : 'cops'} si el regal no li va bé)`;
      sel.appendChild(o);
    }
    sel.value = Math.min(prev, rows.length - 1);
    drawPreview();
  }
  // Ruleta de fons: mostra els regals que s'escriuen (o exemples als camps buits)
  const EXAMPLES = ['Llibre', 'Bufanda', 'Auriculars', 'Joc de taula', 'Perfum', 'Samarreta'];
  function drawPreview() {
    const gifts = [...$('gifts').children].map((r, i) => ({ n: r.querySelector('.g-name').value.trim() || EXAMPLES[i] }));
    drawWheel(document.querySelector('#bg-wheel canvas'), gifts, gifts.map((_, i) => i));
  }
  function initCreate() {
    $('create').classList.remove('hidden');
    $('bg-wheel').classList.remove('hidden');
    $('gifts').addEventListener('input', (e) => { if (e.target.classList.contains('g-name')) drawPreview(); });
    for (let i = 0; i < 3; i++) $('gifts').appendChild(giftRow());
    refreshRows();
    $('add-gift').addEventListener('click', () => {
      if ($('gifts').children.length < MAX) { $('gifts').appendChild(giftRow()); refreshRows(); }
    });
    $('make-link').addEventListener('click', makeLink);
    $('copy-btn').addEventListener('click', async () => {
      const url = $('share-url').value;
      try { await navigator.clipboard.writeText(url); }
      catch { $('share-url').select(); document.execCommand('copy'); }
      $('copy-btn').textContent = 'Copiat ✓';
      setTimeout(() => { $('copy-btn').textContent = 'Copia'; }, 1800);
    });
    if (navigator.share) {
      $('share-btn').classList.remove('hidden');
      $('share-btn').addEventListener('click', () => {
        navigator.share({ title: 'Ruleta de regals', text: 'Gira la ruleta per saber quin regal em faràs 🎁', url: $('share-url').value }).catch(() => {});
      });
    }
  }
  function makeLink() {
    const err = $('create-error');
    err.classList.add('hidden');
    const gifts = [];
    let badUrl = false;
    for (const r of $('gifts').children) {
      const n = r.querySelector('.g-name').value.trim();
      const uRaw = r.querySelector('.g-url').value.trim();
      const p = r.querySelector('.g-price').value.trim();
      const d = r.querySelector('.g-notes').value.trim();
      if (!n) continue;
      const g = { n };
      if (uRaw) { const u = safeUrl(uRaw); if (!u) badUrl = true; else g.u = u; }
      if (p) g.p = p;
      if (d) g.d = d;
      gifts.push(g);
    }
    if (gifts.length < MIN) return showErr(`Cal posar com a mínim ${MIN} regals.`);
    if (badUrl) return showErr('Algun enllaç de botiga no és vàlid.');
    const spins = +$('spins').value || 1;
    if (spins >= gifts.length) return showErr(`Amb ${spins} tirades calen com a mínim ${spins + 1} regals omplerts.`);
    const data = { v: 1, g: gifts };
    if (spins > 1) data.s = spins;
    const to = $('to-name').value.trim();
    if (!to) { $('to-name').focus(); return showErr('Escriu el teu nom, perquè qui et faci el regal sàpiga de qui és la ruleta.'); }
    data.t = to;
    const url = location.href.split('#')[0] + '#' + encode(data);
    $('share-url').value = url;
    $('share-box').classList.remove('hidden');
    $('share-box').scrollIntoView({ behavior: 'smooth', block: 'center' });

    function showErr(msg) { err.textContent = msg; err.classList.remove('hidden'); }
  }

  function randomIndex(n) {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] % n;
  }
  // Angle (graus) que deixa el centre del sector k sota la fletxa (a dalt = 270°)
  function angleFor(k, n, turns, jitter) {
    const seg = 360 / n;
    const base = (270 - (k + 0.5) * seg + 360 * 10) % 360;
    return turns * 360 + base + jitter * seg;
  }
  function showResult(g, label, note) {
    const card = $('result-tpl').content.firstElementChild.cloneNode(true);
    card.querySelector('.r-label').textContent = label;
    card.querySelector('.r-name').textContent = g.n;
    card.querySelector('.r-price').textContent = g.p ? 'Preu aproximat: ' + g.p : '';
    card.querySelector('.r-notes').textContent = g.d || '';
    const u = safeUrl(g.u);
    if (u) {
      const a = document.createElement('a');
      a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = 'On el pots trobar →';
      card.querySelector('.r-link').appendChild(a);
    }
    if (note) {
      const p = document.createElement('p');
      p.className = 'sub'; p.textContent = note;
      card.appendChild(p);
    }
    $('results').replaceChildren(card); // només es mostra el regal actual
    return card;
  }
  // Estat desat: { w: [tirades, l'última és l'actual], ok: s'ha acceptat }
  // Formats antics: un número o una llista
  function loadState(key, n) {
    let raw;
    try { raw = JSON.parse(localStorage.getItem(key)); } catch { raw = null; }
    if (raw === null || raw === undefined) return { w: [], ok: false };
    let w = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.w) ? raw.w : [raw]);
    w = w.filter((k, i) => Number.isInteger(k) && k >= 0 && k < n && w.indexOf(k) === i);
    return { w, ok: !!(raw && raw.ok) };
  }
  function initSpin(data, hash) {
    $('spin').classList.remove('hidden');
    $('own-link').href = location.href.split('#')[0];
    const gifts = data.g, n = gifts.length, total = spinsOf(data);
    const label = data.t ? `Regal per a ${data.t}` : 'Has de regalar';
    if (data.t) {
      $('spin-title').textContent = `La ruleta de regals de ${data.t}`;
      document.title = `Ruleta de regals de ${data.t}`;
      $('r-shh').textContent = `Shhh! No li diguis res a ${data.t}: ha de ser una sorpresa.`;
    }
    const canvas = $('wheel'), btn = $('spin-btn');
    const key = 'ruleta-regals:' + hash;
    const st = loadState(key, n);
    const won = st.w.slice(0, total);
    let accepted = st.ok && won.length > 0;
    const save = () => localStorage.setItem(key, JSON.stringify({ w: won, ok: accepted }));
    const remaining = () => gifts.map((_, i) => i).filter((i) => !won.includes(i));
    const left = () => total - won.length;
    const finished = () => accepted || left() === 0;
    const current = () => won[won.length - 1];
    const leftText = (l) => l === 1 ? 'Et queda 1 tirada' : `Et queden ${l} tirades`;
    let angle = 0;

    // Fletxa: la clavilla l'empeny cap a un costat i torna al seu lloc
    const pointer = $('pointer');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let kick = 0, kickRunning = false, audio = null, lastClick = 0;
    function settlePointer() {
      kick *= 0.8;
      if (Math.abs(kick) < 0.3) kick = 0;
      pointer.style.setProperty('--kick', kick.toFixed(2) + 'deg');
      if (kick) requestAnimationFrame(settlePointer); else kickRunning = false;
    }
    function hitPeg() {
      if (!reduceMotion) {
        kick = -24;
        if (!kickRunning) { kickRunning = true; requestAnimationFrame(settlePointer); }
      }
      // Clic suau; a tota velocitat se'n salten alguns perquè no sigui un brunzit
      const now = performance.now();
      if (now - lastClick < 45) return;
      lastClick = now;
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
        o.type = 'triangle'; o.frequency.value = 1600;
        g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.05);
      } catch { /* sense so */ }
    }
    function setRotation(a) { angle = a; canvas.style.transform = `rotate(${a}deg)`; }
    function render() {
      $('choice').classList.add('hidden');
      if (won.length === 0) {
        btn.classList.remove('hidden'); btn.disabled = false; btn.textContent = 'Gira!';
        $('spin-sub').textContent = 'Hi ha diversos regals amagats. Gira la ruleta per descobrir quin has de fer.' +
          (total > 1 ? ` Si no et va bé, la pots tornar a girar fins a ${total - 1} ${total === 2 ? 'cop' : 'cops'}.` : '');
        return;
      }
      btn.classList.add('hidden');
      if (finished()) {
        $('spin-sub').textContent = 'Ja tens el teu regal!';
        showResult(gifts[current()], label);
        $('r-shh').classList.remove('hidden');
      } else {
        $('spin-sub').textContent = `Si aquest regal no et va bé, pots tornar a girar. ${leftText(left())}.`;
        showResult(gifts[current()], label, `${leftText(left())}. Si tornes a girar, aquest regal ja no podrà sortir.`);
        $('again-btn').textContent = `Torna a girar (${left()})`;
        $('choice').classList.remove('hidden');
      }
    }

    // Llum sobre el sector guanyador (capa fixa; la ruleta ja està aturada)
    const glow = $('win-glow');
    function showGlow(k, animate) {
      const from = ((k * 360 / n + angle + 90) % 360 + 360) % 360; // canvas 0° = dreta; conic 0° = dalt
      glow.style.background = `conic-gradient(from ${from}deg, rgba(255,236,170,.75) 0deg ${360 / n}deg, transparent 0deg)`;
      glow.classList.remove('pulse', 'on');
      void glow.offsetWidth; // reinicia l'animació
      glow.classList.add(animate ? 'pulse' : 'on');
    }
    const hideGlow = () => glow.classList.remove('pulse', 'on');

    // Estat inicial (pot ser que ja s'hagi girat abans en aquest navegador)
    if (won.length) {
      setRotation(angleFor(current(), n, 0, 0));
      drawWheel(canvas, gifts, won, [current()]);
      showGlow(current(), false);
    } else drawWheel(canvas, gifts);
    render();

    function spin() {
      if (finished() && won.length) return;
      btn.disabled = true;
      $('choice').classList.add('hidden');
      hideGlow();
      const pool = remaining();
      const k = pool[randomIndex(pool.length)];
      if (won.length) drawWheel(canvas, gifts, won, pool); // els rebutjats, enfosquits
      won.push(k);
      if (left() === 0) accepted = true; // última tirada: aquest és el regal
      save();
      const jitter = (Math.random() - 0.5) * 0.7; // queda dins del sector
      const turns = 5 + randomIndex(3);
      const start = angle;
      const target = (Math.floor(start / 360) + 1) * 360 + angleFor(k, n, turns, jitter);
      const DURATION = 5500, t0 = performance.now();
      // Animació amb JS: el final (i el resultat) no depèn de cap esdeveniment CSS
      const segDeg = 360 / n;
      // Índex de la darrera clavilla que ha passat per sota de la fletxa (a dalt = 270°)
      const pegAt = (a) => Math.floor((a - 270) / segDeg);
      let lastPeg = pegAt(start);
      function frame(now) {
        const p = Math.min(1, (now - t0) / DURATION);
        const eased = 1 - Math.pow(1 - p, 4); // frena progressivament
        setRotation(start + (target - start) * eased);
        const peg = pegAt(angle);
        if (peg !== lastPeg) { lastPeg = peg; hitPeg(); }
        if (p < 1) { requestAnimationFrame(frame); return; }
        drawWheel(canvas, gifts, won, [k]);
        showGlow(k, true);
        const box = canvas.parentElement.getBoundingClientRect();
        window.celebrate(box.left + box.width / 2, box.top + box.height / 2);
        render();
        $('results').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      requestAnimationFrame(frame);
    }
    btn.addEventListener('click', spin);
    $('again-btn').addEventListener('click', () => {
      $('results').replaceChildren();
      canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
      spin();
    });
    $('keep-btn').addEventListener('click', () => { accepted = true; save(); render(); });
  }

  // ---------- Inici ----------
  const hash = location.hash.slice(1);
  if (!hash) { initCreate(); return; }
  let data = null;
  try { data = decode(hash); } catch { /* enllaç malmès */ }
  if (validData(data)) initSpin(data, hash);
  else {
    $('bad').classList.remove('hidden');
    $('new-link').addEventListener('click', (e) => {
      e.preventDefault(); location.hash = ''; location.reload();
    });
  }
  window.addEventListener('hashchange', () => location.reload());
})();
