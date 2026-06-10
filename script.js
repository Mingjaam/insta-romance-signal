const config = window.SERVICE_CONFIG;
const form = document.querySelector("#analysisForm");
const input = document.querySelector("#handleInput");
const panel = document.querySelector("#analysisPanel");
const progressBar = document.querySelector("#progressBar");
const progressText = document.querySelector("#progressText");
const analysisTitle = document.querySelector("#analysisTitle");
const copyButton = document.querySelector("#copyButton");
const canvas = document.querySelector("#analysisCanvas");
const ctx = canvas.getContext("2d");

const steps = [
  "프로필 공개 신호를 정렬하는 중",
  "최근 게시물 반응을 읽는 중",
  "댓글의 온도를 분류하는 중",
  "멘션과 DM 신호를 교차 확인하는 중",
  "관계 패턴을 모델링하는 중",
  "리포트 문장을 생성하는 중"
];

let seed = 7;
let progressTimer;

function hashHandle(value) {
  return [...value].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) >>> 0, 2166136261);
}

function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

function startAnalysis(event) {
  event.preventDefault();
  const handle = input.value.trim().replace(/^@+/, "");
  seed = hashHandle(handle || "preview");
  document.body.classList.add("is-analyzing");
  panel.scrollIntoView({ behavior: "smooth", block: "start" });
  runProgress(handle || "your.id");
}

function runProgress(handle) {
  clearInterval(progressTimer);
  let value = 0;
  let step = 0;
  progressBar.style.width = "0%";
  progressText.textContent = "0%";
  analysisTitle.textContent = "@" + handle + " 신호를 읽는 중";

  progressTimer = setInterval(() => {
    value = Math.min(100, value + 3 + Math.floor(random() * 7));
    if (value > step * 17 && step < steps.length) {
      analysisTitle.textContent = steps[step];
      step += 1;
    }
    progressBar.style.width = value + "%";
    progressText.textContent = value + "%";
    if (value >= 100) {
      clearInterval(progressTimer);
      setTimeout(() => {
        document.querySelector("#report").scrollIntoView({ behavior: "smooth", block: "start" });
      }, 360);
    }
  }, 240);
}

function copyResult() {
  const text = config.title + " 결과: " + config.resultTitle + " - " + config.resultBody;
  navigator.clipboard?.writeText(text);
  copyButton.textContent = "복사 완료";
  setTimeout(() => {
    copyButton.textContent = "결과 문구 복사";
  }, 1400);
}

function setupCanvas() {
  const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function clearScene(w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1;
  ctx.strokeStyle = cssVar("--line");
  ctx.fillStyle = cssVar("--muted");
}

function drawGrid(w, h, t) {
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = cssVar("--line");
  for (let x = 0; x < w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x + ((t * 14) % 28), 0);
    ctx.lineTo(x + ((t * 14) % 28), h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRadar(w, h, t) {
  const cx = w * 0.52;
  const cy = h * 0.52;
  const r = Math.min(w, h) * 0.34;
  ctx.strokeStyle = cssVar("--accent");
  ctx.globalAlpha = 0.32;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, (r / 4) * i, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.9;
  const a = t * 1.8;
  const grd = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  grd.addColorStop(0, cssVar("--accent"));
  grd.addColorStop(1, "transparent");
  ctx.strokeStyle = grd;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const angle = i * 2.399 + t * 0.35;
    const dist = r * (0.25 + ((i * 17) % 70) / 100);
    dot(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 3 + (i % 3), i % 2 ? "--accent-2" : "--accent");
  }
}

function drawThermo(w, h, t) {
  const x = w * 0.5;
  const y = h * 0.23;
  const height = h * 0.48;
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + height);
  ctx.stroke();
  const fill = 0.25 + Math.sin(t * 1.8) * 0.08 + 0.46;
  const grad = ctx.createLinearGradient(x, y + height, x, y);
  grad.addColorStop(0, cssVar("--accent"));
  grad.addColorStop(1, cssVar("--accent-2"));
  ctx.strokeStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y + height);
  ctx.lineTo(x, y + height - height * fill);
  ctx.stroke();
  ctx.fillStyle = cssVar("--accent");
  ctx.beginPath();
  ctx.arc(x, y + height + 34, 42, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    wave(w * 0.2, h * (0.2 + i * 0.07), w * 0.6, t + i, i % 2 ? "--accent-2" : "--accent-3");
  }
}

function drawMirror(w, h, t) {
  const cx = w / 2;
  const cy = h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(t * 0.8) * 0.05);
  roundedRect(-w * 0.22, -h * 0.29, w * 0.44, h * 0.58, 14, "--accent", true);
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = 0.24;
  for (let i = -5; i < 7; i++) {
    ctx.fillStyle = i % 2 ? cssVar("--accent-2") : cssVar("--accent-3");
    ctx.fillRect(-w * 0.28, i * 38 + (t * 20) % 38, w * 0.56, 14);
  }
  ctx.restore();
  face(cx, cy + 8, w * 0.13, t);
}

function drawSignal(w, h, t) {
  const cx = w * 0.5;
  const cy = h * 0.56;
  ctx.strokeStyle = cssVar("--accent");
  for (let i = 1; i < 7; i++) {
    ctx.globalAlpha = Math.max(0, 0.65 - i * 0.08);
    ctx.beginPath();
    ctx.arc(cx, cy, i * 34 + (t * 18) % 34, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 12; i++) {
    const x = w * 0.18 + i * w * 0.055;
    const y = h * 0.35 + Math.sin(t * 2 + i) * 28;
    dot(x, y, 4, i % 2 ? "--accent-2" : "--accent");
  }
  heart(cx, cy + 8, 58 + Math.sin(t * 4) * 4);
}

function drawFan(w, h, t) {
  const cx = w * 0.5;
  const cy = h * 0.52;
  for (let i = 0; i < 14; i++) {
    const angle = (Math.PI * 2 * i) / 14 + t * 0.25;
    const len = 90 + Math.sin(t * 1.6 + i) * 22;
    ctx.strokeStyle = i % 3 === 0 ? cssVar("--accent-2") : cssVar("--accent");
    ctx.globalAlpha = 0.36 + (i % 4) * 0.08;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  dot(cx, cy, 34, "--accent-3");
}

function drawCharm(w, h, t) {
  const cx = w / 2;
  const cy = h / 2;
  for (let i = 0; i < 10; i++) {
    const angle = t * 0.35 + i * 0.628;
    const rx = w * 0.18 + Math.sin(t + i) * 18;
    const ry = h * 0.25;
    star(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry, 18 + (i % 3) * 4, i % 2 ? "--accent" : "--accent-2");
  }
  roundedRect(cx - 90, cy - 112, 180, 224, 18, "--panel", true);
  face(cx, cy - 6, 55, t);
}

function drawMagnet(w, h, t) {
  const cx = w / 2;
  const cy = h / 2;
  ctx.lineWidth = 24;
  ctx.lineCap = "round";
  ctx.strokeStyle = cssVar("--accent");
  ctx.beginPath();
  ctx.arc(cx, cy, 112, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.strokeStyle = cssVar("--accent-2");
  ctx.beginPath();
  ctx.arc(cx, cy, 112, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  for (let i = 0; i < 24; i++) {
    const angle = i * 2.1 + t * 0.8;
    const dist = 180 - ((t * 38 + i * 17) % 80);
    dot(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 3 + (i % 4), i % 2 ? "--accent-3" : "--accent");
  }
}

function drawMap(w, h, t) {
  const cx = w / 2;
  const cy = h / 2;
  for (let r = 58; r < 230; r += 48) {
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = cssVar("--line");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  dot(cx, cy, 18, "--accent");
  for (let i = 0; i < 18; i++) {
    const angle = i * 0.72 + t * (0.15 + (i % 3) * 0.03);
    const dist = 65 + (i % 4) * 44;
    dot(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 6 + (i % 3), i % 2 ? "--accent-2" : "--accent-3");
  }
}

function drawReaction(w, h, t) {
  const bars = 22;
  const base = h * 0.66;
  for (let i = 0; i < bars; i++) {
    const x = w * 0.12 + i * (w * 0.76 / bars);
    const height = 45 + Math.abs(Math.sin(t * 2.4 + i * 0.5)) * 150;
    ctx.fillStyle = i % 3 === 0 ? cssVar("--accent-2") : cssVar("--accent");
    ctx.globalAlpha = 0.42 + (i % 4) * 0.08;
    ctx.fillRect(x, base - height, 10, height);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    heart(w * (0.22 + i * 0.14), h * (0.28 + Math.sin(t + i) * 0.05), 24 + i * 2);
  }
}

function drawSentence(w, h, t) {
  const lines = [
    0.64 + Math.sin(t) * 0.08,
    0.48 + Math.sin(t + 1) * 0.08,
    0.72 + Math.sin(t + 2) * 0.08,
    0.36 + Math.sin(t + 3) * 0.08
  ];
  lines.forEach((widthRatio, index) => {
    const y = h * 0.32 + index * 48;
    roundedRect(w * 0.18, y, w * widthRatio, 18, 8, index % 2 ? "--accent-2" : "--accent", true);
    dot(w * 0.12, y + 9, 8, "--accent-3");
  });
  ctx.strokeStyle = cssVar("--accent");
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, h * 0.62);
  ctx.quadraticCurveTo(w * 0.5, h * (0.72 + Math.sin(t) * 0.04), w * 0.78, h * 0.62);
  ctx.stroke();
}

function drawMask(w, h, t) {
  const cx = w / 2;
  const cy = h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(t * 0.8) * 0.04);
  maskShape(-70, -90, "--accent");
  maskShape(70, -90, "--accent-2");
  ctx.restore();
  for (let i = 0; i < 10; i++) {
    const x = w * (0.18 + i * 0.07);
    const y = h * (0.75 + Math.sin(t * 1.4 + i) * 0.04);
    dot(x, y, 4 + (i % 3), i % 2 ? "--accent-3" : "--accent");
  }
}

function drawLove(w, h, t) {
  const cx = w / 2;
  const cy = h / 2;
  for (let i = 0; i < 7; i++) {
    const scale = 44 + i * 16 + Math.sin(t * 2 + i) * 5;
    ctx.globalAlpha = 0.12 + i * 0.055;
    heart(cx, cy, scale);
  }
  ctx.globalAlpha = 1;
  wave(w * 0.18, h * 0.72, w * 0.64, t, "--accent-2");
  wave(w * 0.18, h * 0.77, w * 0.64, t + 1.2, "--accent-3");
}

function drawAura(w, h, t) {
  const cx = w / 2;
  const cy = h * 0.52;
  for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = i % 2 ? cssVar("--accent-2") : cssVar("--accent");
    ctx.lineWidth = 16 - i;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70 + i * 24 + Math.sin(t + i) * 6, 98 + i * 20, Math.sin(t * 0.4) * 0.1, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  face(cx, cy, 52, t);
}

function drawButton(w, h, t) {
  const cx = w / 2;
  const cy = h / 2;
  for (let i = 0; i < 5; i++) {
    const size = 190 - i * 26 + Math.sin(t * 3 + i) * 5;
    roundedRect(cx - size / 2, cy - size / 2, size, size, 12, i % 2 ? "--accent-2" : "--accent", false);
  }
  roundedRect(cx - 78, cy - 38, 156, 76, 10, "--accent", true);
  ctx.fillStyle = cssVar("--bg");
  ctx.font = "700 18px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("TRIGGER", cx, cy + 7);
  for (let i = 0; i < 16; i++) {
    const angle = (Math.PI * 2 * i) / 16;
    const len = 125 + Math.sin(t * 4 + i) * 18;
    dot(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len, 4, "--accent-3");
  }
}

function drawArchetype(w, h, t) {
  const cx = w / 2;
  const cy = h * 0.5;
  const points = 5;
  ctx.strokeStyle = cssVar("--accent");
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= points; i++) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / points + t * 0.12;
    const r = i % 2 ? 112 : 164;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  for (let i = 0; i < points; i++) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / points + t * 0.12;
    star(cx + Math.cos(angle) * 164, cy + Math.sin(angle) * 164, 20, i % 2 ? "--accent-2" : "--accent-3");
  }
  roundedRect(cx - 70, cy - 98, 140, 196, 12, "--panel", true);
}

function dot(x, y, r, colorVar) {
  ctx.fillStyle = cssVar(colorVar);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function roundedRect(x, y, w, h, r, colorVar, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = cssVar(colorVar);
    ctx.fill();
  } else {
    ctx.strokeStyle = cssVar(colorVar);
    ctx.stroke();
  }
}

function wave(x, y, width, t, colorVar) {
  ctx.strokeStyle = cssVar(colorVar);
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const px = x + (width * i) / 80;
    const py = y + Math.sin(i * 0.28 + t * 3) * 12;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function heart(x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.fillStyle = cssVar("--accent-2");
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.bezierCurveTo(-58, -18, -38, -58, 0, -28);
  ctx.bezierCurveTo(38, -58, 58, -18, 0, 28);
  ctx.fill();
  ctx.restore();
}

function star(x, y, size, colorVar) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(size * 0.01);
  ctx.fillStyle = cssVar(colorVar);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? size * 0.45 : size;
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / 10;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function face(x, y, size, t) {
  dot(x, y, size, "--accent");
  ctx.fillStyle = cssVar("--bg");
  ctx.beginPath();
  ctx.arc(x - size * 0.32, y - size * 0.16, size * 0.07, 0, Math.PI * 2);
  ctx.arc(x + size * 0.32, y - size * 0.16, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = cssVar("--bg");
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y + size * 0.05, size * 0.36, 0.1, Math.PI - 0.1);
  ctx.stroke();
  dot(x + Math.sin(t) * size * 0.08, y - size * 0.68, size * 0.11, "--accent-3");
}

function maskShape(x, y, colorVar) {
  ctx.fillStyle = cssVar(colorVar);
  ctx.globalAlpha = 0.86;
  ctx.beginPath();
  ctx.roundRect(x - 88, y, 176, 164, 36);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = cssVar("--bg");
  ctx.beginPath();
  ctx.arc(x - 34, y + 64, 15, 0, Math.PI * 2);
  ctx.arc(x + 34, y + 64, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = cssVar("--bg");
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y + 96, 34, 0.1, Math.PI - 0.1);
  ctx.stroke();
}

const scenes = {
  radar: drawRadar,
  thermo: drawThermo,
  mirror: drawMirror,
  signal: drawSignal,
  fan: drawFan,
  charm: drawCharm,
  magnet: drawMagnet,
  map: drawMap,
  reaction: drawReaction,
  sentence: drawSentence,
  mask: drawMask,
  love: drawLove,
  aura: drawAura,
  button: drawButton,
  archetype: drawArchetype
};

function animate(now) {
  const rect = canvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  const t = now / 1000;
  clearScene(w, h);
  drawGrid(w, h, t);
  scenes[config.motif]?.(w, h, t);
  requestAnimationFrame(animate);
}

form.addEventListener("submit", startAnalysis);
copyButton.addEventListener("click", copyResult);
window.addEventListener("resize", setupCanvas);
setupCanvas();
requestAnimationFrame(animate);
