'use strict';

// Assemble the game systems. This file owns level progression, stamina, and frame order.
(() => {
  const {
    createView, createScenery, createEffects, createGrove, createWorker,
    createNeighbor, createCleanup, createControls, createUI, bundleCapacity
  } = PalmPruning;

  const view = createView();
  const scenery = createScenery(view.scene);
  const effects = createEffects(view.scene);
  const grove = createGrove(view, scenery, effects);
  const worker = createWorker(view.scene, bundleCapacity);
  const ui = createUI(view, effects);
  const tim = createNeighbor(view.scene, (exchange, failureTopic) => {
    controls.release();
    if (failureTopic) ui.showFailure(failureTopic, exchange);
    else ui.showComplaint(exchange);
  });
  const cleanup = createCleanup(scenery.binPosition, effects.sound, tim.creditCleanup);
  const controls = createControls(view.canvas, {
    wakeAudio: effects.wakeAudio,
    isPaused: ui.paused,
    onInteract: interact,
    onRestart: restart
  });

  const levels = [
    { trees: 1, power: 'Sharp Blade', reward: 'Saw 35% faster.' },
    { trees: 2, power: 'Deep Reserves', reward: 'Gain 40 extra energy.' },
    { trees: 3, power: 'Extended Pole', reward: 'Reach fronds from 1.35 meters farther away.' },
    { trees: 4, power: 'Second Wind', reward: 'Recover energy 50% faster.' }
  ].map(level => ({ ...level, goal: level.trees * grove.frondsPerPalm }));

  // Progression survives a retry, while round state is rebuilt from the selected level.
  const unlocked = new Set();
  let levelIndex = 0;
  let levelTime = 0;
  let time = 0;
  let energy;
  let exhausted;
  let drankUntil;

  function level() {
    return levels[levelIndex];
  }

  function maxEnergy() {
    return unlocked.has('Deep Reserves') ? 140 : 100;
  }

  function sawReach() {
    return unlocked.has('Extended Pole') ? 7.45 : 6.1;
  }

  function reset() {
    controls.reset();
    worker.reset();
    effects.clearParticles();
    grove.reset(level().trees);
    cleanup.reset();
    worker.showBundle(cleanup.carried);
    tim.reset();
    levelTime = 0;
    drankUntil = 0;
    energy = maxEnergy();
    exhausted = false;
    ui.showLevel(levelIndex + 1, level().trees);
    ui.showCounts(grove, cleanup, level().goal);
    ui.showEnergy(energy, maxEnergy(), 1);
  }

  function restart() {
    if (ui.paused()) return;
    controls.release();
    ui.confirmRestart();
  }

  function showPowers() {
    if (ui.paused()) return;
    controls.release();
    ui.showPowers(levels, unlocked);
  }

  function finishLevel() {
    controls.release();
    const current = level();
    const earned = !unlocked.has(current.power);
    unlocked.add(current.power);
    ui.showCompletion({
      level: current, levelNumber: levelIndex + 1, disposed: cleanup.disposed,
      earned, finalLevel: levelIndex === levels.length - 1
    });
  }

  function updateEnergy(dt, moving, cutting) {
    if (cutting || moving) {
      const drain = (cutting ? 8.7 : 0) + (moving ? 2 : 0);
      energy = Math.max(0, energy - drain * dt);
    } else {
      const rate = unlocked.has('Second Wind') ? 18 : 12;
      energy = Math.min(maxEnergy(), energy + rate * dt);
    }
    // Once exhausted, the player must recover some energy and start a fresh stroke.
    if (energy === 0 && !exhausted) {
      exhausted = true;
      controls.stopSawing();
    }
    if (energy >= 22) exhausted = false;
  }

  function nearestLemonade() {
    const position = worker.position;
    return grove.trees.reduce((nearest, tree) =>
      tree.lemonade.distanceToSquared(position) < nearest.distanceToSquared(position) ? tree.lemonade : nearest,
    grove.trees[0].lemonade);
  }

  function nearLemonade(station) {
    return worker.position.distanceToSquared(station) < 1.9 ** 2;
  }

  function interact() {
    if (nearLemonade(nearestLemonade()) && energy < maxEnergy()) {
      energy = maxEnergy();
      exhausted = false;
      drankUntil = levelTime + 2;
      ui.showEnergy(energy, maxEnergy(), 1);
      effects.sound(460, 0.18, 0.17);
    } else {
      cleanup.interact(grove.fronds, worker.position);
      worker.showBundle(cleanup.carried);
    }
  }

  function updateYard(dt) {
    levelTime += dt;
    grove.updateDecay(levelTime);
    if (cleanup.disposed >= level().goal) return;

    // Tim gets a snapshot of the yard rather than access to the live game state.
    tim.update(dt, {
      time: levelTime, playerPosition: worker.position, goal: level().goal,
      litter: cleanup.litter, litterSince: cleanup.litterSince,
      unhealthy: grove.unhealthy, removed: grove.removed, trees: grove.trees
    });
  }

  function hintFor(selected, reach, byLemonade) {
    const use = controls.phone ? 'Tap Use' : 'Press E';
    if (levelTime < drankUntil) return 'Lemonade break · energy full';
    if (byLemonade && energy < maxEnergy()) return use + ' to drink lemonade and refill your energy.';
    if (exhausted) return 'Out of energy. Stand still to recover, or visit the lemonade by the nearest palm.';
    if (cleanup.carried && cleanup.nearBin(worker.position)) return use + ' to empty your bundle into the yard-waste bin.';
    if (cleanup.carried < bundleCapacity && cleanup.nearbyLitter(grove.fronds, worker.position)) return use + ' to pick up the fallen frond.';
    const quotaCut = grove.removed >= level().goal;
    if (cleanup.carried === bundleCapacity || (quotaCut && cleanup.carried)) {
      return 'Take your bundle to the yard-waste bin at the front of the lawn.';
    }
    if (quotaCut) {
      return grove.landed < grove.removed ? 'Let the last frond land.' : 'Pick up the fallen fronds and take them to the bin.';
    }
    if (!selected && !grove.unhealthy) return 'More fronds are drying. Clear the fallen fronds while you wait.';
    if (!selected) return controls.phone ? 'Tap a brown stem to aim. Drag the yard to orbit.' : 'Aim at the base of a brown frond.';
    if (!selected.dry) return 'Aim at a brown frond to prune it.';
    if (controls.phone) return reach || 'Hold Saw to cut.';
    return reach || (selected.phase === 'hanging' ? 'Hold left mouse to finish the cut.' : 'Hold left mouse button to saw.');
  }

  function renderHUD(selected, reach) {
    const station = nearestLemonade();
    const byLemonade = nearLemonade(station);
    ui.showCounts(grove, cleanup, level().goal);
    ui.showGuides(grove, selected, worker.position, sawReach());
    ui.showTarget(selected, reach, grove.sagThreshold);
    ui.showHint(hintFor(selected, reach, byLemonade));
    ui.showPalmCounts(grove);
    ui.showMarker('bin-marker', scenery.binPosition.clone().setY(1.45), cleanup.carried > 0 || cleanup.nearBin(worker.position));
    ui.showMarker('lemonade-marker', station.clone().setY(1.45), energy < maxEnergy() * 0.4 || byLemonade);
    ui.showMarker('tim-marker', tim.model.position.clone().setY(1.89), tim.model.visible);
  }

  // Cap the simulation step after a slow frame or background tab to avoid jumps in physics.
  let previous = performance.now();
  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.04);
    previous = now;
    time += dt;

    const moving = worker.move(ui.paused() ? 0 : dt, controls.keys, controls.orbit.angle, grove.trees, exhausted);
    view.positionCamera(worker.position, grove.trees.length, controls.orbit);
    if (!ui.paused()) updateYard(dt);
    // Tim can open a failure dialog during updateYard, before cutting for this frame.
    const paused = ui.paused();
    const selected = paused ? null : grove.select(view, controls);
    const reach = selected?.dry ? grove.reachMessage(selected, worker.position, sawReach()) : '';
    const target = selected?.dry && !reach ? selected : null;
    const cutting = Boolean(controls.pressing && target && !exhausted && grove.removed < level().goal);

    worker.pose(target, cutting, dt, time, grove.trees, sawReach());
    if (cutting) {
      controls.locked = target;
      grove.cut(target, dt, time, levelTime, unlocked.has('Sharp Blade') ? 27 : 20);
    }
    if (!paused) {
      updateEnergy(dt, moving, cutting);
      ui.showEnergy(energy, maxEnergy(), dt);
    }
    grove.tick(paused ? 0 : dt, time, controls.pressing ? controls.locked : null, () => cleanup.onLanding(levelTime));
    effects.updateParticles(dt);

    if (!paused && cleanup.disposed >= level().goal) finishLevel();
    renderHUD(selected, reach);
    view.renderer.render(view.scene, view.camera);
    requestAnimationFrame(frame);
  }

  ui.bind({
    onRestart: restart,
    onRetry: reset,
    onPowers: showPowers,
    onAcknowledge: tim.acknowledge,
    onAdvance: advance => {
      if (advance) levelIndex++;
      reset();
    }
  });
  reset();
  requestAnimationFrame(frame);
})();
