const topbar = document.querySelector(".topbar");
const hamburger = document.getElementById("hamburger");
const mobileMenu = document.getElementById("mobile-menu");

window.addEventListener(
  "scroll",
  () => topbar.classList.toggle("is-scrolled", window.scrollY > 16),
  { passive: true }
);

hamburger.addEventListener("click", () => {
  const open = mobileMenu.classList.toggle("is-open");
  hamburger.setAttribute("aria-expanded", String(open));
});

mobileMenu.addEventListener("click", () => {
  mobileMenu.classList.remove("is-open");
  hamburger.setAttribute("aria-expanded", "false");
});
