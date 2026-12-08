import { stops } from "./expedition.mjs";

export function drawMap(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.width, height = canvas.height;
  ctx.scale(width / 1000, height / 400);
  const paper = ctx.createLinearGradient(0, 0, 1000, 400);
  paper.addColorStop(0, "#deebbc");
  paper.addColorStop(.51, "#bbd5af");
  paper.addColorStop(1, "#f1d8a4");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1000, 400);

  const noise = (n) => ((Math.sin(n * 317.71) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; i < 380; i++) {
    const x = noise(i + 7) * 1000, y = noise(i + 188) * 400;
    ctx.fillStyle = i % 2 ? "#fdf3ce66" : "#617f5523";
    ctx.fillRect(x, y, 2 + noise(i + 95) * 4, 1.5);
  }

  const river = new Path2D("M -25 164 C 66 86 108 163 191 240 S 274 266 327 211 S 407 96 478 117 S 563 264 642 263 S 726 151 800 141 S 927 199 1025 77");
  ctx.lineCap = "round";
  for (const [size, shade] of [[62, "#a6c9a3"], [49, "#8fc3bf"], [36, "#6ca7af"], [11, "#8fc2bd77"]]) {
    ctx.lineWidth = size;
    ctx.strokeStyle = shade;
    ctx.stroke(river);
  }
  ctx.strokeStyle = "#e5f5d48a";
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 19, 22, 46]);
  ctx.stroke(river);
  ctx.setLineDash([]);

  for (let i = 0; i < 72; i++) {
    const x = 20 + 964 * noise(i + 791), y = i % 2 ? 47 + 83 * noise(i + 11) : 298 + 87 * noise(i + 21);
    const size = 7 + 13 * noise(i + 665);
    ctx.fillStyle = "#617e5038";
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 7, size, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#85664d";
    ctx.fillRect(x - 1.5, y - 4, 3, 11);
    ctx.fillStyle = x > 675 ? (i % 3 ? "#a4a06a" : "#ce9d67") : i % 3 ? "#789d70" : "#91af77";
    ctx.beginPath();
    ctx.ellipse(x, y - 9, size * .70, size * .83, -.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff2bb37";
    ctx.beginPath();
    ctx.ellipse(x - size * .21, y - 12, size * .37, size * .51, .3, 0, Math.PI * 2);
    ctx.fill();
  }

  const route = new Path2D();
  const nodes = stops.map(({ x, y }) => [x * 10, y * 4]);
  route.moveTo(...nodes[0]);
  for (let i = 1; i < nodes.length; i++) {
    const [x, y] = nodes[i], [oldX, oldY] = nodes[i - 1], middle = (x + oldX) / 2;
    route.bezierCurveTo(middle, oldY, middle, y, x, y);
  }
  ctx.strokeStyle = "#fff1cc";
  ctx.lineWidth = 12;
  ctx.stroke(route);
  ctx.strokeStyle = "#8c7551";
  ctx.lineWidth = 3;
  ctx.setLineDash([1, 8]);
  ctx.stroke(route);
  ctx.setLineDash([]);
}
