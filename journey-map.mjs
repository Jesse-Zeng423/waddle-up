import { levels } from "./rules.mjs";
import { drawMap } from "./map-art.mjs";
import { episodes, stops, skins, clearedCount, pilotRank, stopAvailable, skinAvailable } from "./expedition.mjs";

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

export function balloonIcon(skin) {
  const art = element("span", "map-balloon");
  art.setAttribute("aria-hidden", "true");
  for (const [i, color] of skin.colors.entries()) art.style.setProperty(`--canopy-${i}`, color);
  return art;
}

export function createJourneyMap(root, results, goals, useSkin, flyHere) {
  const find = (selector) => root.querySelector(selector);
  const canvas = find("canvas");
  const points = find(".map-points"), chapters = find(".map-chapters");
  const fly = find(".map-fly"), view = find(".map-view"), hangar = find(".map-skins");
  let selected = 0, equipped, painted = false;
  fly.addEventListener("click", () => flyHere(selected));

  for (const [index, name] of episodes.entries()) {
    const badge = element("span", "map-chapter", name);
    badge.style.left = `${(index + .5) * 100 / episodes.length}%`;
    chapters.append(badge);
  }

  const buttons = levels.map(({ place }, i) => {
    const { x, y } = stops[i];
    const button = element("button", "map-stop");
    button.type = "button";
    button.style.left = `${x}%`;
    button.style.top = `${y}%`;
    button.append(element("span", "map-pin", String(i + 1)), element("span", "map-place", place));
    const reward = skins.find((skin) => skin.stop === i + 1);
    if (reward) button.append(balloonIcon(reward));
    button.addEventListener("click", () => { selected = i; renderStop(); });
    points.append(button);
    return button;
  });

  function renderStop() {
    for (const [i, button] of buttons.entries()) {
      const best = results[i] === goals[i];
      const state = best ? "best" : results[i] ? "cleared" : stopAvailable(results, i) ? "ready" : "locked";
      button.dataset.result = state;
      button.setAttribute("aria-label", `${i + 1}. ${levels[i].place}, ${{ best: "best route", cleared: "cleared", ready: "ready", locked: "locked" }[state]}`);
      button.setAttribute("aria-pressed", String(selected === i));
      button.firstElementChild.textContent = best ? "✓" : String(i + 1);
    }
    const result = results[selected];
    const best = result === goals[selected];
    const available = stopAvailable(results, selected);
    find(".map-stop-title").textContent = levels[selected].place;
    find(".map-clue").textContent = stops[selected].clue;
    const note = find(".map-note");
    note.textContent = best ? `Best route! ${result} ${result === 1 ? "flight" : "flights"}`
      : result ? `Cleared in ${result} ${result === 1 ? "flight" : "flights"}`
        : available ? `Best route: ${goals[selected]} ${goals[selected] === 1 ? "flight" : "flights"}`
          : `Clear ${levels[selected - 1].place} first.`;
    note.classList.toggle("is-best", best);
    const reward = skins.find((skin) => skin.stop === selected + 1);
    const preview = find(".map-preview");
    preview.hidden = !reward;
    preview.replaceChildren(...(reward ? [balloonIcon(reward), element("span", "", `${result ? "Unlocked" : "Clear to unlock"} · ${reward.name}`)] : []));
    fly.disabled = !available;
    fly.textContent = available ? result ? "Fly again" : "Fly here" : "Locked";
  }

  function renderHangar() {
    hangar.replaceChildren(...skins.map((skin) => {
      const owned = skinAvailable(results, skin);
      const active = skin.id === equipped;
      const card = element("button", "map-skin");
      card.type = "button";
      card.dataset.skin = skin.id;
      card.dataset.owned = String(owned);
      card.setAttribute("aria-pressed", String(active));
      const label = active ? "Equipped" : owned ? "Use balloon" : `Clear stop ${skin.stop}`;
      card.append(balloonIcon(skin), element("strong", "", skin.name), element("span", "map-skin-label", label));
      card.addEventListener("click", () => {
        if (owned) {
          equipped = skin.id;
          useSkin(skin);
          renderHangar();
          hangar.querySelector(`[data-skin="${skin.id}"]`)?.focus({ preventScroll: true });
        } else {
          selected = skin.stop - 1;
          renderStop();
          centerSelected();
          buttons[selected].focus({ preventScroll: true });
        }
      });
      return card;
    }));
  }

  function centerSelected() {
    view.scrollLeft = buttons[selected].offsetLeft - view.clientWidth / 2;
  }

  return {
    show(index, skin) {
      if (!painted) { drawMap(canvas); painted = true; }
      selected = index;
      equipped = skin;
      const cleared = clearedCount(results);
      const rank = pilotRank(results);
      find(".map-rank").textContent = `Pilot Level ${rank}`;
      find(".map-xp").textContent = `${cleared * 100} XP · ${cleared} / ${levels.length} crossings`;
      find(".map-meter").value = cleared;
      renderStop();
      renderHangar();
      centerSelected();
    },
  };
}
