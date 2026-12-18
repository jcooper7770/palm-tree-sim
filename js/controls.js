'use strict';

// Translate browser input into state used by the frame loop. Modal dialogs pause gameplay.
(() => {
  const { clamp } = PalmPruning;

  PalmPruning.createControls = (canvas, { wakeAudio, isPaused, onInteract, onRestart }) => {
    const keys = new Set();
    const pointer = new THREE.Vector2(-1000, -1000);
    const controls = { keys, pointer, pressing: false, orbiting: false, locked: null };
    const orbit = { angle: 0.23, elevation: 0.23, distance: 14.4 };

    function stopSawing() {
      controls.pressing = false;
      controls.locked = null;
    }

    function cancelPointer() {
      stopSawing();
      controls.orbiting = false;
    }

    function release() {
      cancelPointer();
      keys.clear();
    }

    function reset() {
      release();
      Object.assign(orbit, { angle: 0.23, elevation: 0.23, distance: 14.4 });
    }

    canvas.addEventListener('contextmenu', event => event.preventDefault());
    canvas.addEventListener('pointerdown', event => {
      wakeAudio();
      pointer.set(event.clientX, event.clientY);
      if (event.button === 2) {
        stopSawing();
        controls.orbiting = true;
        canvas.setPointerCapture(event.pointerId);
      } else if (event.button === 0 && !controls.orbiting) {
        controls.pressing = true;
      }
    });
    window.addEventListener('pointermove', event => {
      pointer.set(event.clientX, event.clientY);
      if (!controls.orbiting) return;
      orbit.angle -= event.movementX * 0.007;
      orbit.elevation = clamp(orbit.elevation + event.movementY * 0.005, -0.11, 1.03);
    });
    canvas.addEventListener('pointerleave', () => {
      if (!controls.orbiting) pointer.set(-1000, -1000);
    });

    // Releasing the button outside the canvas must still stop the saw.
    window.addEventListener('pointerup', event => {
      if (event.button === 0) stopSawing();
      if (event.button === 2) controls.orbiting = false;
    });
    window.addEventListener('pointercancel', cancelPointer);
    window.addEventListener('blur', release);
    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      orbit.distance = clamp(orbit.distance + event.deltaY * 0.012, 8.7, 23);
    }, { passive: false });
    window.addEventListener('keydown', event => {
      if (event.code === 'KeyR' && !event.repeat) onRestart();
      if (isPaused()) return;
      if (event.code === 'KeyE' && !event.repeat) onInteract();
      keys.add(event.code);
    });
    window.addEventListener('keyup', event => keys.delete(event.code));

    return Object.assign(controls, { orbit, reset, release, stopSawing });
  };
})();
