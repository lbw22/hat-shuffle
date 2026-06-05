// ===== Hat Shuffle — core engine (Phase 1) =====
(() => {
  "use strict";

  // ---------- DOM ----------
  const $ = (s) => document.querySelector(s);
  const screens = { menu: $("#menu"), game: $("#game"), gameover: $("#gameover") };
  const board = $("#board");
  const stageEl = $("#stage");
  const fxEl = $("#fx");
  const ballEl = $("#ball");
  const levelEl = $("#level");
  const bestEl = $("#best");
  const messageEl = $("#message");
  const countdownEl = $("#countdown");
  const carouselEl = $("#carousel");

  // ---------- State ----------
  let teamIndex = Number(localStorage.getItem("hatshuffle.team")) || 18; // default NYY
  let level = 1;
  let best = Number(localStorage.getItem("hatshuffle.best")) || 1; // best level reached
  let hats = [];          // [{ id, el, slot, x, y, z, ry, scale }]
  let ballHat = null;     // the hat object currently hiding the ball
  let busy = false;       // input lock during animations
  let resolveGuess = null;
  let INSTANT = false;    // test mode: skip animation timing (set via HatShuffleTest)

  // ---------- Difficulty curve ----------
  // Hat count steps up at fixed milestones; speed + swap count climb every level.
  function difficulty(lvl) {
    const hatCount = lvl < 6 ? 3 : lvl < 12 ? 4 : 5;            // 3 → 4 @L6 → 5 @L12
    const swaps = Math.min(38, 7 + Math.round(lvl * 2.3) + (hatCount - 3) * 3);
    const swapMs = Math.max(135, 540 - (lvl - 1) * 46);          // much faster, lower floor
    const peekMs = Math.max(360, 1300 - (lvl - 1) * 100);        // shorter peek
    const fakeout = lvl >= 2;                                    // fake-outs almost immediately
    return { hatCount, swaps, swapMs, peekMs, fakeout };
  }

  // ---------- Placeholder cap art (themed SVG until real PNGs exist) ----------
  function capSVG(team) {
    const { primary, secondary, id } = team;
    const initials = id.toUpperCase().slice(0, 2);
    // Crown + bill silhouette, button on top, small logo disc.
    return `data:image/svg+xml;utf8,` + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96">
        <defs><radialGradient id="g" cx="50%" cy="30%" r="75%">
          <stop offset="0%" stop-color="${primary}" stop-opacity="1"/>
          <stop offset="100%" stop-color="${shade(primary,-25)}" stop-opacity="1"/>
        </radialGradient></defs>
        <ellipse cx="60" cy="84" rx="54" ry="9" fill="rgba(0,0,0,0.28)"/>
        <path d="M60 16 C30 16 16 40 16 64 L104 64 C104 40 90 16 60 16 Z" fill="url(#g)"/>
        <path d="M14 62 C14 58 18 56 30 56 L92 56 C104 56 110 60 116 70 C110 76 96 76 60 76 C30 76 16 70 14 62 Z" fill="${secondary}"/>
        <circle cx="60" cy="14" r="5" fill="${shade(primary,-30)}"/>
        <circle cx="60" cy="42" r="16" fill="${secondary}"/>
        <text x="60" y="48" font-family="Arial,Helvetica,sans-serif" font-size="15" font-weight="900"
          text-anchor="middle" fill="${primary}">${initials}</text>
      </svg>`);
  }

  function shade(hex, pct) {
    const n = parseInt(hex.replace("#", ""), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + Math.round(2.55 * pct)));
    const g = Math.min(255, Math.max(0, ((n >> 8) & 0xff) + Math.round(2.55 * pct)));
    const b = Math.min(255, Math.max(0, (n & 0xff) + Math.round(2.55 * pct)));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
  }

  // Themed gradient "stadium" placeholder applied to the board background.
  function stadiumBackground(team) {
    const { primary, secondary } = team;
    return `radial-gradient(120% 80% at 50% 0%, ${shade(secondary,10)} 0%, ${shade(primary,-35)} 55%, #05070d 100%)`;
  }

  // ---------- Real-asset wiring ----------
  // Drop real files at these paths and they're used automatically; until then
  // each element keeps its themed placeholder (no code change needed).
  //   caps:     assets/hats/<id>.png      e.g. assets/hats/nyy.png
  //   stadiums: assets/stadiums/<id>.jpg  e.g. assets/stadiums/nyy.jpg
  const ASSET_VER = 7; // bump when art files change so browsers reload them
  const hatImagePath = (team) => `assets/hats/${team.id}.png?v=${ASSET_VER}`;
  const stadiumImagePath = (team) => `assets/stadiums/${team.id}.jpg?v=${ASSET_VER}`;

  // Show the SVG placeholder immediately; swap in the real cap PNG if it loads.
  function applyHatArt(el, team) {
    el.style.backgroundImage = `url("${capSVG(team)}")`;
    const real = hatImagePath(team);
    const img = new Image();
    img.onload = () => { el.style.backgroundImage = `url("${real}")`; };
    img.src = real; // onerror → placeholder stays
  }

  // Themed gradient immediately; swap in the real stadium photo if it loads.
  function applyStadiumArt(el, team) {
    el.style.background = stadiumBackground(team);
    const real = stadiumImagePath(team);
    const img = new Image();
    img.onload = () => {
      el.style.backgroundImage = `url("${real}")`;
      el.style.backgroundSize = "cover";
      el.style.backgroundPosition = "center";
    };
    img.src = real;
  }

  // ---------- Layout / slots ----------
  function hatWidth(n) {
    const bw = board.clientWidth;
    // Bigger caps: tighter horizontal packing + taller cap allowance.
    return Math.min(bw / (n + 0.5), board.clientHeight * 0.52);
  }
  function slotX(i, n) {
    const bw = board.clientWidth;
    const w = hatWidth(n);
    const span = bw - w;
    return n === 1 ? span / 2 : (span / (n - 1)) * i;
  }
  function baseY() { return board.clientHeight * 0.30; }

  function render(h) {
    h.el.style.transform =
      `translate3d(${h.x}px, ${h.y + h.dy}px, ${h.z}px) rotateY(${h.ry}deg) rotateX(${h.rx || 0}deg) scale(${h.scale})`;
    // Ground shadow stays on the field; shrinks & fades as the cap lifts.
    const w = h.w;
    const liftMax = board.clientHeight * 0.30;
    const lf = Math.min(1, Math.max(0, -h.dy / liftMax));
    const sw = w * 0.84, sh = w * 0.2;
    h.shadow.style.width = sw + "px";
    h.shadow.style.height = sh + "px";
    h.shadow.style.transform = `translate3d(${h.x + (w - sw) / 2}px, ${h.y + w * 0.74}px, 0) scale(${1 - 0.45 * lf})`;
    h.shadow.style.opacity = (0.85 - 0.55 * lf).toFixed(3);
  }

  // ---------- Build hats for a level ----------
  function buildHats(n) {
    stageEl.querySelectorAll(".hat, .hat-shadow, .cap-label").forEach((e) => e.remove());
    hats = [];
    const team = TEAMS[teamIndex];
    const w = hatWidth(n);
    for (let i = 0; i < n; i++) {
      const shadow = document.createElement("div");
      shadow.className = "hat-shadow";
      stageEl.appendChild(shadow);
      const el = document.createElement("div");
      el.className = "hat";
      el.style.width = w + "px";
      el.style.height = w * 0.8 + "px";
      applyHatArt(el, team);
      const h = { id: i, el, shadow, label: null, w, slot: i, x: slotX(i, n), y: baseY(), z: 0, ry: 0, rx: 0, scale: 1, dy: 0 };
      el.addEventListener("pointerdown", () => onHatTap(h));
      stageEl.appendChild(el);
      render(h);
      hats.push(h);
    }
  }

  function relayout() {
    if (!hats.length) return;
    const n = hats.length;
    const w = hatWidth(n);
    hats.forEach((h) => {
      h.w = w;
      h.el.style.width = w + "px";
      h.el.style.height = w * 0.8 + "px";
      h.x = slotX(h.slot, n);
      h.y = baseY();
      render(h);
    });
    positionLabels();
    positionBall();
    sizeFx();
  }

  // ---------- Ball ----------
  // The ball is logically *under* `ballHat`. It only becomes visible during the
  // peek and the reveal; it always tracks the real ball-hat's current position.
  function positionBall() {
    if (!ballHat) return;
    const w = hatWidth(hats.length);
    ballEl.style.width = w * 0.34 + "px";
    ballEl.style.height = w * 0.34 + "px";
    ballEl.style.fontSize = w * 0.3 + "px";
    ballEl.style.transform =
      `translate3d(${ballHat.x + w * 0.33}px, ${baseY() + w * 0.42}px, 0)`;
  }
  // Class-only toggle — never set inline opacity (it would override .hidden).
  function ballVisible(v) { ballEl.classList.toggle("hidden", !v); }

  // ---------- Tweening ----------
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // Schedule the next animation frame. Prefer rAF for buttery 60fps, but fall
  // back to a timer if rAF doesn't fire promptly (e.g. a backgrounded/throttled
  // tab) so animations always make progress instead of freezing mid-shuffle.
  function nextTick(cb) {
    let fired = false;
    const fire = (now) => { if (fired) return; fired = true; cb(now || performance.now()); };
    requestAnimationFrame(fire);
    setTimeout(fire, 50);
  }

  function tween(ms, onFrame) {
    if (INSTANT) { onFrame(1, 1); return Promise.resolve(); }
    return new Promise((resolve) => {
      const start = performance.now();
      function frame(now) {
        const t = Math.min(1, (now - start) / ms);
        onFrame(easeInOut(t), t);
        if (t < 1) nextTick(frame);
        else resolve();
      }
      nextTick(frame);
    });
  }

  // Lift a hat to reveal the ball underneath (peek/reveal). ~60% of cap height.
  async function lift(h, ms = 380) {
    const up = -h.w * 0.62;
    h.el.style.zIndex = 6;
    await tween(ms, (e) => { h.dy = up * e; h.rx = 12 * e; render(h); });
  }
  async function drop(h, ms = 320) {
    const fromY = h.dy, fromRx = h.rx;
    await tween(ms, (e) => { h.dy = fromY * (1 - e); h.rx = fromRx * (1 - e); render(h); });
    h.dy = 0; h.rx = 0; render(h);
    h.el.style.zIndex = "";
  }

  // ===== Move library =====
  // Each "move" animates a set of hats from their current x to target slot x,
  // then commits the new slots. Generic animator drives all of them; the
  // per-hat motion descriptor (lift arc, depth, tilt, paint order) is what
  // makes each move look distinct. A randomizer picks moves so no two rounds
  // shuffle the same way.
  function runMove(items, ms) {
    items.forEach((it) => { it.h.el.style.zIndex = String(2 + (it.order || 0)); });
    const froms = items.map((it) => it.h.x);
    return tween(ms, (e, t) => {
      const arc = Math.sin(Math.PI * t);
      items.forEach((it, i) => {
        const h = it.h;
        h.x = froms[i] + (it.toX - froms[i]) * e;
        h.dy = -(it.peak || 0) * arc;
        h.z = (it.zPeak || 0) * arc;
        h.ry = (it.ry || 0) * arc;
        h.rx = (it.rx || 0) * arc;
        h.scale = 1 + (it.scaleAmt || 0) * arc;
        render(h);
      });
    }).then(() => {
      items.forEach((it) => {
        const h = it.h;
        h.z = 0; h.dy = 0; h.ry = 0; h.rx = 0; h.scale = 1; h.el.style.zIndex = "";
        h.slot = it.toSlot; h.x = it.toX; render(h);
      });
    });
  }

  // 1) Arc-over-under: one cap arcs up & over, the other slides flat underneath.
  function mvArc(a, b, ms) {
    const over = Math.random() < 0.5 ? a : b, under = over === a ? b : a;
    const dir = Math.sign(under.x - over.x) || 1;
    SFX.swoosh();
    return runMove([
      { h: over, toX: under.x, toSlot: under.slot, peak: over.w * 0.5, zPeak: 130, ry: 14 * dir, rx: -9, scaleAmt: 0.05, order: 4 },
      { h: under, toX: over.x, toSlot: over.slot, peak: 0, zPeak: -45, scaleAmt: -0.03, order: 0 },
    ], ms);
  }
  // 2) Weave: both caps lift in opposite arcs and cross — symmetric, fluid.
  function mvWeave(a, b, ms) {
    const dir = Math.sign(b.x - a.x) || 1;
    SFX.swoosh();
    return runMove([
      { h: a, toX: b.x, toSlot: b.slot, peak: a.w * 0.44, zPeak: 95, ry: 11 * dir, scaleAmt: 0.04, order: 3 },
      { h: b, toX: a.x, toSlot: a.slot, peak: a.w * 0.20, zPeak: 35, ry: -8 * dir, scaleAmt: 0.01, order: 1 },
    ], ms);
  }
  // 3) Ground slide: both stay low and dart past each other — fast & flat.
  function mvGround(a, b, ms) {
    SFX.swoosh();
    return runMove([
      { h: a, toX: b.x, toSlot: b.slot, peak: a.w * 0.12, zPeak: 28, order: 2 },
      { h: b, toX: a.x, toSlot: a.slot, peak: 0, zPeak: -20, order: 0 },
    ], ms * 0.85);
  }
  // 4) Cyclic rotation of three caps (A→B→C→A) — hardest to track.
  function mvRotate3(trio, ms, dir) {
    const sorted = [...trio].sort((p, q) => p.slot - q.slot);
    const xs = sorted.map((h) => h.x), slots = sorted.map((h) => h.slot);
    const k = dir > 0 ? 1 : 2;
    SFX.swoosh();
    return runMove(sorted.map((h, i) => {
      const j = (i + k) % 3;
      return { h, toX: xs[j], toSlot: slots[j], peak: h.w * (0.30 + 0.16 * i), zPeak: 55 + 35 * i, ry: 10 * dir, scaleAmt: 0.03, order: i };
    }), ms * 1.25);
  }

  function shuffleArr(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pickPair() {
    const n = hats.length;
    let i = (Math.random() * n) | 0, j = (Math.random() * n) | 0;
    while (j === i) j = (Math.random() * n) | 0;
    return [hats.find((h) => h.slot === i), hats.find((h) => h.slot === j)];
  }
  const hatAtSlot = (s) => hats.find((h) => h.slot === s);

  // Pick & perform a random move; avoids repeating the exact same variant, and
  // mixes in 3-cap rotations more often as levels climb.
  let _lastMove = -1;
  async function randomMove(ms) {
    const n = hats.length;
    const tripleChance = n >= 3 ? (level >= 8 ? 0.5 : level >= 4 ? 0.38 : level >= 2 ? 0.25 : 0.1) : 0;
    if (Math.random() < tripleChance) {
      _lastMove = 9;
      const slots = shuffleArr([...Array(n).keys()]).slice(0, 3);
      await mvRotate3(slots.map(hatAtSlot), ms, Math.random() < 0.5 ? 1 : -1);
      return;
    }
    const [a, b] = pickPair();
    const variants = [mvArc, mvWeave, mvGround];
    let vi; do { vi = (Math.random() * variants.length) | 0; } while (vi === _lastMove && Math.random() < 0.7);
    _lastMove = vi;
    await variants[vi](a, b, ms);
  }

  // ---------- Flow helpers ----------
  const wait = (ms) => new Promise((r) => setTimeout(r, INSTANT ? 0 : ms));
  function setMessage(txt) { messageEl.textContent = txt; }

  async function countdown() {
    for (const n of ["3", "2", "1"]) {
      countdownEl.textContent = n;
      countdownEl.classList.remove("pop");
      void countdownEl.offsetWidth;   // force reflow so the pop animation restarts each number
      countdownEl.classList.add("pop");
      SFX.tick();
      await wait(430);
    }
    countdownEl.classList.remove("pop");
    countdownEl.textContent = "";
  }

  // ---------- Level loop ----------
  async function runLevel() {
    busy = true;
    const cfg = difficulty(level);
    levelEl.textContent = level;
    buildHats(cfg.hatCount);
    stageEl.style.transition = "none";   // start every round un-zoomed
    stageEl.style.transform = "scale(1)";

    // assign ball under a random hat
    ballHat = hats[(Math.random() * hats.length) | 0];
    ballVisible(false);
    positionBall();

    setMessage(`Level ${level} — watch the ball`);
    if (level === 1) await countdown();   // only at game start; later levels flow straight in
    else await wait(420);

    // PEEK: lift the ball-hat to show the ball, then cover it back up.
    // The ball fades out (0.32s) *while* the cap descends over it, so the
    // cover-up reads as smooth instead of the ball snapping off.
    positionBall();
    ballVisible(true);
    await lift(ballHat, 380);
    await wait(cfg.peekMs);
    const covering = drop(ballHat, 420);
    await wait(170);          // let the cap start coming down first…
    ballVisible(false);       // …then the ball melts away beneath it
    await covering;

    // SHUFFLE — randomized mix of move types, varying speed, camera push-in.
    setMessage("Shuffling…");
    _lastMove = -1;
    const settle = Math.max(15, 90 - level * 7);   // tighter, more relentless over time
    const total = cfg.swaps * (cfg.swapMs + settle);
    cameraZoom(1.12, total);
    for (let s = 0; s < cfg.swaps; s++) {
      const jitter = 0.8 + Math.random() * 0.4;       // per-swap speed variation
      await randomMove(cfg.swapMs * jitter);
      // occasional quick fake-out (from round 3)
      if (cfg.fakeout && Math.random() < 0.18) {
        const [c, d] = pickPair();
        await mvGround(c, d, Math.max(170, cfg.swapMs * 0.5));
        await wait(settle * 0.5);
      }
      await wait(settle + (Math.random() * 40 | 0)); // slightly irregular landing
    }
    cameraZoom(1, 450); // pull back for the decision

    // GUESS — drop in the floating gold 1·2·3 labels
    setMessage("Where's the ball? Tap a hat.");
    await wait(250);
    showLabels(true);
    busy = false;
    await new Promise((res) => { resolveGuess = res; });
  }

  // Camera push-in/out by scaling the stage (background stays put).
  function cameraZoom(scale, ms) {
    stageEl.style.transition = `transform ${INSTANT ? 0 : ms}ms cubic-bezier(.33,0,.2,1)`;
    stageEl.style.transform = `scale(${scale})`;
  }

  async function onHatTap(h) {
    if (busy || !resolveGuess) return;
    busy = true;
    const guessResolve = resolveGuess;
    resolveGuess = null;
    SFX.tap();
    showLabels(false); // labels float away once a pick is made

    const correct = h === ballHat;

    if (correct) {
      await lift(h, 300);  // lift the chosen cap
      positionBall();
      ballVisible(true);
      SFX.win();
      burstAt(h.x + h.w / 2, h.y + h.w * 0.12); // gold spark fountain
      setMessage("Nice! ⚾");
      board.classList.add("flash-win");
      await wait(950);
      board.classList.remove("flash-win");
      await drop(h);
      ballVisible(false);
      level++;
      if (level > best) { best = level; localStorage.setItem("hatshuffle.best", best); }
      bestEl.textContent = best;
      guessResolve();
      runLevel();
    } else {
      SFX.lose();
      h.el.classList.add("miss-flash");      // brief red flash on the wrong cap
      await wait(220);
      h.el.classList.remove("miss-flash");
      await lift(h, 280);                     // lift it to show empty ground
      await wait(250);
      setMessage("Nope — it was here!");
      if (ballHat && ballHat !== h) await lift(ballHat, 300); // reveal the real spot
      positionBall();
      ballVisible(true);
      board.classList.add("flash-lose");
      await wait(1300);
      board.classList.remove("flash-lose");
      guessResolve();
      gameOver();
    }
  }

  // ---------- Floating gold position labels ----------
  function showLabels(on) {
    if (!on) {
      stageEl.querySelectorAll(".cap-label").forEach((l) => l.remove());
      hats.forEach((h) => (h.label = null));
      return;
    }
    [...hats].sort((a, b) => a.slot - b.slot).forEach((h, idx) => {
      if (h.label) return;
      const el = document.createElement("div");
      el.className = "cap-label";
      el.textContent = idx + 1;
      el.addEventListener("pointerdown", (e) => { e.stopPropagation(); onHatTap(h); });
      stageEl.appendChild(el);
      h.label = el;
    });
    positionLabels();
    requestAnimationFrame(() => hats.forEach((h) => h.label && h.label.classList.add("show")));
  }
  function positionLabels() {
    hats.forEach((h) => {
      if (!h.label) return;
      h.label.style.left = h.x + "px";
      h.label.style.top = (h.y - h.w * 0.46) + "px";
      h.label.style.width = h.w + "px";
      h.label.style.height = h.w * 0.4 + "px";
      h.label.style.fontSize = Math.max(22, h.w * 0.38) + "px";
    });
  }

  // ---------- Win spark particles (canvas) ----------
  function sizeFx() {
    const r = board.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fxEl.width = Math.round(r.width * dpr);
    fxEl.height = Math.round(r.height * dpr);
    fxEl.style.width = r.width + "px";
    fxEl.style.height = r.height + "px";
    fxEl.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burstAt(cx, cy) {
    if (INSTANT) return;
    sizeFx();
    const ctx = fxEl.getContext("2d");
    const parts = [];
    for (let i = 0; i < 52; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 150 + Math.random() * 200;
      parts.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 140, life: 0, max: 600 + Math.random() * 350 });
    }
    let last = performance.now();
    (function frame(now) {
      const dt = Math.min(50, now - last) / 1000; last = now;
      ctx.clearRect(0, 0, fxEl.width, fxEl.height);
      let alive = false;
      for (const p of parts) {
        p.life += dt * 1000;
        if (p.life >= p.max) continue;
        alive = true;
        p.vy += 620 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const a = 1 - p.life / p.max;
        ctx.globalAlpha = a;
        ctx.fillStyle = a > 0.5 ? "#FFD874" : "#F2B33D";
        const len = 5 + 9 * a, ang = Math.atan2(p.vy, p.vx);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
        ctx.fillRect(-len / 2, -1.4, len, 2.8);
        ctx.restore();
      }
      if (alive) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, fxEl.width, fxEl.height);
    })(last);
  }

  // ---------- Screen switching ----------
  function show(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  // ---------- Menu / carousel ----------
  function buildCarousel() {
    carouselEl.innerHTML = "";
    TEAMS.forEach((team, i) => {
      const card = document.createElement("button");
      card.className = "team-card";
      applyStadiumArt(card, team);
      card.innerHTML = `
        <img class="card-hat" alt="" />
        <div class="card-name">${team.city}</div>
        <div class="card-team">${team.name}</div>
        <div class="card-stadium">${team.stadium}</div>`;
      const hatImg = card.querySelector(".card-hat");
      hatImg.src = hatImagePath(team);                    // real cap if present…
      hatImg.onerror = () => { hatImg.onerror = null; hatImg.src = capSVG(team); }; // …else placeholder
      card.addEventListener("click", () => selectTeam(i));
      carouselEl.appendChild(card);
    });
    selectTeam(teamIndex, true);
  }

  function selectTeam(i, instant) {
    teamIndex = (i + TEAMS.length) % TEAMS.length;
    localStorage.setItem("hatshuffle.team", teamIndex);
    const cards = carouselEl.children;
    [...cards].forEach((c, idx) => c.classList.toggle("selected", idx === teamIndex));
    const card = cards[teamIndex];
    if (card) card.scrollIntoView({ behavior: instant ? "auto" : "smooth", inline: "center", block: "nearest" });
  }

  // ---------- Game over ----------
  async function gameOver() {
    $("#final-level").textContent = level;
    await renderLeaderboard();
    show("gameover");
  }

  async function renderLeaderboard() {
    const rows = await Leaderboard.top(20);
    const ol = $("#leaderboard");
    ol.innerHTML = rows.length
      ? rows.map((r) => `<li><span class="lb-name">${escapeHtml(r.name)}</span>
          <span class="lb-stadium">${escapeHtml(r.stadium)}</span>
          <span class="lb-score">Lv ${r.level}</span></li>`).join("")
      : `<li class="lb-empty">No scores yet — be the first!</li>`;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- Start a run ----------
  function startGame() {
    SFX.unlock();
    level = 1;
    levelEl.textContent = "1";
    bestEl.textContent = best;
    applyStadiumArt(board, TEAMS[teamIndex]);
    stageEl.style.transition = "none";
    stageEl.style.transform = "scale(1)";  // reset camera
    show("game");
    sizeFx();
    runLevel();
  }

  // ---------- Wire up ----------
  function init() {
    buildCarousel();

    // If still in portrait after 3s (or no real device to rotate), let them in.
    const bypass = () => document.body.classList.add("orientation-bypass");
    setTimeout(bypass, 3000);
    $("#rotate-overlay").addEventListener("click", bypass); // tap to skip immediately
    $("#play-btn").addEventListener("click", startGame);
    $("#play-again").addEventListener("click", () => { buildCarousel(); show("menu"); });
    $(".car-btn.prev").addEventListener("click", () => selectTeam(teamIndex - 1));
    $(".car-btn.next").addEventListener("click", () => selectTeam(teamIndex + 1));

    $("#submit-score").addEventListener("click", async () => {
      await Leaderboard.submit({
        name: $("#name-input").value,
        level,
        stadium: TEAMS[teamIndex].stadium,
      });
      $("#name-input").value = "";
      await renderLeaderboard();
    });

    window.addEventListener("resize", relayout);
    window.addEventListener("orientationchange", () => setTimeout(relayout, 200));

    // Test API (used for automated verification; harmless in normal play).
    window.HatShuffleTest = {
      setInstant: (v) => { INSTANT = !!v; },
      start: () => startGame(),
      state: () => ({
        screen: Object.keys(screens).find((k) => screens[k].classList.contains("active")),
        level, best, busy, guessing: !!resolveGuess,
        hatCount: hats.length, message: messageEl.textContent,
        ballHidden: ballEl.classList.contains("hidden"),
      }),
      ballSlot: () => (ballHat ? ballHat.slot : null),
      tapSlot: (s) => { const h = hats.find((x) => x.slot === s); if (h) onHatTap(h); },
    };
  }

  document.addEventListener("DOMContentLoaded", init);
})();
