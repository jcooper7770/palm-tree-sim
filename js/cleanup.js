'use strict';

// A cut frond counts toward cleanup only when it reaches the bin. The bundle is transient.
(() => {
  const { V, up, clamp } = PalmPruning;
  const bundleCapacity = 4;

  function distanceToLitter(frond, position) {
    // Measure against the stem on the ground so the player can grab either end.
    const root = frond.pivot.position.clone().add(frond.tree.center);
    const stem = V(frond.span * 0.72, 0, 0).applyAxisAngle(up, frond.pivot.rotation.y);
    const offset = position.clone().sub(root).setY(0);
    const t = clamp(offset.dot(stem) / stem.lengthSq(), 0, 1);
    return offset.addScaledVector(stem, -t).lengthSq();
  }

  PalmPruning.bundleCapacity = bundleCapacity;
  PalmPruning.createCleanup = (binPosition, sound, onDeposit) => {
    let carried = [];
    let disposed = 0;
    let litter = 0;
    let litterSince = 0;

    function reset() {
      carried = [];
      disposed = 0;
      litter = 0;
      litterSince = 0;
    }

    function onLanding(time) {
      if (litter === 0) litterSince = time;
      litter++;
    }

    function nearbyLitter(fronds, position) {
      let nearest = null;
      let radiusSquared = 1.7 ** 2;
      for (const frond of fronds) {
        if (frond.phase !== 'landed') continue;
        const distanceSquared = distanceToLitter(frond, position);
        if (distanceSquared >= radiusSquared) continue;
        nearest = frond;
        radiusSquared = distanceSquared;
      }
      return nearest;
    }

    function nearBin(position) {
      return position.distanceToSquared(binPosition) < 2.1 ** 2;
    }

    function interact(fronds, position) {
      if (carried.length && nearBin(position)) {
        const count = carried.length;
        for (const frond of carried) {
          frond.phase = 'disposed';
          frond.tree.cleared++;
        }
        disposed += count;
        carried = [];
        onDeposit(count);
        sound(390, 0.24, 0.25);
      } else if (carried.length < bundleCapacity) {
        const frond = nearbyLitter(fronds, position);
        if (!frond) return;
        frond.phase = 'carried';
        frond.pivot.visible = false;
        carried.push(frond);
        litter--;
        sound(920, 0.16, 0.19);
      }
    }

    return {
      reset, onLanding, nearbyLitter, nearBin, interact,
      get carried() { return carried.length; },
      get disposed() { return disposed; },
      get litter() { return litter; },
      get litterSince() { return litterSince; }
    };
  };
})();
