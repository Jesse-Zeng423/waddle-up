export const episodes = ["Spring Creek", "Winding Wetlands", "Lantern Valley"];

export const stops = [
  { x: 9, y: 63, clue: "Learn to level the basket with three friends." },
  { x: 19, y: 42, clue: "Find two sides that weigh the same." },
  { x: 29, y: 65, clue: "Plan two flights. Try the sandbag to help a lighter side." },
  { x: 40, y: 43, clue: "Balance both sides and keep the front and back close." },
  { x: 50, y: 61, clue: "One seat is roped off. Make room with three open seats." },
  { x: 60, y: 41, clue: "Take up to two riders per flight. Pip can bring the sandbag along." },
  { x: 70, y: 63, clue: "Match the heavier riders with the two-stone sandbag." },
  { x: 80, y: 43, clue: "Mind the wind and fit no more than five stones on each side." },
  { x: 90, y: 61, clue: "Plan three crews and find a place for the three-stone sandbag." },
];

// Colors follow the canopy materials: skirt, apricot, pale gold, rose and vanilla.
export const skins = [
  { id: "apricot", name: "Apricot Original", stop: 0, colors: ["#a95649", "#e98462", "#ffd376", "#df6d53", "#ffeab0"] },
  { id: "bloom", name: "Creek Bloom", stop: 3, colors: ["#34796c", "#69baa6", "#f6afd0", "#418e86", "#fff0bc"] },
  { id: "comet", name: "Copper Comet", stop: 6, colors: ["#804d4e", "#ca7251", "#f9bc54", "#a64f59", "#ffeaa0"] },
  { id: "lantern", name: "Lantern Sky", stop: 9, colors: ["#393d77", "#6775cc", "#ffd476", "#9a77c6", "#fff0b6"] },
];

export const clearedCount = (results) => results.filter(Boolean).length;
export const pilotRank = (results) => 1 + Math.floor(clearedCount(results) / 3);
export const firstUncleared = (results) => results.findIndex((result) => !result);
export const stopAvailable = (results, index) => index === 0 || Boolean(results[index] || results[index - 1]);
export const skinAvailable = (results, skin) => !skin.stop || Boolean(results[skin.stop - 1]);
