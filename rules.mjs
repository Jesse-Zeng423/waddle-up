export const animals = {
  chick: { name: "Chick", weight: 1 },
  hare: { name: "Snow Rabbit", weight: 2 },
  seal: { name: "Seal Pup", weight: 3 },
  sheep: { name: "Lamb", weight: 4 },
  bear: { name: "Bear Cub", weight: 5 },
};
export const ballast = "ballast";
export const cargo = { ...animals, [ballast]: { name: "Sandbag", weight: 1 } };

export const levels = [
  {
    place: "Clover Bend", manifest: ["chick", "hare", "seal"], sandbag: false, sideLimit: 3,
    opening: { id: "seal", slot: "L1" },
    brief: "Hey, co-pilot! Seal Pup is aboard. Tap or drag a friend to the other side.",
  },
  {
    place: "Willow Ford", manifest: ["chick", "hare", "seal", "sheep"], sandbag: false,
    brief: "Lamb brought our blanket, sky buddy. Can you find two pairs that weigh the same?",
  },
  {
    place: "Pebble Reach", manifest: ["chick", "hare", "seal", "sheep", "bear"], sandbag: true,
    brief: "Cookie delivery, co-pilot! Five friends, four seats. Who will ride next?",
  },
  {
    place: "Windrush Narrows", manifest: ["chick", "hare", "seal", "sheep", "bear"], sandbag: true, rowLimit: 2,
    brief: "Windy here, co-pilot! Match left and right. Keep front and back within two stones.",
  },
  {
    place: "Reedbank Dock", manifest: ["chick", "hare", "seal", "sheep", "bear"], sandbag: true, blockedSeat: "R2",
    brief: "One seat is roped off, co-pilot. Let’s find room for everyone in two crews.",
  },
  {
    place: "Twin Ferns", manifest: ["chick", "hare", "seal", "sheep", "bear"], sandbag: true, maxRiders: 2,
    brief: "Two riders at a time here. I can carry the sandbag along with them. Who should fly together?",
  },
  {
    place: "Copper Run", manifest: ["hare", "seal", "sheep", "bear"], sandbag: true, blockedSeat: "R2", sandbagWeight: 2,
    brief: "The copper sandbag weighs two stones. Which rider could use that extra weight?",
  },
  {
    place: "Fernwater Gate", manifest: ["chick", "hare", "seal", "sheep", "bear"], sandbag: true, sideLimit: 5, rowLimit: 2,
    brief: "Five stones fit on each side. The wind is back, so keep the basket level from nose to tail, too.",
  },
  {
    place: "Lantern Meadow", manifest: ["chick", "hare", "seal", "sheep", "bear"], sandbag: true, maxRiders: 2, sandbagWeight: 3, rowLimit: 4,
    brief: "The picnic lanterns are lit! Fly two friends at a time. Our gold sandbag is worth three stones, so pick its seat with care.",
  },
];
export const slots = ["L1", "L2", "R1", "R2"];

export function begin(levelIndex = 0) {
  return { levelIndex, seats: Object.fromEntries(slots.map((key) => [key, null])),
    delivered: [], flights: 0, phase: "load" };
}
export function cargoWeight(id, level) {
  if (!id) return 0;
  return id === ballast ? level?.sandbagWeight ?? cargo[id].weight : cargo[id].weight;
}
export function weight(ids, level) {
  return ids.reduce((sum, id) => sum + cargoWeight(id, level), 0);
}
export function balance(state) {
  const { L1, L2, R1, R2 } = state.seats;
  const level = levels[state.levelIndex];
  const left = weight([L1, L2], level), right = weight([R1, R2], level);
  const front = weight([L1, R1], level), back = weight([L2, R2], level);
  return { left, right, front, back, difference: right - left };
}
export function available(state, id) {
  const level = levels[state.levelIndex];
  return !Object.values(state.seats).includes(id)
    && !state.delivered.includes(id)
    && (level.manifest.includes(id) || (id === ballast && level.sandbag));
}
export function seatIssue(state, id, slot) {
  if (state.phase !== "load" || !slots.includes(slot) || !available(state, id)) return "unavailable";
  const level = levels[state.levelIndex];
  if (slot === level.blockedSeat) return "closed";
  if (state.seats[slot]) return "occupied";
  if (id !== ballast && boardingList(state).length >= (level.maxRiders ?? Infinity)) return "riders";
  const side = slot[0] === "L" ? "left" : "right";
  if (balance(state)[side] + cargoWeight(id, level) > (level.sideLimit ?? Infinity)) return "limit";
  return null;
}
export function seat(state, id, slot) {
  if (seatIssue(state, id, slot)) return state;
  return { ...state, seats: { ...state.seats, [slot]: id } };
}
export function unseat(state, slot) {
  if (state.phase !== "load" || !state.seats[slot]) return state;
  return { ...state, seats: { ...state.seats, [slot]: null } };
}
export function reseat(state, from, to) {
  if (state.phase !== "load" || from === to || !slots.includes(from) || !slots.includes(to) || !state.seats[from]) return state;
  if (to === levels[state.levelIndex].blockedSeat) return state;
  const next = { ...state, seats: { ...state.seats, [from]: state.seats[to], [to]: state.seats[from] } };
  const { left, right } = balance(next);
  return Math.max(left, right) > (levels[state.levelIndex].sideLimit ?? Infinity) ? state : next;
}
export function boardingList(state) {
  return Object.values(state.seats).filter((id) => id && id !== ballast);
}
export function leftBehind(state) {
  const aboard = boardingList(state);
  return levels[state.levelIndex].manifest.filter((id) => !state.delivered.includes(id) && !aboard.includes(id));
}

function* balancedLayouts(ids, level) {
  const { sandbag, sideLimit = Infinity, rowLimit = Infinity, blockedSeat, maxRiders = Infinity } = level;
  const options = [null, ...ids, ...(sandbag ? [ballast] : [])];
  const sides = new Map();
  for (const front of options) {
    for (const back of options) {
      if (front === back) continue;
      const total = weight([front, back], level);
      if (total > sideLimit) continue;
      if (!sides.has(total)) sides.set(total, []);
      sides.get(total).push([front, back]);
    }
  }
  for (const pairs of sides.values()) {
    for (const [L1, L2] of pairs) {
      for (const [R1, R2] of pairs) {
        if ((L1 && (L1 === R1 || L1 === R2)) || (L2 && (L2 === R1 || L2 === R2))) continue;
        const seats = { L1, L2, R1, R2 };
        if (seats[blockedSeat] || boardingList({ seats }).length > maxRiders) continue;
        if (Math.abs(weight([L1, R1], level) - weight([L2, R2], level)) <= rowLimit) yield seats;
      }
    }
  }
}

export function minimumFlights(manifest, sandbag, sideLimit = Infinity, rowLimit = Infinity, options = {}) {
  const possible = new Set();
  for (const seats of balancedLayouts(manifest, { ...options, sandbag, sideLimit, rowLimit })) {
    const group = boardingList({ seats });
    if (group.length) possible.add(group.reduce((mask, id) => mask | (1 << manifest.indexOf(id)), 0));
  }
  const memo = new Map([[0, 0]]);
  function solve(mask) {
    if (memo.has(mask)) return memo.get(mask);
    let best = Infinity;
    for (const group of possible) {
      if ((mask & group) === group) best = Math.min(best, 1 + solve(mask ^ group));
    }
    memo.set(mask, best);
    return best;
  }
  return solve((1 << manifest.length) - 1);
}

export function levelMinimumFlights(level, manifest = level.manifest) {
  return minimumFlights(manifest, level.sandbag, level.sideLimit, level.rowLimit, level);
}

export function departure(state) {
  const { difference, front, back } = balance(state);
  if (state.phase !== "load" || !boardingList(state).length || difference !== 0) return "unbalanced";
  const level = levels[state.levelIndex];
  const { rowLimit = Infinity } = level;
  if (Math.abs(front - back) > rowLimit) return "trim";
  return Number.isFinite(levelMinimumFlights(level, leftBehind(state)))
    ? "ready" : "stranded";
}

export function suggestedLoad(state, speaker) {
  const level = levels[state.levelIndex];
  const remaining = level.manifest.filter((id) => !state.delivered.includes(id));
  const candidates = [...remaining, ...(level.sandbag ? [ballast] : [])];
  const seatKey = (slot) => level.rowLimit ? slot : slot[0];
  const before = new Map(slots.filter((slot) => state.seats[slot]).map((slot) => [state.seats[slot], seatKey(slot)]));
  const rest = new Map();
  let best = null;
  let bestCost = Infinity;
  for (const seats of balancedLayouts(remaining, level)) {
    const after = new Map(slots.filter((slot) => seats[slot]).map((slot) => [seats[slot], seatKey(slot)]));
    if (speaker && !after.has(speaker)) continue;
    const waiting = remaining.filter((id) => !after.has(id));
    const key = waiting.join(",");
    if (!rest.has(key)) rest.set(key, levelMinimumFlights(level, waiting));
    const edits = candidates.reduce((sum, id) => {
      const old = before.get(id), next = after.get(id);
      return sum + (old === next ? 0 : old && next ? 2 : 1);
    }, 0);
    const speakerMoves = speaker && before.has(speaker) && before.get(speaker) !== after.get(speaker);
    const cost = rest.get(key) * 20 + edits + (speakerMoves ? .25 : 0);
    if (cost < bestCost) {
      best = { seats, left: [seats.L1, seats.L2].filter(Boolean), right: [seats.R1, seats.R2].filter(Boolean) };
      bestCost = cost;
    }
  }
  return best;
}

export function land(state) {
  return {
    ...state, seats: begin(state.levelIndex).seats, flights: state.flights + 1,
    delivered: [...state.delivered, ...boardingList(state)],
    phase: leftBehind(state).length ? "landed" : "complete",
  };
}
