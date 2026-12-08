import { Group, Quaternion, Vector3 } from "three";
import { boardingEdge } from "./basket-layout.mjs";

const ease = (t) => t * t * (3 - 2 * t);
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const grip = new Vector3(0, .16, .27);

export class PilotCarry {
  constructor(world, seat) {
    this.world = world;
    this.seat = seat;
    this.root = new Group();
    this.root.rotation.order = "YXZ";
    this.placePilot();
  }

  placePilot() {
    this.seat.add(this.root);
    this.root.position.set(0, 0, 0);
    this.root.rotation.set(0, 0, 0);
    this.job = null;
  }

  start(actor, destination, onDone, cue, onPick) {
    const { basket, passengers, scene, site } = this.world;
    const loading = destination.isObject3D;
    const bag = actor.root;
    const shifting = loading && actor.state === "seated";
    const seat = loading && !shifting ? destination : bag.parent;
    const inside = basket.localToWorld(new Vector3(0, -.20, .67));
    const approach = basket.localToWorld(new Vector3(0, 0, boardingEdge));
    const front = site.stand(approach.x, approach.z);
    const beside = (anchor) => basket.localToWorld(new Vector3(Math.sign(anchor.position.x) * .20, -.22, anchor.position.z));
    const besideHome = site.stand(actor.home.x - .39, actor.home.z - .13);
    const getBag = () => ({
      time: .36, yaw: facing(this.root.position, bag.getWorldPosition(new Vector3())),
      brace: true, cue: "pick",
      begin: () => {
        this.root.attach(bag);
        return { to: grip, rotation: new Quaternion(), size: bag.scale.x };
      },
      done: onPick,
    });
    const putBag = () => ({
      time: .38, yaw: facing(this.root.position, loading ? destination.getWorldPosition(new Vector3()) : actor.home), brace: true,
      begin: () => {
        scene.attach(bag);
        return {
          to: loading ? destination.getWorldPosition(new Vector3()) : actor.home,
          rotation: loading ? destination.getWorldQuaternion(new Quaternion()) : new Quaternion(),
          size: loading ? .59 : .82,
        };
      },
      done: () => {
        if (loading) passengers.sit(actor, destination);
        else passengers.place(actor, actor.home, "waiting", .82);
        cue?.("sit");
      },
    });
    const walk = (to, minimum) => () => ({
      to, time: Math.max(minimum, this.root.position.distanceTo(to) * .42), cue: "step",
    });
    const hop = (to) => () => ({ to, time: .43, hop: true, cue: "hop" });
    const leave = [walk(inside, .24), hop(front), walk(besideHome, .72)];
    const returnToBasket = [walk(front, .72), hop(inside)];
    actor.state = "moving";
    scene.attach(this.root);
    this.job = {
      bag, cue, onDone, step: null, index: 0,
      steps: [
        ...(shifting
          ? [walk(beside(seat), .22), getBag, walk(beside(destination), .33), putBag]
          : loading
            ? [...leave, getBag, ...returnToBasket, walk(beside(destination), .26), putBag]
            : [walk(beside(seat), .26), getBag, ...leave, putBag, ...returnToBasket]),
        walk(this.seat.getWorldPosition(new Vector3()), .23),
        () => ({ time: .17, yaw: this.world.balloon.rotation.y }),
      ],
    };
  }

  update(now, reduced) {
    const job = this.job;
    if (!job) return;
    if (!job.step) {
      const step = job.steps[job.index]?.();
      if (!step) {
        this.placePilot();
        this.world.playPip("idle");
        job.onDone?.();
        return;
      }
      job.step = step;
      step.started = now;
      step.from = this.root.position.clone();
      step.yawFrom = this.root.rotation.y;
      const toYaw = step.yaw ?? (step.to ? facing(step.from, step.to) : step.yawFrom);
      step.turn = Math.atan2(Math.sin(toYaw - step.yawFrom), Math.cos(toYaw - step.yawFrom));
      this.world.playPip(step.to && !step.hop && !reduced ? "walk" : "idle");
      if (step.cue) job.cue?.(step.cue);
      if (step.begin) {
        const transfer = step.begin();
        step.bag = { ...transfer, from: job.bag.position.clone(),
          rotationFrom: job.bag.quaternion.clone(), sizeFrom: job.bag.scale.x };
      }
    }
    const step = job.step;
    const t = Math.min(1, (now - step.started) / (step.time * (reduced ? .62 : 1)));
    const amount = ease(t);
    this.root.rotation.y = step.yawFrom + step.turn * ease(Math.min(1, t * 1.25));
    this.root.rotation.x = step.brace ? .20 * Math.sin(t * Math.PI) : 0;
    if (step.to) {
      this.root.position.lerpVectors(step.from, step.to, amount);
      if (step.hop) this.root.position.y += Math.sin(t * Math.PI) * .53;
    }
    if (step.bag) {
      const { from, to, rotationFrom, rotation, sizeFrom, size } = step.bag;
      job.bag.position.lerpVectors(from, to, amount);
      job.bag.quaternion.slerpQuaternions(rotationFrom, rotation, amount);
      job.bag.scale.setScalar(sizeFrom + (size - sizeFrom) * amount);
    }
    if (t === 1) {
      step.done?.();
      job.step = null;
      job.index++;
    }
  }
}
