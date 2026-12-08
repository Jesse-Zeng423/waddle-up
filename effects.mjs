const tunes = {
  pick: [[520, 0, .065]],
  cancel: [[270, 0, .09], [220, .06, .08]],
  step: [[127, 0, .040], [142, .22, .045]],
  hop: [[365, 0, .11], [535, .06, .10]],
  sit: [[205, 0, .09], [400, .06, .075]],
  balance: [[588, 0, .075], [784, .07, .18]],
  discover: [[523, 0, .16], [659, .11, .18], [784, .23, .19], [1047, .36, .4]],
  launch: [[262, 0, .17], [330, .12, .17], [392, .24, .18], [523, .39, .52]],
  land: [[330, 0, .14], [294, .09, .13], [262, .19, .28]],
  celebrate: [[392, 0, .18], [523, .10, .18], [659, .21, .23], [784, .36, .46]],
};

const calls = {
  pip: { air: .018, pulses: [
    [0, .105, [435, 555, 617, 397], 1160, .19],
    [.119, .096, [496, 650, 575, 436], 1280, .16],
  ] },
  chick: { air: .008, pulses: [
    [0, .069, [1250, 1840, 1570], 2350, .15],
    [.091, .095, [1460, 2060, 1740], 2660, .14],
  ] },
  hare: { air: .028, pulses: [[0, .113, [670, 1035, 932, 653, 505], 1490, .13]] },
  seal: { air: .016, pulses: [[0, .235, [317, 525, 478, 492, 398, 284], 730, .20]] },
  sheep: { air: .014, pulses: [[0, .247, [408, 533, 453, 517, 443, 495, 420, 358], 1020, .19]] },
  bear: { air: .057, wave: "sawtooth", pulses: [[0, .211, [188, 265, 233, 207, 159], 525, .15]] },
};

export class GameAudio {
  muted = false;
  active = new Set();
  generation = 0;

  enable() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio && !this.context) this.context = new Audio();
    if (this.context?.state === "suspended" && !this.resuming) {
      this.resuming = this.context.resume().catch(() => {}).finally(() => { this.resuming = null; });
    }
  }

  whenReady(play) {
    if (this.muted || !this.context) return;
    if (this.context.state === "running") play(this.context);
    else if (this.resuming) {
      const generation = this.generation;
      this.resuming.then(() => {
        if (!this.muted && generation === this.generation && this.context.state === "running") play(this.context);
      });
    }
  }

  play(name) {
    this.whenReady((context) => {
      const now = context.currentTime;
      for (const [frequency, offset, duration] of tunes[name] ?? []) {
        const note = context.createOscillator();
        const start = now + offset;
        note.type = name === "step" ? "triangle" : "sine";
        note.frequency.setValueAtTime(frequency, start);
        this.envelope(context, note, start, duration, name === "step" || name === "balance" ? .042 : .090, .015);
      }
    });
  }

  call(id) {
    const call = calls[id];
    if (!call) return;
    this.whenReady((context) => {
      const now = context.currentTime;
      for (const [offset, duration, pitch, resonance, level] of call.pulses) {
        const source = context.createOscillator();
        const start = now + offset;
        source.type = call.wave ?? "triangle";
        source.frequency.setValueAtTime(pitch[0], start);
        pitch.slice(1).forEach((frequency, i) => {
          source.frequency.exponentialRampToValueAtTime(frequency, start + duration * (i + 1) / (pitch.length - 1));
        });
        this.envelope(context, source, start, duration, level, duration * .20, resonance);

        const breath = context.createBufferSource();
        breath.buffer = this.breathBuffer(context);
        this.envelope(context, breath, start, duration, call.air, duration * .31, resonance * 1.16);
      }
    });
  }

  breathBuffer(context) {
    if (!this.noise) {
      this.noise = context.createBuffer(1, Math.ceil(context.sampleRate * .28), context.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  envelope(context, source, start, duration, level, attack, resonance) {
    const volume = context.createGain();
    if (resonance) {
      const throat = context.createBiquadFilter();
      throat.type = "bandpass";
      throat.frequency.value = resonance;
      throat.Q.value = .88;
      source.connect(throat).connect(volume);
    } else source.connect(volume);
    volume.connect(context.destination);
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(level, start + attack);
    volume.gain.exponentialRampToValueAtTime(level * .63, start + duration * .62);
    volume.gain.exponentialRampToValueAtTime(.0001, start + duration);
    this.active.add(source);
    source.onended = () => this.active.delete(source);
    source.start(start);
    source.stop(start + duration + .015);
  }

  stop() {
    this.generation++;
    for (const source of this.active) source.stop();
    this.active.clear();
  }

  mute() {
    this.muted = !this.muted;
    if (this.muted) this.stop();
    return this.muted;
  }
}

export class Ribbons {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.frame = 0;
  }

  clear() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  burst() {
    this.clear();
    const { width: w, height: h } = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ["#ed9b50", "#f4cd74", "#f68878", "#6ba584", "#75afce", "#ad94c4"];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ribbons = Array.from({ length: reduced ? 20 : 94 }, (_, i) => ({
      x: w * (.13 + .75 * Math.random()),
      y: -6 - h * Math.random() * .42,
      drift: (Math.random() - .5) * 58,
      fall: 120 + Math.random() * 160,
      turn: Math.random() * 9,
      length: 10 + Math.random() * 24,
      color: colors[i % colors.length],
    }));
    const start = performance.now();
    const render = (now) => {
      const time = (now - start) / 1000;
      this.ctx.clearRect(0, 0, w, h);
      this.ctx.globalAlpha = Math.min(1, Math.max(0, (4.65 - time) * 1.6));
      for (const r of ribbons) {
        this.ctx.save();
        this.ctx.translate(r.x + time * r.drift + 10 * Math.sin(time * 3 + r.turn), r.y + time * r.fall);
        this.ctx.rotate(r.turn + time * 1.3);
        this.ctx.strokeStyle = r.color;
        this.ctx.lineWidth = 2.6;
        this.ctx.lineCap = "round";
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.bezierCurveTo(9, r.length * .20, -8, r.length * .65, 0, r.length);
        this.ctx.stroke();
        this.ctx.restore();
      }
      this.ctx.globalAlpha = 1;
      this.frame = time < 4.65 ? requestAnimationFrame(render) : 0;
    };
    this.frame = requestAnimationFrame(render);
  }
}
