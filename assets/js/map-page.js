import { towns as bakedTowns } from "./map-assets.js";

const W = 2400;
const H = 1600;

const mapWait = document.getElementById("map-wait");
const imgEl = document.getElementById("terrain-img");
const MAP_IMG = "./assets/map/terrain.jpg";

function setWaitStep(text) {
  const node = document.querySelector(".map-wait span");
  if (node) node.textContent = text;
}

function failWait(err) {
  const box = document.getElementById("map-wait");
  if (!box) return;
  box.classList.remove("is-hidden");
  box.innerHTML = `<p>карта не открылась</p><span style="max-width:440px;text-align:center;line-height:1.6">${String(err).slice(0, 220)}</span>`;
}

const towns = bakedTowns.map(([name, x, y, size]) => ({ name, x, y, size }));

const bootEl = document.getElementById("map-wait");
if (typeof L === "undefined") {
  failWait("библиотека карты не загрузилась, обнови страницу");
  throw new Error("leaflet missing");
}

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

const bounds = [[0, 0], [H, W]];
const overlay = L.imageOverlay(MAP_IMG, bounds, { interactive: false, opacity: 1, className: "terrain-overlay" }).addTo(map);

function ready() {
  mapWait?.classList.add("is-hidden");
  document.getElementById("map")?.classList.add("is-ready");
}

if (overlay.getElement()) {
  const el = overlay.getElement();
  if (el.complete) ready();
  else {
    el.addEventListener("load", ready, { once: true });
    el.addEventListener("error", () => failWait("карта рельефа не загрузилась"), { once: true });
  }
} else {
  overlay.once("load", ready);
}

L.control.zoom({ position: "bottomright", zoomInTitle: "приблизить", zoomOutTitle: "отдалить" }).addTo(map);
L.control.scale({ position: "bottomleft", imperial: false, maxWidth: 140 }).addTo(map);

const cityLayer = L.layerGroup();
const townLayer = L.layerGroup();
const villageLayer = L.layerGroup();

function labelClass(size) {
  return size === 3 ? "town-label is-city" : size === 2 ? "town-label is-town" : "town-label";
}

function labelOffset(size) {
  return size === 3 ? 11 : size === 2 ? 9 : 7.5;
}

towns.forEach((town) => {
  const target = town.size === 3 ? cityLayer : town.size === 2 ? townLayer : villageLayer;
  target.addLayer(
    L.circleMarker([town.y, town.x], {
      radius: town.size === 3 ? 4.2 : town.size === 2 ? 3.2 : 2.4,
      color: town.size === 3 ? "#f2e9cf" : town.size === 2 ? "#d7dbc8" : "#b3b8a8",
      weight: 1.2,
      fillColor: "#0a0c0b",
      fillOpacity: 0.9,
      interactive: false
    })
  );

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
  const wantCity = true;
  const wantTown = z >= -1;
  const wantVillage = z >= 0.5;

  if (wantCity && !map.hasLayer(cityLayer)) map.addLayer(cityLayer);
  if (wantTown && !map.hasLayer(townLayer)) map.addLayer(townLayer);
  if (!wantTown && map.hasLayer(townLayer)) map.removeLayer(townLayer);
  if (wantVillage && !map.hasLayer(villageLayer)) map.addLayer(villageLayer);
  if (!wantVillage && map.hasLayer(villageLayer)) map.removeLayer(villageLayer);
}

syncVisibility();
map.on("zoomend", syncVisibility);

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
document.querySelector(".zoom-reset")?.addEventListener("click", () => map.setView([H / 2, W / 2], -1));

const search = document.querySelector(".map-search input");
search?.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const q = search.value.trim().toLowerCase();
  if (!q) return;
  const town = towns.find((t) => t.name.startsWith(q));
  if (town) map.setView([town.y, town.x], 1.5, { animate: true });
});

window.__theater = { map, towns };
