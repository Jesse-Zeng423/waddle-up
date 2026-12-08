import { Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from "three";
import { ballast } from "./rules.mjs";
import { boardingEdge } from "./basket-layout.mjs";

const ease = (t) => t * t * (3 - 2 * t);
const blendAngle = (from, to, t) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
const seatScale = (id) => ({ hare: .52, seal: .46, sheep: .54, bear: .55 }[id] ?? .59);
const gaits = {
  chick: { beats: 5, lift: .047, sway: .11 },
  hare: { beats: 3, lift: .15, sway: .025 },
  seal: { beats: 2, lift: .015, sway: .045 },
  sheep: { beats: 4, lift: .088, sway: .08 },
  bear: { beats: 3, lift: .056, sway: .11 },
};

export class Passengers {
  constructor(scene, models) {
    this.scene = scene;
    this.models = models;
    this.actors = new Map();
    this.sandGeometry = new SphereGeometry(1, 20, 12);
    this.sandMaterial = new MeshStandardMaterial({ color: 0xd7af73, roughness: .81 });
    this.shadowMaterial = new MeshStandardMaterial({ color: 0x9d7951, roughness: .8 });
  }

  makeSandbag() {
    const model = new Group();
    const body = new Mesh(this.sandGeometry, this.sandMaterial);
    body.position.y = .19;
    body.scale.set(.22, .21, .18);
    const knot = new Mesh(this.sandGeometry, this.shadowMaterial);
    knot.position.y = .37;
    knot.scale.set(.089, .036, .073);
    model.add(body, knot);
    return model;
  }

  setSandbagWeight(weight) {
    const colors = [0xd7af73, 0xbd7956, 0xe0bd52];
    this.sandMaterial.color.setHex(colors[weight - 1] ?? colors[0]);
  }

  createActor(id, index, home) {
    const model = id === ballast ? this.makeSandbag() : this.models[id].scene.clone();
    const root = new Group();
    root.userData.passengerId = id;
    root.add(model);
    root.traverse((part) => {
      if (!part.isMesh) return;
      part.castShadow = true;
      part.receiveShadow = true;
    });
    const actor = { root, model, home, index, id, state: "waiting", job: null, cheerAt: null };
    this.actors.set(id, actor);
    this.place(actor, home, "waiting", .82);
    return actor;
  }

  prepare(ids, withSandbag, site) {
    for (const actor of this.actors.values()) actor.root.removeFromParent();
    this.actors.clear();
    this.site = site;
    this.journey = null;
    ids.forEach((id, index) => this.createActor(id, index, site.waiting[index]));
    if (withSandbag) this.createActor(ballast, ids.length, site.waiting[5]);
  }

  startJourney(ids, withSandbag, site) {
    const walkers = [];
    for (const [id, actor] of this.actors) {
      if (ids.includes(id)) continue;
      if (withSandbag && id === ballast && actor.state === "seated") {
        actor.home = site.waiting[5];
        continue;
      }
      actor.root.removeFromParent();
      this.actors.delete(id);
    }
    ids.forEach((id, index) => {
      const home = site.waiting[index];
      const actor = this.actors.get(id);
      if (!actor) {
        this.createActor(id, index, home);
        return;
      }
      actor.home = home;
      actor.state = "traveling";
      actor.cheerAt = null;
      walkers.push({ actor, from: actor.root.position.clone() });
    });
    if (withSandbag && !this.actors.has(ballast)) this.createActor(ballast, ids.length, site.waiting[5]);
    this.journey = { walkers, site };
  }

  travel(fraction, motion, stand) {
    const { walkers, site } = this.journey;
    for (const { actor, from } of walkers) {
      if (fraction === 1) {
        this.place(actor, actor.home, "waiting", .82);
        continue;
      }
      const gait = gaits[actor.id];
      const root = actor.root;
      const t = ease(fraction);
      let z = from.z + (actor.home.z - from.z) * t;
      if (Math.max(from.z, actor.home.z) > 3.32) {
        const trail = 3.26;
        z = from.z + (trail - from.z) * ease(Math.min(1, t / .27));
        z += (actor.home.z - trail) * ease(Math.max(0, (t - .88) / .12));
      }
      const x = from.x + (actor.home.x - from.x) * t;
      root.position.copy(stand(x, z));
      root.rotation.y = blendAngle(Math.atan2(actor.home.x - from.x, actor.home.z - from.z), .14, t ** 8);
      if (!motion) {
        const stride = fraction * gait.beats * Math.PI * 3;
        root.position.y += Math.sin(stride) ** 2 * gait.lift * .63;
        root.rotation.z = Math.sin(stride) * gait.sway * .49;
      }
    }
    if (fraction === 1) {
      this.site = site;
      this.journey = null;
    }
  }

  place(actor, position, state, size) {
    this.scene.add(actor.root);
    actor.root.position.copy(position);
    actor.root.rotation.set(0, state === "waiting" ? .14 : -.08, 0);
    actor.root.scale.setScalar(size);
    actor.state = state;
    actor.job = null;
  }

  sit(actor, target) {
    target.add(actor.root);
    actor.root.position.set(0, 0, 0);
    actor.root.rotation.set(0, .06, 0);
    actor.root.scale.setScalar(seatScale(actor.id));
    actor.root.visible = true;
    actor.state = "seated";
    actor.job = null;
  }

  reseat(id, target, now, reduced, onDone) {
    const actor = this.actors.get(id);
    if (reduced) {
      this.sit(actor, target);
      onDone();
      return;
    }
    actor.state = "moving";
    actor.job = { mode: "reseat", target, now, switched: false, onDone };
  }

  animate(id, end, mode, start, motion, onDone, cue) {
    const actor = this.actors.get(id);
    if (motion) {
      if (mode === "board") {
        cue?.("hop");
        this.sit(actor, end);
      } else this.place(actor, end, mode === "arrive" ? "delivered" : "waiting", .82);
      onDone?.();
      return;
    }
    const from = actor.root.getWorldPosition(new Vector3());
    const to = mode === "board" ? end.getWorldPosition(new Vector3()) : end.clone();
    const boarding = mode === "board";
    const seat = boarding ? end : actor.root.parent;
    const row = Math.sign(seat.position.z);
    const side = mode === "arrive" ? 1 : -1;
    const ground = (x, z) => {
      const point = seat.parent.localToWorld(new Vector3(x, 0, z));
      return this.site.stand(point.x, point.z);
    };
    const threshold = ground(Math.sign(seat.position.x) * .69, row * boardingEdge);
    const shorePath = row > 0 ? [threshold] : [ground(side * 2.06, boardingEdge),
      ground(side * 2.06, -boardingEdge), threshold];
    const points = boarding ? [from, ...shorePath, to] : [from, ...shorePath.reverse(), to];
    const segments = [];
    let duration = 0;
    let yaw = actor.root.rotation.y;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const hop = boarding ? i === points.length - 1 : i === 1;
      const time = hop ? .55 : Math.max(.14, a.distanceTo(b) * .31);
      const direction = Math.atan2(b.x - a.x, b.z - a.z);
      segments.push({ a, b, hop, time, start: duration, yaw, direction });
      duration += time;
      yaw = direction;
    }
    this.scene.add(actor.root);
    actor.root.position.copy(from);
    actor.state = "moving";
    actor.job = { end, to, mode, start, segments, duration, onDone, cue, hopped: false, stepped: false };
  }

  unload(ids, now, motion, onDone, cue) {
    let count = ids.length;
    if (!count) onDone();
    ids.forEach((id, i) => {
      const actor = this.actors.get(id);
      this.animate(id, this.site.arrivals[actor.index], "arrive", now + i * .22, motion, () => {
        if (--count === 0) onDone();
      }, cue);
    });
  }

  cheer(now) {
    for (const actor of this.actors.values()) {
      if (actor.state === "delivered") actor.cheerAt = now + actor.index * .13;
    }
  }

  signal(ids, now) {
    for (const id of ids) this.actors.get(id).signalAt = now;
  }

  update(now, motion) {
    for (const actor of this.actors.values()) {
      if (actor.job) this.move(actor, now);
      const { model, id, index, state, cheerAt } = actor;
      const phase = now * 3.6 + index * 1.67;
      const gentle = motion || id === ballast ? 0 : Math.sin(phase);
      const celebration = cheerAt === null ? -1 : now - cheerAt;
      const hopping = !motion && state === "delivered" && celebration > 0 && celebration < 2.25;
      const hop = hopping ? Math.max(0, Math.sin(celebration * 10.5)) : 0;
      const signalTime = now - actor.signalAt - index * .08;
      const wave = !motion && state === "waiting" && signalTime > 0 && signalTime < .92
        ? Math.sin(signalTime * 14) * Math.sin(Math.PI * signalTime / .92) : 0;
      model.position.y = hop * (id === "seal" ? .15 : .31) + Math.max(0, gentle) * .019 + Math.abs(wave) * .14;
      model.rotation.z = gentle * .033 + (hopping ? hop * Math.sin(celebration * 5.3 + index) * .21 : 0) + wave * .12;
      model.rotation.y = hopping ? Math.sin(celebration * 5 + index) * .26 : gentle * .027;
      model.scale.set(1 - gentle * .014, 1 + gentle * .021, 1 - gentle * .013);
    }
  }

  move(actor, now) {
    const job = actor.job;
    if (job.mode === "reseat") {
      const t = Math.min(1, (now - job.now) / .28);
      if (t >= .5 && !job.switched) {
        this.sit(actor, job.target);
        actor.state = "moving";
        actor.job = job;
        job.switched = true;
      }
      // The partners switch anchors on the same beat, so neither cuts through the cabin.
      actor.root.visible = t < .41 || t > .59;
      const size = seatScale(actor.id);
      actor.root.scale.set(size, size * (1 - .15 * Math.sin(Math.PI * t)), size);
      if (t === 1) {
        this.sit(actor, job.target);
        job.onDone();
      }
      return;
    }
    if (now < job.start) return;
    const boarding = job.mode === "board";
    const elapsed = Math.min(job.duration, now - job.start);
    const segment = job.segments.find(({ start, time }) => elapsed < start + time) ?? job.segments.at(-1);
    const { a, b, hop, time, start, yaw, direction } = segment;
    if (boarding && hop) job.end.getWorldPosition(b);
    const amount = Math.min(1, (elapsed - start) / time);
    const gait = gaits[actor.id];
    const pose = actor.root;
    pose.position.lerpVectors(a, b, hop || actor.id === "seal" ? ease(amount) : amount);
    if (hop) {
      const arc = Math.sin(amount * Math.PI);
      pose.position.y += arc * (actor.id === "hare" ? .62 : .51);
      pose.rotation.z = arc * .065;
      pose.rotation.x = Math.sin(amount * Math.PI * 2) * (actor.id === "seal" ? .20 : .095);
      if (!job.hopped) {
        job.hopped = true;
        job.cue?.("hop");
      }
    } else {
      const stride = amount * Math.PI * gait.beats;
      pose.position.y = this.site.stand(pose.position.x, pose.position.z).y;
      pose.position.y += Math.sin(stride) ** 2 * gait.lift;
      pose.rotation.z = Math.sin(stride) * gait.sway;
      pose.rotation.x = actor.id === "seal" ? Math.sin(stride) * .10 : 0;
      if (!job.stepped) {
        job.stepped = true;
        job.cue?.("step");
      }
    }
    const turn = blendAngle(yaw, direction, Math.min(1, amount * 2.7));
    const progress = elapsed / job.duration;
    pose.rotation.y = blendAngle(turn, boarding ? .06 : job.mode === "arrive" ? -.08 : .14,
      Math.max(0, (progress - .80) / .20));
    const onShore = boarding ? 1 - ease(Math.min(1, progress * 1.8))
      : ease(Math.max(0, elapsed - job.segments[0].time) / (job.duration - job.segments[0].time));
    pose.scale.setScalar(seatScale(actor.id) + (.82 - seatScale(actor.id)) * onShore);
    if (elapsed === job.duration) {
      if (boarding) this.sit(actor, job.end);
      else this.place(actor, job.to, job.mode === "arrive" ? "delivered" : "waiting", .82);
      job.cue?.("sit");
      job.onDone?.();
    }
  }
}
