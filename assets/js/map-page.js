import { levels, tileSize, scale, towns, world } from "./map-tiles.js";

const mapWait = document.getElementById("map-wait");
const TOTAL = levels.length;

function failWait(err) {
  const box = document.getElementById("map-wait");
  if (!box) return;
  box.classList.remove("is-hidden");
  box.innerHTML = `<p>карта не открылась</p><span style="max-width:440px;text-align:center;line-height:1.6">${String(err).slice(0, 220)}</span>`;
}

const note = document.getElementById("wait-note");
let planned = 0;
let loaded = 0;
function progress() {
  if (!note) return;
  const pct = planned ? Math.round((loaded / planned) * 100) : 0;
  note.textContent = `тайлы ${loaded} из ${planned} · ${pct}%`;
}

if (typeof L === "undefined") {
  failWait("библиотека карты не загрузилась, обнови страницу");
  throw new Error("leaflet missing");
}

const SYMS = {
  3: { file: "sym-city.json", size: 132, core: 0.09, a: 0.98, w: 54 },
  2: { file: "sym-town.json", size: 64, core: 0.14, a: 0.94, w: 26 },
  1: { file: "sym-village.json", size: 26, core: 0.3, a: 0.8, w: 7 }
};
const symbolCache = {};
const glowImg = {};

async function loadSym(spec) {
  const res = await fetch(`./assets/map/${spec.file}`);
  if (!res.ok) throw new Error("нет символа " + spec.file);
  const bin = await res.json();
  const cv = document.createElement("canvas");
  cv.width = bin.size;
  cv.height = bin.size;
  const c2 = cv.getContext("2d");
  const img = c2.createImageData(cv.width, cv.height);
  const alphas = bin.data;
  for (let i = 0; i < alphas.length; i++) {
    const o = i * 4;
    const v = alphas[i] / 255;
    img.data[o] = 255;
    img.data[o + 1] = 214 + 40 * v;
    img.data[o + 2] = 140 + 80 * v;
    img.data[o + 3] = Math.min(255, v * v * spec.a * 255);
  }
  c2.putImageData(img, 0, 0);
  return cv;
}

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

map.setView([world / 2, world / 2], 0);
window.setTimeout(() => map.invalidateSize(), 40);

const layers = levels.map((grid) => {
  const group = L.layerGroup();
  const n = grid.length;
  for (let ty = 0; ty < n; ty++) {
    for (let tx = 0; tx < n; tx++) {
      const size = world / n;
      const bounds = [
        [ty * size, tx * size],
        [(ty + 1) * size, (tx + 1) * size]
      ];
      group.addLayer(L.imageOverlay(grid[ty][tx], bounds, { interactive: false, keepBuffer: 1 }));
    }
  }
  return group;
});
planned = levels[0].length ** 2 + levels[1].length ** 2 + levels[2].length ** 2;
progress();

let readyShown = false;
function markReady() {
  if (readyShown) return;
  readyShown = true;
  mapWait?.classList.add("is-hidden");
  document.getElementById("map")?.classList.add("is-ready");
}

let zoomLevel = -1;

function currentLevel() {
  return Math.max(0, Math.min(TOTAL - 1, Math.round(map.getZoom())));
}

function syncLevel() {
  const want = currentLevel();
  if (want === zoomLevel && map.hasLayer(layers[zoomLevel])) return;
  zoomLevel = want;
  layers.forEach((g, i) => {
    const vis = i === want;
    if (vis && !map.hasLayer(g)) map.addLayer(g);
    if (!vis && map.hasLayer(g)) map.removeLayer(g);
  });
  loaded = layers[want].getLayers().length;
  progress();
}

const symCanvas = L.DomUtil.create("canvas", "town-layer");
const ctx = symCanvas.getContext("2d");
map.getPanes().overlayPane.appendChild(symCanvas);
symCanvas.style.zIndex = "420";

const LABEL = { 3: { min: -99 }, 2: { min: -0.6 }, 1: { min: 0.4 } };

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
  const dx = Math.round(gr.left - mr.left);
  const dy = Math.round(gr.top - mr.top);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, view.x, view.y);

  const z = map.getZoom();
  const c0 = map.getCenter();
  const scaleFactor = Math.min(5, Math.max(0.5, 2 ** (z - 0.3)));

  for (const [name, x, y, kind] of towns) {
    const px = x - c0.lng + view.x / 2 - dx;
    const py = y - c0.lat + view.y / 2 - dy;
    if (px < -70 || py < -70 || px > view.x + 70 || py > view.y + 70) continue;
    const base = SYMS[kind].size * SYMS[kind].core * scaleFactor * 2;
    const d = Math.max(SYMS[kind].w, base);
    const spr = symbolCache[kind];
    const g = glowImg[kind];
    if (g && g.complete) {
      const gs = d * 3.4;
      ctx.globalAlpha = kind === 3 ? 0.75 : kind === 2 ? 0.5 : 0.3;
      ctx.drawImage(g, px - gs / 2, py - gs / 2, gs, gs);
      ctx.globalAlpha = 1;
    }
    if (spr) {
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(spr, px - d / 2, py - d / 2, d, d);
      ctx.globalCompositeOperation = "source-over";
    }
    if (kind === 1) {
      ctx.fillStyle = "#ffe9bd";
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (z < LABEL[kind].min) continue;
    const city = kind === 3;
    ctx.font = city ? "600 15px Oswald, sans-serif" : kind === 2 ? "500 12px Oswald, sans-serif" : "400 10px Oswald, sans-serif";
    ctx.letterSpacing = city ? "2px" : "0.6px";
    const text = city ? name.toUpperCase() : name;
    ctx.lineWidth = city ? 3.4 : 2.6;
    ctx.strokeStyle = "rgba(28,24,16,0.94)";
    ctx.strokeText(text, px + d / 2 + 3, py + 4);
    ctx.fillStyle = city ? "#ffe9b8" : kind === 2 ? "rgba(246,240,214,0.94)" : "rgba(214,220,198,0.82)";
    ctx.fillText(text, px + d / 2 + 3, py + 4);
    ctx.letterSpacing = "0px";
  }

  drawHud(view, dpr);
}

function drawHud(view, dpr) {
  const cell = 128;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = "rgba(126,206,214,0.13)";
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
  ctx.fillStyle = "rgba(126,206,214,0.45)";
  const c = map.getCenter();
  for (let x = startX; x < view.x - 30; x += cell) {
    const wx = Math.round((c.lng + x - view.x / 2) / scale);
    ctx.fillText(String(wx).padStart(4, "0"), x + 4, view.y - 10);
  }
  for (let y = startY; y < view.y - 20; y += cell) {
    const wy = Math.round((c.lat + y - view.y / 2) / scale);
    ctx.fillText(String(wy).padStart(4, "0"), 6, y + 14);
  }
  ctx.font = "400 10px 'IBM Plex Mono', monospace";
  ctx.fillStyle = "rgba(126,206,214,0.35)";
  ctx.fillText("СЕКТОР", 8, 14);
}

function redraw() {
  try {
    drawScene();
  } catch (err) {
    failWait("отрисовка: " + (err.message || err));
  }
}

map.on("move zoom resize", redraw);

async function boot() {
  for (const k of [1, 2, 3]) {
    symbolCache[k] = await loadSym(SYMS[k]);
    glowImg[k] = new Image();
    glowImg[k].src = `./assets/map/glow-${k === 3 ? "city" : k === 2 ? "town" : "village"}.png`;
  }
  redraw();
  markReady();
}

syncLevel();
map.on("zoomstart", () => map.getContainer().classList.add("is-zooming"));
map.on("zoomend", () => {
  syncLevel();
  map.getContainer().classList.remove("is-zooming");
  redraw();
});
map.on("moveend", redraw);
map.on("resize", () => map.invalidateSize());

const coord = document.querySelector(".map-coord-live");
map.on("mousemove", (e) => {
  if (!coord) return;
  coord.textContent = `x ${Math.round(e.latlng.lng / scale)} / y ${Math.round(e.latlng.lat / scale)}`;
});

const zoomValue = document.querySelector(".zoom-value");
function syncZoomLabel() {
  if (zoomValue) zoomValue.textContent = `${map.getZoom().toFixed(2)}×`;
}
syncZoomLabel();
map.on("zoomend", syncZoomLabel);

document.querySelector(".zoom-in")?.addEventListener("click", () => map.zoomIn(0.5));
document.querySelector(".zoom-out")?.addEventListener("click", () => map.zoomOut(0.5));
document.querySelector(".zoom-reset")?.addEventListener("click", () => map.setView([world / 2, world / 2], 0));

const search = document.querySelector(".map-search input");
search?.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const q = search.value.trim().toLowerCase();
  if (!q) return;
  const town = towns.find((t) => t[0].startsWith(q));
  if (town) map.setView([town[2], town[1]], Math.min(TOTAL - 1, 1));
});

window.__theater = { map, towns, layers };

boot().catch((err) => failWait(err.message || err));
