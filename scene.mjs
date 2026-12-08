import {
  ACESFilmicToneMapping, AnimationMixer, Box3, Color, Fog,
  DirectionalLight, HemisphereLight, LoopOnce, LoopRepeat, Mesh, MeshBasicMaterial, Object3D, RingGeometry,
  MeshStandardMaterial, OrthographicCamera, PCFSoftShadowMap, PlaneGeometry, Raycaster,
  Scene, Vector2, Vector3, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { CreekRoute } from "./creek-route.mjs";
import { Passengers } from "./passengers.mjs";
import { PilotCarry } from "./pilot-carry.mjs";
import { Suspension } from "./suspension.mjs";
import { spaceBasket } from "./basket-layout.mjs";
import { SpeechBubble } from "./speech-bubble.mjs";
import { makeInvitation } from "./picnic.mjs";
import { ballast, slots } from "./rules.mjs";
import chick from "./models/Chick.glb";
import hare from "./models/Rabbit.glb";
import seal from "./models/Seal.glb";
import sheep from "./models/Lamb.glb";
import bear from "./models/Bear.glb";
import balloon from "./models/Hot-Air-Balloon.glb";
import creek from "./models/Creek-Crossing.glb";
import pilot from "./models/Penguin-Pilot.glb";

const source = { chick, hare, seal, sheep, bear, balloon, creek, pilot };
const starterAnimals = ["chick", "hare", "seal"];
const mouthOffsets = {
  chick: [0, .54, .35], hare: [0, .62, .36], seal: [0, .43, .50],
  sheep: [0, .46, .47], bear: [0, .64, .40],
};

async function readModels(ids) {
  const loader = new GLTFLoader();
  const models = await Promise.all(ids.map(async (id) => {
    const encoded = atob(source[id]);
    const bytes = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i++) bytes[i] = encoded.charCodeAt(i);
    return [id, await loader.parseAsync(bytes.buffer, "")];
  }));
  return Object.fromEntries(models);
}

function light(scene, shadows = false) {
  scene.add(new HemisphereLight(0xfff2d4, 0x738d79, 2.25));
  const key = new DirectionalLight(0xfff0cd, 2.25);
  key.position.set(-3.2, 8, 5);
  scene.add(key, key.target);
  const fill = new DirectionalLight(0xd8eaff, 1.45);
  fill.position.set(4, 6, -5);
  scene.add(fill);
  if (shadows) {
    key.castShadow = true;
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, far: 22 });
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -.0003;
    key.shadow.normalBias = .021;
  }
  return key;
}

function enableShadows(object, cast = true) {
  object.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = cast;
    part.receiveShadow = true;
  });
}

function anchor(model, name) {
  let node = model.getObjectByName(name);
  if (!node) model.traverse((part) => { if (part.userData.name === name) node = part; });
  if (!node) throw new Error(`Model anchor missing: ${name}`);
  return node;
}

function portraits(renderer, models, ids) {
  const studio = new Scene();
  light(studio);
  const camera = new OrthographicCamera(-.69, .69, .69, -.69, .01, 20);
  const frames = new Map();
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(144, 144, false);
  for (const id of ids) {
    const item = models[id].scene.clone();
    studio.add(item);
    const bounds = new Box3().setFromObject(item);
    const center = bounds.getCenter(new Vector3());
    camera.position.copy(center).add(new Vector3(1.4, .70, 5));
    camera.lookAt(center);
    renderer.render(studio, camera);
    frames.set(id, renderer.domElement.toDataURL("image/png"));
    studio.remove(item);
  }
  renderer.setClearAlpha(1);
  return frames;
}

export class CreekScene {
  static async create(canvas, stage, markerHost, queueHost, scale, speech) {
    const models = await readModels(["balloon", "creek", "pilot", ...starterAnimals]);
    return new CreekScene(canvas, stage, markerHost, queueHost, scale, speech, models);
  }

  constructor(canvas, stage, markerHost, queueHost, scale, speech, models) {
    this.models = models;
    this.stage = stage;
    this.markerHost = markerHost;
    this.queueHost = queueHost;
    this.scale = scale;
    this.speech = new SpeechBubble(speech, scale);
    this.now = 0;
    this.raycaster = new Raycaster();
    this.pointer = new Vector2();
    this.motion = matchMedia("(prefers-reduced-motion: reduce)");
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.10;
    this.portraits = portraits(this.renderer, models, starterAnimals);
    this.loadingModels = new Map();

    this.scene = new Scene();
    this.scene.background = new Color(0xc7dfd7);
    this.scene.fog = new Fog(0xc7dfd7, 15, 45);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.sun = light(this.scene, true);
    const floor = new Mesh(new PlaneGeometry(200, 200), new MeshStandardMaterial({ color: 0xaac39e, roughness: .92 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -.234;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.selectionRing = new Mesh(new RingGeometry(.34, .39, 40),
      new MeshBasicMaterial({ color: 0xf7cf69, depthWrite: false }));
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    this.route = new CreekRoute(this.scene, models.creek.scene);
    floor.position.x = this.route.sites.at(-1).layout.x / 2;

    this.balloon = models.balloon.scene;
    const canopyNames = ["deep coral skirt", "apricot", "pale gold", "rose terracotta", "vanilla"];
    this.canopy = [];
    this.balloon.traverse((node) => {
      const materials = node.material ? [node.material].flat() : [];
      for (const material of materials) {
        const index = canopyNames.findIndex((name) => material.name === `Canopy · ${name}`);
        if (index >= 0) this.canopy[index] = { material, original: material.color.clone() };
      }
    });
    this.basket = anchor(this.balloon, "BasketPivot");
    this.basketSeats = Object.fromEntries(slots.map((slot) => [slot, anchor(this.balloon, `Seat.${slot[0]}.${slot[1]}`)]));
    const pilotSeat = anchor(this.balloon, "PilotSeat");
    spaceBasket(this.basket, pilotSeat, this.basketSeats);
    this.passengers = new Passengers(this.scene, models);
    anchor(this.balloon, "SuspensionLines").visible = false;
    enableShadows(this.balloon);
    this.scene.add(this.balloon);

    this.suspension = new Suspension(this.scene, this.balloon, this.basket);
    this.projected = new Vector3();

    const pip = clone(models.pilot.scene);
    pip.scale.setScalar(.31);
    this.pilot = new PilotCarry(this, pilotSeat);
    this.pilot.root.add(pip);
    const head = anchor(pip, "Head");
    this.pipMouth = new Object3D();
    this.pipMouth.position.copy(head.worldToLocal(pip.localToWorld(new Vector3(0, 1.63, 1.01))));
    head.add(this.pipMouth);
    this.invitation = makeInvitation();
    this.basket.add(this.invitation);
    this.invitation.position.set(.50, .29, .86);
    this.invitation.rotation.set(-.25, .19, -.14);
    this.invitation.scale.setScalar(1.10);
    enableShadows(pip);
    this.mixer = new AnimationMixer(pip);
    this.actions = Object.fromEntries(models.pilot.animations.map((clip) => [clip.name, this.mixer.clipAction(clip)]));
    this.playPip("idle");

    this.camera = new OrthographicCamera(-6, 6, 3.4, -3.4, .05, 65);
    this.showTitle();
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(stage);
    this.time = performance.now();
    requestAnimationFrame((time) => this.frame(time));
  }

  hasManifest(ids) { return ids.every((id) => this.models[id]); }

  async loadManifest(ids) {
    await Promise.all(ids.filter((id) => !this.models[id]).map((id) => {
      if (!this.loadingModels.has(id)) {
        const pending = readModels([id]).then((models) => {
          for (const [animal, image] of portraits(this.renderer, models, [id])) this.portraits.set(animal, image);
          Object.assign(this.models, models);
          this.resize();
        }).finally(() => this.loadingModels.delete(id));
        this.loadingModels.set(id, pending);
      }
      return this.loadingModels.get(id);
    }));
  }

  setReducedGraphics(reduced) {
    this.renderer.shadowMap.enabled = !reduced;
    this.resize();
  }

  playPip(name) {
    const action = this.actions[name];
    if (!action || this.activeAction === action) return;
    this.activeAction?.stop();
    this.activeAction = action;
    action.reset().setLoop(name === "wave" ? LoopOnce : LoopRepeat, Infinity);
    action.clampWhenFinished = name === "wave";
    action.play();
  }

  resize() {
    const { width, height } = this.stage.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const vertical = Math.max(7.32, (aspect < .9 ? 11.8 : 13.10) / aspect);
    const cap = this.renderer.shadowMap.enabled ? 1.6 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(2600000 / (width * height))));
    this.renderer.setSize(width, height, false);
    this.camera.left = -vertical * aspect / 2;
    this.camera.right = vertical * aspect / 2;
    this.camera.top = vertical / 2;
    this.camera.bottom = -vertical / 2;
    this.camera.updateProjectionMatrix();
    this.width = width;
    this.height = height;
    this.focusCamera(this.focusX, this.focusZ);
  }

  focusCamera(x, z) {
    this.focusX = x;
    this.focusZ = z;
    const narrow = this.width / this.height < .9;
    const center = x - (narrow ? .44 : .28);
    const zoom = this.storyPage === 0 ? (narrow ? 2.18 : 1.45)
      : this.storyPage === 1 ? (narrow ? 1.78 : 1.26)
        : this.picnicFraming ? (narrow ? 1.79 : 1.25) : 1;
    if (this.camera.zoom !== zoom) {
      this.camera.zoom = zoom;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(center + 2.38, 7.85, z + 12.7);
    this.camera.lookAt(center, this.focusY ?? 1.54, z);
    this.camera.updateMatrixWorld();
    this.sun.position.set(x - 3.2, 8, z + 5);
    this.sun.target.position.set(x, 0, z);
  }

  selectSite(site) {
    this.site = site;
    this.route.showAround(site);
    this.focusCamera(site.layout.x, site.layout.z);
  }

  setBalloonSkin(skin) {
    this.canopy.forEach(({ material, original }, index) => {
      if (skin.stop) material.color.set(skin.colors[index]);
      else material.color.copy(original);
    });
  }

  setSandbagWeight(weight) {
    this.passengers.setSandbagWeight(weight);
  }

  storyShot(page) {
    this.storyPage = page;
    this.picnicFraming = false;
    this.invitation.visible = page === 0;
    if (page === 0) {
      this.focusY = 1.30;
      this.focusCamera(this.site.start.x + .30, this.site.start.z + .48);
    } else if (page === 1) {
      this.focusY = .54;
      this.focusCamera(this.site.layout.x, this.site.layout.z - .80);
    } else {
      this.focusY = 1.54;
      this.selectSite(this.site);
      if (page === 2 && !this.motion.matches) this.basket.rotation.z = 0;
    }
  }

  reset(index, manifest, sandbag) {
    this.pausedAt = null;
    this.flight = null;
    this.route.picnic.visible = false;
    this.picnicStart = null;
    this.journey = null;
    this.selectSite(this.route.sites[index]);
    this.storyShot(null);
    this.balloon.position.copy(this.site.start);
    this.balloon.rotation.y = 0;
    this.basket.rotation.z = 0;
    this.basket.rotation.x = 0;
    this.setTilt(0);
    this.playPip("idle");
    this.passengers.prepare(manifest, sandbag, this.site);
    this.pilot.placePilot();
  }

  showTitle() {
    this.reset(0, starterAnimals, false);
    this.balloon.position.lerpVectors(this.site.start, this.site.finish, .69);
    this.balloon.position.y += .45;
    this.balloon.rotation.y = -.08;
    for (const [id, slot] of [["seal", "L1"], ["chick", "R1"], ["hare", "R2"]]) {
      this.placePassenger(id, slot);
    }
    this.highlight(null);
  }

  pause() { this.pausedAt = true; }
  resume() { this.pausedAt = false; }

  highlight(id) {
    const actor = this.passengers.actors.get(id);
    this.selectionRing.visible = actor?.state === "waiting";
    if (this.selectionRing.visible) {
      this.selectionRing.position.copy(actor.home);
      this.selectionRing.position.y += .012;
    }
  }

  passengerAt(clientX, clientY) {
    const { left, top, width, height } = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(2 * (clientX - left) / width - 1, 1 - 2 * (clientY - top) / height);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const actors = [...this.passengers.actors.values()].filter((a) => a.state === "waiting" || a.state === "seated");
    const hit = this.raycaster.intersectObjects(actors.map((a) => a.root), true)[0];
    let object = hit?.object;
    while (object && !object.userData.passengerId) object = object.parent;
    return object?.userData.passengerId;
  }

  setTilt(difference, rowDifference = 0) {
    this.tilt = -Math.max(-12, Math.min(12, difference * 3.35)) * Math.PI / 180;
    this.pitch = Math.max(-5, Math.min(5, rowDifference * .95)) * Math.PI / 180;
  }

  placePassenger(id, slot) {
    this.passengers.sit(this.passengers.actors.get(id), this.basketSeats[slot]);
  }

  board(id, slot, onDone, cue) {
    if (id === ballast) {
      this.pilot.start(this.passengers.actors.get(id), this.basketSeats[slot], onDone, cue);
      return;
    }
    this.passengers.animate(id, this.basketSeats[slot], "board", this.now, this.motion.matches, onDone, cue);
  }

  reseat(moves, onDone, cue) {
    if (!moves.length) { onDone(); return; }
    const bag = moves.find(({ id }) => id === ballast);
    let remaining = moves.length;
    const finish = () => { if (--remaining === 0) onDone(); };
    const moveAnimals = () => {
      moves.filter(({ id }) => id !== ballast).forEach(({ id, slot }) =>
        this.passengers.reseat(id, this.basketSeats[slot], this.now, this.motion.matches, finish));
    };
    if (bag) this.pilot.start(this.passengers.actors.get(ballast), this.basketSeats[bag.slot], finish, cue, moveAnimals);
    else {
      cue("sit");
      moveAnimals();
    }
  }

  off(id, onDone, cue) {
    const actor = this.passengers.actors.get(id);
    if (id === ballast) {
      this.pilot.start(actor, actor.home, onDone, cue);
      return;
    }
    this.passengers.animate(id, actor.home, "off", this.now, this.motion.matches, onDone, cue);
  }

  restoreSandbag(onDone, cue) {
    const actor = this.passengers.actors.get(ballast);
    if (actor?.state !== "seated") {
      onDone();
      return false;
    }
    this.off(ballast, onDone, cue);
    return true;
  }

  unload(ids, onDone, cue) {
    this.passengers.unload(ids, this.now, this.motion.matches, onDone, cue);
  }

  celebrate() {
    if (this.activeAction === this.actions.wave) this.activeAction.reset().play();
    else this.playPip("wave");
    this.passengers.cheer(this.now);
  }

  picnic() {
    this.route.picnic.visible = true;
    this.picnicStart = this.now;
    this.route.revealPicnic(this.motion.matches ? 1 : 0);
    this.focusY = 1.06;
    this.picnicFraming = true;
    this.focusCamera(this.site.finish.x, this.site.finish.z + 1.25);
  }

  animateScenery() {
    const reduced = this.motion.matches;
    if (this.invitation.visible) {
      this.invitation.rotation.z = -.14 + (reduced ? 0 : Math.sin(this.now * 1.8) * .042);
      this.invitation.position.y = .29 + (reduced ? 0 : Math.sin(this.now * 1.6) * .025);
    }
    this.route.sites.forEach((site, i) => {
      if (!site.group.visible) return;
      const flicker = reduced ? 0 : Math.sin(this.now * 1.37 + i * 2.20);
      site.waterGlints.position.z = flicker * .065;
      site.waterGlints.material.opacity = .63 + flicker * .09;
      if (site.gift) {
        const donor = this.passengers.actors.get(site.gift.id);
        site.gift.mesh.visible = this.site === site && donor?.state === "waiting";
      }
    });
    if (this.picnicStart !== null) {
      const reveal = reduced ? 1 : Math.min(1, (this.now - this.picnicStart) / 1.45);
      this.route.revealPicnic(reveal);
      if (reveal === 1) this.picnicStart = null;
    }
  }

  signalWaiting(ids) {
    this.passengers.signal(ids, this.now);
  }

  fly(returning, callback) {
    this.playPip("idle");
    this.flight = { started: this.now, duration: this.motion.matches ? .08 : returning ? 2.0 : 2.85, returning, callback };
    this.setTilt(0);
    if (returning) this.basket.rotation.z = 0;
  }

  updateFlight() {
    if (!this.flight) return;
    const { started, duration, returning } = this.flight;
    const fraction = Math.min(1, (this.now - started) / duration);
    const travel = fraction * fraction * (3 - 2 * fraction);
    const lift = this.motion.matches ? 0 : .80 * Math.sin(Math.PI * fraction) ** 1.4;
    const { start, finish } = this.site;
    this.balloon.position.lerpVectors(returning ? finish : start, returning ? start : finish, travel);
    this.balloon.position.y += lift;
    this.balloon.rotation.y = this.motion.matches ? 0 : (returning ? .17 : -.17) * Math.sin(Math.PI * fraction);
    if (fraction === 1) {
      const callback = this.flight.callback;
      this.flight = null;
      callback();
    }
  }

  travelTo(index, manifest, sandbag, callback, cue) {
    this.playPip("idle");
    this.setTilt(0);
    const to = this.route.sites[index];
    this.route.showAround(this.site, to);
    this.passengers.startJourney(manifest, sandbag, to);
    this.journey = { to, started: this.now, callback, cue };
  }

  updateJourney() {
    if (!this.journey) return;
    const { to, started, callback, cue } = this.journey;
    const from = this.site;
    const reduced = this.motion.matches;
    const t = reduced ? 1 : Math.min(1, (this.now - started) / 3.65);
    const travel = t * t * (3 - 2 * t);
    this.balloon.position.lerpVectors(from.finish, to.start, travel);
    this.balloon.position.y += .83 * Math.sin(t * Math.PI);
    this.balloon.rotation.y = -.17 * Math.sin(t * Math.PI);
    this.focusCamera(from.layout.x + (to.layout.x - from.layout.x) * travel,
      from.layout.z + (to.layout.z - from.layout.z) * travel);
    this.passengers.travel(t, reduced, (x, z) => this.route.standBetween(from, to, x, z));
    if (t === 1) {
      this.selectSite(to);
      this.journey = null;
      this.restoreSandbag(callback, cue);
    }
  }

  project(point) {
    point.project(this.camera);
    return { x: (point.x * .5 + .5) * this.width, y: (-point.y * .5 + .5) * this.height };
  }

  placeOverlay(element, point, horizontal = 0, vertical = 0) {
    const screen = this.project(point);
    const inset = element.dataset.animal ? 50 : 26;
    const x = Math.max(inset, Math.min(this.width - inset, screen.x + horizontal));
    const y = Math.max(26, Math.min(this.height - 26, screen.y + vertical));
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    return { x, y };
  }

  moveMarkers() {
    const obstacles = [];
    let scalePoint;
    for (const marker of this.markerHost.children) {
      if (marker.hidden) continue;
      const slot = marker.dataset.seat;
      this.basketSeats[slot].getWorldPosition(this.projected);
      this.projected.y += slot[1] === "1" ? .27 : .43;
      const side = slot[0] === "L" ? -1 : 1;
      const { x, y } = this.placeOverlay(marker, this.projected, side * (slot[1] === "1" ? 10 : 33), slot[1] === "1" ? 11 : -23);
      obstacles.push({ x: x - 23, y: y - 23, w: 46, h: 46 });
    }
    if (!this.scale.hidden) {
      const trim = this.scale.classList.contains("has-trim");
      this.projected.set(0, trim ? 1.48 : 1.14, .39);
      this.basket.localToWorld(this.projected);
      scalePoint = this.placeOverlay(this.scale, this.projected, 0, trim ? -19 : -11);
    }
    for (const button of this.queueHost.children) {
      const actor = this.passengers.actors.get(button.dataset.animal);
      if (button.hidden || actor?.state !== "waiting") continue;
      this.projected.copy(actor.home);
      this.projected.z += .36;
      this.placeOverlay(button, this.projected, 0, 5);
    }
    this.moveSpeech(obstacles, scalePoint);
  }

  moveSpeech(obstacles, scalePoint) {
    const speaker = this.speech.speaker;
    const actor = this.passengers.actors.get(speaker);
    if (actor && mouthOffsets[speaker]) {
      this.projected.set(...mouthOffsets[speaker]);
      actor.model.localToWorld(this.projected);
    } else this.pipMouth.getWorldPosition(this.projected);
    this.speech.move(this.project(this.projected), {
      width: this.width, height: this.height, unit: this.height / (this.camera.top - this.camera.bottom),
    }, obstacles, scalePoint);
  }

  frame(now) {
    const delta = Math.min(.06, (now - this.time) / 1000);
    this.time = now;
    if (!this.pausedAt) {
      this.now += delta;
      this.updateFlight();
      this.updateJourney();
      this.pilot.update(this.now, this.motion.matches);
      this.passengers.update(this.now, this.motion.matches);
      this.animateScenery();
    }
    const spring = this.motion.matches ? 1 : 1 - Math.exp(-9 * delta);
    this.basket.rotation.z += (this.tilt - this.basket.rotation.z) * spring;
    this.basket.rotation.x += (this.pitch - this.basket.rotation.x) * spring;
    if (!this.pausedAt && (!this.motion.matches || this.activeAction === this.actions.wave)) this.mixer.update(delta);
    this.scene.updateMatrixWorld(true);
    this.suspension.update();
    this.moveMarkers();
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame((time) => this.frame(time));
  }
}
