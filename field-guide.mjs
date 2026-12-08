import { animals } from "./rules.mjs";

const introductions = {
  chick: { color: "#f7db86", line: "I’m the smallest flyer. Ready for a big adventure?" },
  hare: { color: "#d3e9df", line: "One little hop and I’m in. Save me a view of the creek!" },
  seal: { color: "#c9e7f0", line: "I splash like a pro. Flying is new to me!" },
  sheep: { color: "#eaddf1", line: "I brought a soft blanket for the whole crew." },
  bear: { color: "#f8d2b1", line: "I packed cookies. We’ll share them when everyone gets there!" },
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createFieldGuide(dialog, discovered, getPortrait) {
  const title = dialog.querySelector("h2");
  const count = dialog.querySelector(".guide-count");
  const cards = dialog.querySelector(".guide-cards");
  const confirm = dialog.querySelector(".guide-done");
  let profile;

  function refreshPortraits() {
    for (const image of cards.querySelectorAll("[data-portrait]")) {
      const source = getPortrait(image.dataset.portrait);
      if (source && !image.hasAttribute("src")) {
        image.src = source;
        image.hidden = false;
        image.parentElement.classList.add("has-portrait");
      }
    }
  }

  function card(id, compact = false) {
    const { name, weight } = animals[id];
    const { color, line } = introductions[id];
    const item = element(compact ? "button" : "article", "guide-card");
    item.style.setProperty("--card-tint", color);
    const art = element("span", "guide-portrait");
    const image = element("img", "guide-image");
    image.alt = "";
    image.hidden = true;
    image.dataset.portrait = id;
    art.append(image);
    item.append(art, element(compact ? "span" : "h3", "guide-name", name));
    if (compact) {
      item.type = "button";
      item.dataset.friend = id;
      item.addEventListener("click", () => showProfile(id));
    } else {
      const stones = element("span", "guide-stones");
      stones.setAttribute("role", "img");
      stones.setAttribute("aria-label", `${weight} weight ${weight === 1 ? "stone" : "stones"}`);
      for (let i = 0; i < weight; i++) stones.append(element("i", "guide-stone"));
      item.append(element("p", "guide-line", `“${line}”`), stones);
    }
    return item;
  }

  function lockedCard() {
    const item = element("div", "guide-card guide-locked");
    const question = element("span", "guide-portrait", "?");
    question.setAttribute("aria-hidden", "true");
    item.append(question, element("span", "guide-name", "Locked"));
    return item;
  }

  function render(mode, heading, items, caption) {
    dialog.dataset.mode = mode;
    dialog.classList.toggle("guide-single", items.length === 1);
    title.textContent = heading;
    count.textContent = `${discovered.size} / ${Object.keys(animals).length} friends found`;
    cards.replaceChildren(...items);
    cards.scrollTop = 0;
    confirm.textContent = caption;
    refreshPortraits();
    if (!dialog.open) dialog.showModal();
    confirm.focus({ preventScroll: true });
  }

  function showCollection() {
    render("collection", "Crew Book", Object.keys(animals).map((id) =>
      discovered.has(id) ? card(id, true) : lockedCard()), "Close book");
    if (profile) cards.querySelector(`[data-friend="${profile}"]`)?.focus({ preventScroll: true });
    profile = null;
  }

  function showProfile(id) {
    profile = id;
    render("profile", "Crew Book", [card(id)], "Back to book");
  }

  confirm.addEventListener("click", () => profile ? showCollection() : dialog.close());
  dialog.addEventListener("cancel", (event) => {
    if (!profile) return;
    event.preventDefault();
    showCollection();
  });

  return {
    showCollection,
    refreshPortraits,
    reveal(ids) {
      const headline = ids.length === 1 ? "New friend unlocked!" : "Meet your crew!";
      render("reveal", headline, ids.map((id) => card(id)), "Let’s fly!");
    },
  };
}
