const concepts = {
  transform: {
    title: "线性变换",
    formula: "A x",
    text: "矩阵 A 不是一张数字表，而是一种空间动作：它同时移动所有向量和网格线。看网格如何倾斜、拉伸，就能直观看到矩阵在做什么。",
    matrix: [
      [1.1, 0.62],
      [-0.28, 0.92],
    ],
  },
  rank: {
    title: "秩与列空间",
    formula: "rank(A)",
    text: "秩描述矩阵输出空间的维度。秩为 2 时能铺满平面；秩为 1 时，整个平面被压到一条线，许多不同输入会变成同一个输出。",
    matrix: [
      [1.05, 0.7],
      [0.45, 0.3],
    ],
  },
  projection: {
    title: "投影与最小二乘",
    formula: "proj(b)",
    text: "当目标 b 不在可达的列空间里，最小二乘不会强行命中 b，而是找列空间上离 b 最近的点。残差方向与列空间正交。",
    matrix: [
      [1.15, 0.55],
      [0.38, 0.18],
    ],
    target: [1.35, 1.2],
  },
  eigen: {
    title: "特征向量",
    formula: "A v = λv",
    text: "大多数方向经过矩阵会转向，特征向量很特殊：方向保持不变，只被拉长、压短或反向。它揭示变换自身偏爱的轴。",
    matrix: [
      [1.45, 0.25],
      [0.25, 0.85],
    ],
  },
  pseudoinverse: {
    title: "伪逆",
    formula: "A⁺b",
    text: "伪逆处理不可逆和信息丢失：先把 b 投影到 A 能到达的列空间，再从所有反解里选长度最短的那个。它是几何上的“最合理返回”。",
    matrix: [
      [1.0, 0.65],
      [0.42, 0.27],
    ],
    target: [1.45, 1.05],
  },
};

const canvas = document.getElementById("spaceCanvas");
const ctx = canvas.getContext("2d");
const title = document.getElementById("conceptTitle");
const formula = document.getElementById("conceptFormula");
const text = document.getElementById("conceptText");
const tabs = [...document.querySelectorAll(".concept-tab")];
const heroCopy = document.querySelector(".hero-copy");
const transformLab = document.querySelector(".transform-lab");
const desktopHeroQuery = window.matchMedia("(min-width: 1181px)");
let activeConcept = "transform";

function syncHeroCards() {
  if (!desktopHeroQuery.matches) {
    transformLab.style.height = "";
    return;
  }

  transformLab.style.height = `${heroCopy.offsetHeight}px`;
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return [rect.width, rect.height];
}

function multiply(matrix, vector) {
  return [
    matrix[0][0] * vector[0] + matrix[0][1] * vector[1],
    matrix[1][0] * vector[0] + matrix[1][1] * vector[1],
  ];
}

function toScreen(point, scale, origin) {
  return [origin[0] + point[0] * scale, origin[1] - point[1] * scale];
}

function drawLine(a, b, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function drawArrow(vector, color, label, scale, origin, width = 4) {
  const end = toScreen(vector, scale, origin);
  drawLine(origin, end, color, width);
  const angle = Math.atan2(origin[1] - end[1], end[0] - origin[0]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(end[0], end[1]);
  ctx.lineTo(end[0] - 13 * Math.cos(angle - 0.42), end[1] + 13 * Math.sin(angle - 0.42));
  ctx.lineTo(end[0] - 13 * Math.cos(angle + 0.42), end[1] + 13 * Math.sin(angle + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.font = "700 18px system-ui, sans-serif";
  ctx.fillText(label, end[0] + 10, end[1] - 10);
}

function drawGrid(matrix, scale, origin) {
  const limit = 4;
  for (let i = -limit; i <= limit; i += 1) {
    const a = multiply(matrix, [-limit, i]);
    const b = multiply(matrix, [limit, i]);
    const c = multiply(matrix, [i, -limit]);
    const d = multiply(matrix, [i, limit]);
    drawLine(toScreen(a, scale, origin), toScreen(b, scale, origin), "rgba(27, 123, 114, 0.20)");
    drawLine(toScreen(c, scale, origin), toScreen(d, scale, origin), "rgba(50, 100, 180, 0.18)");
  }
}

function projectToLine(point, direction) {
  const dot = point[0] * direction[0] + point[1] * direction[1];
  const norm = direction[0] ** 2 + direction[1] ** 2 || 1;
  const t = dot / norm;
  return [direction[0] * t, direction[1] * t];
}

function drawScene() {
  const config = concepts[activeConcept];
  syncHeroCards();
  const [width, height] = resizeCanvas();
  const origin = [width * 0.5, height * 0.54];
  const scale = Math.min(width, height) / 7.2;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fbfbf8";
  ctx.fillRect(0, 0, width, height);

  for (let i = -4; i <= 4; i += 1) {
    drawLine(toScreen([-4.5, i], scale, origin), toScreen([4.5, i], scale, origin), "rgba(21, 32, 30, 0.06)");
    drawLine(toScreen([i, -3.4], scale, origin), toScreen([i, 3.4], scale, origin), "rgba(21, 32, 30, 0.06)");
  }
  drawLine(toScreen([-4.5, 0], scale, origin), toScreen([4.5, 0], scale, origin), "rgba(21, 32, 30, 0.24)", 1.4);
  drawLine(toScreen([0, -3.4], scale, origin), toScreen([0, 3.4], scale, origin), "rgba(21, 32, 30, 0.24)", 1.4);

  drawGrid(config.matrix, scale, origin);
  drawArrow(multiply(config.matrix, [1, 0]), "#3264b4", "A e1", scale, origin);
  drawArrow(multiply(config.matrix, [0, 1]), "#1b7b72", "A e2", scale, origin);

  if (activeConcept === "projection" || activeConcept === "pseudoinverse") {
    const lineDirection = multiply(config.matrix, [1, 0]);
    const target = config.target;
    const projection = projectToLine(target, lineDirection);
    drawArrow(target, "#d95336", "b", scale, origin, 3.5);
    drawArrow(projection, "#a06f1b", "proj(b)", scale, origin, 3.5);
    drawLine(toScreen(target, scale, origin), toScreen(projection, scale, origin), "rgba(217, 83, 54, 0.55)", 2);
  }

  if (activeConcept === "eigen") {
    drawArrow([1.7, 1.7], "#d95336", "v1", scale, origin, 4);
    drawArrow([-1.3, 1.3], "#a06f1b", "v2", scale, origin, 4);
  }

  ctx.fillStyle = "rgba(21, 32, 30, 0.68)";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillText("原坐标网格淡灰显示，彩色网格表示矩阵作用后的空间。", 24, height - 24);
}

function setConcept(name) {
  activeConcept = name;
  const config = concepts[name];
  title.textContent = config.title;
  formula.textContent = config.formula;
  text.textContent = config.text;
  tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.concept === name));
  drawScene();
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => setConcept(tab.dataset.concept));
});

setConcept(activeConcept);
window.addEventListener("resize", drawScene);
