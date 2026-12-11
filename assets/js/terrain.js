function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(rand) {
  const size = 256;
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  const at = (x, y) => grid[(x & (size - 1)) * size + (y & (size - 1))];
  const smooth = (t) => t * t * (3 - 2 * t);

  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = smooth(x - xi);
    const yf = smooth(y - yi);
    const a = at(xi, yi);
    const b = at(xi + 1, yi);
    const c = at(xi, yi + 1);
    const d = at(xi + 1, yi + 1);
    return (a * (1 - xf) + b * xf) * (1 - yf) + (c * (1 - xf) + d * xf) * yf;
  };
}

function fbm(noise, x, y, octaves = 5, lacunarity = 2, gain = 0.5) {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * freq, y * freq) * amp;
    norm += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return sum / norm;
}

function rgb(r, g, b) {
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function terrainColor(h, m) {
  const stops = [
    [0.18, [14, 18, 17]],
    [0.32, [24, 30, 27]],
    [0.46, [34, 41, 35]],
    [0.6, [46, 53, 45]],
    [0.74, [62, 67, 55]],
    [0.88, [82, 84, 68]],
    [1.0, [104, 102, 82]]
  ];
  for (let i = 1; i < stops.length; i++) {
    if (h <= stops[i][0]) {
      const [h0, c0] = stops[i - 1];
      const [h1, c1] = stops[i];
      const t = (h - h0) / (h1 - h0);
      return rgb(
        c0[0] + (c1[0] - c0[0]) * t + m,
        c0[1] + (c1[1] - c0[1]) * t + m,
        c0[2] + (c1[2] - c0[2]) * t + m
      );
    }
  }
  return rgb(146, 128, 100);
}

export function generateTerrain({ width, height, scale, seed = 7 }) {
  const rand = mulberry32(seed);
  const noise = valueNoise(rand);
  const field = new Float32Array(width * height);
  const tint = new Float32Array(width * height);

  let min = Infinity;
  let max = -Infinity;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = (x / width) * scale;
      const ny = (y / height) * scale;
      const base = fbm(noise, nx, ny, 6, 2, 0.52);
      const ridge = 1 - Math.abs(fbm(noise, nx * 1.7 + 31, ny * 1.7 + 12, 4, 2, 0.5) * 2 - 1);
      const h = base * 0.72 + ridge * 0.28;
      field[y * width + x] = h;
      if (h < min) min = h;
      if (h > max) max = h;
      tint[y * width + x] = fbm(noise, nx * 5.2 + 90, ny * 5.2 + 40, 3, 2, 0.5);
    }
  }

  const span = max - min || 1;

  const flat = new Float32Array(width * height);
  for (let i = 0; i < field.length; i++) {
    flat[i] = Math.pow((field[i] - min) / span, 1.35) * 0.72 + 0.2;
  }

  for (let pass = 0; pass < 2; pass++) {
    const src = flat.slice();
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
            sum += src[yy * width + xx];
            count++;
          }
        }
        flat[y * width + x] = sum / count;
      }
    }
  }

  return { height: flat, tint, width, heightPx: height };
}

export function paintTerrain(canvas, data, { relief = 6 } = {}) {
  const { height, tint, width } = data;
  const h = height.length / width;
  const ctx = canvas.getContext("2d");
  canvas.width = width;
  canvas.height = h;
  const image = ctx.createImageData(width, h);
  const px = image.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const hn = (height[i] - 0.18) / 0.82;
      const hv = Math.min(1, Math.max(0, hn));
      const left = height[y * width + Math.max(x - 1, 0)];
      const right = height[y * width + Math.min(x + 1, width - 1)];
      const up = height[Math.max(y - 1, 0) * width + x];
      const down = height[Math.min(y + 1, h - 1) * width + x];
      const slope = (right - left) * relief + (down - up) * relief;
      const shade = Math.max(-34, Math.min(34, slope * 180));
      const jitter = (tint[i] - 0.5) * 14;
      const base = terrainColor(hv, jitter);
      const m = base.match(/\d+/g).map(Number);
      const o = i * 4;
      px[o] = Math.max(0, Math.min(255, m[0] + shade));
      px[o + 1] = Math.max(0, Math.min(255, m[1] + shade));
      px[o + 2] = Math.max(0, Math.min(255, m[2] + shade * 0.9));
      px[o + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function heightAt(data, u, v) {
  const { height, width } = data;
  const h = height.length / width;
  const x = Math.max(0, Math.min(width - 1, Math.round(u * (width - 1))));
  const y = Math.max(0, Math.min(h - 1, Math.round(v * (h - 1))));
  return height[y * width + x];
}

export function canvasToDataUrl(canvas, quality = 0.82) {
  return canvas.toDataURL("image/jpeg", quality);
}
