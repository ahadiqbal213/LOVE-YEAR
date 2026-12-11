/* ============================================================
   one year of love — interactions
   ============================================================ */

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------
   1. HEART — built from small pieces on a canvas
   ------------------------------------------------------------ */

const canvas = $("#heart");
const ctx = canvas.getContext("2d");
const intro = $("#intro");
const hub = $("#hub");

let dpr = 1;
let viewW = 0;
let viewH = 0;
let pieces = [];
let phase = "building";        // building | ready | burst
let buildStart = 0;
let burstStart = 0;
let tapped = false;

const COLORS = ["#a98be8", "#c7aef7", "#8a6ad6", "#e3d4ff", "#ffffff", "#b79cf0", "#d9c6ff"];

let HEART = { cx: 0, cy: 0, scale: 1 };
let SILH = [];
let still = null;
let sparkles = [];
const SPRITES = new Map();

function spriteFor(color, size) {
  const s = Math.max(2, Math.round(size * 4) / 4);
  const key = color + "|" + s;
  let sp = SPRITES.get(key);
  if (sp) return sp;
  const px = Math.max(2, Math.ceil(s * dpr));
  const c = document.createElement("canvas");
  c.width = px;
  c.height = px;
  const g = c.getContext("2d");
  g.fillStyle = color;
  if (g.roundRect) {
    g.beginPath();
    g.roundRect(0, 0, px, px, px * 0.34);
    g.fill();
  } else {
    g.fillRect(0, 0, px, px);
  }
  sp = { c, s };
  SPRITES.set(key, sp);
  return sp;
}

function heartXY(t, scale, cx, cy) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return { x: cx + x * scale, y: cy - y * scale };
}

function makePieces() {
  pieces = [];
  const cx = viewW / 2;
  const cy = viewH * 0.38;
  const scale = Math.min(viewW * 0.019, viewH * 0.021);
  HEART = { cx, cy, scale };

  // outline polygon of the heart (used to know which molecules belong inside)
  SILH = [];
  const shapePts = 200;
  for (let i = 0; i < shapePts; i++) {
    const t = (i / shapePts) * Math.PI * 2;
    SILH.push(heartXY(t, scale, cx, cy));
  }

  // sharp edge made of molecules
  const outlineCount = reduceMotion ? 180 : Math.round(Math.min(260, Math.max(220, viewW / 1.4)));
  for (let i = 0; i < outlineCount; i++) {
    const t = (i / outlineCount) * Math.PI * 2;
    const p = heartXY(t, scale, cx, cy);
    pieces.push(piece(p.x + (Math.random() - 0.5) * 1.4, p.y + (Math.random() - 0.5) * 1.4, true));
  }

  // pack molecules on a tight grid across the heart's true bounds,
  // so both top lobes are filled to the edges
  const spacing = reduceMotion ? 4.2 : 3.0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of SILH) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  for (let y = minY - spacing; y <= maxY + spacing; y += spacing) {
    for (let x = minX - spacing; x <= maxX + spacing; x += spacing) {
      const px = x + (Math.random() - 0.5) * 1.3;
      const py = y + (Math.random() - 0.5) * 1.3;
      if (pointInPoly(px, py, SILH)) pieces.push(piece(px, py, false));
    }
  }

  // a handful of blinking specks that live on the finished heart
  sparkles = [];
  while (sparkles.length < (reduceMotion ? 12 : 34)) {
    const t = Math.random() * Math.PI * 2;
    const edge = heartXY(t, scale, cx, cy);
    const r = Math.sqrt(Math.random()) * 0.9;
    const x = cx + (edge.x - cx) * r;
    const y = cy + (edge.y - cy) * r;
    sparkles.push({
      x, y,
      r: 0.8 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.0015 + Math.random() * 0.0028,
      color: Math.random() < 0.6 ? "#ffffff" : "#efe4ff"
    });
  }
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const hit = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

function piece(tx, ty, isEdge) {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.max(viewW, viewH) * (0.35 + Math.random() * 0.85);
  return {
    tx, ty,
    sx: tx + Math.cos(angle) * dist,
    sy: ty + Math.sin(angle) * dist,
    x: 0, y: 0,
    size: isEdge ? 2.9 + Math.random() * 2.4 : 2.5 + Math.random() * 2.4,
    rot: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.004,
    color: COLORS[(Math.random() * COLORS.length) | 0],
    delay: Math.random() * (reduceMotion ? 0 : 1350),
    dur: reduceMotion ? 1 : 900 + Math.random() * 900,
    phase: Math.random() * Math.PI * 2,
    wobble: 0.35 + Math.random() * 0.7,
    vx: 0, vy: 0
  };
}

function resize(rebuild = false) {
  const newDpr = Math.min(window.devicePixelRatio || 1, 2);
  if (newDpr !== dpr) SPRITES.clear();
  dpr = newDpr;
  viewW = canvas.clientWidth;
  viewH = canvas.clientHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  makePieces();
  still = null;
  if (rebuild) {
    phase = "building";
    // give the dark veil time to fade before the heart starts forming
    buildStart = performance.now() + (reduceMotion ? 0 : 1250);
  } else {
    // a resize (phone bar / rotation) should not replay the build
    for (const p of pieces) { p.x = p.tx; p.y = p.ty; }
    phase = "ready";
    snapshotHeart();
  }
}

/* the assembled heart is drawn once into an offscreen canvas, then just
   re-blitted each frame — thousands of molecules stay cheap on a phone */
function snapshotHeart() {
  const c = document.createElement("canvas");
  c.width = canvas.width;
  c.height = canvas.height;
  const g = c.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const p of pieces) {
    g.save();
    g.translate(p.tx, p.ty);
    g.rotate(p.rot);
    const sp = spriteFor(p.color, p.size);
    g.drawImage(sp.c, -p.size / 2, -p.size / 2, p.size, p.size);
    g.restore();
  }
  still = c;
}

/* a few blinking specks on top, so a still heart still feels alive */
function drawSparkles(now) {
  for (const s of sparkles) {
    const tw = 0.25 + 0.75 * Math.abs(Math.sin(now * s.speed + s.phase));
    const x = s.x + (reduceMotion ? 0 : Math.sin(now * 0.0012 + s.phase) * 1.6);
    const y = s.y + (reduceMotion ? 0 : Math.cos(now * 0.001 + s.phase) * 1.6);
    ctx.globalAlpha = tw * 0.85;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHeart(now) {
  // when the months are open the heart is hidden — skip the work, keep the loop
  if (intro.classList.contains("is-gone")) {
    requestAnimationFrame(drawHeart);
    return;
  }

  ctx.clearRect(0, 0, viewW, viewH);

  // soft lavender glow behind the heart
  const g = ctx.createRadialGradient(viewW / 2, viewH * 0.38, 10, viewW / 2, viewH * 0.38, viewW * 0.62);
  g.addColorStop(0, "rgba(167,131,235,.22)");
  g.addColorStop(0.55, "rgba(167,131,235,.08)");
  g.addColorStop(1, "rgba(167,131,235,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, viewW, viewH);

  // finished heart: one cached blit + sparkles (cheap enough for a phone)
  if (phase === "ready" && still) {
    const breath = reduceMotion ? 0 : Math.sin(now * 0.0011);
    const s = 1 + breath * 0.006;
    ctx.save();
    ctx.translate(viewW / 2, viewH * 0.38);
    ctx.scale(s, s);
    ctx.translate(-viewW / 2, -viewH * 0.38);
    ctx.drawImage(still, 0, 0, viewW, viewH);
    ctx.restore();
    drawSparkles(now);
    requestAnimationFrame(drawHeart);
    return;
  }

  let settled = 0;

  for (const p of pieces) {
    let x, y, a = 1, sc = 1;

    if (phase === "burst") {
      const k = Math.min(1, (now - burstStart) / 720);
      x = p.x + p.vx * k;
      y = p.y + p.vy * k + 60 * k * k;
      a = 1 - k;
      sc = 1 - k * 0.5;
      p.rot += p.spin * 4;
    } else {
      const raw = (now - buildStart - p.delay) / p.dur;
      const k = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
      const e = 1 - Math.pow(1 - k, 3);
      x = p.sx + (p.tx - p.sx) * e;
      y = p.sy + (p.ty - p.sy) * e;

      if (k >= 1) {
        settled++;
        if (!reduceMotion) {
          y += Math.sin(now * 0.0016 + p.phase) * p.wobble;
          x += Math.cos(now * 0.0013 + p.phase) * p.wobble * 0.6;
        }
      } else {
        a = 0.15 + k * 0.85;
        p.rot += p.spin;
      }
      p.x = x;
      p.y = y;
    }

    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    const s = p.size * sc;
    const sp = spriteFor(p.color, p.size);
    ctx.drawImage(sp.c, -s / 2, -s / 2, s, s);
    ctx.restore();
  }

  if (phase === "building" && settled >= pieces.length * 0.92) {
    phase = "ready";
    snapshotHeart();
  }

  requestAnimationFrame(drawHeart);
}

function burst() {
  if (tapped) return;
  if (phase === "building" && performance.now() - buildStart < 900) return;
  tapped = true;
  phase = "burst";
  burstStart = performance.now();
  const cx = viewW / 2;
  const cy = viewH * 0.38;
  for (const p of pieces) {
    const dx = p.tx - cx;
    const dy = p.ty - cy;
    const len = Math.hypot(dx, dy) || 1;
    const power = 26 + Math.random() * 70;
    p.vx = (dx / len) * power + (Math.random() - 0.5) * 18;
    p.vy = (dy / len) * power - 8 - Math.random() * 18;
  }
  if (navigator.vibrate) navigator.vibrate(12);
  heartRain(18);
  canvas.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.07)" }, { transform: "scale(1)" }],
    { duration: 480, easing: "ease-out" }
  );
  setTimeout(openHub, reduceMotion ? 60 : 420);
}

intro.addEventListener("pointerdown", burst);

function openHub() {
  intro.classList.add("is-gone");
  intro.setAttribute("aria-hidden", "true");
  hub.classList.add("is-open");
  hub.setAttribute("aria-hidden", "false");
  hub.scrollTop = 0;
  // replay the tile entrance each time the list opens
  $$(".month-tile").forEach((tile) => {
    tile.style.animation = "none";
    void tile.offsetWidth;
    tile.style.animation = "";
  });
}

function backToHeart() {
  hub.classList.remove("is-open");
  hub.setAttribute("aria-hidden", "true");
  intro.classList.remove("is-gone");
  intro.setAttribute("aria-hidden", "false");
  tapped = false;
  phase = "ready";
  for (const p of pieces) { p.x = p.tx; p.y = p.ty; }
  if (!still) snapshotHeart();
}

$("#backBtn").addEventListener("click", backToHeart);

/* ------------------------------------------------------------
   2. THE DREAMY SIGN — opens our memories
   ------------------------------------------------------------ */

const memoriesSign = $("#memoriesSign");

// it sits on top of the heart canvas, so don't let a tap burst the heart
memoriesSign.addEventListener("pointerdown", (e) => e.stopPropagation());
// no global highlights reel on the dashboard anymore — each month keeps its own.
// the star stays as a little wish that points you to the months.
memoriesSign.addEventListener("click", (e) => {
  e.stopPropagation();
  heartRain(10);
  showWhisper("psst… highlights live inside each month ✦");
  if (navigator.vibrate) navigator.vibrate(6);
});

/* ------------------------------------------------------------
   3. MONTHS — a column of rows
   ------------------------------------------------------------ */

const monthsList = $("#monthsList");
const sheet = $("#sheet");
const sheetKicker = $("#sheetKicker");
const sheetTitle = $("#sheetTitle");
const sheetSub = $("#sheetSub");
const sheetBody = $("#sheetBody");

function buildMonths() {
  MONTHS.forEach((m, i) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "month-tile";
    tile.style.animationDelay = `${Math.min(i * 40, 360)}ms`;
    tile.setAttribute("aria-label", `${m.title} ${m.year} — open`);
    tile.innerHTML = `
      <span class="mt-glare" aria-hidden="true"></span>
      <span class="mt-num">${String(i + 1).padStart(2, "0")}</span>
      <span class="mt-year">${m.year}</span>
      <span class="mt-main">
        <span class="mt-name">${m.title}</span>
        <span class="mt-cta">tap to see me</span>
      </span>`;
    enableTilt(tile);
    tile.addEventListener("click", () => openSheet(i));
    monthsList.appendChild(tile);
  });
}

let sheetIndex = 0;

function openSheet(i) {
  sheetIndex = Math.max(0, Math.min(MONTHS.length - 1, i));
  const m = MONTHS[sheetIndex];
  sheetKicker.textContent = m.year ? `${m.title} · ${m.year}` : "";
  sheetTitle.textContent = m.title;
  sheetSub.textContent = m.sub || "";

  const prev = $("#sheetPrev");
  const next = $("#sheetNext");
  if (prev) prev.disabled = sheetIndex === 0;
  if (next) next.disabled = sheetIndex === MONTHS.length - 1;
  const step = $("#sheetStep");
  if (step) step.textContent = `${String(sheetIndex + 1).padStart(2, "0")} / ${MONTHS.length}`;

  sheetBody.innerHTML = "";
  for (const line of m.body) {
    const p = document.createElement("p");
    p.textContent = line;
    p.style.animationDelay = `${Math.min(sheetBody.children.length * 42, 420)}ms`;
    sheetBody.appendChild(p);
  }
  // little re-fade so moving between months feels alive
  sheetBody.classList.remove("is-swap");
  void sheetBody.offsetWidth;
  sheetBody.classList.add("is-swap");

  refreshMonthHighlights();

  sheet.classList.add("is-on");
  sheet.setAttribute("aria-hidden", "false");
  sheet.querySelector(".sheet-panel").scrollTop = 0;
}

function closeSheet() {
  sheet.classList.remove("is-on");
  sheet.setAttribute("aria-hidden", "true");
}

$("#sheetClose").addEventListener("click", closeSheet);
sheet.querySelector(".sheet-backdrop").addEventListener("click", closeSheet);

/* swipe or tap through the months */
$("#sheetPrev").addEventListener("click", () => openSheet(sheetIndex - 1));
$("#sheetNext").addEventListener("click", () => openSheet(sheetIndex + 1));

let swipeX = 0;
let swipeY = 0;
let swipeOn = false;
const sheetPanel = sheet.querySelector(".sheet-panel");
sheetPanel.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button")) return;
  swipeX = e.clientX;
  swipeY = e.clientY;
  swipeOn = true;
});
sheetPanel.addEventListener("pointercancel", () => { swipeOn = false; });
sheetPanel.addEventListener("pointerup", (e) => {
  if (!swipeOn) return;
  swipeOn = false;
  const dx = e.clientX - swipeX;
  const dy = e.clientY - swipeY;
  if (Math.abs(dx) < 54 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  if (dx < 0) openSheet(sheetIndex + 1);
  else openSheet(sheetIndex - 1);
});

/* the little heart in the header opens a random month */
$("#surpriseBtn").addEventListener("click", () => {
  let i = Math.floor(Math.random() * MONTHS.length);
  if (i === sheetIndex && sheet.classList.contains("is-on")) i = (i + 1) % MONTHS.length;
  openSheet(i);
  heartRain(8);
  if (navigator.vibrate) navigator.vibrate(6);
});

/* ------------------------------------------------------------
   4. THE LETTER — shown after scrolling, no click
   ------------------------------------------------------------ */

function fillLetter() {
  const body = $("#letterBody");
  body.innerHTML = "";
  for (const line of LETTER.body) {
    const p = document.createElement("p");
    p.textContent = line;
    body.appendChild(p);
  }
}

/* the letter fades in only when you reach it */
function watchLetter() {
  const letter = $(".letter");
  if (!letter) return;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    letter.classList.add("is-seen");
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        letter.classList.add("is-seen");
        io.disconnect();
      }
    });
  }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
  io.observe(letter);

  /* very tall letters (many paragraphs) can never reach a 20% threshold on a
     phone, so also reveal them once they are near the viewport */
  const revealIfClose = () => {
    const box = letter.getBoundingClientRect();
    if (box.top < innerHeight * 0.92 && box.bottom > 0) {
      letter.classList.add("is-seen");
      io.disconnect();
      removeEventListener("scroll", revealIfClose);
    }
  };
  addEventListener("scroll", revealIfClose, { passive: true });
  revealIfClose();
}

/* ------------------------------------------------------------
   5. MEMORIES — snapchat-style story (photos + videos, IndexedDB)
   ------------------------------------------------------------ */

const DB_NAME = "oyol-memories";
const DB_STORE = "items";
const MAX_MEMORIES = 150;

/* each memory belongs to one month; this maps the month list to stable keys */
const LABEL_MONTH = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };

function monthKeyOf(m) {
  return `${m.year}-${String(LABEL_MONTH[m.label] || 1).padStart(2, "0")}`;
}

const MONTH_KEYS = MONTHS.map(monthKeyOf);

/* photos that live in the site itself (added from the uploaded zip) */
const BUILTIN_MEMORIES = (Array.isArray(window.BUILTIN_MEMORIES) ? window.BUILTIN_MEMORIES : [])
  .filter((m) => m && m.src && m.monthKey)
  .map((m, i) => ({
    ...m,
    id: m.id || `builtin-${i}`,
    kind: m.kind === "video" ? "video" : "image",
    builtin: true
  }));

function monthNameOf(key) {
  const i = MONTH_KEYS.indexOf(key);
  return i >= 0 ? `${MONTHS[i].title} ${MONTHS[i].year}` : "our";
}

function monthKeyForDate(ts) {
  const d = new Date(ts);
  const exact = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  if (MONTH_KEYS.includes(exact)) return exact;
  // old memories outside the year snap to the nearest month
  const wanted = d.getFullYear() * 12 + d.getMonth();
  let best = MONTH_KEYS[0];
  let bestGap = Infinity;
  MONTHS.forEach((m) => {
    const gap = Math.abs(m.year * 12 + (LABEL_MONTH[m.label] - 1) - wanted);
    if (gap < bestGap) { bestGap = gap; best = monthKeyOf(m); }
  });
  return best;
}

function memoriesForMonth(key) {
  const local = memories
    .filter((m) => m.monthKey === key)
    .sort((a, b) => (a.date || 0) - (b.date || 0));
  const builtin = BUILTIN_MEMORIES
    .filter((m) => m.monthKey === key)
    .sort((a, b) => (a.date || 0) - (b.date || 0));
  return builtin.concat(local);
}

const hlInput = $("#hlInput");
const hlBackupInput = $("#hlBackupInput");
const storyEl = $("#story");
const storyStage = $("#storyStage");
const storyBars = $("#storyBars");
const storyDate = $("#storyDate");
const storyCount = $("#storyCount");
const storyAdd = $("#storyAdd");
const storySound = $("#storySound");
const storyEnd = $("#storyEnd");

let memories = [];
let dbHandle = null;
let addTargetMonth = null;

function db() {
  if (!dbHandle) {
    dbHandle = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(DB_STORE)) {
          d.createObjectStore(DB_STORE, { keyPath: "id", autoIncrement: true });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbHandle;
}

function dbAll() {
  return db().then((d) => new Promise((resolve, reject) => {
    const tx = d.transaction(DB_STORE, "readonly");
    const req = tx.objectStore(DB_STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  }));
}

function dbAdd(rec) {
  return db().then((d) => new Promise((resolve, reject) => {
    const tx = d.transaction(DB_STORE, "readwrite");
    const req = tx.objectStore(DB_STORE).add(rec);
    req.onsuccess = () => { rec.id = req.result; resolve(rec); };
    req.onerror = () => reject(req.error);
  }));
}

function dbPut(rec) {
  return db().then((d) => new Promise((resolve, reject) => {
    const tx = d.transaction(DB_STORE, "readwrite");
    const req = tx.objectStore(DB_STORE).put(rec);
    req.onsuccess = () => resolve(rec);
    req.onerror = () => reject(req.error);
  }));
}

function dbClear() {
  return db().then((d) => new Promise((resolve, reject) => {
    const tx = d.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
}

/* one-time migration from the old localStorage demo */
async function migrateOldMemories() {
  let old = null;
  try { old = JSON.parse(localStorage.getItem("oyol-highlights-v1") || "null"); } catch { /* ignore */ }
  if (Array.isArray(old) && old.length && !memories.length) {
    for (const item of old) {
      if (!item || !item.src) continue;
      try {
        const blob = await (await fetch(item.src)).blob();
        const rec = { kind: "image", blob, date: item.date || Date.now() };
        rec.monthKey = monthKeyForDate(rec.date);
        await dbAdd(rec);
        memories.push(rec);
      } catch { /* skip */ }
    }
  }
  localStorage.removeItem("oyol-highlights-v1");
}

const memoriesReady = dbAll()
  .then((rows) => {
    memories = rows.map((r) => {
      if (!r.monthKey) {
        r.monthKey = monthKeyForDate(r.date || Date.now());
        dbPut(r).catch(() => { /* keep in memory even if the write fails */ });
      }
      return r;
    });
    return migrateOldMemories();
  })
  .catch(() => { memories = []; })
  .then(() => {
    if (sheet.classList.contains("is-on")) refreshMonthHighlights();
  });

function srcOf(m) {
  if (m.src) return m.src;
  if (!m._url) m._url = URL.createObjectURL(m.blob);
  return m._url;
}

function imageRecord(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 1280;
      const ratio = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const cx = c.getContext("2d");
      cx.fillStyle = "#f6f0ff";
      cx.fillRect(0, 0, w, h);
      cx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob((blob) => {
        if (blob) resolve({ kind: "image", blob, date: Date.now(), w, h });
        else reject(new Error("no blob"));
      }, "image/jpeg", 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

function videoRecord(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      const w = v.videoWidth || 0;
      const h = v.videoHeight || 0;
      const duration = isFinite(v.duration) ? v.duration : 0;
      URL.revokeObjectURL(url);
      v.removeAttribute("src");
      resolve({ kind: "video", blob: file, date: Date.now(), w, h, duration });
    };
    v.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad video")); };
    v.src = url;
  });
}

function refreshMonthHighlights() {
  const key = currentSheetMonth();
  const list = memoriesForMonth(key);
  const count = $("#mhCount");
  const play = $("#mhPlay");
  const sub = $("#mhSub");
  const strip = $("#mhStrip");

  if (count) count.textContent = list.length ? `${list.length} saved` : "empty";
  if (sub) sub.textContent = list.length ? "photos & videos" : "nothing yet";
  if (play) play.disabled = list.length === 0;
  if (!strip) return;

  strip.innerHTML = "";
  list.slice(0, 8).forEach((m, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mh-thumb";
    b.setAttribute("aria-label", `Play highlight ${i + 1} from ${monthNameOf(key)}`);
    if (m.kind === "video") {
      const v = document.createElement("video");
      v.src = srcOf(m);
      v.muted = true;
      v.playsInline = true;
      v.preload = "metadata";
      b.appendChild(v);
      const badge = document.createElement("span");
      badge.className = "mh-thumb-play";
      badge.textContent = "▶";
      badge.setAttribute("aria-hidden", "true");
      b.appendChild(badge);
    } else {
      const img = document.createElement("img");
      img.src = srcOf(m);
      img.alt = "";
      b.appendChild(img);
    }
    b.addEventListener("click", () => openStory(key, i));
    strip.appendChild(b);
  });
  strip.hidden = list.length === 0;
}

function currentSheetMonth() {
  return MONTH_KEYS[sheetIndex] || MONTH_KEYS[0];
}

function requestAdd() {
  if (memories.length >= MAX_MEMORIES) {
    alert(`All ${MAX_MEMORIES} memory spots are full.`);
    return;
  }
  hlInput.click();
}

$("#mhPlay").addEventListener("click", () => {
  const key = currentSheetMonth();
  if (memoriesForMonth(key).length) openStory(key, 0);
});

$("#mhAdd").addEventListener("click", () => {
  addTargetMonth = currentSheetMonth();
  requestAdd();
});

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl) {
  const [head, body] = String(dataUrl).split(",");
  const mime = (head.match(/data:([^;]+)/) || [,"application/octet-stream"])[1];
  const bin = atob(body || "");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function exportBackup() {
  await memoriesReady;
  if (!memories.length) {
    alert("No highlights saved on this device yet.");
    return;
  }
  const btn = $("#mhExport");
  const label = btn ? btn.textContent : "";
  if (btn) { btn.disabled = true; btn.textContent = "saving…"; }
  try {
    const items = [];
    for (const m of memories) {
      items.push({
        kind: m.kind,
        date: m.date || Date.now(),
        monthKey: m.monthKey || monthKeyForDate(m.date || Date.now()),
        w: m.w || 0,
        h: m.h || 0,
        duration: m.duration || 0,
        data: await blobToDataUrl(m.blob)
      });
    }
    const payload = { version: 1, exportedAt: Date.now(), items };
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "one-year-of-love-highlights.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  } catch (e) {
    alert("Could not save a backup on this device.");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = label; }
  }
}

async function importBackup(file) {
  const btn = $("#mhImport");
  const label = btn ? btn.textContent : "";
  if (btn) { btn.disabled = true; btn.textContent = "loading…"; }
  try {
    const text = await file.text();
    const payload = JSON.parse(text);
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (!items.length) { alert("That backup file has no highlights."); return; }
    const room = MAX_MEMORIES - memories.length;
    if (room <= 0) { alert(`All ${MAX_MEMORIES} memory spots are full.`); return; }
    let added = 0;
    for (const item of items.slice(0, room)) {
      if (!item || !item.data) continue;
      try {
        const blob = dataUrlToBlob(item.data);
        const rec = {
          kind: item.kind === "video" ? "video" : "image",
          blob,
          date: item.date || Date.now(),
          monthKey: item.monthKey || monthKeyForDate(item.date || Date.now()),
          w: item.w || 0,
          h: item.h || 0,
          duration: item.duration || 0
        };
        await dbAdd(rec);
        srcOf(rec);
        memories.push(rec);
        added++;
      } catch { /* skip bad item */ }
    }
    if (sheet.classList.contains("is-on")) refreshMonthHighlights();
    alert(added ? `Loaded ${added} highlight${added === 1 ? "" : "s"}.` : "No highlights could be loaded from that file.");
  } catch {
    alert("That file could not be read as a highlights backup.");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = label; }
    hlBackupInput.value = "";
  }
}

$("#mhExport").addEventListener("click", exportBackup);
$("#mhImport").addEventListener("click", () => hlBackupInput.click());
hlBackupInput.addEventListener("change", () => {
  const f = (hlBackupInput.files || [])[0];
  if (f) importBackup(f);
});

storyAdd.addEventListener("click", () => {
  addTargetMonth = (story.active && story.monthKey) ? story.monthKey : currentSheetMonth();
  requestAdd();
});

hlInput.addEventListener("change", async () => {
  const files = Array.from(hlInput.files || []);
  hlInput.value = "";
  if (!files.length) return;

  const room = MAX_MEMORIES - memories.length;
  if (room <= 0) {
    alert(`All ${MAX_MEMORIES} memory spots are full.`);
    return;
  }

  const key = addTargetMonth || monthKeyForDate(Date.now());
  addTargetMonth = null;

  const take = files.slice(0, room);
  const skipped = files.length - take.length;
  const label = storyAdd.innerHTML;
  storyAdd.disabled = true;
  storyAdd.textContent = "adding…";

  let firstAdded = null;
  for (const file of take) {
    try {
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) continue;
      if (file.type.startsWith("video/") && file.size > 200 * 1024 * 1024) continue;
      const rec = file.type.startsWith("video/")
        ? await videoRecord(file)
        : await imageRecord(file);
      rec.monthKey = key;
      await dbAdd(rec);
      srcOf(rec);
      memories.push(rec);
      if (!firstAdded) firstAdded = rec;
    } catch {
      /* skip broken or unsupported file */
    }
  }

  storyAdd.disabled = false;
  storyAdd.innerHTML = label;

  if (skipped > 0) {
    alert(`You can keep ${MAX_MEMORIES} memories — the extra ${skipped} weren't added.`);
  }

  if (sheet.classList.contains("is-on") && currentSheetMonth() === key) refreshMonthHighlights();

  if (firstAdded) {
    const idx = memoriesForMonth(key).indexOf(firstAdded);
    openStory(key, idx >= 0 ? idx : 0);
  }
});

let story = {
  index: 0,
  slides: [],
  start: 0,
  raf: 0,
  duration: 4600,
  mode: "timed",
  video: null,
  active: false,
  monthKey: null
};

async function openStory(monthKey, startAt = 0) {
  await memoriesReady;
  const key = monthKey || MONTH_KEYS[0];
  story.monthKey = key;
  const list = memoriesForMonth(key);
  story.slides = list.length ? list.slice() : [{ empty: true, monthKey: key }];
  story.index = Math.max(0, Math.min(story.slides.length - 1, startAt));
  story.active = true;

  storyEnd.classList.remove("is-on");
  storyEnd.setAttribute("aria-hidden", "true");
  const endSub = $("#storyEndSub");
  if (endSub) endSub.textContent = `${monthNameOf(key)} · highlights`;
  storyEl.classList.add("is-on");
  storyEl.setAttribute("aria-hidden", "false");

  storyBars.innerHTML = story.slides.map(() => `<span class="sbar"><i></i></span>`).join("");
  renderSlide();
}

function stopMedia() {
  const v = storyStage.querySelector("video");
  if (v) {
    v.pause();
    v.removeAttribute("src");
    v.load();
  }
  story.video = null;
  story.mode = "timed";
  storySound.hidden = true;
}

function wantSound(show) {
  if (!show) { storySound.hidden = true; return; }
  const v = story.video;
  if (v && !v.muted) { storySound.hidden = true; return; }
  storySound.hidden = false;
}

function renderSlide() {
  stopMedia();
  const s = story.slides[story.index];

  if (s.empty) {
    const key = s.monthKey || story.monthKey;
    storyStage.innerHTML = `
      <div class="slide is-on">
        <div class="ph">
          <div>
            <div class="script">no highlights yet</div>
            <p>nothing saved for ${monthNameOf(key)}<br>tap &ldquo;＋ add&rdquo; below<br>photos or videos · up to ${MAX_MEMORIES}</p>
          </div>
        </div>
      </div>`;
    storyDate.textContent = monthNameOf(key);
    storyCount.textContent = "1 / 1";
    story.mode = "timed";
    story.duration = 4600;
  } else {
    const d = s.date ? new Date(s.date) : null;
    storyDate.textContent = d && !isNaN(d.getTime())
      ? d.toLocaleDateString(undefined, { month: "short", year: "numeric" })
      : monthNameOf(story.monthKey);
    storyCount.textContent = `${story.index + 1} / ${story.slides.length}`;

    if (s.kind === "video") {
      story.mode = "video";
      storyStage.innerHTML = `<div class="slide is-on"><video class="mem-video" src="${srcOf(s)}" playsinline webkit-playsinline preload="metadata"></video></div>`;
      const v = storyStage.querySelector("video");
      story.video = v;

      const startVideo = () => {
        const p = v.play();
        if (p && p.catch) {
          p.catch(() => {
            v.muted = true;
            wantSound(true);
            v.play().catch(() => { /* user can tap next */ });
          });
        }
        wantSound(v.muted);
      };

      v.addEventListener("ended", () => { if (story.active) nextSlide(); });
      v.addEventListener("volumechange", () => wantSound(v.muted));
      v.addEventListener("loadedmetadata", startVideo, { once: true });
      if (v.readyState >= 1) startVideo();
    } else {
      story.mode = "timed";
      story.duration = 4600;
      storyStage.innerHTML = `<div class="slide is-on"><img src="${srcOf(s)}" alt="memory"></div>`;
    }
  }

  $$(".sbar", storyBars).forEach((b, i) => {
    b.firstElementChild.style.width = i < story.index ? "100%" : "0%";
  });

  cancelAnimationFrame(story.raf);
  story.start = performance.now();
  tickStory();
}

function tickStory() {
  if (!story.active) return;

  const bar = $$(".sbar", storyBars)[story.index];
  let p = 0;

  if (story.mode === "video") {
    const v = story.video;
    if (v && v.duration) p = Math.min(1, v.currentTime / v.duration);
  } else {
    p = Math.min(1, (performance.now() - story.start) / story.duration);
    if (p >= 1) {
      if (story.index >= story.slides.length - 1) showEnd();
      else nextSlide();
      return;
    }
  }

  if (bar) bar.firstElementChild.style.width = (p * 100) + "%";
  story.raf = requestAnimationFrame(tickStory);
}

function showEnd() {
  cancelAnimationFrame(story.raf);
  stopMedia();
  const bars = $$(".sbar", storyBars);
  bars.forEach((b) => { b.firstElementChild.style.width = "100%"; });
  storyEnd.classList.add("is-on");
  storyEnd.setAttribute("aria-hidden", "false");
  heartRain(14);
}

function nextSlide() {
  if (story.index >= story.slides.length - 1) { showEnd(); return; }
  story.index++;
  renderSlide();
}

function prevSlide() {
  if (story.index === 0) { renderSlide(); return; }
  story.index--;
  renderSlide();
}

function closeStory() {
  story.active = false;
  cancelAnimationFrame(story.raf);
  stopMedia();
  storyEnd.classList.remove("is-on");
  storyEnd.setAttribute("aria-hidden", "true");
  storyEl.classList.remove("is-on");
  storyEl.setAttribute("aria-hidden", "true");
}

$("#storyReplay").addEventListener("click", () => openStory(story.monthKey, 0));
$("#storyExit").addEventListener("click", () => {
  // exit from the memories end screen takes you all the way back to the dashboard
  closeStory();
  closeSheet();
});

storySound.addEventListener("click", () => {
  const v = story.video;
  if (!v) return;
  v.muted = false;
  v.play().catch(() => {});
  storySound.hidden = true;
});

$("#storyClose").addEventListener("click", closeStory);
$("#zonePrev").addEventListener("click", prevSlide);
$("#zoneNext").addEventListener("click", nextSlide);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (story.active) closeStory();
    else if (sheet.classList.contains("is-on")) closeSheet();
    return;
  }
  if (!story.active) return;
  if (e.key === "ArrowRight") nextSlide();
  if (e.key === "ArrowLeft") prevSlide();
});

/* ------------------------------------------------------------
   6. LITTLE JOYS — sparkle trail, shooting stars, hearts
   ------------------------------------------------------------ */

const sparkLayer = $("#sparkLayer");
let lastSpark = 0;

function spawnSpark(x, y) {
  if (reduceMotion) return;
  const now = performance.now();
  if (now - lastSpark < 26) return;
  lastSpark = now;
  const s = document.createElement("span");
  s.className = "spark";
  const ang = Math.random() * Math.PI * 2;
  const dist = 14 + Math.random() * 30;
  s.style.left = x + "px";
  s.style.top = y + "px";
  s.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
  s.style.setProperty("--dy", (Math.sin(ang) * dist - 12).toFixed(1) + "px");
  s.style.setProperty("--s", (0.45 + Math.random() * 0.85).toFixed(2));
  s.addEventListener("animationend", () => s.remove(), { once: true });
  sparkLayer.appendChild(s);
}

function introPoint(e) {
  const r = intro.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

intro.addEventListener("pointermove", (e) => {
  const p = introPoint(e);
  spawnSpark(p.x, p.y);
});

intro.addEventListener("pointerdown", (e) => {
  const p = introPoint(e);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const s = document.createElement("span");
    s.className = "spark";
    s.style.left = p.x + "px";
    s.style.top = p.y + "px";
    s.style.setProperty("--dx", (Math.cos(a) * (26 + Math.random() * 16)).toFixed(1) + "px");
    s.style.setProperty("--dy", (Math.sin(a) * (26 + Math.random() * 16)).toFixed(1) + "px");
    s.style.setProperty("--s", (0.7 + Math.random() * 0.9).toFixed(2));
    s.addEventListener("animationend", () => s.remove(), { once: true });
    sparkLayer.appendChild(s);
  }
});

/* tiny hearts drifting behind the month words */
const SHEET_LOVE_GLYPHS = ["♡", "♥", "✦", "❥", "·"];
const SHEET_LOVE_COLORS = ["#c7aef7", "#e3d4ff", "#f0c9e6", "#a98be8"];

function buildSheetLove() {
  const layer = $("#sheetLove");
  if (!layer) return;
  layer.innerHTML = "";
  for (let i = 0; i < 16; i++) {
    const s = document.createElement("span");
    s.className = "love-bit";
    s.textContent = SHEET_LOVE_GLYPHS[i % SHEET_LOVE_GLYPHS.length];
    s.style.setProperty("--top", (4 + Math.random() * 92).toFixed(1) + "%");
    s.style.setProperty("--left", (3 + Math.random() * 94).toFixed(1) + "%");
    s.style.setProperty("--sz", (8 + Math.random() * 12).toFixed(0) + "px");
    s.style.setProperty("--c", SHEET_LOVE_COLORS[i % SHEET_LOVE_COLORS.length]);
    s.style.setProperty("--op", (0.14 + Math.random() * 0.18).toFixed(2));
    s.style.setProperty("--dur", (7 + Math.random() * 8).toFixed(1) + "s");
    s.style.setProperty("--delay", (-Math.random() * 14).toFixed(1) + "s");
    s.style.setProperty("--dx", ((Math.random() - 0.5) * 30).toFixed(0) + "px");
    s.style.setProperty("--rot", ((Math.random() - 0.5) * 50).toFixed(0) + "deg");
    layer.appendChild(s);
  }
}

/* occasional shooting star across the intro sky */
function shootingStar() {
  if (reduceMotion) return;
  const star = document.createElement("span");
  star.className = "shoot";
  star.style.top = 6 + Math.random() * 34 + "%";
  star.style.animationDuration = (1.2 + Math.random() * 0.9).toFixed(2) + "s";
  star.addEventListener("animationend", () => star.remove(), { once: true });
  sparkLayer.appendChild(star);
}
function starLoop() {
  setTimeout(() => {
    if (!intro.classList.contains("is-gone")) shootingStar();
    starLoop();
  }, 5200 + Math.random() * 6500);
}

/* hearts floating up, for celebrations */
function heartRain(count = 16) {
  if (reduceMotion) return;
  const wrap = document.createElement("div");
  wrap.className = "heart-rain";
  const glyphs = ["♡", "♥", "♡", "✦"];
  const colors = ["#c7aef7", "#e3d4ff", "#a98be8", "#d9c6ff", "#ffffff"];
  for (let i = 0; i < count; i++) {
    const h = document.createElement("span");
    h.className = "rain-heart";
    h.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    h.style.left = (2 + Math.random() * 96) + "%";
    h.style.setProperty("--sz", (11 + Math.random() * 24).toFixed(1) + "px");
    h.style.setProperty("--c", colors[Math.floor(Math.random() * colors.length)]);
    h.style.setProperty("--dur", (3.4 + Math.random() * 2.6).toFixed(2) + "s");
    h.style.setProperty("--delay", (Math.random() * 0.7).toFixed(2) + "s");
    h.style.setProperty("--dx", ((Math.random() - 0.5) * 90).toFixed(0) + "px");
    h.style.setProperty("--rot", ((Math.random() - 0.5) * 70).toFixed(0) + "deg");
    wrap.appendChild(h);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 7000);
}

/* 3D tilt + moving glare on the month tiles */
function enableTilt(tile) {
  if (reduceMotion) return;
  const glare = tile.querySelector(".mt-glare");
  const MAX = 9;
  let raf = 0;
  let next = null;

  function apply() {
    raf = 0;
    if (!next) return;
    const r = tile.getBoundingClientRect();
    const px = (next.x - r.left) / r.width;
    const py = (next.y - r.top) / r.height;
    const rx = ((0.5 - py) * MAX).toFixed(2);
    const ry = ((px - 0.5) * MAX).toFixed(2);
    tile.style.setProperty("--rx", rx + "deg");
    tile.style.setProperty("--ry", ry + "deg");
    if (glare) {
      glare.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      glare.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
    }
  }

  tile.addEventListener("pointermove", (e) => {
    next = { x: e.clientX, y: e.clientY };
    tile.classList.add("is-tilting");
    if (!raf) raf = requestAnimationFrame(apply);
  });

  function release() {
    next = null;
    tile.classList.remove("is-tilting");
    tile.style.setProperty("--rx", "0deg");
    tile.style.setProperty("--ry", "0deg");
  }
  tile.addEventListener("pointerleave", release);
  tile.addEventListener("pointercancel", release);
  tile.addEventListener("blur", release);
}

/* tap the ∞ — a small secret, just between you two */
const infinityEl = $(".infinity");
const WHISPERS = [
  "still you. always you.",
  "one year down, forever to go.",
  "i'd pick you again. every time.",
  "you are my favourite place.",
  "here's to a thousand more months."
];
let whisperTimer = 0;

function showWhisper(text) {
  let w = $(".whisper");
  if (w) w.remove();
  w = document.createElement("div");
  w.className = "whisper";
  w.textContent = text;
  document.body.appendChild(w);
  requestAnimationFrame(() => w.classList.add("is-on"));
  clearTimeout(whisperTimer);
  whisperTimer = setTimeout(() => {
    w.classList.remove("is-on");
    setTimeout(() => w.remove(), 450);
  }, 2600);
}

infinityEl.addEventListener("click", () => {
  heartRain(12);
  showWhisper(WHISPERS[Math.floor(Math.random() * WHISPERS.length)]);
  if (navigator.vibrate) navigator.vibrate(8);
});

/* ------------------------------------------------------------
   7. BOOT
   ------------------------------------------------------------ */

function boot() {
  resize(true);
  requestAnimationFrame(drawHeart);

  buildMonths();
  fillLetter();
  watchLetter();
  buildSheetLove();
  starLoop();
}

let resizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resize(false);
  }, 160);
});

window.addEventListener("orientationchange", () => setTimeout(() => resize(false), 240));

boot();
