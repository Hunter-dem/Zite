import { modes, ops, squad, loadout, stats, intel, intelLog } from "./data.js";

const modeGrid = document.getElementById("mode-grid");
const opsGrid = document.getElementById("ops-grid");
const squadList = document.getElementById("squad-list");
const loadoutBox = document.getElementById("loadout");
const statsRows = document.getElementById("stats-rows");
const intelText = document.getElementById("intel-text");
const intelLogBox = document.getElementById("intel-log");
const intelNext = document.getElementById("intel-next");

const revealIo = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      const bars = entry.target.querySelectorAll(".op-progress i, .stat-bar i");
      bars.forEach((bar) => {
        bar.style.width = `${bar.dataset.value}%`;
      });
      revealIo.unobserve(entry.target);
    });
  },
  { threshold: 0.22 }
);

const statIo = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll(".stat-bar i").forEach((bar, i) => {
        setTimeout(() => {
          bar.style.width = `${bar.dataset.value}%`;
        }, i * 110);
      });
      statIo.unobserve(entry.target);
    });
  },
  { threshold: 0.3 }
);

const opacityIo = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      opacityIo.unobserve(entry.target);
    });
  },
  { threshold: 0.18 }
);

function renderModes() {
  modeGrid.innerHTML = modes
    .map(
      (mode, i) => `
      <button class="mode-card${i === 0 ? " is-active" : ""}" type="button">
        <span class="mode-top">
          <span class="mode-num">0${i + 1}</span>
          <span class="mode-status">${mode.status}</span>
        </span>
        <span>
          <h3>${mode.name}</h3>
          <p>${mode.desc}</p>
          <span class="mode-players"><i></i>${mode.players}</span>
        </span>
      </button>`
    )
    .join("");

  modeGrid.querySelectorAll(".mode-card").forEach((card) => {
    card.addEventListener("click", () => {
      modeGrid.querySelectorAll(".mode-card").forEach((c) => c.classList.remove("is-active"));
      card.classList.add("is-active");
    });
  });
}

function renderOps() {
  opsGrid.innerHTML = ops
    .map(
      (op) => `
      <article class="op-card">
        <div class="op-head">
          <span class="op-code">${op.code}</span>
          <span class="op-tag">${op.tag}</span>
        </div>
        <h3>${op.title}</h3>
        <p>${op.desc}</p>
        <div class="op-progress"><i data-value="${op.progress}" style="width:${op.progress}%"></i></div>
        <div class="op-meta"><span>осталось ${op.left}</span><span>${op.reward}</span></div>
      </article>`
    )
    .join("");
}

function renderSquad() {
  squadList.innerHTML = squad
    .map(
      (s) => `
      <li class="${s.dead ? "is-dead" : ""}">
        <span class="sq-name"><i class="sq-dot"></i>${s.name}</span>
        <span class="sq-role">${s.dead ? "потерян" : s.role}</span>
      </li>`
    )
    .join("");
}

function renderLoadout() {
  loadoutBox.innerHTML = loadout
    .map(
      (item, i) => `
      <button class="slot${i === 0 ? " is-selected" : ""}" type="button">
        <div class="slot-icon"></div>
        <span class="slot-type">${item.type}</span>
        <span class="slot-name">${item.name}</span>
        <span class="slot-tier">${item.tier}</span>
      </button>`
    )
    .join("");

  loadoutBox.querySelectorAll(".slot").forEach((slot) => {
    slot.addEventListener("click", () => {
      loadoutBox.querySelectorAll(".slot").forEach((s) => s.classList.remove("is-selected"));
      slot.classList.add("is-selected");
    });
  });
}

function renderStats() {
  statsRows.innerHTML = stats
    .map(
      (s) => `
      <div class="stat-row">
        <div class="stat-label"><span>${s.label}</span><span>${s.value}</span></div>
        <div class="stat-bar${s.hot ? " hot" : ""}"><i data-value="${s.value}" style="width:${s.value}%"></i></div>
      </div>`
    )
    .join("");
}

let intelIndex = 0;
let typing = 0;

function typeIntel(text) {
  clearInterval(typing);
  intelText.textContent = "";
  let i = 0;
  typing = setInterval(() => {
    intelText.textContent = text.slice(0, ++i);
    if (i >= text.length) clearInterval(typing);
  }, 14);
}

function nextIntel() {
  intelIndex = (intelIndex + 1) % intel.length;
  typeIntel(intel[intelIndex]);
}

function renderLog() {
  intelLogBox.innerHTML = intelLog
    .map(
      (line, i) =>
        `<span class="intel-log-line" style="animation-delay:${i * 120}ms">[${String(i + 1).padStart(2, "0")}] ${line}</span>`
    )
    .join("");
}

renderModes();
renderOps();
renderSquad();
renderLoadout();
renderStats();
renderLog();
typeIntel(intel[0]);
intelNext.addEventListener("click", nextIntel);

opsGrid.querySelectorAll(".op-card").forEach((el) => revealIo.observe(el));
statIo.observe(document.querySelector(".stats-card"));
opacityIo.observe(document.querySelector(".intel-card"));
opacityIo.observe(document.querySelector(".intel-log"));

const pingEl = document.getElementById("ping");
setInterval(() => {
  pingEl.textContent = `${18 + Math.round(Math.random() * 14)} ms`;
}, 2600);

const deploy = document.getElementById("deploy");
deploy.addEventListener("click", () => {
  deploy.classList.add("is-loading");
  const label = deploy.querySelector(".btn-label");
  const original = label.textContent;
  label.textContent = "развёртывание...";
  setTimeout(() => {
    label.textContent = original;
    deploy.classList.remove("is-loading");
  }, 1800);
});
