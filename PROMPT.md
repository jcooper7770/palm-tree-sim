# Prompt to copy and paste

Build a complete, playable **3D palm tree pruning simulator** that I can open in a desktop web browser. I want to control a visible human worker standing on the ground, use a long pole saw to reach the crown of a palm tree, and remove each dead or dying frond by sawing through its base.

The signature moment is the last 10% of each cut. **As soon as a frond reaches 90% cut progress, it should visibly give way and sag while still attached. It should hang there until I finish the cut. At 100%, it should break free and fall to the ground.** Make this sequence easy to see and satisfying to play.

## Scene and visual style

- Create a sunny outdoor yard with one tall palm tree as the centerpiece. Use a textured trunk, a full crown, simple landscaping, soft shadows, and enough open ground to walk around the tree.
- Give the palm long, feathered fronds with curved central stems and individual leaflets or a convincing approximation. Use a clean, stylized 3D look with enough detail to see where each stem joins the crown.
- Include **six removable dead or dying fronds** distributed around the tree, so I have to reposition to reach them all. Give them brown or tan coloring, curled or sparse leaflets, and dry-looking stems. Give healthy fronds fuller green foliage. Shape and silhouette should help distinguish them even in shade.
- Arrange the fronds so each removable stem has at least one clearly accessible cutting angle. Leave enough open space around the crown to see a targeted frond sag and fall.
- Add a gentle breeze to the foliage. Keep normal wind movement subtle so the sudden droop at 90% stands out.

## Worker, tool, and controls

- Show the worker’s full body in third person. Give them work clothes, boots, gloves, and a long pole saw held with both hands. The tool should have a visible shaft and a recognizable curved saw blade at the tip.
- Animate the worker walking, raising the pole, adjusting their stance, and sawing. Keep their hands visually connected to the shaft. Use short back-and-forth strokes that make the blade appear to move through the stem.
- Use these desktop controls and display them in a small help panel:
  - **WASD** to walk and reposition around the trunk.
  - **Right mouse drag** to orbit and tilt the camera.
  - **Mouse wheel** to zoom.
  - **Mouse cursor** to aim at a frond’s stem.
  - **Hold left mouse button** to saw.
  - **R** to restart after confirming.
- Start at an angle that shows the worker, the whole pole, and the lower part of the crown. Let the camera tilt upward enough to inspect the cut, and keep it from passing through the ground or trunk.
- When I aim near a stem within reach, use a small marker to show where the blade will make contact. Give aiming a little assistance so small mouse movements feel manageable. If several stems overlap, select the reachable stem closest to the cursor. Keep the selected stem stable while I hold the saw button.
- Use the position of the worker and the length of the pole to determine reach. If I’m too far away or the trunk blocks the blade, show a short hint such as **Move closer** or **Try another angle**.

## Sawing and cut progress

- Give every removable frond its own cut progress, from 0% to 100%. Sawing from an accessible position should take about **four to six seconds** of sustained input per frond.
- Increase progress only while I hold the saw button and the blade is in valid contact near the base of the selected stem. If I release the button, move out of range, or lose contact, immediately stop progress. Preserve the partial cut so I can resume it from any valid angle.
- Show a small progress bar and percentage near the selected stem. Keep the bar legible against foliage and out of the way of the blade contact point. If possible, add a visible notch that deepens as the cut progresses.
- Play a dry scraping sound and emit a few small sawdust particles from the contact point in sync with the saw strokes. Stop both effects when contact ends.
- Treat healthy fronds as protected. If I aim at one, show a brief **Healthy frond** label. Also prevent the saw from cutting the trunk or nearby objects.

## The 90% sag and final fall

Implement each removable frond as a separate object or articulated part with a pivot at its attachment point. Bristle movement, bend, and falling should affect that frond independently of its neighbors.

1. **0–89% — Attached.** The frond keeps its original position with subtle wind motion and a small vibration from the saw. Its cut progress and visible notch increase as I work.
2. **90% — Gives way.** The first time progress reaches or crosses 90%, play a short fibrous creak and let the outer end of the frond drop visibly under its own weight. Rotate and bend it around the cut point over roughly half a second. Use enough downward movement to make the change obvious from the default camera. Keep the base fixed to the tree during this motion.
3. **90–99% — Hanging.** The frond settles into its new lower position, with a small bounce or sway. If I release the button at 90% or move away, it stays sagged and attached indefinitely. When I return, I can finish the cut. Keep the blade target near the attachment point so the sag doesn’t make the final strokes harder to land.
4. **100% — Detached.** Play a short snap. Release the frond from its current hanging pose so it falls with gravity and turns naturally as it drops. Let it collide with the ground, bounce or slide slightly, and settle. Keep it visible on the ground for the rest of the round.

Give the sag enough screen time to register even if I hold the saw button through the entire cut. Tune sawing speed and animation timing so the transition finishes before the frond detaches. Trigger the creak and first sag once per frond. Keep the transition reliable when a single frame takes progress from just below 90% to just above it.

## Game flow and interface

- Show the objective **Prune the dying fronds** and a counter such as **0 / 6 removed**. Update the counter when each frond detaches.
- On the first valid target, briefly show **Hold left mouse button to saw**. Let the player hide or reopen the controls panel.
- Add a mute control for the breeze, sawing, creak, snap, and landing sounds.
- After the last frond lands, show a compact completion panel with **Palm pruned**, **6 / 6 fronds removed**, and a **Play again** button. Leave the pruned tree and fallen fronds visible behind the panel.
- Restart should restore the tree, all cut progress, fallen objects, the worker’s starting position, the camera, and the counter.

## Browser delivery and acceptance checks

Deliver complete, runnable project files and short launch instructions. Use a browser-friendly 3D library such as Three.js or Babylon.js. Prefer bundled or procedural assets so the scene loads reliably, and keep the default graphics settings light enough for a typical laptop. Include an `index.html` entry point. If the project needs a local server, give the exact launch command and the URL to open.

Before calling it finished, verify these behaviors in the browser:

- I can launch the game, move the worker, aim the pole saw, and remove all six dying fronds.
- I can stop sawing midway, move around the tree, and return to the same cut progress.
- I can stop immediately after the 90% sag and watch the frond hang in place. It falls only when I resume sawing and reach 100%.
- I can see the cut point, the sag, and the fall with the normal camera controls.
- Healthy green fronds stay on the tree, fallen fronds settle on the ground, and the completion screen appears after the final frond lands.
- Restart restores a fresh, playable round.
