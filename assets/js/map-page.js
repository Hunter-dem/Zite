import { levels, area, background, towns } from "./map-tiles.js";

const mapWait = document.getElementById("map-wait");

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

// ---------------------------------------------------------------------------
// сеть дорог: каждый город связан с ближайшими соседями изогнутыми трассами
// ---------------------------------------------------------------------------

const NEAR = towns.map((t, i) => {
  const list = [];
  for (let j = 0; j < towns.length; j++) {
    if (j === i) continue;
    list.push([Math.hypot(towns[j][1] - t[1], towns[j][2] - t[2]), j]);
  }
  list.sort((a, b) => a[0] - b[0]);
  return list.slice(0, t[3] >= 2 ? 4 : 3).map(([, j]) => j);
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
    const bend = (rnd() - 0.5) * len * 0.26;
    ROADS.push({
      a: [t[1], t[2]],
      c: [(t[1] + other[1]) / 2 + (-dy / len) * bend, (t[2] + other[2]) / 2 + (dx / len) * bend],
      b: [other[1], other[2]],
      big: t[3] >= 2 || other[3] >= 2
    });
  }
});

// ---------------------------------------------------------------------------
// две реки: извилистые линии через весь регион
// ---------------------------------------------------------------------------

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

const cx = (area.left + area.right) / 2;
const cy = (area.bottom + area.top) / 2;
const halfW = area.width * 0.56;
const halfH = area.height * 0.56;

const RIVERS = [
  { seed: 11, horiz: false, o: -0.18 },
  { seed: 29, horiz: false, o: 0.22 }
].map((def) => {
  const n = noise1(def.seed);
  const pts = [];
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const t = -1 + (2 * i) / steps;
    const a = n(t * 2.1 + 10) - 0.5;
    const b = n(t * 5.4 + 40) - 0.5;
    const off = a * 0.8 + b * 0.2;
    pts.push([cx + def.o * area.width + off * area.width * 0.18, cy + t * halfH]);
  }
  return pts;
});

// ---------------------------------------------------------------------------
// карта
// ---------------------------------------------------------------------------

const areaBounds = [
  [area.bottom, area.left],
  [area.top, area.right]
];

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -1,
  maxZoom: 3,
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
  wheelPxPerZoomLevel: 120
});

map.setView([(area.bottom + area.top) / 2, (area.left + area.right) / 2], -1);
window.setTimeout(() => {
  map.invalidateSize();
  fitAll();
}, 60);

const tileLayer = L.imageOverlay(levels[0].tiles[0][0], areaBounds, {
  interactive: false,
  className: "ground",
  opacity: 1
});
tileLayer.addTo(map);

L.rectangle(areaBounds, {
  stroke: true,
  color: "rgba(126, 206, 214, 0.28)",
  weight: 1,
  fill: false,
  interactive: false
}).addTo(map);

map.setMaxBounds(L.latLngBounds(areaBounds).pad(0.25));

function fitAll() {
  const size = map.getSize();
  if (size.x < 200 || size.y < 200) { map.setView([(area.bottom + area.top) / 2, (area.left + area.right) / 2], -1, { animate: false }); redraw(); return; }
  const pad = 28;
  const zx = Math.log2((size.x - pad * 2) / area.width);
  const zy = Math.log2((size.y - pad * 2) / area.height);
  const z = Math.min(zx, zy);
  map.setView([(area.bottom + area.top) / 2, (area.left + area.right) / 2], z, { animate: false });
  redraw();
}

let readyShown = false;
function markReady() {
  if (readyShown) return;
  readyShown = true;
  mapWait?.classList.add("is-hidden");
  document.getElementById("map")?.classList.add("is-ready");
}

// ---------------------------------------------------------------------------
// векторный слой: реки, дороги, города, сетка и координаты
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

const LABEL = { 3: 0, 2: 0, 1: 0.4 };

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

  const c = map.getCenter();
  const toScreen = (x, y) => ({ x: x - c.lng + view.x / 2 - off.x, y: y - c.lat + view.y / 2 - off.y });
  const z = map.getZoom();
  const zoomK = Math.min(4, Math.max(0.8, 2 ** z));

  for (const pts of RIVERS) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const p = toScreen(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(21, 53, 102, 0.8)";
    ctx.lineWidth = 2.4 * zoomK;
    ctx.stroke();
    ctx.strokeStyle = "rgba(52, 104, 176, 0.3)";
    ctx.lineWidth = 0.8 * zoomK;
    ctx.stroke();
  }

  for (const road of ROADS) {
    const a = toScreen(road.a[0], road.a[1]);
    const ctrl = toScreen(road.c[0], road.c[1]);
    const b = toScreen(road.b[0], road.b[1]);
    if (Math.max(a.x, ctrl.x, b.x) < -40 || Math.min(a.x, ctrl.x, b.x) > view.x + 40) continue;
    if (Math.max(a.y, ctrl.y, b.y) < -40 || Math.min(a.y, ctrl.y, b.y) > view.y + 40) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
    ctx.lineCap = "round";
    ctx.strokeStyle = road.big ? "rgba(255, 170, 51, 0.36)" : "rgba(255, 170, 51, 0.2)";
    ctx.lineWidth = (road.big ? 1.5 : 1) * zoomK;
    ctx.stroke();
  }

  for (const [name, x, y, kind] of towns) {
    const p = toScreen(x, y);
    if (p.x < -80 || p.y < -80 || p.x > view.x + 80 || p.y > view.y + 80) continue;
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
      ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    if (z < LABEL[kind]) continue;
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
  ctx.strokeStyle = "rgba(126, 206, 214, 0.09)";
  ctx.lineWidth = 1;
  const startX = Math.round(view.x / 2) % cell;
  const startY = Math.round(view.y / 2) % cell;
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
  ctx.fillStyle = "rgba(126, 206, 214, 0.4)";
  const cc = map.getCenter();
  for (let x = startX; x < view.x - 30; x += cell) {
    ctx.fillText(String(Math.round(cc.lng + x - view.x / 2)).padStart(4, "0"), x + 4, view.y - 10);
  }
  for (let y = startY; y < view.y - 20; y += cell) {
    ctx.fillText(String(Math.round(cc.lat + y - view.y / 2)).padStart(4, "0"), 6, y + 14);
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
  fitAll();
  markReady();
}

map.on("move zoom resize", redraw);
map.on("moveend", redraw);
map.on("zoomend", redraw);
map.on("resize", () => {
  map.invalidateSize();
  redraw();
});

const coord = document.querySelector(".map-coord-live");
map.on("mousemove", (e) => {
  if (!coord) return;
  coord.textContent = `x ${Math.round(e.latlng.lng)} / y ${Math.round(e.latlng.lat)}`;
});

const zoomValue = document.querySelector(".zoom-value");
function syncZoomLabel() {
  if (zoomValue) zoomValue.textContent = `${map.getZoom().toFixed(2)}×`;
}
syncZoomLabel();
map.on("zoomend", syncZoomLabel);

document.querySelector(".zoom-in")?.addEventListener("click", () => map.zoomIn(0.5));
document.querySelector(".zoom-out")?.addEventListener("click", () => map.zoomOut(0.5));
document.querySelector(".zoom-reset")?.addEventListener("click", fitAll);

const search = document.querySelector(".map-search input");
search?.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const q = search.value.trim().toLowerCase();
  if (!q) return;
  const town = towns.find((t) => t[0].startsWith(q));
  if (town) map.setView([town[2], town[1]], 1);
});

void background;
window.__theater = { map, towns, roads: ROADS, rivers: RIVERS, area };

boot().catch((err) => failWait(err.message || err));
