# PlayPen

Offline drawing and coloring app for kids. No ads, no accounts. Nothing is ever sent anywhere: players, progress and drawings stay on the device.

## Play in a browser
Open https://flasp.github.io/PlayPen/ on any phone, tablet or computer. It also works offline after the first visit.
- iPhone and iPad: open it in Safari, tap Share, then **Add to Home Screen**, and play from that icon. Without it, Safari can erase the drawings after a week without a visit.
- Android: in Chrome's menu, tap **Add to Home screen**.
- Each browser has its own players and drawings, and so does the Android app below.
- Every merge to main publishes the site (`.github/workflows/website.yml`). `tools/website.py` builds it from the app's files plus `web/`, and picks up new files by itself. `python3 tests/website.py` checks offline play and updates.

## Get the APK (free, about 5 minutes)
1. Create a free GitHub account and a new **private** repository.
2. Upload everything in this folder to it (keep the `.github` folder).
3. Open the repository's **Actions** tab, then **Build APK**. Wait for the green check.
4. Open the repository's **Releases** page (right side of the main page) and download `PlayPen.apk`.

## Install on the tablet
1. Copy `app-debug.apk` to the tablet (Drive, email or USB).
2. Open it from the Files app. Allow "Install unknown apps" for that app when asked.
3. Tap Install, then open **PlayPen**.

## Notes
- The back button walks back through the app and never exits from the home screen. Parents leave with the Home gesture.
- Players: each child picks their picture at the start and has their own My Art and puzzle progress. Grown-ups press and hold ⚙️ to add or change a player. Player 1 has everything saved before there were players.
- In My Art, ✏️ opens a drawing again to go on with it. Finished puzzles open as a copy.
- Clear-all and delete need a 1.5 second press and hold.
- Modes: Draw, Color, Numbers (color by number, some with little sums in place of the numbers), Blocks (3D, layer by layer), Puzzles (shaped jigsaws), Bakery (draw belts from the farm through the machines to a hungry animal), Marbles (draw ramps that lead the marbles into the bucket, in 12 levels or on an endless board), Wash (hose, soap, rinse and polish muddy 3D toys with a finger; a player can have a short, water-only game), Town (a toy island to build on; animals move in and wish for things, and the island grows as it fills), Rescue (drive a firetruck through a toy city with a finger and put out fires, for as long as they like), Space (fly a paper rocket from planet to planet by dragging a finger), Bubbles (for the youngest: press to blow a bubble, drag for a stream, touch to pop; 🔊 turns the sound off), Aquarium (color a sea animal and it swims with all the others that player made; touch the water to feed them, press and hold an animal to color it again or take it out), Write (six levels, from lines and loops to letters, numbers, words and sentences; the menu switches between print and French school cursive, and between French and English), Piano. Puzzle progress is kept on the tablet.
- The app is `app/src/main/assets/index.html`. The detailed pictures, block scenes and jigsaws are in `pictures.js`, `scenes.js` and `jigsaws.js` beside it, made by `tools/pics.py`, `tools/scenes.mjs` and `tools/jigsaws.py`.
- The washing game is `wash.js` and its toys are in `toys.js`. `three.js` is the 3D library (MIT license); `tools/three.mjs` says how to rebuild it.
- The toy town is `town.js`; its models are built with the shapes in `toys.js`.
- The space trip is `space.js`; all its paper cutouts are drawn in code. `python3 tests/space.py` plays only this game.
- The firetruck game is `rescue.js`, with the shapes of `toys.js`. Nothing is timed and nothing can be lost.
- The bubble game is `bubbles.js`. `python3 tests/bubbles.py` plays only this game.
- The aquarium is `aquarium.js`; its animals are a list of drawn parts at the top. They are stored with My Art's pictures, marked `fish`, and at most 60 swim at once. `python3 tests/aquarium.py` plays only this game.
- The marble run is `marbles.js`; its 12 levels are a list at the top, each with the ramps that the light bulb shows, and `FREE` is the endless board. `python3 tests/marbles.py` plays only this game.
- The writing game is `write.js`. "Letters on my own" is blank paper: nothing is checked, the child taps ✅ when done. In the words, 🧲 turns the guiding ball off: the word then counts when its whole shape is covered and 70% of the ink is inside (`INSIDE`). The strokes of its letters and words are in `letters.js`, made by `tools/letters.py`, which also holds the word lists; the cursive follows the font Playwrite France Traditionnelle (SIL Open Font License). `python3 tests/write.py` writes everything once.
- The bakery game is `bakery.js`; its pictures, machines and levels are lists at the top.
- Draw and Color share their tools: one slim bar: color (24 and rainbow, and white or black paper), brush (and stamps, bucket), size, color type (flat, glitter, neon), way to draw (normal, 2 axes, 6 axes, spiral on turning paper, disappearing), eraser, undo, clear, home; a new drawing takes the shape of the screen; glitter and neon work with every brush, stamp and the bucket; watercolor mixes where strokes cross; stamps go one per tap. The paint is saved apart from the paper, so the paper can be changed later. `python3 tests/draw.py` checks only this.
- `python3 tests/check.py` plays every puzzle to the end.
