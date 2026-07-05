const presets = {
  full: {
    A: [
      [1.2, 0.45],
      [-0.35, 1.05],
    ],
    b: [2.2, 1.3],
  },
  rank1: {
    A: [
      [1.4, 0.7],
      [0.8, 0.4],
    ],
    b: [2.4, -0.55],
  },
  wide: {
    A: [
      [1.25, -0.75],
      [-0.5, 0.3],
    ],
    b: [1.6, -0.4],
  },
  zero: {
    A: [
      [0, 0],
      [0, 0],
    ],
    b: [1.8, 1.2],
  },
};

const state = structuredClone(presets.full);

const matrixInputs = document.querySelector("#matrixInputs");
const bx = document.querySelector("#bx");
const by = document.querySelector("#by");
const bxOut = document.querySelector("#bxOut");
const byOut = document.querySelector("#byOut");
const rankPill = document.querySelector("#rankPill");
const pinvText = document.querySelector("#pinvText");
const xText = document.querySelector("#xText");
const pText = document.querySelector("#pText");
const rText = document.querySelector("#rText");
const storyTitle = document.querySelector("#storyTitle");
const storyText = document.querySelector("#storyText");
const inputCaption = document.querySelector("#inputCaption");
const outputCaption = document.querySelector("#outputCaption");
const domainCanvas = document.querySelector("#domainCanvas");
const rangeCanvas = document.querySelector("#rangeCanvas");

const colors = {
  axis: "#aab6b1",
  grid: "#e7ece8",
  ink: "#17211f",
  muted: "#61706d",
  a1: "#315bb7",
  a2: "#1e7f73",
  b: "#d94f30",
  projection: "#7b4cc2",
  residual: "#9b6a12",
  nullspace: "#7c8792",
  rowspace: "#1e7f73",
};

function init() {
  matrixInputs.innerHTML = "";
  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      const input = document.createElement("input");
      input.type = "number";
      input.step = "0.05";
      input.dataset.row = i;
      input.dataset.col = j;
      input.ariaLabel = `A ${i + 1}${j + 1}`;
      input.addEventListener("input", () => {
        state.A[i][j] = Number(input.value) || 0;
        clearActivePreset();
        render();
      });
      matrixInputs.appendChild(input);
    }
  }

  bx.addEventListener("input", () => {
    state.b[0] = Number(bx.value);
    render();
  });
  by.addEventListener("input", () => {
    state.b[1] = Number(by.value);
    render();
  });

  document.querySelectorAll("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      const preset = presets[button.dataset.preset];
      state.A = structuredClone(preset.A);
      state.b = [...preset.b];
      document.querySelectorAll("[data-preset]").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      render();
    });
  });

  render();
}

function clearActivePreset() {
  document.querySelectorAll("[data-preset]").forEach((button) => button.classList.remove("active"));
}

function render() {
  syncInputs();
  const model = computeModel(state.A, state.b);
  updateText(model);
  drawDomain(model);
  drawRange(model);
}

function syncInputs() {
  [...matrixInputs.querySelectorAll("input")].forEach((input) => {
    const row = Number(input.dataset.row);
    const col = Number(input.dataset.col);
    input.value = fmt(state.A[row][col], 2);
  });
  bx.value = state.b[0];
  by.value = state.b[1];
  bxOut.value = fmt(state.b[0], 2);
  byOut.value = fmt(state.b[1], 2);
}

function computeModel(A, b) {
  const rank = rank2(A);
  const Ap = pseudoInverse2(A, rank);
  const x = matVec(Ap, b);
  const projection = matVec(A, x);
  const residual = sub(b, projection);
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const col1 = [A[0][0], A[1][0]];
  const col2 = [A[0][1], A[1][1]];
  const nullVector = rank === 1 ? normalize([-A[0][1] || -A[1][1], A[0][0] || A[1][0]]) : null;
  const columnVector = rank === 1 ? normalize(longer(col1, col2)) : null;
  const rowVector = rank === 1 ? normalize(longer([A[0][0], A[0][1]], [A[1][0], A[1][1]])) : null;

  return {
    A,
    Ap,
    b,
    x,
    projection,
    residual,
    rank,
    det,
    col1,
    col2,
    nullVector,
    columnVector,
    rowVector,
    residualNorm: norm(residual),
    xNorm: norm(x),
  };
}

function pseudoInverse2(A, rank) {
  const [[a, b], [c, d]] = A;
  if (rank === 2) {
    const det = a * d - b * c;
    return [
      [d / det, -b / det],
      [-c / det, a / det],
    ];
  }

  if (rank === 1) {
    const frob2 = a * a + b * b + c * c + d * d;
    return [
      [a / frob2, c / frob2],
      [b / frob2, d / frob2],
    ];
  }

  return [
    [0, 0],
    [0, 0],
  ];
}

function rank2(A) {
  const [[a, b], [c, d]] = A;
  const frob = Math.hypot(a, b, c, d);
  if (frob < 1e-9) return 0;
  const det = a * d - b * c;
  return Math.abs(det) > 1e-7 * Math.max(1, frob * frob) ? 2 : 1;
}

function updateText(model) {
  rankPill.textContent = `rank ${model.rank}`;
  pinvText.innerHTML = matrixHtml(model.Ap);
  xText.textContent = vectorText(model.x);
  pText.textContent = vectorText(model.projection);
  rText.textContent = `${vectorText(model.residual)}  |r|=${fmt(model.residualNorm, 3)}`;

  if (model.rank === 2) {
    storyTitle.textContent = "满秩时：伪逆退化为普通逆";
    storyText.textContent =
      "A 把输入平面无折叠地变成输出平面，所以每个 b 都有唯一的 x。此时 A+ = A^-1，残差为 0，几何上就是把 b 精确拉回输入空间。";
    inputCaption.textContent = "x* 是唯一精确解";
    outputCaption.textContent = "列空间覆盖整个输出平面";
  } else if (model.rank === 1) {
    storyTitle.textContent = "秩亏时：先投影，再选最短";
    storyText.textContent =
      "A 会把整个输入平面压到输出空间的一条线上。若 b 不在线上，A+b 先忽略垂直于列空间的部分，只追 b 的正交投影；若许多 x 都能映到同一个点，伪逆选择垂直于零空间、长度最短的那个。";
    inputCaption.textContent = "灰线是零空间，绿线是行空间";
    outputCaption.textContent = "紫点是 b 在列空间上的投影";
  } else {
    storyTitle.textContent = "零矩阵时：没有可恢复的信息";
    storyText.textContent =
      "A 把所有 x 都映到原点。最接近 b 的输出只能是 0，而所有输入都一样好；Moore-Penrose 条件选择最短的 x，也就是原点。";
    inputCaption.textContent = "最短解是原点";
    outputCaption.textContent = "列空间只剩原点";
  }
}

function drawDomain(model) {
  const ctx = prepCanvas(domainCanvas);
  const view = makeView(domainCanvas, 3.2);
  drawGrid(ctx, view);

  if (model.rank === 1 && model.nullVector) {
    drawInfiniteLine(ctx, view, model.nullVector, colors.nullspace, "零空间 N(A)", -0.18);
  }
  if (model.rank === 1 && model.rowVector) {
    drawInfiniteLine(ctx, view, model.rowVector, colors.rowspace, "行空间 Row(A)", 0.18);
  }

  drawSolutionFamily(ctx, view, model);
  drawVector(ctx, view, [0, 0], model.x, colors.projection, "x* = A+b", 3.5);
  drawPoint(ctx, view, model.x, colors.projection);
  drawLegend(ctx, [
    ["x*", colors.projection],
    ["Row(A)", colors.rowspace],
    ["N(A)", colors.nullspace],
  ]);
}

function drawRange(model) {
  const ctx = prepCanvas(rangeCanvas);
  const maxLen = Math.max(3, norm(model.b), norm(model.col1), norm(model.col2), norm(model.projection)) + 0.7;
  const view = makeView(rangeCanvas, Math.min(5.2, Math.max(3.2, maxLen)));
  drawGrid(ctx, view);

  if (model.rank === 1 && model.columnVector) {
    drawInfiniteLine(ctx, view, model.columnVector, colors.rowspace, "列空间 Col(A)", 0.2);
  } else if (model.rank === 0) {
    drawPoint(ctx, view, [0, 0], colors.rowspace);
    drawLabel(ctx, view, [0.14, 0.18], "Col(A) = {0}", colors.rowspace);
  }

  drawVector(ctx, view, [0, 0], model.col1, colors.a1, "a1", 2.6);
  drawVector(ctx, view, [0, 0], model.col2, colors.a2, "a2", 2.6);
  drawVector(ctx, view, [0, 0], model.b, colors.b, "b", 3.4);
  drawVector(ctx, view, [0, 0], model.projection, colors.projection, "AA+b", 3.4);
  drawDashedSegment(ctx, view, model.projection, model.b, colors.residual);
  drawLabel(ctx, view, midpoint(model.projection, model.b), "残差 r", colors.residual);
  drawPoint(ctx, view, model.projection, colors.projection);
  drawPoint(ctx, view, model.b, colors.b);

  if (model.rank === 2) {
    drawParallelogram(ctx, view, model.col1, model.col2);
  }

  drawLegend(ctx, [
    ["b", colors.b],
    ["AA+b", colors.projection],
    ["a1", colors.a1],
    ["a2", colors.a2],
  ]);
}

function prepCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(rect.width * ratio));
  canvas.height = Math.max(1, Math.round((rect.width * 7) / 9 * ratio));
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function makeView(canvas, span) {
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.width / ratio;
  const height = canvas.height / ratio;
  const scale = Math.min(width, height) / (span * 2);
  return {
    width,
    height,
    span,
    scale,
    ox: width / 2,
    oy: height / 2,
    toScreen: ([x, y]) => [width / 2 + x * scale, height / 2 - y * scale],
  };
}

function drawGrid(ctx, view) {
  ctx.clearRect(0, 0, view.width, view.height);
  ctx.fillStyle = "#fbfcfa";
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.lineWidth = 1;
  ctx.strokeStyle = colors.grid;
  for (let i = Math.ceil(-view.span); i <= view.span; i += 1) {
    const [x] = view.toScreen([i, 0]);
    const [, y] = view.toScreen([0, i]);
    line(ctx, [x, 0], [x, view.height]);
    line(ctx, [0, y], [view.width, y]);
  }
  ctx.strokeStyle = colors.axis;
  ctx.lineWidth = 1.4;
  line(ctx, [0, view.oy], [view.width, view.oy]);
  line(ctx, [view.ox, 0], [view.ox, view.height]);
  drawLabel(ctx, view, [view.span - 0.25, -0.24], "1", colors.muted);
  drawLabel(ctx, view, [0.12, view.span - 0.35], "2", colors.muted);
}

function drawVector(ctx, view, start, end, color, label, width = 3) {
  const a = view.toScreen(start);
  const b = view.toScreen(end);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  line(ctx, a, b);
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const head = 10;
  ctx.beginPath();
  ctx.moveTo(b[0], b[1]);
  ctx.lineTo(b[0] - head * Math.cos(angle - Math.PI / 7), b[1] - head * Math.sin(angle - Math.PI / 7));
  ctx.lineTo(b[0] - head * Math.cos(angle + Math.PI / 7), b[1] - head * Math.sin(angle + Math.PI / 7));
  ctx.closePath();
  ctx.fill();
  if (label && norm(end) > 0.06) {
    drawLabel(ctx, view, add(end, scaleVec(normalize(end), 0.22)), label, color);
  }
  ctx.restore();
}

function drawPoint(ctx, view, point, color) {
  const [x, y] = view.toScreen(point);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLabel(ctx, view, point, text, color) {
  const [x, y] = view.toScreen(point);
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = "700 13px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawInfiniteLine(ctx, view, direction, color, label, offset = 0) {
  const d = normalize(direction);
  const n = [-d[1], d[0]];
  const start = add(scaleVec(d, -view.span * 1.45), scaleVec(n, offset));
  const end = add(scaleVec(d, view.span * 1.45), scaleVec(n, offset));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 7]);
  line(ctx, view.toScreen(start), view.toScreen(end));
  ctx.restore();
  drawLabel(ctx, view, add(scaleVec(d, view.span * 0.72), scaleVec(n, offset + 0.22)), label, color);
}

function drawSolutionFamily(ctx, view, model) {
  if (model.rank !== 1 || !model.nullVector) return;
  const d = normalize(model.nullVector);
  const start = add(model.x, scaleVec(d, -view.span));
  const end = add(model.x, scaleVec(d, view.span));
  ctx.save();
  ctx.strokeStyle = "rgba(123, 76, 194, 0.42)";
  ctx.lineWidth = 5;
  ctx.setLineDash([4, 10]);
  line(ctx, view.toScreen(start), view.toScreen(end));
  ctx.restore();
  drawLabel(ctx, view, add(model.x, scaleVec(d, 1.45)), "同一投影的全部解", colors.projection);
}

function drawDashedSegment(ctx, view, start, end, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 6]);
  line(ctx, view.toScreen(start), view.toScreen(end));
  ctx.restore();
}

function drawParallelogram(ctx, view, a, b) {
  const points = [[0, 0], a, add(a, b), b];
  ctx.save();
  ctx.fillStyle = "rgba(49, 91, 183, 0.08)";
  ctx.strokeStyle = "rgba(49, 91, 183, 0.34)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  points.forEach((point, index) => {
    const [x, y] = view.toScreen(point);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLegend(ctx, items) {
  ctx.save();
  ctx.font = "700 12px Inter, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  let x = 16;
  const y = 18;
  items.forEach(([label, color]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.muted;
    ctx.fillText(label, x + 10, y);
    x += ctx.measureText(label).width + 42;
  });
  ctx.restore();
}

function line(ctx, a, b) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function matVec(M, v) {
  return [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
}

function add(a, b) {
  return [a[0] + b[0], a[1] + b[1]];
}

function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1]];
}

function scaleVec(v, scalar) {
  return [v[0] * scalar, v[1] * scalar];
}

function midpoint(a, b) {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

function norm(v) {
  return Math.hypot(v[0], v[1]);
}

function normalize(v) {
  const n = norm(v);
  return n < 1e-9 ? [1, 0] : [v[0] / n, v[1] / n];
}

function longer(a, b) {
  return norm(a) >= norm(b) ? a : b;
}

function fmt(value, digits = 2) {
  if (Math.abs(value) < 1e-10) return "0";
  return Number(value).toFixed(digits);
}

function vectorText(v) {
  return `[${fmt(v[0], 3)}, ${fmt(v[1], 3)}]`;
}

function matrixHtml(M) {
  return `[[${fmt(M[0][0], 3)}, ${fmt(M[0][1], 3)}],<br>[${fmt(M[1][0], 3)}, ${fmt(M[1][1], 3)}]]`;
}

window.addEventListener("resize", render);
init();
