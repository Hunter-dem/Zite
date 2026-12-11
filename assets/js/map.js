import { nodes } from "./data.js";

const stage = document.getElementById("map-stage");
const nodesLayer = document.getElementById("map-nodes");
const edgesLayer = document.getElementById("map-edges");
const panel = document.getElementById("map-panel");

const byId = new Map(nodes.map((n) => [n.id, n]));
const elements = new Map();
let active = null;

function makeEdge(a, b, cls) {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  if (cls) line.setAttribute("class", cls);
  edgesLayer.append(line);
  return line;
}

function build() {
  const baseEdges = [];
  const flowEdges = [];

  nodes.forEach((node) => {
    node.edges.forEach((target) => {
      const other = byId.get(target);
      if (!other) return;
      baseEdges.push({
        from: node.id,
        to: other.id,
        el: makeEdge(node.id, other.id)
      });
    });
  });

  nodes.forEach((node) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "node";
    el.dataset.id = node.id;
    el.style.left = `${node.x}%`;
    el.style.top = `${node.y}%`;
    el.style.animationDelay = `${nodes.indexOf(node) * 70}ms`;
    el.innerHTML = `<span>${node.label}</span><span class="node-size">${node.size}</span>`;
    el.addEventListener("click", () => select(node.id));
    el.addEventListener("pointerenter", () => hover(node.id, true));
    el.addEventListener("pointerleave", () => hover(node.id, false));
    nodesLayer.append(el);
    elements.set(node.id, el);
  });

  const core = byId.get("engine");
  core.edges.forEach((target) => {
    flowEdges.push(makeEdge("engine", target, "edge-flow"));
  });

  return { baseEdges, flowEdges };
}

const { baseEdges, flowEdges } = build();

function positionOf(id) {
  const node = byId.get(id);
  const rect = stage.getBoundingClientRect();
  return { x: (node.x / 100) * rect.width, y: (node.y / 100) * rect.height };
}

function layoutEdges() {
  baseEdges.forEach((edge) => {
    const a = positionOf(edge.from);
    const b = positionOf(edge.to);
    edge.el.setAttribute("x1", a.x);
    edge.el.setAttribute("y1", a.y);
    edge.el.setAttribute("x2", b.x);
    edge.el.setAttribute("y2", b.y);
  });
  flowEdges.forEach((line) => {
    const a = positionOf("engine");
    const world = positionOf("world");
    line.setAttribute("x1", a.x);
    line.setAttribute("y1", a.y);
    line.setAttribute("x2", world.x);
    line.setAttribute("y2", world.y);
  });
}

function neighborSet(id) {
  const set = new Set([id]);
  const node = byId.get(id);
  node.edges.forEach((e) => set.add(e));
  nodes.forEach((n) => {
    if (n.edges.includes(id)) set.add(n.id);
  });
  return set;
}

function hover(id, on) {
  const set = neighborSet(id);
  baseEdges.forEach((edge) => {
    const hot = on && (edge.from === id || edge.to === id);
    edge.el.classList.toggle("is-hot", hot);
    edge.el.classList.toggle("is-dim", on && !hot);
  });
  if (on) {
    elements.forEach((el, key) => el.classList.toggle("is-dim", !set.has(key)));
  } else if (!active) {
    elements.forEach((el) => el.classList.remove("is-dim"));
  }
}

function clearHoverDim() {
  elements.forEach((el) => el.classList.remove("is-dim"));
  baseEdges.forEach((edge) => {
    edge.el.classList.remove("is-dim", "is-hot");
  });
}

function select(id) {
  active = id;
  const node = byId.get(id);
  elements.forEach((el, key) => el.classList.toggle("is-active", key === id));

  const back = nodes.filter((n) => n.edges.includes(id)).map((n) => n.id);
  const forward = node.edges;

  panel.classList.add("is-filled");
  panel.innerHTML = `
    <div class="panel-head">
      <h3>${node.label}</h3>
      <span class="panel-size">${node.size} байт</span>
    </div>
    <p class="panel-desc">${node.desc}</p>
    <ul class="field-list">
      ${node.fields
        .map(
          (f) => `<li><span>${f.n}</span><span class="ftype">${f.t}</span></li>`
        )
        .join("")}
    </ul>
    <div class="panel-edges">
      ${forward.map((f) => `<button class="edge-chip" data-go="${f}">→ ${byId.get(f).label}</button>`).join("")}
      ${back.map((b) => `<button class="edge-chip" data-go="${b}">← ${byId.get(b).label}</button>`).join("")}
    </div>
  `;

  panel.querySelectorAll("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => select(btn.dataset.go));
  });

  hover(id, true);
}

window.addEventListener("resize", layoutEdges);
layoutEdges();
select("engine");
