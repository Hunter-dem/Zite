import { region, towns, front, brigades, stats } from "./map-data.js";

const svgNs = "http://www.w3.org/2000/svg";

const shapePath = document.getElementById("terrain-shape");
const bodyPath = document.getElementById("terrain-body");
const glowPath = document.getElementById("terrain-glow");
const ridgePath = document.getElementById("terrain-ridge");
const riversGroup = document.getElementById("terrain-rivers");
const hillsGroup = document.getElementById("terrain-hills");
const townsGroup = document.getElementById("layer-towns");
const unitsGroup = document.getElementById("layer-units");
const frontLine = document.getElementById("front-line");
const frontGlow = document.getElementById("front-glow");
const canvas = document.getElementById("map-canvas");
const tip = document.getElementById("map-tip");

shapePath.setAttribute("d", region.terrain);
bodyPath.setAttribute("d", region.terrain);
glowPath.setAttribute("d", region.terrain);

const inner = region.terrain.slice(0, -1).split(/[MLZ ]+/).filter(Boolean);

function ridge() {
  const points = [];
  for (let x = 140; x < 800; x += 34) {
    const y = 340 + Math.sin(x * 0.012) * 46 + Math.cos(x * 0.031) * 18;
    points.push(`${x},${y.toFixed(1)}`);
  }
  return `M ${points.join(" L ")}`;
}

ridgePath.setAttribute("d", ridge());

function hill(cx, cy, r) {
  const p = document.createElementNS(svgNs, "path");
  p.setAttribute("d", `M ${cx - r} ${cy} a ${r} ${r * 0.55} 0 0 1 ${r * 2} 0`);
  p.setAttribute("fill", "none");
  p.setAttribute("stroke", "rgba(214,219,205,0.13)");
  p.setAttribute("stroke-width", "1");
  hillsGroup.append(p);
}

[[210, 190, 34], [268, 168, 26], [560, 214, 30], [640, 244, 22], [300, 470, 30], [470, 500, 26], [620, 520, 32], [700, 440, 24]].forEach(
  ([x, y, r]) => hill(x, y, r)
);

region.rivers.forEach((d, i) => {
  const path = document.createElementNS(svgNs, "path");
  path.setAttribute("d", d);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", i === 0 ? "rgba(120,150,160,0.35)" : "rgba(120,150,160,0.22)");
  path.setAttribute("stroke-width", i === 0 ? "1.8" : "1.2");
  path.setAttribute("stroke-linecap", "round");
  riversGroup.append(path);
});

function placeTown(town) {
  const group = document.createElementNS(svgNs, "g");
  group.setAttribute("class", `town ${town.side}`);
  group.setAttribute("transform", `translate(${town.x} ${town.y})`);
  group.dataset.name = town.name;
  group.dataset.side = town.side;

  const r = town.size === 3 ? 5 : town.size === 2 ? 3.6 : 2.6;
  const circle = document.createElementNS(svgNs, "circle");
  circle.setAttribute("r", r);
  group.append(circle);

  if (town.size === 3) {
    const ring = document.createElementNS(svgNs, "circle");
    ring.setAttribute("r", r + 5);
    ring.setAttribute("fill", "none");
    ring.setAttribute("stroke", town.side === "north" ? "#c9b37a" : "#c0573a");
    ring.setAttribute("stroke-width", "0.8");
    ring.setAttribute("opacity", "0.55");
    group.append(ring);
  }

  const label = document.createElementNS(svgNs, "text");
  label.setAttribute("x", 9);
  label.setAttribute("y", 3.5);
  label.textContent = town.name;
  group.append(label);

  group.addEventListener("mouseenter", () => showTip(town, group));
  group.addEventListener("mouseleave", hideTip);
  townsGroup.append(group);
}

towns.forEach(placeTown);

function placeBrigade(b) {
  const group = document.createElementNS(svgNs, "g");
  group.setAttribute("class", "unit");
  group.setAttribute("transform", `translate(${b.x} ${b.y})`);
  group.dataset.side = b.side;

  const color = b.side === "north" ? "#c9b37a" : "#c0573a";
  const box = document.createElementNS(svgNs, "path");
  box.setAttribute("d", "M -10 -7 L 10 -7 L 10 7 L -10 7 Z");
  box.setAttribute("fill", "rgba(8,10,10,0.9)");
  box.setAttribute("stroke", color);
  box.setAttribute("stroke-width", "1.2");

  const bar = document.createElementNS(svgNs, "path");
  bar.setAttribute("d", "M -10 -9 L 10 -9");
  bar.setAttribute("stroke", color);
  bar.setAttribute("stroke-width", "2");

  const label = document.createElementNS(svgNs, "text");
  label.setAttribute("x", 13);
  label.setAttribute("y", 3.5);
  label.textContent = b.label;

  group.append(box, bar, label);
  unitsGroup.append(group);
}

brigades.forEach(placeBrigade);

frontLine.setAttribute("d", front[0]);
frontGlow.setAttribute("d", front[0]);
frontLine.classList.add("front-pulse");
frontGlow.classList.add("front-pulse");

const statsEl = document.getElementById("map-stats");
statsEl.innerHTML = stats.map((s) => `<div><dt>${s.label}</dt><dd>${s.value}</dd></div>`).join("");

const layerToggles = {
  terrain: [document.getElementById("layer-terrain")],
  towns: [townsGroup],
  units: [unitsGroup],
  grid: [document.getElementById("layer-grid")]
};

document.querySelectorAll(".map-btn").forEach((btn) => {
  btn.classList.add("is-on");
  btn.addEventListener("click", () => {
    const isOn = btn.classList.toggle("is-on");
    layerToggles[btn.dataset.layer].forEach((el) => {
      el.style.display = isOn ? "" : "none";
    });
  });
});

function showTip(town, group) {
  const box = canvas.getBoundingClientRect();
  const node = group.getBoundingClientRect();
  const sideName = town.side === "north" ? "северный союз" : "южный фронт";
  const kind = town.size === 3 ? "опорный город" : town.size === 2 ? "город" : "посёлок";
  tip.innerHTML = `<b>${town.name}</b>${sideName}<br>${kind} · ${town.size === 3 ? "узел снабжения" : "квартал"}`;
  tip.style.left = `${node.left - box.left + node.width / 2}px`;
  tip.style.top = `${node.top - box.top - 12}px`;
  tip.classList.add("is-on");
}

function hideTip() {
  tip.classList.remove("is-on");
}

const clock = document.getElementById("hud-clock");
let tick = 4 * 3600 + 12 * 60;
setInterval(() => {
  tick += 1;
  const h = String(Math.floor(tick / 3600) % 24).padStart(2, "0");
  const m = String(Math.floor((tick % 3600) / 60)).padStart(2, "0");
  const s = String(tick % 60).padStart(2, "0");
  clock.textContent = `${h}:${m}:${s}`;
}, 1000);

const townEls = [...townsGroup.querySelectorAll(".town")];
const current = townEls[9];
current.classList.add("current");
