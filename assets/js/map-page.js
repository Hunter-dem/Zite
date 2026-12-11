import { levels, area, world, towns } from "./map-tiles.js";

const mapWait = document.getElementById("map-wait");
const TOTAL = levels.length;

function failWait(err) {
  const box = document.getElementById("map-wait");
  if (!box) return;
  box.classList.remove("is-hidden");
  box.innerHTML = `<p>карта не открылась</p><span style="max-width:440px;text-align:center;line-height:1.6">${String(err).slice(0, 220)}</span>`;
}

if (typeof L === "undefined") {
  failWait("библиотека карты не загрузилась, обнови страницу");
  throw new Error("leaflet missing");
}

const note = document.getElementById("wait-note");
if (note) note.textContent = "связи · реки · города";

// ---------------------------------------------------------------------------
// сеть дорог: каждый город связан с ближайшими соседями кривыми
// ---------------------------------------------------------------------------

function mulberry32(a) {
  a >>>= 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(4242);

const NEAR = towns.map((t, i) => {
  const list = [];
  for (let j = 0; j < towns.length; j++) {
    if (j === i) continue;
    list.push([Math.hypot(towns[j][1] - t[1], towns[j][2] - t[2]), j]);
  }
  list.sort((a, b) => a[0] - b[0]);
  const want = t[3] >= 2 ? 4 : 3;
  return list.slice(0, want).map(([, j]) => j);
});

const ROADS = [];
const seen = new Set();
towns.forEach((t, i) => {
  for (const j of NEAR[i]) {
    const key = i < j ? i + ":" + j : j + ":" + i;
    if (seen.has(key)) continue;
    seen.add(key);
    const other = towns[j];
    const dx = other[1] - t[1];
    const dy = other[2] - t[2];
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    const bend = (rnd() - 0.5) * len * 0.28;
    const mid = [(t[1] + other[1]) / 2 + nx * bend, (t[2] + other[2]) / 2 + ny * bend];
    ROADS.push({ a: [t[1], t[2]], c: mid, b: [other[1], other[2]], big: t[3] >= 2 || other[3] >= 2 });
  }
});

// ---------------------------------------------------------------------------
// две реки: плавные кривые, созданные из контрольных точек
// ---------------------------------------------------------------------------

const RIVER_DEFS = [
  { width: 900, seed: 11 },
  { width: 760, seed: 29 }
];

function noise1(seed) {
  const r = mulberry32(seed);
  const vals = Array.from({ length: 256 }, () => r());
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = vals[i & 255];
    const b = vals[(i + 1) & 255];
    const s = f * f * (3 - 2 * f);
    return a + (b - a) * s;
  };
}

const RIVERS = RIVER_DEFS.map((def) => {
  const n = noise1(def.seed);
  const pts = [];
  const cx = (area.left + area.right) / 2;
  const cy = (area.bottom + area.top) / 2;
  const angle = def.seed === 11 ? 0.55 : -0.35;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const half = def.width;
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = -1 + (2 * i) / steps;
    const wobble = (n(t * 2.4 + 10) - 0.5) * 320 + (n(t * 6.1 + 40) - 0.5) * 110;
    const along = t * half;
    const x = cx + along * ca - wobble * sa;
    const y = cy + along * sa + wobble * ca;
    pts.push([x, y]);
  }
  return pts;
});

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -3,
  maxZoom: TOTAL - 1,
  zoomSnap: 0.25,
  zoomDelta: 0.5,
  zoomAnimation: false,
  fadeAnimation: false,
  markerZoomAnimation: false,
  attributionControl: false,
  zoomControl: false,
  doubleClickZoom: true,
  preferCanvas: true,
  inertia: true,
  wheelPxPerZoomLevel: 110
});

map.fitBounds([
  [area.bottom, area.left],
  [area.top, area.right]
]);
window.setTimeout(() => map.invalidateSize(), 40);

const layers = levels.map((level) => {
  const group = L.layerGroup();
  const n = level.tiles.length;
  for (let ty = 0; ty < n; ty++) {
    for (let tx = 0; tx < n; tx++) {
      const bounds = [
        [area.bottom + ty * level.size, area.left + tx * level.size],
        [area.bottom + (ty + 1) * level.size, area.left + (tx + 1) * level.size]
      ];
      group.addLayer(L.imageOverlay(level.tiles[ty][tx], bounds, { interactive: false, keepBuffer: 1 }));
    }
  }
  return group;
});

let readyShown = false;
function markReady() {
  if (readyShown) return;
  readyShown = true;
  mapWait?.classList.add("is-hidden");
  document.getElementById("map")?.classList.add("is-ready");
}

let zoomLevel = -1;
function syncLevel() {
  const want = Math.max(0, Math.min(TOTAL - 1, Math.round(map.getZoom())));
  if (want === zoomLevel && map.hasLayer(layers[zoomLevel])) return;
  zoomLevel = want;
  layers.forEach((g, i) => {
    const vis = i === want;
    if (vis && !map.hasLayer(g)) map.addLayer(g);
    if (!vis && map.hasLayer(g)) map.removeLayer(g);
  });
}

// ---------------------------------------------------------------------------
// векторный слой: реки, дороги, города, сетка и подписи координат
// ---------------------------------------------------------------------------

const symCanvas = L.DomUtil.create("canvas", "town-layer");
const ctx = symCanvas.getContext("2d");
map.getPanes().overlayPane.appendChild(symCanvas);
symCanvas.style.zIndex = "420";

const SYMS = {
  3: { size: 132, core: 0.09, w: 54 },
  2: { size: 64, core: 0.14, w: 26 },
  1: { size: 26, core: 0.3, w: 7 }
};
const symbolCache = {};
const glowImg = {};

async function loadSym(kind) {
  const name = kind === 3 ? "city" : kind === 2 ? "town" : "village";
  const res = await fetch(`./assets/map/sym-${name}.json`);
  if (!res.ok) throw new Error("нет символа " + name);
  const bin = await res.json();
  const cv = document.createElement("canvas");
  cv.width = bin.size;
  cv.height = bin.size;
  const c2 = cv.getContext("2d");
  const img = c2.createImageData(cv.width, cv.height);
  for (let i = 0; i < bin.data.length; i++) {
    const o = i * 4;
    const v = bin.data[i] / 255;
    img.data[o] = 255;
    img.data[o + 1] = 214 + 40 * v;
    img.data[o + 2] = 140 + 80 * v;
    img.data[o + 3] = Math.min(255, v * v * 255);
  }
  c2.putImageData(img, 0, 0);
  return cv;
}

const LABEL = { 3: { min: -99 }, 2: { min: -0.6 }, 1: { min: 0.6 } };

function toScreen(lat, lng, view, off) {
  const center = map.getCenter();
  return {
    x: lng - center.lng + view.x / 2 - off.x,
    y: lat - center.lat + view.y / 2 - off.y
  };
}

function drawScene() {
  const view = map.getSize();
  const org = map.containerPointToLayerPoint([0, 0]);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.round(view.x * dpr);
  const H = Math.round(view.y * dpr);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, symCanvas.width || W, symCanvas.height || H);
  if (symCanvas.width !== W || symCanvas.height !== H) {
    symCanvas.width = W;
    symCanvas.height = H;
    symCanvas.style.width = view.x + "px";
    symCanvas.style.height = view.y + "px";
  }
  L.DomUtil.setPosition(symCanvas, org);
  const gr = symCanvas.getBoundingClientRect();
  const mr = map.getContainer().getBoundingClientRect();
  const off = { x: Math.round(gr.left - mr.left), y: Math.round(gr.top - mr.top) };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, view.x, view.y);

  const z = map.getZoom();
  const zoomK = Math.min(4, Math.max(0.7, 2 ** (z - 0.2)));

  // реки
  for (const pts of RIVERS) {
    const path = [];
    for (const [x, y] of pts) {
      const p = toScreen(y, x, view, off);
      path.push(p);
    }
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length - 1; i++) {
      const mx = (path[i].x + path[i + 1].x) / 2;
      const my = (path[i].y + path[i + 1].y) / 2;
      ctx.quadraticCurveTo(path[i].x, path[i].y, mx, my);
    }
    const last = path[path.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(21, 53, 102, 0.85)";
    ctx.lineWidth = 2.6 * zoomK;
    ctx.stroke();
    ctx.strokeStyle = "rgba(46, 96, 168, 0.35)";
    ctx.lineWidth = 0.9 * zoomK;
    ctx.stroke();
  }

  // дороги
  for (const road of ROADS) {
    const a = toScreen(road.a[1], road.a[0], view, off);
    const c = toScreen(road.c[1], road.c[0], view, off);
    const b = toScreen(road.b[1], road.b[0], view, off);
    if (Math.max(a.x, c.x, b.x) < -60 || Math.min(a.x, c.x, b.x) > view.x + 60) continue;
    if (Math.max(a.y, c.y, b.y) < -60 || Math.min(a.y, c.y, b.y) > view.y + 60) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(c.x, c.y, b.x, b.y);
    ctx.lineCap = "round";
    ctx.strokeStyle = road.big ? "rgba(255, 170, 51, 0.34)" : "rgba(255, 170, 51, 0.2)";
    ctx.lineWidth = (road.big ? 1.5 : 1) * zoomK;
    ctx.stroke();
  }

  // города
  for (const [name, x, y, kind] of towns) {
    const p = toScreen(y, x, view, off);
    const d = Math.max(SYMS[kind].w, SYMS[kind].size * SYMS[kind].core * zoomK * 2);
    const g = glowImg[kind];
    if (g && g.complete) {
      const gs = d * 3.4;
      ctx.globalAlpha = kind === 3 ? 0.75 : kind === 2 ? 0.5 : 0.3;
      ctx.drawImage(g, p.x - gs / 2, p.y - gs / 2, gs, gs);
      ctx.globalAlpha = 1;
    }
    const spr = symbolCache[kind];
    if (spr) {
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(spr, p.x - d / 2, p.y - d / 2, d, d);
      ctx.globalCompositeOperation = "source-over";
    }
    if (kind === 1) {
      ctx.fillStyle = "#ffe9bd";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (z < LABEL[kind].min) continue;
    const city = kind === 3;
    ctx.font = city ? "600 15px Oswald, sans-serif" : kind === 2 ? "500 12px Oswald, sans-serif" : "400 10px Oswald, sans-serif";
    ctx.letterSpacing = city ? "2px" : "0.6px";
    const text = city ? name.toUpperCase() : name;
    ctx.lineWidth = city ? 3.4 : 2.6;
    ctx.strokeStyle = "rgba(20, 18, 14, 0.95)";
    ctx.strokeText(text, p.x + d / 2 + 3, p.y + 4);
    ctx.fillStyle = city ? "#ffe9b8" : kind === 2 ? "rgba(246, 240, 214, 0.94)" : "rgba(214, 220, 198, 0.82)";
    ctx.fillText(text, p.x + d / 2 + 3, p.y + 4);
    ctx.letterSpacing = "0px";
  }

  drawHud(view, dpr);
}

function drawHud(view, dpr) {
  const cell = 128;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = "rgba(126, 206, 214, 0.1)";
  ctx.lineWidth = 1;
  const startX = ((view.x / 2) % cell) | 0;
  const startY = ((view.y / 2) % cell) | 0;
  ctx.beginPath();
  for (let x = startX; x < view.x; x += cell) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, view.y);
  }
  for (let y = startY; y < view.y; y += cell) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(view.x, y + 0.5);
  }
  ctx.stroke();
  ctx.font = "400 10px 'IBM Plex Mono', monospace";
  ctx.fillStyle = "rgba(126, 206, 214, 0.42)";
  const c = map.getCenter();
  for (let x = startX; x < view.x - 30; x += cell) {
    const wx = Math.round((c.lng + x - view.x / 2) / 2);
    ctx.fillText(String(wx).padStart(4, "0"), x + 4, view.y - 10);
  }
  for (let y = startY; y < view.y - 20; y += cell) {
    const wy = Math.round((c.lat + y - view.y / 2) / 2);
    ctx.fillText(String(wy).padStart(4, "0"), 6, y + 14);
  }
}

function redraw() {
  try {
    drawScene();
  } catch (err) {
    failWait("отрисовка: " + (err.message || err));
  }
}

async function boot() {
  for (const k of [1, 2, 3]) {
    symbolCache[k] = await loadSym(k);
    glowImg[k] = new Image();
    glowImg[k].src = `./assets/map/glow-${k === 3 ? "city" : k === 2 ? "town" : "village"}.png`;
  }
  redraw();
  markReady();
}

syncLevel();
map.on("move zoom resize", redraw);
map.on("zoomend", syncLevel);
map.on("moveend", redraw);
map.on("resize", () => map.invalidateSize());

const coord = document.querySelector(".map-coord-live");
map.on("mousemove", (e) => {
  if (!coord) return;
  coord.textContent = `x ${Math.round(e.latlng.lng / 2)} / y ${Math.round(e.latlng.lat / 2)}`;
});

const zoomValue = document.querySelector(".zoom-value");
function syncZoomLabel() {
  if (zoomValue) zoomValue.textContent = `${map.getZoom().toFixed(2)}×`;
}
syncZoomLabel();
map.on("zoomend", syncZoomLabel);

document.querySelector(".zoom-in")?.addEventListener("click", () => map.zoomIn(0.5));
document.querySelector(".zoom-out")?.addEventListener("click", () => map.zoomOut(0.5));
document.querySelector(".zoom-reset")?.addEventListener("click", () => map.fitBounds([
  [area.bottom, area.left],
  [area.top, area.right]
]));

const search = document.querySelector(".map-search input");
search?.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const q = search.value.trim().toLowerCase();
  if (!q) return;
  const town = towns.find((t) => t[0].startsWith(q));
  if (town) map.setView([town[2], town[1]], Math.min(TOTAL - 1, 1));
});

void world;
window.__theater = { map, towns, layers, roads: ROADS, rivers: RIVERS };

boot().catch((err) => failWait(err.message || err));
