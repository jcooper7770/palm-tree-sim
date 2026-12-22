'use strict';

// Translate browser input into state used by the frame loop. Modal dialogs pause gameplay.
(() => {
  const { clamp } = PalmPruning;

  PalmPruning.createControls = (canvas, { wakeAudio, isPaused, onInteract, onRestart }) => {
    const keys = new Set();
    const keyboardKeys = new Set();
    const directionHolds = new Map();
    const phone = matchMedia('(max-width: 600px), (max-width: 960px) and (max-height: 520px)');
    const touchPanel = document.getElementById('touch-controls');
    const sawButton = document.getElementById('touch-saw');
    let sawPointer = null;
    let sceneGesture = null;

    const pointer = new THREE.Vector2(-1000, -1000);
    const controls = { keys, pointer, pressing: false, orbiting: false, locked: null, touchTarget: null, aimRequested: false,
      get phone() { return phone.matches; }
    };
    const orbit = { angle: 0.23, elevation: 0.23, distance: 14.4 };

    function stopSawing() {
      controls.pressing = false;
      controls.locked = null;
      sawPointer = null;
      sawButton.classList.remove('holding');
    }

    function cancelPointer() {
      stopSawing();
      controls.orbiting = false;
      sceneGesture = null;
    }

    function release() {
      cancelPointer();
      keys.clear();
      keyboardKeys.clear();
      for (const button of directionHolds.values()) button.classList.remove('holding');
      directionHolds.clear();
    }

    function reset() {
      release();
      controls.touchTarget = null;
      controls.aimRequested = false;
      Object.assign(orbit, { angle: 0.23, elevation: 0.23, distance: 14.4 });
    }

    function zoom(amount) {
      orbit.distance = clamp(orbit.distance + amount, 8.7, 23);
    }

    function syncPhoneLayout() {
      release();
      controls.touchTarget = null;
      controls.aimRequested = false;
      pointer.set(-1000, -1000);
      touchPanel.hidden = !phone.matches;
      canvas.parentElement.classList.toggle('phone-layout', phone.matches);
    }

    function refreshDirection(code) {
      const held = [...directionHolds.values()].some(button => button.dataset.direction === code);
      if (held || keyboardKeys.has(code)) keys.add(code);
      else keys.delete(code);
    }

    for (const button of touchPanel.querySelectorAll('[data-direction]')) {
      button.addEventListener('pointerdown', event => {
        if (event.button !== 0 || isPaused()) return;
        event.preventDefault();
        wakeAudio();
        button.setPointerCapture(event.pointerId);
        directionHolds.set(event.pointerId, button);
        button.classList.add('holding');
        refreshDirection(button.dataset.direction);
      });
      function endMovement(event) {
        if (!directionHolds.delete(event.pointerId)) return;
        if (![...directionHolds.values()].includes(button)) button.classList.remove('holding');
        refreshDirection(button.dataset.direction);
      }
      for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(eventName, endMovement);
      }
    }

    sawButton.addEventListener('pointerdown', event => {
      if (event.button !== 0 || sawPointer !== null || isPaused()) return;
      event.preventDefault();
      wakeAudio();
      sawButton.setPointerCapture(event.pointerId);
      sawPointer = event.pointerId;
      sawButton.classList.add('holding');
      controls.pressing = true;
    });
    for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      sawButton.addEventListener(eventName, event => {
        if (event.pointerId === sawPointer) stopSawing();
      });
    }

    function bindTap(button, action) {
      let heldPointer = null;
      button.addEventListener('pointerdown', event => {
        if (event.button !== 0 || heldPointer !== null || isPaused()) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        heldPointer = event.pointerId;
      });
      button.addEventListener('pointerup', event => {
        if (heldPointer !== event.pointerId) return;
        heldPointer = null;
        const box = button.getBoundingClientRect();
        if (!isPaused() && event.clientX >= box.left && event.clientX <= box.right &&
            event.clientY >= box.top && event.clientY <= box.bottom) action();
      });
      button.addEventListener('lostpointercapture', event => {
        if (heldPointer === event.pointerId) heldPointer = null;
      });
      // Keyboard activation still works when a narrow desktop window uses this layout.
      button.addEventListener('click', event => {
        if (event.detail === 0 && !isPaused()) action();
      });
    }

    bindTap(document.getElementById('touch-use'), () => {
      wakeAudio();
      onInteract();
    });
    for (const button of touchPanel.querySelectorAll('[data-zoom]')) {
      bindTap(button, () => zoom(Number(button.dataset.zoom)));
    }
    phone.addEventListener('change', syncPhoneLayout);
    syncPhoneLayout();

    canvas.addEventListener('contextmenu', event => event.preventDefault());
    canvas.addEventListener('pointerdown', event => {
      if (isPaused()) return;
      wakeAudio();
      if (phone.matches) {
        if (event.button !== 0 || sceneGesture) return;
        canvas.setPointerCapture(event.pointerId);
        sceneGesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
        return;
      }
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
      if (phone.matches) {
        if (sceneGesture?.id !== event.pointerId) return;
        const dx = event.clientX - sceneGesture.x;
        const dy = event.clientY - sceneGesture.y;
        // A small dead zone keeps a tap distinct from an orbit gesture.
        if (!controls.orbiting && Math.hypot(dx, dy) < 8) return;
        controls.orbiting = true;
        controls.touchTarget = null;
        controls.aimRequested = false;
        stopSawing();
        orbit.angle -= dx * 0.008;
        orbit.elevation = clamp(orbit.elevation + dy * 0.006, -0.11, 1.03);
        sceneGesture.x = event.clientX;
        sceneGesture.y = event.clientY;
        return;
      }
      pointer.set(event.clientX, event.clientY);
      if (!controls.orbiting) return;
      orbit.angle -= event.movementX * 0.007;
      orbit.elevation = clamp(orbit.elevation + event.movementY * 0.005, -0.11, 1.03);
    });
    canvas.addEventListener('pointerleave', () => {
      if (!phone.matches && !controls.orbiting) pointer.set(-1000, -1000);
    });

    // Releasing the button outside the canvas must still stop the saw.
    window.addEventListener('pointerup', event => {
      if (phone.matches) {
        if (sceneGesture?.id !== event.pointerId) return;
        if (!controls.orbiting && !isPaused()) {
          pointer.set(event.clientX, event.clientY);
          controls.locked = null;
          controls.aimRequested = true;
        }
        sceneGesture = null;
        controls.orbiting = false;
        return;
      }
      if (event.button === 0) stopSawing();
      if (event.button === 2) controls.orbiting = false;
    });
    window.addEventListener('pointercancel', event => {
      if (!phone.matches || event.pointerId === sceneGesture?.id) cancelPointer();
    });
    canvas.addEventListener('lostpointercapture', event => {
      if (phone.matches && event.pointerId === sceneGesture?.id) cancelPointer();
    });
    window.addEventListener('blur', release);
    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      zoom(event.deltaY * 0.012);
    }, { passive: false });
    window.addEventListener('keydown', event => {
      if (event.code === 'KeyR' && !event.repeat) onRestart();
      if (isPaused()) return;
      if (event.code === 'KeyE' && !event.repeat) onInteract();
      keyboardKeys.add(event.code);
      refreshDirection(event.code);
    });
    window.addEventListener('keyup', event => {
      keyboardKeys.delete(event.code);
      refreshDirection(event.code);
    });

    return Object.assign(controls, { orbit, reset, release, stopSawing });
  };
})();
