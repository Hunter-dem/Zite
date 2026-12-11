const canvas = document.getElementById("tactical-bg");
const ctx = canvas.getContext("2d");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let width = 0;
let height = 0;
let dpr = 1;
let contours = [];
let dust = [];
let scanY = 0;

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
  const bands = 14;
  contours = Array.from({ length: bands }, (_, b) => {
    const pts = [];
    const baseY = (b / (bands - 1)) * height;
    for (let x = -40; x <= width + 40; x += 26) {
      pts.push({
        x,
        phase: Math.random() * Math.PI * 2,
        amp: (Math.random() * 12 + 4) * (1 - b / bands),
        baseY
      });
    }
    return { pts, speed: 0.6 + b * 0.035 };
  });

  dust = Array.from({ length: Math.round((width * height) / 42000) }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.16,
    vy: (Math.random() - 0.5) * 0.16,
    r: Math.random() * 1.1 + 0.3
  }));
}

function draw(now) {
  const t = now * 0.001;
  ctx.clearRect(0, 0, width, height);

  ctx.lineWidth = 1;
  contours.forEach((band) => {
    ctx.beginPath();
    band.pts.forEach((p, i) => {
      const y = p.baseY + Math.sin(t * band.speed + p.phase + p.x * 0.004) * p.amp;
      if (i === 0) ctx.moveTo(p.x, y);
      else ctx.lineTo(p.x, y);
    });
    ctx.strokeStyle = "rgba(184, 194, 168, 0.07)";
    ctx.stroke();
  });

  if (!reduced) {
    dust.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(215, 220, 201, 0.16)";
      ctx.fill();
    });
  }

  scanY = (scanY + 0.55) % (height + 220);
  const grad = ctx.createLinearGradient(0, scanY - 140, 0, scanY);
  grad.addColorStop(0, "rgba(216, 87, 58, 0)");
  grad.addColorStop(0.85, "rgba(216, 87, 58, 0.05)");
  grad.addColorStop(1, "rgba(216, 87, 58, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, scanY - 140, width, 140);

  requestAnimationFrame(draw);
}

window.addEventListener("resize", resize);
resize();
requestAnimationFrame(draw);
