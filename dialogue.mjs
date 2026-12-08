const lines = {
  chick: ["Tiny feet, big lift! Thanks, co-pilot.", "Peep peep! You found me a perch."],
  hare: ["Hop complete. Thanks for the spot, sky buddy!", "Comfy seat! Nice pick, co-pilot."],
  seal: ["Flippers in! Thanks for the lift, buddy.", "Snug as a seal. You picked a good spot!"],
  sheep: ["All tucked in, co-pilot. Thanks for saving me a seat!", "Blanket packed, Lamb aboard! Thanks, buddy."],
  bear: ["Bear aboard. Cookie crew, let's go!", "That's a good spot, buddy. Thanks for the lift!"],
  ballast: ["Nice thinking, co-pilot. One more stone on board.", "Good call, sky buddy. The sandbag’s in place."],
  move: ["Slick seat switch, co-pilot!", "Quick shuffle. Nicely steered, buddy!"],
  swap: ["Double swap! Smooth move, sky buddy.", "Nice shuffle, co-pilot. We’re both settled!"],
  shore: ["Thanks for dropping me off, co-pilot. I’ll be right here.", "Good call, buddy. I can wait here."],
  shoreBag: ["Sandbag ashore. Thanks for making room, co-pilot.", "That frees a seat. Nice thinking, buddy."],
  try: ["We can figure it out, co-pilot.", "I’m with you, sky buddy.", "One little change, buddy."],
  hint: ["I’ve got a clue, buddy.", "Let’s try this together, co-pilot."],
  undo: ["Nice rethink, co-pilot.", "Good call, sky buddy. We can try a new plan."],
  takeoff: ["Sky crew, lift off!", "Hold on to your feathers, co-pilot!", "Balloon up. Crew ready. Let’s fly!"],
  return: ["Back for the crew, co-pilot!", "Let’s go get our friends, sky buddy."],
};

export function createCrewDialogue() {
  const turns = new Map();
  return (key) => {
    const choices = lines[key];
    const turn = turns.get(key) ?? 0;
    turns.set(key, turn + 1);
    return choices[turn % choices.length];
  };
}
