const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let width = 0;
let height = 0;
let dpr = 1;
let particles = [];
let stars = [];
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  build();
}

function build() {
  const count = Math.min(84, Math.round((width * height) / 24000));
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.14,
    vy: (Math.random() - 0.5) * 0.14,
    r: Math.random() * 1.5 + 0.4
  }));
  const starCount = Math.round((width * height) / 14000);
  stars = Array.from({ length: starCount }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 0.7 + 0.2,
    a: Math.random() * 0.5 + 0.08,
    tw: Math.random() * Math.PI * 2
  }));
}

function draw(now) {
  ctx.clearRect(0, 0, width, height);
  const t = now * 0.001;

  for (const s of stars) {
    const alpha = s.a * (0.6 + 0.4 * Math.sin(s.tw + t * 1.1));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(210, 214, 235, ${alpha})`;
    ctx.fill();
  }

  pointer.x += (pointer.tx - pointer.x) * 0.04;
  pointer.y += (pointer.ty - pointer.y) * 0.04;

  const linkDist = width < 700 ? 100 : 140;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (!reduced) {
      p.x += p.vx;
      p.y += p.vy;
    }
    const dx = p.x - width / 2 - pointer.x;
    const dy = p.y - height / 2 - pointer.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 700) {
      const force = (1 - dist / 700) * 0.35;
      p.x += (dx / dist) * force;
      p.y += (dy / dist) * force;
    }
    if (p.x < -20) p.x = width + 20;
    if (p.x > width + 20) p.x = -20;
    if (p.y < -20) p.y = height + 20;
    if (p.y > height + 20) p.y = -20;

    for (let j = i + 1; j < particles.length; j++) {
      const q = particles[j];
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d > linkDist) continue;
      const alpha = (1 - d / linkDist) * 0.16;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.strokeStyle = `rgba(167, 139, 250, ${alpha})`;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  }

  for (const p of particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(196, 181, 253, 0.55)";
    ctx.fill();
  }

  const pulse = 0.5 + 0.5 * Math.sin(t * 0.4);
  const grad = ctx.createRadialGradient(
    width * 0.78,
    height * 0.2,
    0,
    width * 0.78,
    height * 0.2,
    Math.max(width, height) * 0.5
  );
  grad.addColorStop(0, `rgba(139, 92, 246, ${0.05 + pulse * 0.04})`);
  grad.addColorStop(1, "rgba(139, 92, 246, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  requestAnimationFrame(draw);
}

window.addEventListener("pointermove", (e) => {
  pointer.tx = (e.clientX - width / 2) * 0.4;
  pointer.ty = (e.clientY - height / 2) * 0.4;
});

window.addEventListener("resize", resize);

resize();
requestAnimationFrame(draw);
