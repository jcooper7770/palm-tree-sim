Instructions for playing:
--------------------------

1. Start a simple HTTP server in the directory where this README.md file is located. You can do this by running the following command in your terminal:
```
python3 -m http.server 1234
```
2. Open your web browser and navigate to `http://localhost:1234`. You should see a list of files in the directory.
3. Click on the `index.html` file to open it. This will load the game in your browser.


You can also open `index.html` directly in a browser with WebGL enabled. All gameplay assets are local.

On phone-sized screens, use the arrows to walk, tap a frond stem to aim, and hold **Saw** to cut. Drag the yard to orbit, use **−** and **+** to zoom, and tap **Use** to pick up fronds, drop them at the bin, or drink lemonade.

## Code map

- `game.js` wires the systems together and owns level progression, stamina, and the frame loop.
- `js/view.js` manages the Three.js renderer, camera, and mesh helpers. `js/scenery.js` builds the neighborhood.
- `js/grove.js` manages palm geometry, frond decay, aiming, cuts, and falls. `js/cleanup.js` handles pickup and disposal.
- `js/worker.js` owns the player rig and animation. `js/neighbor.js` owns Tim’s visits and complaints.
- `js/controls.js` handles browser input. `js/ui.js` renders the HUD and dialogs. `js/effects.js` handles sound and sawdust.

The scripts in `index.html` load in order and register factory functions under `PalmPruning`. The entry point creates one instance of each system and passes in its dependencies. This arrangement works from a local file with no build step.

## Art sources

The game packages compressed textures and the adapted head mesh in `assets/art-data.js` for offline use.

- The sky and surface scans are from [Poly Haven, CC0](https://polyhaven.com/license). These include [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), [Leafy Grass](https://polyhaven.com/a/leafy_grass), [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01), [Bark Brown 02](https://polyhaven.com/a/bark_brown_02), [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02), and [Roof 09](https://polyhaven.com/a/roof_09).
- Both characters use an adapted [head base mesh by pistachio, CC0](https://opengameart.org/content/2-human-head-basemeshes). Clothing, tools, and scenery details are built in the game.
