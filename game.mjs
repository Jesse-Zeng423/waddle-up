import { ballast, cargo, cargoWeight, levels, slots, begin, balance, available, seat, seatIssue, unseat, reseat, boardingList,
  leftBehind, levelMinimumFlights, departure, land, suggestedLoad } from "./rules.mjs";
import { CreekScene } from "./scene.mjs";
import { GameAudio, Ribbons } from "./effects.mjs";
import { readProgress, saveResult, readDiscoveries, saveDiscoveries, readBalloonSkin, saveBalloonSkin } from "./progress.mjs";
import { opening, ending } from "./story.mjs";
import { createCrewDialogue } from "./dialogue.mjs";
import { createFieldGuide } from "./field-guide.mjs";
import { skins, pilotRank, firstUncleared, stopAvailable, skinAvailable } from "./expedition.mjs";
import { createJourneyMap, balloonIcon } from "./journey-map.mjs";

const byId = (id) => document.getElementById(id);
const game = byId("game");
const title = byId("title-screen");
const hud = byId("hud");
const pauseMenu = byId("pause-screen");
const routeMenu = byId("crossings-screen");
const storybook = byId("storybook");
const guideDialog = byId("field-guide");
const play = byId("play");
const pause = byId("pause");
const queue = byId("passengers");
const markers = byId("markers");
const scale = byId("scale");
const previewLabel = byId("weight-preview");
const rowBalance = byId("row-balance");
const launch = byId("takeoff");
const retryRoute = byId("retry-route");
const rewardButton = byId("crossing-reward");
const undo = byId("undo");
const off = byId("leave-basket");
const help = byId("hint");
const prompt = byId("prompt");
const ghost = byId("drag-ghost");
const audio = new GameAudio();
const crewLine = createCrewDialogue();
const ribbons = new Ribbons(byId("confetti"));
const cards = new Map();
const goals = levels.map((level) => levelMinimumFlights(level));
const results = readProgress(levels.length);
const discoveries = readDiscoveries(levels, results);
const guide = createFieldGuide(guideDialog, discoveries, (id) => world.portraits.get(id));

let world;
let state = begin();
let screen = "title";
let selected = null;
let drag = null;
let previewSlot = null;
let hintSlot = null;
let busy = false;
let wasFullscreen = false;
let speaker = "pip";
let edits = [];
let seatEdit = false;
let undoQueued = null;
let returnFromMap = "title";
let startRequest = 0;
let lowGraphics = false;
let storyPage = 0;
const preferredSkin = readBalloonSkin();
let equipped = skins.find((skin) => skin.id === preferredSkin && skinAvailable(results, skin)) ?? skins[0];
let earned = false;
const map = createJourneyMap(routeMenu, results, goals, equipBalloon, (index) => {
  if (screen === "map" && stopAvailable(results, index)) start(index, index === 0 && !results.some(Boolean));
});

const flightCount = (n) => `${n} ${n === 1 ? "flight" : "flights"}`;
const seatRow = (slot) => slot[1] === "1" ? "front" : "back";
const seatSide = (slot) => slot[0] === "L" ? "left" : "right";
const seatOf = (id, seats = state.seats) => id ? slots.find((slot) => seats[slot] === id) : undefined;
const toSeat = (id, slot) => seatOf(id) ? reseat(state, seatOf(id), slot) : seat(state, id, slot);

function equipBalloon(skin) {
  equipped = skin;
  world.setBalloonSkin(skin);
  saveBalloonSkin(skin.id);
}

function stones(container, weight, capacity = weight, projected = weight) {
  container.replaceChildren(...Array.from({ length: capacity }, (_, i) => {
    const stone = document.createElement("i");
    stone.classList.toggle("filled", i < weight && (projected >= weight || i < projected));
    stone.classList.toggle("preview", i >= weight && i < projected);
    stone.classList.toggle("leaving", i >= projected && i < weight);
    return stone;
  }));
}

function say(text, id = "pip", withCall = true) {
  speaker = cargo[id] && id !== ballast ? id : "pip";
  const name = speaker === "pip" ? "Pip" : cargo[speaker].name;
  byId("speaker-name").textContent = name;
  const label = `Play ${name}'s call`;
  byId("repeat").title = label;
  byId("repeat").setAttribute("aria-label", label);
  prompt.textContent = text;
  world.speech.sayAs(speaker);
  if (withCall) audio.call(speaker);
}

const pipSays = (text, withCall = true) => say(text, "pip", withCall);

function makePassengers() {
  for (const [id, item] of Object.entries(cargo)) {
    const button = document.createElement("button");
    button.className = "passenger";
    button.type = "button";
    button.dataset.animal = id;
    button.setAttribute("aria-label", `Choose ${item.name}, ${item.weight} weight stones`);
    const art = new Image(42, 42);
    art.alt = "";
    art.draggable = false;
    if (id === ballast) {
      const icon = document.createElement("span");
      icon.className = "sandbag";
      icon.setAttribute("aria-hidden", "true");
      button.append(icon);
    } else {
      const portrait = world.portraits.get(id);
      if (portrait) art.src = portrait;
      button.append(art);
    }
    const name = document.createElement("strong");
    name.textContent = item.name;
    const marks = document.createElement("span");
    marks.className = "dots";
    marks.setAttribute("aria-hidden", "true");
    stones(marks, item.weight);
    button.append(name, marks);
    queue.append(button);
    cards.set(id, button);
  }
  for (const slot of slots) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "marker";
    button.dataset.seat = slot;
    markers.append(button);
  }
}

function renderBalance() {
  const { left, right, front, back, difference } = balance(state);
  const { sideLimit, rowLimit } = levels[state.levelIndex];
  const duringLoad = state.phase === "load";
  const target = duringLoad && !busy && selected && previewSlot ? toSeat(selected, previewSlot) : state;
  const preview = target !== state;
  const next = preview ? balance(target) : null;
  const lean = drag?.active && preview ? next : { front, back, difference };
  world.setTilt(lean.difference, rowLimit ? lean.front - lean.back : 0);
  scale.hidden = !duringLoad;
  previewLabel.hidden = !preview;
  scale.classList.toggle("balanced", left > 0 && left === right && (!rowLimit || Math.abs(front - back) <= rowLimit));
  scale.classList.toggle("has-trim", Boolean(rowLimit));
  scale.dataset.light = left !== right ? (left < right ? "left" : "right")
    : rowLimit && Math.abs(front - back) > rowLimit ? (front < back ? "front" : "back") : "";
  rowBalance.hidden = !rowLimit;
  rowBalance.classList.toggle("heavy-row", Boolean(rowLimit && Math.abs(front - back) > rowLimit));
  const trim = rowLimit ? `, ${front} in front, ${back} in back. Front and back must be within ${rowLimit} stones` : "";
  const forecast = next ? ` Preview: ${next.left} on the left, ${next.right} on the right${rowLimit
    ? `, ${next.front} in front, ${next.back} in back` : ""}.` : "";
  scale.setAttribute("aria-label", `Weight stones: ${left} on the left, ${right} on the right${trim}.${forecast}`);
  const capacity = sideLimit ?? 9;
  scale.style.setProperty("--stone-count", capacity);
  stones(byId("left-stones"), left, capacity, next?.left);
  stones(byId("right-stones"), right, capacity, next?.right);
  if (rowLimit) {
    stones(byId("front-stones"), front, 9, next?.front);
    stones(byId("back-stones"), back, 9, next?.back);
  }
  for (const marker of markers.children) {
    const active = marker.dataset.seat === previewSlot && Boolean(selected) && seatOf(selected) !== previewSlot;
    marker.classList.toggle("target", active && preview);
    marker.classList.toggle("blocked-target", active && !preview);
  }
}

function showPreview(slot) {
  if (previewSlot === slot) return;
  previewSlot = slot;
  renderBalance();
}

function render() {
  const { rowLimit, opening, blockedSeat, maxRiders } = levels[state.levelIndex];
  const duringLoad = state.phase === "load";
  const condition = departure(state);
  const ready = condition === "ready";
  const stranded = condition === "stranded" ? leftBehind(state) : [];
  renderBalance();
  const riderLimit = byId("rider-limit");
  riderLimit.hidden = !duringLoad || !maxRiders;
  if (!riderLimit.hidden) riderLimit.textContent = `${boardingList(state).length} / ${maxRiders} riders`;
  world.highlight(selected);
  const movingFrom = seatOf(selected);
  for (const marker of markers.children) {
    const slot = marker.dataset.seat;
    const closed = slot === blockedSeat;
    const person = state.seats[slot];
    const seatName = rowLimit ? `${seatRow(slot)} ${seatSide(slot)} seat` : `${seatSide(slot)} seat ${slot[1]}`;
    const label = movingFrom && person && person !== selected
      ? `Swap ${cargo[selected].name} and ${cargo[person].name}`
      : person ? `Choose ${cargo[person].name} in the ${seatName}`
      : selected ? `Put ${cargo[selected].name} in the ${seatName}` : `Empty ${seatName}`;
    marker.textContent = closed ? "×" : person ? (person === selected ? "●" : "↔") : rowLimit ? (seatRow(slot) === "front" ? "F" : "B") : "○";
    marker.classList.toggle("row-seat", Boolean(rowLimit && !person));
    marker.setAttribute("aria-label", closed ? `Closed ${seatName}` : label);
    marker.setAttribute("aria-pressed", String(Boolean(person && person === selected)));
    marker.title = closed ? `Closed ${seatName}` : label;
    marker.hidden = !duringLoad || (!closed && !person && !selected && !opening);
    marker.disabled = busy;
    marker.classList.toggle("occupied", Boolean(person));
    marker.classList.toggle("ready", Boolean(!closed && !person && selected));
    marker.classList.toggle("closed-seat", closed);
    marker.classList.toggle("guide", Boolean(opening && !person && seatSide(slot) === scale.dataset.light));
    marker.classList.toggle("hint-seat", slot === hintSlot);
  }

  for (const [id, card] of cards) {
    card.hidden = !duringLoad || !available(state, id);
    card.disabled = busy;
    card.classList.toggle("needs-partner", stranded.includes(id));
    card.setAttribute("aria-pressed", String(selected === id));
  }

  const complete = state.phase === "complete";
  launch.hidden = !duringLoad && state.phase !== "landed" && !complete;
  launch.disabled = busy;
  launch.classList.toggle("needs-balance", duringLoad && !ready && !busy);
  undo.hidden = !duringLoad || (!edits.length && !undoQueued);
  undo.disabled = Boolean(undoQueued || (busy && !seatEdit));
  off.hidden = !duringLoad || !movingFrom || busy;
  off.setAttribute("aria-label", movingFrom ? `Take ${cargo[selected].name} back to shore` : "Back to shore");
  help.hidden = !duringLoad || busy || ready;
  const goal = goals[state.levelIndex];
  const final = state.levelIndex === levels.length - 1;
  const nextSite = levels[state.levelIndex + 1];
  retryRoute.hidden = busy || !complete || state.flights <= goal;
  const skin = earned && skins.find((candidate) => candidate.stop === state.levelIndex + 1);
  rewardButton.hidden = !complete || !earned;
  if (!rewardButton.hidden && rewardButton.dataset.reward !== String(state.levelIndex)) {
    rewardButton.dataset.reward = String(state.levelIndex);
    const label = document.createElement("span");
    label.textContent = skin ? `+100 XP · ${skin.name} unlocked!` : "+100 XP · Crossing cleared!";
    rewardButton.replaceChildren(...(skin ? [balloonIcon(skin), label] : [label]));
  }
  byId("route-actions").hidden = retryRoute.hidden && launch.hidden;
  launch.textContent = "Take off ↑";
  if (state.phase === "landed") launch.textContent = "Fly back ↶";
  if (complete) {
    launch.textContent = final
      ? "Crossings map →"
      : `Fly to ${nextSite.place} →`;
  }
  launch.setAttribute("aria-label", duringLoad && !ready ? "Take off, check the balance" : launch.textContent);
  byId("location").textContent = (state.phase === "traveling" ? nextSite : levels[state.levelIndex]).place;
  byId("flights").textContent = complete && state.flights === goal ? `${flightCount(state.flights)} · Best route` : flightCount(state.flights);
  byId("progress").textContent = `Stop ${(state.phase === "traveling" ? state.levelIndex + 1 : state.levelIndex) + 1} / ${levels.length} · Pilot Level ${pilotRank(results)}`;
}

function clearDrag() {
  const pointerId = drag?.pointerId;
  drag = null;
  if (pointerId !== undefined && game.hasPointerCapture(pointerId)) game.releasePointerCapture(pointerId);
  ghost.hidden = true;
  game.classList.remove("dragging");
  showPreview(null);
}

function openLevel(index, initial = begin(index)) {
  clearDrag();
  ribbons.clear();
  state = initial;
  earned = false;
  selected = null;
  busy = false;
  edits = [];
  hintSlot = null;
  seatEdit = false;
  undoQueued = null;
  for (const id of levels[index].manifest) {
    const portrait = world.portraits.get(id);
    if (portrait) cards.get(id).querySelector("img").src = portrait;
  }
  const bagWeight = cargoWeight(ballast, levels[index]);
  const bag = cards.get(ballast);
  bag.dataset.weight = String(bagWeight);
  bag.setAttribute("aria-label", `Choose Sandbag, ${bagWeight} weight ${bagWeight === 1 ? "stone" : "stones"}`);
  stones(bag.querySelector(".dots"), bagWeight);
  world.setSandbagWeight(bagWeight);
  render();
  pipSays(levels[index].brief, levels[index].manifest.every((id) => discoveries.has(id)));
}

function introduceCrew() {
  const newcomers = levels[state.levelIndex].manifest.filter((id) => !discoveries.has(id));
  if (!newcomers.length) return false;
  for (const id of newcomers) discoveries.add(id);
  saveDiscoveries(discoveries);
  const first = [...cards.values()].find((card) => !card.hidden);
  first?.focus({ preventScroll: true });
  guide.reveal(newcomers);
  audio.play("discover");
  return true;
}

function openCrewBook() {
  guide.showCollection();
  const ids = [...discoveries];
  if (!world.hasManifest(ids)) world.loadManifest(ids).then(guide.refreshPortraits, () => {});
}

function loadLevel(index) {
  const { manifest, sandbag, opening } = levels[index];
  world.reset(index, manifest, sandbag);
  const initial = begin(index);
  if (opening) {
    world.placePassenger(opening.id, opening.slot);
    openLevel(index, seat(initial, opening.id, opening.slot));
  } else openLevel(index, initial);
}

function travelTo(index) {
  const { place, manifest, sandbag } = levels[index];
  const previous = state;
  busy = true;
  state = { ...state, phase: "traveling" };
  const pending = state;
  ribbons.clear();
  render();
  const depart = () => {
    if (state !== pending) return;
    audio.play("launch");
    pipSays(`Come along, co-pilot! The crew’s heading to ${place}.`, false);
    world.travelTo(index, manifest, sandbag, () => {
      openLevel(index);
      if (!introduceCrew()) audio.play("land");
    }, (cue) => audio.play(cue));
  };
  if (world.hasManifest(manifest)) depart();
  else {
    pipSays(`Getting ${place} ready…`, false);
    world.loadManifest(manifest).then(depart, () => {
      if (state !== pending) return;
      state = previous;
      busy = false;
      render();
      pipSays("The next crossing didn't load. Tap the crossing again.", false);
    });
  }
}

function setScreen(next) {
  screen = next;
  title.hidden = next !== "title";
  hud.hidden = next === "title" || next === "opening" || next === "ending"
    || (next === "map" && returnFromMap === "title");
  hud.inert = next !== "playing";
  pauseMenu.hidden = next !== "paused";
  routeMenu.hidden = next !== "map";
  storybook.hidden = next !== "opening" && next !== "ending";
  play.firstChild.textContent = results.some(Boolean) && firstUncleared(results) >= 0 ? "Continue " : "Play ";
}

function showCrossings() {
  returnFromMap = screen;
  byId("crossing-status").textContent = "";
  setScreen("map");
  map.show(returnFromMap === "title" ? Math.max(0, firstUncleared(results)) : state.levelIndex, equipped.id);
  byId("close-crossings").focus({ preventScroll: true });
}

function closeCrossings() {
  startRequest++;
  setScreen(returnFromMap);
  const back = returnFromMap === "title" ? byId("title-crossings") : returnFromMap === "paused" ? byId("pause-crossings")
    : rewardButton.hidden ? launch : rewardButton;
  back.focus({ preventScroll: true });
}

function enterFullscreen() {
  if (!document.fullscreenElement) game.requestFullscreen?.().catch(() => {});
}

function showStory(page, finale = false) {
  const panel = finale ? ending : opening[page];
  storybook.dataset.scene = finale ? "ending" : ["letter", "creek", "launch"][page];
  byId("story-title").textContent = panel.title;
  byId("story-text").textContent = panel.text;
  byId("story-next").textContent = finale ? "Back to the meadow"
    : page === opening.length - 1 ? "Help Pip" : "Next";
  byId("story-skip").hidden = finale;
  if (!finale) world.storyShot(page);
  byId("story-next").focus({ preventScroll: true });
}

function finishOpening() {
  world.storyShot(null);
  setScreen("playing");
  pipSays(levels[0].brief, false);
  const first = [...cards.values()].find((card) => !card.hidden);
  first?.focus({ preventScroll: true });
  introduceCrew();
}

function start(index = 0, withStory = false) {
  if (!world) return;
  audio.enable();
  enterFullscreen();
  const request = ++startRequest;
  const { manifest } = levels[index];
  const open = () => {
    if (request !== startRequest) return;
    loadLevel(index);
    if (withStory) {
      storyPage = 0;
      setScreen("opening");
      showStory(storyPage);
    } else {
      setScreen("playing");
      introduceCrew();
    }
  };
  if (world.hasManifest(manifest)) open();
  else {
    byId("crossing-status").textContent = "Getting the crossing ready…";
    world.loadManifest(manifest).then(open, () => {
      if (request === startRequest) byId("crossing-status").textContent = "That crossing didn't load. Try again.";
    });
  }
}

function pauseGame() {
  clearDrag();
  setScreen("paused");
  audio.stop();
  world.pause();
  byId("resume").focus({ preventScroll: true });
}

function resumeGame() {
  enterFullscreen();
  world.resume();
  setScreen("playing");
  pause.focus({ preventScroll: true });
}

function returnToTitle() {
  startRequest++;
  clearDrag();
  state = begin();
  selected = null;
  busy = false;
  edits = [];
  hintSlot = null;
  seatEdit = false;
  undoQueued = null;
  ribbons.clear();
  audio.stop();
  world.showTitle();
  setScreen("title");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  play.focus({ preventScroll: true });
}

function showHint() {
  if (screen !== "playing" || busy || state.phase !== "load") return;
  const plan = suggestedLoad(state);
  const slot = plan && slots.find((seat) => plan.seats[seat] && plan.seats[seat] !== state.seats[seat]
    && toSeat(plan.seats[seat], seat) !== state);
  const conflict = plan && slots.find((seat) => state.seats[seat] && state.seats[seat] !== plan.seats[seat]);
  if (!slot && !conflict) { explainTakeoff(departure(state)); return; }
  selected = slot ? plan.seats[slot] : state.seats[conflict];
  hintSlot = slot ?? conflict;
  const next = slot ? `Try ${cargo[selected].name} in the marked seat.`
    : `Let ${cargo[selected].name} go back to shore first.`;
  pipSays(`${crewLine("hint")} ${next}`);
  previewSlot = null;
  render();
}

function takeoffClue(condition) {
  if (condition === "ready") {
    return leftBehind(state).length ? "Balanced! We’ll come back for the crew." : "Balanced! Tap Take off.";
  }
  if (condition === "trim") {
    const { front, back } = balance(state);
    const heavy = front > back ? "front" : "back";
    const light = front > back ? "back" : "front";
    return `The ${heavy} is too heavy for this wind. Try the ${light} row.`;
  }
  if (condition === "stranded") {
    world.signalWaiting(leftBehind(state));
    return "Our friends on shore need a partner for the next flight.";
  }
  const { left, right } = balance(state);
  const amount = Math.abs(left - right);
  return !amount ? "Tap a friend, then an empty seat. You can drag them too." :
    `The ${left > right ? "right" : "left"} side needs ${amount} more ${amount === 1 ? "stone" : "stones"}.`;
}

function explainTakeoff(condition) {
  pipSays(`${crewLine("try")} ${takeoffClue(condition)}`);
}

function celebrateBalance(wasReady, condition) {
  if (wasReady || condition !== "ready") return;
  audio.play("balance");
  if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    scale.animate?.([
      { boxShadow: "0 0 0 0 #e8bd666e" },
      { boxShadow: "0 0 0 9px #e8bd6600" },
    ], { duration: 520, easing: "ease-out" });
  }
}

function afterLoad({ kind, id, wasReady }) {
  busy = false;
  render();
  const condition = departure(state);
  const line = kind === "board" ? id : kind === "shore" && id === ballast ? "shoreBag" : kind;
  const animalJustHopped = kind === "board" && id !== ballast;
  celebrateBalance(wasReady, condition);
  say(`${crewLine(line)} ${takeoffClue(condition)}`, id, !animalJustHopped && (wasReady || condition !== "ready"));
}

function editSeats(next, kind, id) {
  if (next === state) return;
  const wasReady = departure(state) === "ready";
  const old = state.seats;
  edits.push(old);
  state = next;
  selected = null;
  hintSlot = null;
  previewSlot = null;
  busy = true;
  seatEdit = true;
  render();
  motionForSeats(old, next.seats, false, () => finishSeatEdit({ kind, id, wasReady }));
}

function motionForSeats(before, after, reversing, done) {
  const moves = slots.flatMap((slot) => after[slot] && after[slot] !== before[slot] ? [{ id: after[slot], slot }] : []);
  const left = slots.map((slot) => before[slot]).find((id) => id && !seatOf(id, after));
  const added = moves.find(({ id }) => !seatOf(id, before));
  const cue = (name) => audio.play(name);
  if (added) {
    if (added.id === ballast) pipSays("I'll grab the sandbag.");
    world.board(added.id, added.slot, done, (name) => {
      if (name === "hop" && added.id !== ballast && !reversing) audio.call(added.id);
      else cue(name);
    });
  } else if (left) {
    if (left === ballast) pipSays("I'll carry the sandbag back to shore.");
    world.off(left, done, cue);
  } else world.reseat(moves, done, cue);
}

function finishSeatEdit(action) {
  if (undoQueued) {
    const { before, wasReady } = undoQueued;
    undoQueued = null;
    seatEdit = false;
    motionForSeats(before, state.seats, true, () => finishUndo(wasReady));
    return;
  }
  seatEdit = false;
  afterLoad(action);
}

function finishUndo(wasReady) {
  busy = false;
  seatEdit = false;
  render();
  const condition = departure(state);
  celebrateBalance(wasReady, condition);
  pipSays(`${crewLine("undo")} ${takeoffClue(condition)}`, false);
}

function undoSeatEdit() {
  if (screen !== "playing" || state.phase !== "load" || !edits.length || undoQueued || (busy && !seatEdit)) return;
  const wasReady = departure(state) === "ready";
  const before = state.seats;
  state = { ...state, seats: edits.pop() };
  clearDrag();
  selected = null;
  hintSlot = null;
  previewSlot = null;
  audio.play("pick");
  if (seatEdit) {
    undoQueued = { before, wasReady };
    render();
    pipSays("Let’s rewind that move, co-pilot.", false);
  } else {
    busy = true;
    render();
    motionForSeats(before, state.seats, true, () => finishUndo(wasReady));
  }
}

function putOn(id, slot) {
  if (screen !== "playing" || busy) return false;
  if (slot === levels[state.levelIndex].blockedSeat) {
    audio.play("cancel");
    pipSays("That seat is roped off, co-pilot. Pick an open seat.");
    return false;
  }
  const source = seatOf(id);
  if (source) {
    const next = reseat(state, source, slot);
    if (source === slot) choose(id);
    else if (next === state) {
      audio.play("cancel");
      pipSays("That side would be too heavy, co-pilot. Let’s try another seat.");
    } else editSeats(next, state.seats[slot] ? "swap" : "move", id);
    return true;
  }
  const issue = seatIssue(state, id, slot);
  if (issue) {
    audio.play("cancel");
    if (issue === "occupied") {
      say(`${cargo[state.seats[slot]].name} is already here. Try a glowing seat for me, buddy.`, id);
    } else if (issue === "limit") {
      say("I might be too heavy for this side, buddy. Try me on the other side.", id);
    } else if (issue === "riders") {
      say("I’ll wave from here! Only two friends can ride at a time.", id);
    }
    return false;
  }
  audio.play("pick");
  editSeats(seat(state, id, slot), "board", id);
  return true;
}

function takeOffSeat(slot) {
  if (busy || screen !== "playing") return;
  editSeats(unseat(state, slot), "shore", state.seats[slot]);
}

function choose(id) {
  const seated = seatOf(id);
  if (busy || screen !== "playing" || state.phase !== "load" || (!seated && !available(state, id))) return;
  selected = selected === id ? null : id;
  hintSlot = null;
  previewSlot = null;
  audio.play("pick");
  if (selected) {
    say(seated ? "You’re steering, co-pilot. Pick another seat or go back to shore."
      : "Ready when you are, buddy. Tap a seat or drag me over.", selected, false);
  } else pipSays("Pick another friend, sky buddy.", false);
  render();
}

function dropTarget(x, y) {
  let nearest = null;
  let distance = 0;
  const padding = game.clientWidth < 600 ? 30 : 48;
  for (const marker of markers.children) {
    if (marker.hidden || marker.disabled) continue;
    const bounds = marker.getBoundingClientRect();
    if (x < bounds.left - padding || x > bounds.right + padding || y < bounds.top - padding || y > bounds.bottom + padding) continue;
    const gap = Math.hypot(x - (bounds.left + bounds.width / 2), y - (bounds.top + bounds.height / 2));
    if (!nearest || gap < distance) {
      nearest = marker;
      distance = gap;
    }
  }
  return nearest;
}

game.addEventListener("pointerdown", (event) => {
  if (!world || screen !== "playing" || guideDialog.open || busy || state.phase !== "load" || event.button !== 0 || drag) return;
  const button = event.target.closest("[data-animal]");
  const marker = event.target.closest("[data-seat]");
  if (marker && selected && state.seats[marker.dataset.seat] !== selected) return;
  const id = button?.dataset.animal || state.seats[marker?.dataset.seat]
    || (event.target === byId("world") ? world.passengerAt(event.clientX, event.clientY) : null);
  if (!id || (!available(state, id) && !seatOf(id))) return;
  event.preventDefault();
  audio.enable();
  drag = { id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, active: false };
  game.setPointerCapture(event.pointerId);
});

game.addEventListener("pointermove", (event) => {
  if (drag?.pointerId !== event.pointerId) return;
  if (!drag.active && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 6) {
    drag.active = true;
    selected = drag.id;
    const img = ghost.querySelector("img");
    img.hidden = drag.id === ballast;
    if (!img.hidden) img.src = world.portraits.get(drag.id);
    ghost.querySelector("strong").textContent = cargo[drag.id].name;
    ghost.hidden = false;
    game.classList.add("dragging");
    audio.play("pick");
    render();
  }
  if (!drag.active) return;
  ghost.style.left = `${event.clientX}px`;
  ghost.style.top = `${event.clientY}px`;
  showPreview(dropTarget(event.clientX, event.clientY)?.dataset.seat ?? null);
});

game.addEventListener("pointerup", (event) => {
  if (drag?.pointerId !== event.pointerId) return;
  const { id, active } = drag;
  const target = active ? dropTarget(event.clientX, event.clientY) : null;
  clearDrag();
  if (!active) choose(id);
  else if (target) putOn(id, target.dataset.seat);
  else {
    audio.play("cancel");
    say("Whoops, we missed the basket! Try one of the glowing seats, co-pilot.", id);
  }
});
function cancelPointer({ pointerId }) {
  if (drag?.pointerId === pointerId) clearDrag();
}
game.addEventListener("pointercancel", cancelPointer);
game.addEventListener("lostpointercapture", cancelPointer);

queue.addEventListener("click", (event) => {
  if (event.detail === 0) choose(event.target.closest("[data-animal]")?.dataset.animal);
});

markers.addEventListener("click", ({ target }) => {
  const marker = target.closest("[data-seat]");
  if (!marker || screen !== "playing" || busy) return;
  const slot = marker.dataset.seat;
  if (slot === levels[state.levelIndex].blockedSeat && !selected) {
    pipSays("This seat is closed. We can use the other three.");
    return;
  }
  if (selected) putOn(selected, slot);
  else if (state.seats[slot]) choose(state.seats[slot]);
  else pipSays("Pick a friend first, co-pilot. We’re ready for you!");
});

off.addEventListener("click", () => takeOffSeat(seatOf(selected)));
undo.addEventListener("click", undoSeatEdit);
help.addEventListener("click", showHint);

function previewMarker({ target }) {
  if (screen === "playing" && state.phase === "load" && !drag && selected && !busy) {
    showPreview(target.closest("[data-seat]")?.dataset.seat ?? null);
  }
}
function clearMarkerPreview({ target, relatedTarget }) {
  if (!drag && target.closest("[data-seat]") !== relatedTarget?.closest?.("[data-seat]")) showPreview(null);
}
markers.addEventListener("pointerover", previewMarker);
markers.addEventListener("pointerout", clearMarkerPreview);
markers.addEventListener("focusin", previewMarker);
markers.addEventListener("focusout", clearMarkerPreview);

function completeFlight() {
  const passengers = boardingList(state);
  const next = land(state);
  state = { ...state, phase: "unloading" };
  render();
  audio.play("land");
  world.unload(passengers, () => {
    state = next;
    world.celebrate();
    audio.play("celebrate");
    if (state.phase === "complete") {
      earned = !results[state.levelIndex];
      saveResult(results, state.levelIndex, state.flights);
      ribbons.burst();
      const final = state.levelIndex === levels.length - 1;
      const count = flightCount(state.flights);
      if (final) {
        world.picnic();
        pipSays("You brought the whole crew, Captain! We saved you a spot on the blanket.");
        if (screen === "playing") {
          setScreen("ending");
          showStory(0, true);
        }
      } else {
        pipSays(`Way to go, Captain! Everyone is across in ${count}. Let’s head to ${levels[state.levelIndex + 1].place}.`);
      }
    } else {
      pipSays(`Nice landing, co-pilot! You got ${passengers.length} ${passengers.length === 1 ? "friend" : "friends"} across. Let’s go back for the crew.`);
    }
    render();
    if (screen === "playing") launch.focus({ preventScroll: true });
  }, (cue) => audio.play(cue));
}

launch.addEventListener("click", () => {
  if (screen !== "playing" || busy) return;
  if (state.phase === "complete") {
    const nextIndex = state.levelIndex + 1;
    if (nextIndex < levels.length) travelTo(nextIndex);
    else showCrossings();
  } else if (state.phase === "landed") {
    ribbons.clear();
    state = { ...state, phase: "returning" };
    render();
    audio.play("launch");
    pipSays(crewLine("return"), false);
    world.fly(true, () => {
      audio.play("land");
      const carrying = world.restoreSandbag(() => {
        state = { ...state, phase: "load" };
        pipSays("You came back for us, co-pilot! Let’s get the crew aboard.");
        render();
      }, (cue) => audio.play(cue));
      if (carrying) pipSays("I'll bring the sandbag back to shore.");
    });
  } else if (departure(state) === "ready") {
    edits = [];
    hintSlot = null;
    selected = null;
    state = { ...state, phase: "flying" };
    render();
    pipSays(crewLine("takeoff"), false);
    audio.play("launch");
    world.fly(false, completeFlight);
  } else if (state.phase === "load") explainTakeoff(departure(state));
});

retryRoute.addEventListener("click", () => {
  if (screen === "playing" && !busy && state.phase === "complete") loadLevel(state.levelIndex);
});

play.addEventListener("click", () => {
  const index = Math.max(0, firstUncleared(results));
  start(index, !results.some(Boolean));
});
byId("title-story").addEventListener("click", () => start(0, true));
rewardButton.addEventListener("click", showCrossings);
byId("story-next").addEventListener("click", () => {
  if (screen === "ending") {
    world.storyShot(null);
    setScreen("playing");
    launch.focus({ preventScroll: true });
  } else if (screen === "opening") {
    storyPage++;
    if (storyPage === opening.length) finishOpening();
    else showStory(storyPage);
  }
});
byId("story-skip").addEventListener("click", () => { if (screen === "opening") finishOpening(); });
pause.addEventListener("click", pauseGame);
byId("title-friends").addEventListener("click", openCrewBook);
byId("pause-friends").addEventListener("click", openCrewBook);
byId("title-crossings").addEventListener("click", showCrossings);
byId("pause-crossings").addEventListener("click", showCrossings);
byId("close-crossings").addEventListener("click", closeCrossings);
byId("resume").addEventListener("click", resumeGame);
byId("graphics").addEventListener("click", () => {
  lowGraphics = !lowGraphics;
  world.setReducedGraphics(lowGraphics);
  byId("graphics").setAttribute("aria-pressed", String(lowGraphics));
  byId("graphics").textContent = lowGraphics ? "Light graphics ✓" : "Light graphics";
});
byId("restart").addEventListener("click", () => start(state.levelIndex));
byId("return-title").addEventListener("click", returnToTitle);
byId("repeat").addEventListener("click", () => { audio.enable(); audio.call(speaker); });
byId("sound").addEventListener("click", () => {
  audio.enable();
  const muted = audio.mute();
  byId("sound").textContent = muted ? "×" : "♪";
  byId("sound").setAttribute("aria-pressed", String(muted));
  byId("sound").setAttribute("aria-label", muted ? "Turn sound on" : "Mute sound");
  byId("sound").title = byId("sound").getAttribute("aria-label");
});

document.addEventListener("fullscreenchange", () => {
  const inFullscreen = document.fullscreenElement === game;
  if (wasFullscreen && !inFullscreen && screen === "playing") pauseGame();
  wasFullscreen = inFullscreen;
});
document.addEventListener("keydown", (event) => {
  if (guideDialog.open) return;
  if (event.code === "KeyZ" && (event.metaKey || event.ctrlKey) && !event.shiftKey && screen === "playing") {
    event.preventDefault();
    undoSeatEdit();
    return;
  }
  if (event.code !== "Escape" || screen === "title") return;
  if (screen === "opening") finishOpening();
  else if (screen === "ending") byId("story-next").click();
  else if (screen === "map") closeCrossings();
  else if (screen === "playing") pauseGame();
  else resumeGame();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && screen === "playing") pauseGame();
});

try {
  world = await CreekScene.create(byId("world"), game, markers, queue, scale, byId("speech"));
  world.setBalloonSkin(equipped);
  makePassengers();
  setScreen("title");
  byId("loading").hidden = true;
  play.disabled = false;
  byId("title-story").disabled = false;
  byId("title-friends").disabled = false;
  byId("title-crossings").disabled = false;
} catch (error) {
  console.error(error);
  byId("loading").textContent = "This game needs a browser with WebGL 2 support.";
}
