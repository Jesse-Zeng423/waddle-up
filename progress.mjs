const key = "waddle-up-crossings";
const friendsKey = "waddle-up-friends";
const skinKey = "waddle-up-balloon";

export function readProgress(count) {
  let saved;
  try { saved = JSON.parse(globalThis.localStorage?.getItem(key) ?? "null"); } catch {}
  return Array.from({ length: count }, (_, i) =>
    Number.isInteger(saved?.[i]) && saved[i] > 0 ? saved[i] : null);
}

export function saveResult(results, index, flights) {
  const current = results[index];
  if (current && current <= flights) return;
  results[index] = flights;
  try { globalThis.localStorage?.setItem(key, JSON.stringify(results)); } catch {}
}

export function readDiscoveries(levels, results) {
  const known = new Set(levels.flatMap(({ manifest }) => manifest));
  const discovered = new Set(levels.flatMap(({ manifest }, index) => results[index] ? manifest : []));
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(friendsKey) ?? "null");
    if (Array.isArray(saved)) for (const id of saved) if (known.has(id)) discovered.add(id);
  } catch {}
  return discovered;
}

export function saveDiscoveries(discovered) {
  try { globalThis.localStorage?.setItem(friendsKey, JSON.stringify([...discovered])); } catch {}
}

export function readBalloonSkin() {
  try { return globalThis.localStorage?.getItem(skinKey); } catch { return null; }
}

export function saveBalloonSkin(id) {
  try { globalThis.localStorage?.setItem(skinKey, id); } catch {}
}
