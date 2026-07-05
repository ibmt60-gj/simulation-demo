const cases = {
  rain: {
    label: "防汛-电力",
    names: ["防汛办", "电力公司"],
    features: ["降雨量", "电网故障", "道路积水"],
    R: [
      [1, 0.5],
      [0.5, 1],
      [0, 0],
    ],
    q: [1, 0, 0],
    lambda: 0,
    tau: 0.5,
    story:
      "这是附件中的第一个算例。r1 与 r2 都带有对方业务的影子，直接用 rᵀq 会把纯暴雨误读成电力也需响应；u 通过负权重抵消共同部分，把“真正区分防汛与电力”的坐标拉出来。",
  },
  chemical: {
    label: "水务-环保",
    names: ["水务局", "环保局"],
    features: ["常规污染", "剧毒物质", "水质浑浊"],
    R: [
      [1, 0.96],
      [0, 0.2],
      [0.35, 0.34],
    ],
    q: [1, 0.15, 0.32],
    lambda: 0.05,
    tau: 0.1,
    story:
      "这个场景对应附件中的“微弱专属特征确权”。两个角色几乎共享常规污染维度，但环保局对剧毒物质有小幅专属敏感度。低温度 τ 会把这种微弱差异转成明确主责。",
  },
  orthogonal: {
    label: "清晰分工",
    names: ["部门 A", "部门 B"],
    features: ["特征 1", "特征 2", "共享背景"],
    R: [
      [1, 0],
      [0, 1],
      [0.08, 0.08],
    ],
    q: [0.92, 0.12, 0.08],
    lambda: 0,
    tau: 0.25,
    story:
      "当 r 本身近似正交时，对偶基 u 与原始角色 r 很接近，伪逆不需要大幅“拉开边界”。这说明 u 不是另一套职责，而是 r 在非正交空间里的校正坐标。",
  },
  parallel: {
    label: "高度重叠",
    names: ["部门 A", "部门 B"],
    features: ["共识特征", "边界特征", "背景噪声"],
    R: [
      [1, 0.98],
      [0.5, 0.53],
      [0.2, 0.19],
    ],
    q: [1, 0.52, 0.2],
    lambda: 0,
    tau: 0.2,
    story:
      "当两个 r 几乎平行，λ=0 的对偶基会变得很长，微小噪声也可能被放大。调高 λ 可以看到 u 变短、系统更稳，但 UᵀR 不再完全等于单位矩阵，代表硬解耦被软化。",
  },
};

const state = structuredClone(cases.rain);

const ui = {
  modeTag: document.querySelector("#modeTag"),
  lambda: document.querySelector("#lambda"),
  tau: document.querySelector("#tau"),
  lambdaOut: document.querySelector("#lambdaOut"),
  tauOut: document.querySelector("#tauOut"),
  qSliders: document.querySelector("#qSliders"),
  rSliders: document.querySelector("#rSliders"),
  conditionText: document.querySelector("#conditionText"),
  winnerText: document.querySelector("#winnerText"),
  rawBar1: document.querySelector("#rawBar1"),
  rawBar2: document.querySelector("#rawBar2"),
  dualBar1: document.querySelector("#dualBar1"),
  dualBar2: document.querySelector("#dualBar2"),
  softBar1: document.querySelector("#softBar1"),
  softBar2: document.querySelector("#softBar2"),
  rawText: document.querySelector("#rawText"),
  dualText: document.querySelector("#dualText"),
  softText: document.querySelector("#softText"),
  gramText: document.querySelector("#gramText"),
  uText: document.querySelector("#uText"),
  dualCheckText: document.querySelector("#dualCheckText"),
  metricText: document.querySelector("#metricText"),
  orthText: document.querySelector("#orthText"),
  storyTitle: document.querySelector("#storyTitle"),
  storyText: document.querySelector("#storyText"),
  canvas: document.querySelector("#geometryCanvas"),
};

const palette = {
  axis: "#aab6b1",
  grid: "#e7ece8",
  ink: "#182321",
  muted: "#65736f",
  r1: "#315bb7",
  r2: "#1e7f73",
  u1: "#d94f30",
  u2: "#7b4cc2",
  q: "#9b6a12",
};

function init() {
  document.querySelectorAll("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      Object.assign(state, structuredClone(cases[button.dataset.preset]));
      document.querySelectorAll("[data-preset]").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      buildSliders();
      render();
    });
  });

  ui.lambda.addEventListener("input", () => {
    state.lambda = Number(ui.lambda.value);
    render();
  });
  ui.tau.addEventListener("input", () => {
    state.tau = Number(ui.tau.value);
    render();
  });
  window.addEventListener("resize", render);

  buildSliders();
  render();
}

function buildSliders() {
  ui.qSliders.innerHTML = "";
  ui.rSliders.innerHTML = "";

  state.features.forEach((feature, i) => {
    ui.qSliders.appendChild(sliderRow(`q · ${feature}`, state.q[i], -0.5, 1.5, 0.01, (value) => {
      state.q[i] = value;
      render();
    }));

    for (let col = 0; col < 2; col += 1) {
      ui.rSliders.appendChild(
        sliderRow(`${state.names[col]} r${col + 1} · ${feature}`, state.R[i][col], -0.5, 1.5, 0.01, (value) => {
          state.R[i][col] = value;
          render();
        }),
      );
    }
  });
}

function sliderRow(label, value, min, max, step, onInput) {
  const row = document.createElement("label");
  row.className = "component-row";
  const text = document.createElement("span");
  const name = document.createElement("span");
  const output = document.createElement("output");
  const input = document.createElement("input");
  name.textContent = label;
  output.value = fmt(value, 2);
  input.type = "range";
  input.min = min;
  input.max = max;
  input.step = step;
  input.value = value;
  input.addEventListener("input", () => {
    const next = Number(input.value);
    output.value = fmt(next, 2);
    onInput(next);
  });
  text.append(name, output);
  row.append(text, input);
  return row;
}

function render() {
  ui.modeTag.textContent = state.label;
  ui.lambda.value = state.lambda;
  ui.tau.value = state.tau;
  ui.lambdaOut.value = fmt(state.lambda, 3);
  ui.tauOut.value = fmt(state.tau, 2);

  const model = compute();
  updatePanels(model);
  draw(model);
}

function compute() {
  const R = state.R;
  const r1 = column(R, 0);
  const r2 = column(R, 1);
  const gram = [
    [dot(r1, r1), dot(r1, r2)],
    [dot(r2, r1), dot(r2, r2)],
  ];
  const regGram = [
    [gram[0][0] + state.lambda, gram[0][1]],
    [gram[1][0], gram[1][1] + state.lambda],
  ];
  const inv = inverse2(regGram);
  const U = multiply3x2By2x2(R, inv);
  const u1 = column(U, 0);
  const u2 = column(U, 1);
  const check = multiply2x3By3x2(transpose(U), R);
  const rawScores = [dot(r1, state.q), dot(r2, state.q)];
  const dualScores = [dot(u1, state.q), dot(u2, state.q)];
  const rawWeights = softmax(rawScores, state.tau);
  const dualWeights = softmax(dualScores, state.tau);
  const eigen = eigen2(gram);
  const condition = eigen.min <= 1e-10 ? Infinity : eigen.max / eigen.min;
  const crosstalk = Math.abs(check[0][1]) + Math.abs(check[1][0]);

  return { R, r1, r2, gram, U, u1, u2, check, rawScores, dualScores, rawWeights, dualWeights, condition, crosstalk };
}

function updatePanels(model) {
  ui.conditionText.textContent = `condition: ${Number.isFinite(model.condition) ? fmt(model.condition, 1) : "∞"}`;
  ui.orthText.textContent = state.lambda < 1e-9 ? "UᵀR ≈ I" : "UᵀR 被正则化软化";
  const winner = model.dualWeights[0] >= model.dualWeights[1] ? state.names[0] : state.names[1];
  ui.winnerText.textContent = `主责：${winner}`;

  setPairBars(ui.rawBar1, ui.rawBar2, model.rawWeights);
  setPairBars(ui.dualBar1, ui.dualBar2, normalizedSigned(model.dualScores));
  setPairBars(ui.softBar1, ui.softBar2, model.dualWeights);

  ui.rawText.textContent = `${state.names[0]} ${fmt(model.rawScores[0], 3)} / ${state.names[1]} ${fmt(model.rawScores[1], 3)}`;
  ui.dualText.textContent = `${state.names[0]} ${fmt(model.dualScores[0], 3)} / ${state.names[1]} ${fmt(model.dualScores[1], 3)}`;
  ui.softText.textContent = `${state.names[0]} ${(model.dualWeights[0] * 100).toFixed(1)}% / ${state.names[1]} ${(model.dualWeights[1] * 100).toFixed(1)}%`;

  ui.gramText.textContent = matrixText(model.gram);
  ui.uText.textContent = matrixText(model.U);
  ui.dualCheckText.textContent = matrixText(model.check);
  ui.metricText.textContent = [
    `||u1|| = ${fmt(norm(model.u1), 3)}`,
    `||u2|| = ${fmt(norm(model.u2), 3)}`,
    `offdiag = ${fmt(model.crosstalk, 3)}`,
    `cos(r1,r2) = ${fmt(dot(model.r1, model.r2) / Math.max(1e-9, norm(model.r1) * norm(model.r2)), 3)}`,
  ].join("\n");

  ui.storyText.textContent = state.story;
}

function setPairBars(left, right, values) {
  left.style.width = `${Math.max(0, Math.min(1, values[0])) * 100}%`;
  right.style.width = `${Math.max(0, Math.min(1, values[1])) * 100}%`;
}

function draw(model) {
  const ctx = prepCanvas(ui.canvas);
  const vectors = [model.r1, model.r2, model.u1, model.u2, state.q];
  const maxLen = Math.max(1.7, ...vectors.map((v) => Math.hypot(v[0], v[1])));
  const view = makeView(ui.canvas, Math.min(9, maxLen + 0.65));
  drawGrid(ctx, view);

  drawVector(ctx, view, [0, 0], [model.r1[0], model.r1[1]], palette.r1, `r1 ${state.names[0]}`, 3);
  drawVector(ctx, view, [0, 0], [model.r2[0], model.r2[1]], palette.r2, `r2 ${state.names[1]}`, 3);
  drawVector(ctx, view, [0, 0], [model.u1[0], model.u1[1]], palette.u1, "u1", 3);
  drawVector(ctx, view, [0, 0], [model.u2[0], model.u2[1]], palette.u2, "u2", 3);
  drawVector(ctx, view, [0, 0], [state.q[0], state.q[1]], palette.q, "q", 3.5);

  drawAngle(ctx, view, model.r1, model.r2);
  drawLegend(ctx, [
    ["r1", palette.r1],
    ["r2", palette.r2],
    ["u1", palette.u1],
    ["u2", palette.u2],
    ["q", palette.q],
  ]);

  ctx.save();
  ctx.fillStyle = palette.muted;
  ctx.font = "700 13px Inter, system-ui, sans-serif";
  ctx.fillText(`第三维：${state.features[2]}  r1=${fmt(model.r1[2], 2)}, r2=${fmt(model.r2[2], 2)}, q=${fmt(state.q[2], 2)}`, 18, view.height - 18);
  ctx.restore();
}

function prepCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(rect.width * ratio));
  canvas.height = Math.max(1, Math.round((rect.width * 31) / 48 * ratio));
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
  ctx.strokeStyle = palette.grid;
  for (let i = Math.ceil(-view.span); i <= view.span; i += 1) {
    line(ctx, view.toScreen([i, -view.span]), view.toScreen([i, view.span]));
    line(ctx, view.toScreen([-view.span, i]), view.toScreen([view.span, i]));
  }
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1.4;
  line(ctx, [0, view.oy], [view.width, view.oy]);
  line(ctx, [view.ox, 0], [view.ox, view.height]);
  drawLabel(ctx, view, [view.span - 0.25, -0.22], state.features[0], palette.muted);
  drawLabel(ctx, view, [0.35, view.span - 0.28], state.features[1], palette.muted);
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
  if (label && Math.hypot(end[0], end[1]) > 0.05) drawLabel(ctx, view, add(end, scale(normalize(end), 0.22)), label, color);
  ctx.restore();
}

function drawAngle(ctx, view, a, b) {
  const va = normalize([a[0], a[1]]);
  const vb = normalize([b[0], b[1]]);
  const start = Math.atan2(va[1], va[0]);
  let end = Math.atan2(vb[1], vb[0]);
  while (end < start) end += Math.PI * 2;
  if (end - start > Math.PI) end -= Math.PI * 2;
  const center = view.toScreen([0, 0]);
  ctx.save();
  ctx.strokeStyle = "rgba(155, 106, 18, 0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(center[0], center[1], 44, -start, -end, end < start);
  ctx.stroke();
  ctx.restore();
}

function drawLabel(ctx, view, point, text, color) {
  const [x, y] = view.toScreen(point);
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = "800 13px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawLegend(ctx, items) {
  ctx.save();
  ctx.font = "800 12px Inter, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  let x = 18;
  const y = 20;
  items.forEach(([label, color]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.muted;
    ctx.fillText(label, x + 10, y);
    x += ctx.measureText(label).width + 40;
  });
  ctx.restore();
}

function line(ctx, a, b) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function column(M, col) {
  return M.map((row) => row[col]);
}

function transpose(M) {
  return M[0].map((_, col) => M.map((row) => row[col]));
}

function dot(a, b) {
  return a.reduce((sum, value, i) => sum + value * b[i], 0);
}

function norm(v) {
  return Math.hypot(...v);
}

function normalize(v) {
  const n = Math.hypot(v[0], v[1]);
  return n < 1e-9 ? [1, 0] : [v[0] / n, v[1] / n];
}

function add(a, b) {
  return [a[0] + b[0], a[1] + b[1]];
}

function scale(v, k) {
  return [v[0] * k, v[1] * k];
}

function inverse2(M) {
  const [[a, b], [c, d]] = M;
  const det = a * d - b * c;
  const safe = Math.abs(det) < 1e-9 ? Math.sign(det || 1) * 1e-9 : det;
  return [
    [d / safe, -b / safe],
    [-c / safe, a / safe],
  ];
}

function multiply3x2By2x2(A, B) {
  return A.map((row) => [row[0] * B[0][0] + row[1] * B[1][0], row[0] * B[0][1] + row[1] * B[1][1]]);
}

function multiply2x3By3x2(A, B) {
  return A.map((row) => [dot(row, column(B, 0)), dot(row, column(B, 1))]);
}

function eigen2(M) {
  const [[a, b], [, d]] = M;
  const trace = a + d;
  const delta = Math.sqrt(Math.max(0, (a - d) ** 2 + 4 * b * b));
  return { max: (trace + delta) / 2, min: (trace - delta) / 2 };
}

function softmax(values, tau) {
  const scaled = values.map((v) => v / tau);
  const max = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((v) => v / sum);
}

function normalizedSigned(values) {
  const min = Math.min(...values);
  const shifted = values.map((value) => value - min + 0.001);
  const sum = shifted.reduce((a, b) => a + b, 0);
  return shifted.map((value) => value / sum);
}

function matrixText(M) {
  return M.map((row) => `[${row.map((value) => fmt(value, 3)).join(", ")}]`).join("\n");
}

function fmt(value, digits = 2) {
  if (!Number.isFinite(value)) return "∞";
  if (Math.abs(value) < 1e-10) return "0";
  return Number(value).toFixed(digits);
}

init();
