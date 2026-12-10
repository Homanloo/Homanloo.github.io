// Live 2D heat equation on a turntable: dT/dt = a lap(T) - u.grad(T) + q
// Explicit finite differences with upwind advection, cold (T = 0) walls.

document.getElementById("year").textContent = new Date().getFullYear();

const canvas = document.getElementById("sim");
const ctx = canvas.getContext("2d");
const clock = document.getElementById("sim-clock");

const NX = canvas.width;
const NY = canvas.height;
const R = 0.16;          // a dt / dx^2, stable for R <= 0.25 together with the flow below
const OMEGA = 0.0018;    // turntable speed, keeps |u| dt / dx under 0.2 cells per step
const DT = 0.01;         // seconds per step, only for the clock
const STEPS_PER_FRAME = 4;
const BANDS = 14;

let T = new Float32Array(NX * NY);
let next = new Float32Array(NX * NY);
let time = 0;
let frame = 0;
const mouse = { x: 0, y: 0, on: false };

// Velocity of a solid body rotation around the centre, precomputed per cell.
const U = new Float32Array(NX * NY);
const V = new Float32Array(NX * NY);
for (let j = 0; j < NY; j++) {
  for (let i = 0; i < NX; i++) {
    U[j * NX + i] = -OMEGA * (j - NY / 2);
    V[j * NX + i] = OMEGA * (i - NX / 2);
  }
}

// Colour map: navy -> slate -> orange -> cream, matching the page.
const STOPS = [[0, 11, 18, 32], [0.3, 30, 52, 88], [0.68, 243, 119, 38], [1, 255, 236, 210]];
const LUT = new Uint8Array(256 * 3);
for (let k = 0; k < 256; k++) {
  const t = k / 255;
  let s = 0;
  while (t > STOPS[s + 1][0]) s++;
  const [t0, ...a] = STOPS[s];
  const [t1, ...b] = STOPS[s + 1];
  const w = (t - t0) / (t1 - t0);
  for (let c = 0; c < 3; c++) LUT[k * 3 + c] = a[c] + (b[c] - a[c]) * w;
}

// Two pulsed heaters (like a defrost cycle) and the cursor.
function heat(cx, cy, radius, power) {
  const r2 = radius * radius;
  const i0 = Math.max(1, Math.floor(cx - 2 * radius));
  const i1 = Math.min(NX - 2, Math.ceil(cx + 2 * radius));
  const j0 = Math.max(1, Math.floor(cy - 2 * radius));
  const j1 = Math.min(NY - 2, Math.ceil(cy + 2 * radius));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const d2 = (i - cx) ** 2 + (j - cy) ** 2;
      T[j * NX + i] += power * Math.exp(-d2 / r2);
    }
  }
}

function step() {
  const p = 0.5 + 0.5 * Math.sin(time * 1.3);
  heat(NX * 0.3, NY * 0.5, 5, 0.035 * p);
  heat(NX * 0.72, NY * 0.38, 4, 0.03 * (1 - p));
  if (mouse.on) heat(mouse.x, mouse.y, 4, 0.06);

  for (let j = 1; j < NY - 1; j++) {
    for (let i = 1; i < NX - 1; i++) {
      const k = j * NX + i;
      const t = T[k];
      const lap = T[k - 1] + T[k + 1] + T[k - NX] + T[k + NX] - 4 * t;
      const u = U[k];
      const v = V[k];
      const dx = u > 0 ? t - T[k - 1] : T[k + 1] - t;
      const dy = v > 0 ? t - T[k - NX] : T[k + NX] - t;
      next[k] = Math.min(1, (t + R * lap - u * dx - v * dy) * 0.9993);
    }
  }
  [T, next] = [next, T];
  time += DT;
}

const image = ctx.createImageData(NX, NY);

function draw() {
  const px = image.data;
  for (let k = 0; k < NX * NY; k++) {
    const t = T[k];
    // Banded like a contourf plot, with lighter isotherms between bands.
    const band = Math.max(0, Math.floor(t * BANDS));
    const edge = k % NX < NX - 1 && band !== Math.floor(T[k + 1] * BANDS)
              || k < NX * (NY - 1) && band !== Math.floor(T[k + NX] * BANDS);
    const c = Math.min(255, Math.round((band / BANDS) * 255 + (edge ? 40 : 0))) * 3;
    px[k * 4] = LUT[c];
    px[k * 4 + 1] = LUT[c + 1];
    px[k * 4 + 2] = LUT[c + 2];
    px[k * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  if (frame++ % 10 === 0) {
    clock.textContent = `t = ${time.toFixed(2)} s`;
  }
}

let visible = true;
function loop() {
  if (visible) {
    for (let s = 0; s < STEPS_PER_FRAME; s++) step();
    draw();
  }
  requestAnimationFrame(loop);
}

function track(e) {
  const box = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - box.left) / box.width) * NX;
  mouse.y = ((e.clientY - box.top) / box.height) * NY;
  mouse.on = true;
}
canvas.addEventListener("pointermove", track);
canvas.addEventListener("pointerdown", track);
canvas.addEventListener("pointerleave", () => (mouse.on = false));
canvas.addEventListener("pointerup", (e) => {
  if (e.pointerType !== "mouse") mouse.on = false;
});
canvas.addEventListener("pointercancel", () => (mouse.on = false));

new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas);

if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (let s = 0; s < 1500; s++) step();
  draw();
} else {
  loop();
}
