# Waddle Up!

A nine-level 3D balancing game. Tap a passenger and then a seat, or drag them onto either side of Pip's basket. Outlined stones preview the added weight. The passenger walks over and hops into the seat. Match the two rows of weight stones, then take everyone across the creek in as few delivery flights as possible.

Follow three episodes from Clover Bend to Lantern Meadow. The first crossings teach balance, sandbags and wind. The later crossings add closed seats, a two-rider limit and heavier sandbags before combining those rules. The original crew walks to the next crossing along the bank, where Lamb and later Bear Cub join the trip.

Open **Crew Book** from the title or pause menu to revisit a traveler's card. Meeting a new friend reveals a portrait and a short introduction. Other cards stay locked until their friends join the crew. Discoveries are saved when local browser storage is available.

The story begins with Pip's invitation to the spring picnic. Advance through the opening or choose **Skip story** to start at the balloon. At the last crossing, the crew gathers while the picnic blanket unrolls.

Pip invites the player to fly as the crew's co-pilot. Each passenger has their own boarding lines, and the crew responds when the player swaps seats, rethinks a move or helps friends across. A short chime marks a load that is ready to fly.

## Play

Open `Waddle-Up-3D-Game.html` in a recent desktop browser with WebGL 2. Press **Play** to enter fullscreen. Dialogue appears in a bubble attached to the character speaking. Pip greets you with a short penguin chirp, and each passenger has a distinct call when they hop aboard. The sounds work offline. Click the speaker's name to replay their call.

Seal Pup starts aboard at Clover Bend, where each side holds three weight stones. Tap **Take off** while the basket is unbalanced for a hint. At Pebble Reach and Windrush Narrows, place the one-stone sandbag on a seat and Pip carries it aboard. Pip handles moves involving the sandbag and sets it down on shore after each return flight. At Windrush Narrows, the two seat rows must be within two stones of each other. The counter tracks outbound delivery flights. Delivering everyone clears the level, and two flights earns the best result at the last two stops.

Select a seated passenger and tap or drag to another seat to move or swap. Select **Back to shore** to unload them, or **Undo** to reverse the latest seating edit. **Hint** marks one next move. The pause menu also includes **Light graphics** for devices that benefit from simpler rendering.

Open **Crossings map** from the title or pause menu to explore the route. The map marks best routes in green and other cleared crossings in gold. Each first clear earns 100 XP. Every three clears raises the pilot level, and the balloons previewed at stops 3, 6 and 9 unlock on clearing those stops. Pick an earned balloon in **Balloon Hangar** to use it in the 3D world. Best results and the equipped balloon are kept when local browser storage is available.

## Build

Run `npm install` and `npm run build`, then open `dist/Waddle-Up-3D-Game.html`.

- `rules.mjs` contains the weight, capacity and route rules.
- `game.mjs` handles drag and drop, level progress and feedback.
- `expedition.mjs` and `journey-map.mjs` define the route, rewards and map controls.
- `scene.mjs`, `passengers.mjs` and `environment.mjs` handle the 3D world, passenger movement and scenery.
- `creek-route.mjs` connects the four crossings, with a separate terrain profile and waiting area at each stop.
- `environment.mjs` models the creek, sloping banks, hills, plants and river stones. `story.mjs` and `picnic.mjs` provide the story beats and the modeled invitation, gifts and picnic.
- `basket-layout.mjs` and `suspension.mjs` set the basket and rigging geometry. `pilot-carry.mjs` animates Pip carrying the sandbag.
- `effects.mjs` provides sound, Pip's dialogue and celebration ribbons.
- `models/` contains the approved GLB assets.
