import "./background.js";
import "./map.js";
import "./sections.js";
import { steps } from "./data.js";

const header = document.getElementById("site-header");
const nav = document.getElementById("nav");
const toggle = document.getElementById("nav-toggle");

const onScroll = () => {
  header.classList.toggle("is-scrolled", window.scrollY > 24);
};

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  document.body.classList.toggle("nav-open", open);
  toggle.setAttribute("aria-expanded", String(open));
});

nav.addEventListener("click", (e) => {
  if (!e.target.closest("a")) return;
  nav.classList.remove("is-open");
  document.body.classList.remove("nav-open");
  toggle.setAttribute("aria-expanded", "false");
});

const glow = document.querySelector(".cursor-glow");
let gx = 0;
let gy = 0;
let cx = 0;
let cy = 0;
let raf = 0;

window.addEventListener("pointermove", (e) => {
  gx = e.clientX;
  gy = e.clientY;
  glow.classList.add("is-active");
  if (!raf) raf = requestAnimationFrame(tick);
});

function tick() {
  cx += (gx - cx) * 0.12;
  cy += (gy - cy) * 0.12;
  glow.style.transform = `translate(${cx}px, ${cy}px)`;
  raf = Math.abs(gx - cx) + Math.abs(gy - cy) > 0.5 ? requestAnimationFrame(tick) : 0;
}

const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      io.unobserve(entry.target);
    });
  },
  { threshold: 0.16 }
);

document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

const counterIo = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      counterIo.unobserve(entry.target);
    });
  },
  { threshold: 0.6 }
);

document.querySelectorAll("[data-count]").forEach((el) => counterIo.observe(el));

function countUp(el) {
  const target = Number(el.dataset.count);
  const duration = 1400;
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(Math.max((now - start) / duration, 0), 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = String(Math.round(target * eased));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const container = document.getElementById("steps");

steps.forEach((step, i) => {
  const article = document.createElement("article");
  article.className = "step reveal";
  article.innerHTML = `
    <p class="step-num">0${i + 1}</p>
    <h3>${step.title}</h3>
    <p>${step.text}</p>
  `;
  article.addEventListener("pointermove", (e) => {
    const rect = article.getBoundingClientRect();
    article.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    article.style.setProperty("--my", `${e.clientY - rect.top}px`);
  });
  container.append(article);
  io.observe(article);
});
