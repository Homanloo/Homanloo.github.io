const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.getElementById("year").textContent = new Date().getFullYear();

// Day / night toggle, remembered between visits.
document.getElementById("toggle").addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "night" ? "day" : "night";
  localStorage.setItem("theme", root.dataset.theme);
  spawn();
});

// Top bar gets a background once we leave the hero.
const topbar = document.querySelector(".topbar");
const hero = document.querySelector(".hero");
const onScroll = () => topbar.classList.toggle("solid", scrollY > hero.offsetHeight - 80);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Light up the station we are at on the route map.
const stops = document.querySelectorAll(".route a");
const watcher = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) stops.forEach((a) => a.classList.toggle("here", a.dataset.stop === e.target.id));
  }
}, { rootMargin: "-45% 0px -50% 0px" });
[hero, ...document.querySelectorAll("main .stop")].forEach((s) => watcher.observe(s));

// Dialogue box types its line, like a visual novel. Click to skip.
const line = document.getElementById("line");
if (!calm) {
  const text = line.textContent;
  line.setAttribute("aria-label", text);
  line.textContent = "";
  let i = 0;
  const timer = setInterval(() => {
    line.textContent = text.slice(0, ++i);
    if (i >= text.length) clearInterval(timer);
  }, 28);
  document.querySelector(".dialogue").addEventListener("click", () => {
    clearInterval(timer);
    line.textContent = text;
  });
}

// Sky layer: drifting seeds by day, fireflies and twinkling stars by night.
const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
let W = 0;
let H = 0;
let bits = [];

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  spawn();
}

function spawn() {
  const night = root.dataset.theme === "night";
  const r = Math.random;
  bits = [];
  if (night) {
    for (let k = 0; k < 40; k++) {
      bits.push({ kind: "fly", x: r() * W, y: H * (0.6 + 0.4 * r()), a: r() * 6.3, s: 0.2 + r() * 0.4, p: r() * 6.3 });
    }
    for (let k = 0; k < 30; k++) {
      bits.push({ kind: "star", x: r() * W * 0.7, y: r() * H * 0.45, p: r() * 6.3, size: 0.6 + r() });
    }
  } else {
    for (let k = 0; k < 14; k++) {
      bits.push({ kind: "seed", x: r() * W, y: H * (0.2 + 0.7 * r()), s: 0.25 + r() * 0.45, p: r() * 6.3 });
    }
  }
}

function frame(t) {
  requestAnimationFrame(frame);
  if (scrollY > H) return; // hero is off screen
  ctx.clearRect(0, 0, W, H);
  for (const b of bits) {
    if (b.kind === "fly") {
      b.a += (Math.random() - 0.5) * 0.3;
      b.x = (b.x + Math.cos(b.a) * b.s + W) % W;
      b.y = Math.min(H, Math.max(H * 0.5, b.y + Math.sin(b.a) * b.s));
      glow(b.x, b.y, 2.2, `rgba(222, 247, 120, ${0.25 + 0.75 * Math.max(0, Math.sin(t / 700 + b.p))})`);
    } else if (b.kind === "star") {
      glow(b.x, b.y, b.size, `rgba(255, 255, 240, ${0.35 + 0.65 * Math.abs(Math.sin(t / 1100 + b.p))})`);
    } else {
      b.x += b.s;
      b.y += Math.sin(t / 900 + b.p) * 0.25 - 0.08;
      if (b.x > W + 10) { b.x = -10; b.y = H * (0.2 + 0.7 * Math.random()); }
      glow(b.x, b.y, 2, "rgba(255, 255, 255, .6)");
    }
  }
}

function glow(x, y, size, color) {
  ctx.shadowBlur = size * 5;
  ctx.shadowColor = color;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, 6.3);
  ctx.fill();
}

if (!calm) {
  addEventListener("resize", resize);
  resize();
  requestAnimationFrame(frame);
}
