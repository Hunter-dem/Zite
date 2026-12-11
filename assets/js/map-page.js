import { towns as bakedTowns, width as W, height as H } from "./map-assets.js";

const mapWait = document.getElementById("map-wait");
const MAP_IMG = "./assets/map/terrain-hq.jpg";

function waitNote(text) {
  const node = document.getElementById("wait-note");
  if (node) node.textContent = text;
}

function failWait(err) {
  const box = document.getElementById("map-wait");
  if (!box) return;
  box.classList.remove("is-hidden");
  box.innerHTML = `<p>карта не открылась</p><span style="max-width:440px;text-align:center;line-height:1.6">${String(err).slice(0, 220)}</span>`;
}

const towns = bakedTowns.map(([name, x, y, size]) => ({ name, x, y, size }));

if (typeof L === "undefined") {
  failWait("библиотека карты не загрузилась, обнови страницу");
  throw new Error("leaflet missing");
}

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -3,
  maxZoom: 5,
  zoomSnap: 0.25,
  zoomDelta: 0.5,
  wheelPxPerZoomLevel: 90,
  attributionControl: false,
  zoomControl: false,
  preferCanvas: true,
  inertia: true,
  doubleClickZoom: true,
  zoomAnimation: true,
  fadeAnimation: true
});

map.setView([H / 2, W / 2], -1);
window.setTimeout(() => map.invalidateSize(), 60);

const bounds = [[0, 0], [H, W]];
const overlay = L.imageOverlay(MAP_IMG, bounds, { interactive: false, opacity: 1, className: "terrain-overlay" }).addTo(map);

function ready() {
  mapWait?.classList.add("is-hidden");
  document.getElementById("map")?.classList.add("is-ready");
}

const el = overlay.getElement();
if (el) {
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

const sizes = {
  3: { r: 5.6, glow: 13, ring: true, cls: "is-city", pad: 15, w: 1.8 },
  2: { r: 4.2, glow: 9, ring: false, cls: "is-town", pad: 11, w: 1.5 },
  1: { r: 2.8, glow: 6, ring: false, cls: "is-village", pad: 8, w: 1.2 }
};

towns.forEach((town) => {
  const spec = sizes[town.size];
  const target = town.size === 3 ? cityLayer : town.size === 2 ? townLayer : villageLayer;

  target.addLayer(
    L.circleMarker([town.y, town.x], {
      radius: spec.glow,
      stroke: false,
      fillColor: town.size === 3 ? "#e8ddc0" : town.size === 2 ? "#c9cdb9" : "#9aa08f",
      fillOpacity: town.size === 3 ? 0.14 : 0.09,
      interactive: false
    })
  );

  target.addLayer(
    L.circleMarker([town.y, town.x], {
      radius: spec.r,
      color: town.size === 3 ? "#fff6dd" : town.size === 2 ? "#e4e8d6" : "#b9bfae",
      weight: spec.w,
      fillColor: "#07090a",
      fillOpacity: 1,
      interactive: false
    })
  );

  if (spec.ring) {
    target.addLayer(
      L.circleMarker([town.y, town.x], {
        radius: spec.r + 5,
        color: "#f6ecd0",
        weight: 0.9,
        opacity: 0.45,
        fill: false,
        interactive: false
      })
    );
  }

  const icon = L.divIcon({
    className: "town-label-wrap",
    html: `<span class="town-label ${spec.cls}" style="padding-left:${spec.pad}px">${town.name}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0]
  });
  target.addLayer(L.marker([town.y, town.x], { icon, interactive: false, keyboard: false }));
});

function syncVisibility() {
  const z = map.getZoom();
  const wantTown = z >= -1.25;
  const wantVillage = z >= 0.25;

  if (!map.hasLayer(cityLayer)) map.addLayer(cityLayer);
  if (wantTown && !map.hasLayer(townLayer)) map.addLayer(townLayer);
  if (!wantTown && map.hasLayer(townLayer)) map.removeLayer(townLayer);
  if (wantVillage && !map.hasLayer(villageLayer)) map.addLayer(villageLayer);
  if (!wantVillage && map.hasLayer(villageLayer)) map.removeLayer(villageLayer);

  const mapEl = document.getElementById("map");
  if (mapEl) {
    mapEl.classList.toggle("z-far", z < -1.25);
    mapEl.classList.toggle("z-mid", z >= -1.25 && z < 0.25);
  }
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
  if (town) map.setView([town.y, town.x], 2, { animate: true });
});

window.__theater = { map, towns };
