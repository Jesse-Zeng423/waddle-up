const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

function overlap(a, b) {
  return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
    * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
}

export function placeSpeech(point, size, view, obstacles, previous) {
  const { width, height, unit } = view;
  const { x, y } = point;
  const { w, h } = size;
  const portrait = width <= 700 && width < height;
  const gutter = 12;
  const top = height < 475 ? 48 : 64;
  const bottom = height - (portrait ? 172 : 63);
  const gap = clamp(unit * .76, 29, 94);
  const lift = clamp(unit * .25, 16, 30);
  const preferred = x < width * .50 ? "right" : "left";
  const aboveX = clamp(x - w * .50, gutter, width - gutter - w);
  let aboveY = y - h - gap;
  for (const blocker of obstacles) {
    if (blocker.y < y && blocker.y + blocker.h > aboveY
        && blocker.x < aboveX + w && blocker.x + blocker.w > aboveX) {
      aboveY = Math.min(aboveY, blocker.y - h - 8);
    }
  }
  const candidates = [
    { side: "right", x: x + gap, y: y - h - lift },
    { side: "left", x: x - gap - w, y: y - h - lift },
    { side: "up", x: aboveX, y: aboveY },
    { side: "down", x: x - w * .50, y: y + gap * .64 },
  ];
  const face = { x: x - gap * .66, y: y - lift * 2, w: gap * 1.32, h: lift * 3 };
  let best;
  for (const ideal of candidates) {
    const box = { side: ideal.side, x: clamp(ideal.x, gutter, width - gutter - w),
      y: clamp(ideal.y, top, bottom - h), w, h };
    const tailX = clamp(x, box.x + 13, box.x + w - 13);
    const tailY = clamp(y, box.y + 13, box.y + h - 13);
    if (x < box.x) box.tailX = box.x + 1;
    else if (x > box.x + w) box.tailX = box.x + w - 1;
    else box.tailX = tailX;
    if (y < box.y && (x >= box.x && x <= box.x + w)) box.tailY = box.y + 1;
    else if (y > box.y + h && (x >= box.x && x <= box.x + w)) box.tailY = box.y + h - 1;
    else box.tailY = tailY;
    const shift = Math.hypot(box.x - ideal.x, box.y - ideal.y);
    const covered = obstacles.reduce((area, blocker) => area + overlap(box, blocker), overlap(box, face) * 2);
    const preference = box.side === preferred ? 0 : box.side === "down" ? 28 : 12;
    const score = Math.hypot(x - box.tailX, y - box.tailY) + shift * 1.35 + covered * .15
      + preference + (previous && previous !== box.side ? 12 : 0);
    if (!best || score < best.score) best = { ...box, score };
  }
  return best;
}

export class SpeechBubble {
  constructor(element, scale) {
    this.element = element;
    this.card = element.querySelector(".speech-card");
    this.scale = scale;
    this.tail = element.querySelector(".speech-tail");
    this.size = { w: 0, h: 0 };
    this.scaleSize = { w: 0, h: 0 };
    this.speaker = "pip";
    this.observer = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        const size = { w: target.offsetWidth, h: target.offsetHeight };
        if (target === this.card) this.size = size;
        else this.scaleSize = size;
      }
    });
    this.observer.observe(this.card);
    this.observer.observe(scale);
  }

  sayAs(speaker) {
    if (speaker !== this.speaker) this.side = null;
    this.speaker = speaker;
    this.element.hidden = false;
  }

  move(point, view, obstacles, scalePoint) {
    if (!this.size.w || this.element.hidden) return;
    if (scalePoint && this.scaleSize.w) {
      const { w, h } = this.scaleSize;
      obstacles.push({ x: scalePoint.x - w / 2 - 4, y: scalePoint.y - h / 2 - 4, w: w + 8, h: h + 8 });
    }
    const { x, y, tailX, tailY, side } = placeSpeech(point, this.size, view, obstacles, this.side);
    this.side = side;
    this.element.style.visibility = "visible";
    this.element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    const dx = point.x - tailX, dy = point.y - tailY;
    this.tail.style.left = `${tailX - x}px`;
    this.tail.style.top = `${tailY - y}px`;
    this.tail.style.width = `${Math.max(0, Math.hypot(dx, dy) - 5)}px`;
    this.tail.style.transform = `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)`;
  }
}
