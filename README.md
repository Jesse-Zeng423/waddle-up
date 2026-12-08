# Waddle Up!

A nine-level 3D balancing game. Tap a passenger and then a seat, or drag them onto either side of Pip's basket. Outlined stones preview the added weight. The passenger walks over and hops into the seat. Match the two rows of weight stones, then take everyone across the creek in as few delivery flights as possible.

Follow three episodes from Clover Bend to Lantern Meadow. The first crossings teach balance, sandbags and wind. The later crossings add closed seats, a two-rider limit and heavier sandbags before combining those rules. The original crew walks to the next crossing along the bank, where Lamb and later Bear Cub join the trip.

Open **Crew Book** from the title or pause menu to revisit a traveler's card. Meeting a new friend reveals a portrait and a short introduction. Other cards stay locked until their friends join the crew. Discoveries are saved when local browser storage is available.

The story begins with Pip's invitation to the spring picnic. Advance through the opening or choose **Skip story** to start at the balloon. **Continue** goes straight to your next crossing. To replay the introduction and the first crossing from the title screen, choose **Opening story**. Your saved results stay in the map. At the last crossing, the crew gathers while the picnic blanket unrolls.

Pip invites the player to fly as the crew's co-pilot. Each passenger has their own boarding lines, and the crew responds when the player swaps seats, rethinks a move or helps friends across. A short chime marks a load that is ready to fly.

## Play

[Download Waddle-Up-3D-Game.html](https://github.com/Jesse-Zeng423/waddle-up/releases/latest/download/Waddle-Up-3D-Game.html) and open it in a recent desktop browser with WebGL 2. The file contains the game and its assets. You can play offline after downloading it.

1. Select **Play**, then read or skip Pip’s opening story.
2. At Clover Bend, Seal Pup starts on the left. Drag Chick and Snow Rabbit onto the two right seats, or choose each friend and then a seat.
3. Select **Take off** once the basket is balanced. Land with everyone aboard to clear the first crossing.

Tap **Take off** while the basket is unbalanced for a hint. In sandbag levels, choose a seat and Pip carries the bag aboard. The number of stones shown next to the bag is its weight for that crossing. In windy levels, the game also shows how much weight is in each row.

Select a seated passenger and tap or drag to another seat to move or swap. Select **Back to shore** to unload them, or **Undo** to reverse the latest seating edit. **Hint** marks one next move. The pause menu also includes **Light graphics** for devices that benefit from simpler rendering.

Open **Crossings map** from the title or pause menu to explore the route. The map marks best routes in green and other cleared crossings in gold. Each first clear earns 100 XP. Every three clears raises the pilot level, and the balloons previewed at stops 3, 6 and 9 unlock on clearing those stops. Pick an earned balloon in **Balloon Hangar** to use it in the 3D world. Best results and the equipped balloon are kept when local browser storage is available.

| Crossing | Best outbound flights |
| --- | ---: |
| 1. Clover Bend | 1 |
| 2. Willow Ford | 1 |
| 3. Pebble Reach | 2 |
| 4. Windrush Narrows | 2 |
| 5. Reedbank Dock | 2 |
| 6. Twin Ferns | 3 |
| 7. Copper Run | 2 |
| 8. Fernwater Gate | 2 |
| 9. Lantern Meadow | 3 |

## Build

Run `npm install` and `npm run build`, then open `dist/Waddle-Up-3D-Game.html`.

- `rules.mjs` contains the weight, capacity and route rules.
- `game.mjs` handles drag and drop, level progress and feedback.
- `expedition.mjs` and `journey-map.mjs` define the route, rewards and map controls.
- `scene.mjs`, `passengers.mjs` and `environment.mjs` handle the 3D world, passenger movement and scenery.
- `creek-route.mjs` connects all nine crossings, with a separate terrain profile and waiting area at each stop.
- `environment.mjs` models the creek, sloping banks, hills, plants and river stones. `story.mjs` and `picnic.mjs` provide the story beats and the modeled invitation, gifts and picnic.
- `basket-layout.mjs` and `suspension.mjs` set the basket and rigging geometry. `pilot-carry.mjs` animates Pip carrying the sandbag.
- `effects.mjs` provides sound, Pip's dialogue and celebration ribbons.
- `models/` contains the approved GLB assets.
