import { generateTerrain, paintTerrain, heightAt, canvasToDataUrl } from "./terrain.js";

const SEED = 7;
const W = 2400;
const H = 1600;
const SCALE = 5.5;

const riverNames = [
  "велик", "морава", "жинец", "тула", "сорога", "бель", "плава", "донарь", "свет",
  "корсунь", "вырка", "нижний приток", "каменица", "чугун", "орех", "студень"
];

const prefix = ["кар", "вел", "дор", "сол", "бер", "рун", "тир", "гля", "мос", "зер", "коп", "вар", "скол", "жад", "ник", "реп", "свы", "бру", "гля", "хол", "чин", "усть", "лук", "чер"];
const suffix = ["инь", "овка", "ск", "ада", "ица", "га", "ово", "ень", "ары", "ица", "цы", "ино", "ох", "ичь", "ановка"];

function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildMap() {
  const data = generateTerrain({ width: W, height: H, scale: SCALE, seed: SEED });
  const rand = makeRng(SEED * 31);

  const towns = [];
  const used = new Set();
  let guard = 0;

  while (towns.length < 260 && guard++ < 20000) {
    const u = 0.04 + rand() * 0.92;
    const v = 0.05 + rand() * 0.9;
    const h = heightAt(data, u, v);
    if (h > 0.78 || h < 0.24) continue;

    const sizeRoll = rand();
    const size = sizeRoll > 0.965 ? 3 : sizeRoll > 0.84 ? 2 : 1;
    if (size === 3 && towns.filter((t) => t.size === 3).length >= 9) continue;
    if (size === 2 && towns.filter((t) => t.size === 2).length >= 48) continue;

    const x = Math.round(u * W);
    const y = Math.round(v * H);
    const tooClose = towns.some((t) => Math.hypot(t.x - x, t.y - y) < (size === 3 ? 260 : size === 2 ? 130 : 76));
    if (tooClose) continue;

    let name = prefix[Math.floor(rand() * prefix.length)] + suffix[Math.floor(rand() * suffix.length)];
    if (size === 3) name = `${prefix[Math.floor(rand() * prefix.length)]}${rand() > 0.5 ? "ов" : "ень"}${rand() > 0.5 ? "о" : "ы"}`;
    while (used.has(name)) name = name.replace(/(.)$/, rand() > 0.5 ? "$1и" : "$1о");
    used.add(name);

    towns.push({ name, x, y, size, u, v, h });
  }

  const rivers = [];
  const riverCount = 15;
  for (let i = 0; i < riverCount; i++) {
    let px = rand() * W;
    let py = rand() * H;
    const pts = [[px, py]];
    const dirX = (rand() - 0.5) * 0.6;
    const dirY = rand() * 1.2 + 0.4;
    const minH = heightAt(data, px / W, py / H);
    for (let step = 0; step < 180; step++) {
      px += dirX * 30 + (rand() - 0.5) * 14;
      py += dirY * 26 + (rand() - 0.5) * 10;
      if (px < 0 || py < 0 || px > W || py > H) break;
      const h = heightAt(data, px / W, py / H);
      if (h > minH + 0.02) {
        py -= 6;
        continue;
      }
      pts.push([px, py]);
    }
    if (pts.length > 12) rivers.push({ name: riverNames[i % riverNames.length], pts });
  }

  return { data, towns, rivers };
}

function drawMap(data, towns, rivers) {
  const canvas = document.createElement("canvas");
  paintTerrain(canvas, data, { relief: 7 });
  const ctx = canvas.getContext("2d");

  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  rivers.forEach((river) => {
    ctx.beginPath();
    river.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = "rgba(26, 40, 46, 0.85)";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = "rgba(96, 130, 138, 0.75)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "rgba(150, 186, 190, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  towns.forEach((town) => {
    const r = town.size === 3 ? 4 : town.size === 2 ? 3 : 2;
    ctx.beginPath();
    ctx.arc(town.x, town.y, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(8, 10, 10, 0.55)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(town.x, town.y, r, 0, Math.PI * 2);
    ctx.fillStyle = "#0b0e0d";
    ctx.fill();
    ctx.lineWidth = town.size === 3 ? 1.6 : 1.1;
    ctx.strokeStyle = town.size === 3 ? "#e6dcc0" : town.size === 2 ? "#cfd3c0" : "#a7ad9c";
    ctx.stroke();
  });

  return canvas;
}

const mapWait = document.getElementById("map-wait");
const imgEl = document.getElementById("terrain-img");

function setWaitStep(text) {
  const node = document.querySelector(".map-wait span");
  if (node) node.textContent = text;
}

function failWait(err) {
  const box = document.getElementById("map-wait");
  if (!box) return;
  box.classList.remove("is-hidden");
  box.innerHTML = `<p>карта не собралась</p><span style="max-width:420px;text-align:center;line-height:1.6">${String(err).slice(0, 220)}</span>`;
}

window.addEventListener("error", (e) => {
  console.error("map error", e.message);
});

const perfStart = performance.now();

const built = (() => {
  try {
    if (typeof L === "undefined") throw new Error("библиотека карты не загрузилась, обнови страницу");
    const map = buildMap();
    setWaitStep("поле высот готово · рисую карту");
    const painted = drawMap(map.data, map.towns, map.rivers);
    const url = canvasToDataUrl(painted, 0.85);
    setWaitStep(`карта нарисована за ${Math.round(performance.now() - perfStart)} мс · собираю слои`);
    return { ...map, url };
  } catch (err) {
    failWait(err);
    throw err;
  }
})();

const { url } = built;

imgEl.onload = () => {
  mapWait?.classList.add("is-hidden");
  document.getElementById("map")?.classList.add("is-ready");
};
imgEl.onerror = () => failWait("не удалось прочитать готовую карту");
imgEl.src = url;

const bounds = [[0, 0], [H, W]];

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -3,
  maxZoom: 4,
  zoomSnap: 0.25,
  zoomDelta: 0.5,
  wheelPxPerZoomLevel: 90,
  attributionControl: false,
  zoomControl: false,
  preferCanvas: true,
  inertia: true,
  doubleClickZoom: true
});

map.setView([H / 2, W / 2], -1);
window.setTimeout(() => map.invalidateSize(), 60);
L.imageOverlay(url, bounds, { interactive: false, opacity: 1, className: "terrain-overlay" }).addTo(map);

L.control.zoom({ position: "bottomright", zoomInTitle: "приблизить", zoomOutTitle: "отдалить" }).addTo(map);
L.control.scale({ position: "bottomleft", imperial: false, maxWidth: 140 }).addTo(map);


function labelClass(size) {
  return size === 3 ? "town-label is-city" : size === 2 ? "town-label is-town" : "town-label";
}

function labelOffset(size) {
  return size === 3 ? 11 : size === 2 ? 9 : 7.5;
}

const cityLayer = L.layerGroup();
const townLayer = L.layerGroup();
const villageLayer = L.layerGroup();

built.towns.forEach((town) => {
  const target = town.size === 3 ? cityLayer : town.size === 2 ? townLayer : villageLayer;
  const marker = L.circleMarker([town.y, town.x], {
    radius: town.size === 3 ? 4.2 : town.size === 2 ? 3.2 : 2.4,
    color: town.size === 3 ? "#f2e9cf" : town.size === 2 ? "#d7dbc8" : "#b3b8a8",
    weight: 1.2,
    fillColor: "#0a0c0b",
    fillOpacity: 0.9,
    interactive: false
  });
  target.addLayer(marker);

  const icon = L.divIcon({
    className: "town-label-wrap",
    html: `<span class="${labelClass(town.size)}" style="padding-left:${labelOffset(town.size)}px">${town.name}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0]
  });
  target.addLayer(L.marker([town.y, town.x], { icon, interactive: false, keyboard: false }));
});

function syncVisibility() {
  const z = map.getZoom();
  if (z >= 0.5) {
    if (!map.hasLayer(cityLayer)) map.addLayer(cityLayer);
    if (!map.hasLayer(townLayer)) map.addLayer(townLayer);
    if (!map.hasLayer(villageLayer)) map.addLayer(villageLayer);
  } else if (z >= -1) {
    if (!map.hasLayer(cityLayer)) map.addLayer(cityLayer);
    if (!map.hasLayer(townLayer)) map.addLayer(townLayer);
    if (map.hasLayer(villageLayer)) map.removeLayer(villageLayer);
  } else {
    if (!map.hasLayer(cityLayer)) map.addLayer(cityLayer);
    if (map.hasLayer(townLayer)) map.removeLayer(townLayer);
    if (map.hasLayer(villageLayer)) map.removeLayer(villageLayer);
  }
}

syncVisibility();
map.on("zoomend", syncVisibility);

const coord = document.querySelector(".map-coord-live");
map.on("mousemove", (e) => {
  if (!coord) return;
  const n = Math.round(e.latlng.lat);
  const eCoord = Math.round(e.latlng.lng);
  coord.textContent = `x ${eCoord} / y ${n}`;
});

const zoomValue = document.querySelector(".zoom-value");
function syncZoomLabel() {
  if (zoomValue) zoomValue.textContent = `${map.getZoom().toFixed(2)}×`;
}
syncZoomLabel();
map.on("zoomend", syncZoomLabel);

document.querySelector(".zoom-in")?.addEventListener("click", () => map.zoomIn(0.5));
document.querySelector(".zoom-out")?.addEventListener("click", () => map.zoomOut(0.5));
document.querySelector(".zoom-reset")?.addEventListener("click", () => map.setView([H / 2, W / 2], 0));

const search = document.querySelector(".map-search input");
search?.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const q = search.value.trim().toLowerCase();
  if (!q) return;
  const town = built.towns.find((t) => t.name.startsWith(q));
  if (town) map.setView([town.y, town.x], 1.5, { animate: true });
});

window.__theater = { map, towns: built.towns, bounds };
