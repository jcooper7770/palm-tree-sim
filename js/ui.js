'use strict';

// DOM presentation for the HUD, dialogs, and labels projected from the 3D scene.
(() => {
  const { $, clamp, mix, bundleCapacity } = PalmPruning;

  PalmPruning.createUI = (view, effects) => {
    const restart = $('restart-dialog');
    const completed = $('completed');
    const failed = $('failed');
    const complaint = $('tim-dialogue');
    const powerDialog = $('power-dialog');
    const target = $('target');
    const cutProgress = $('cut');
    const hint = $('hint');
    const sweat = $('sweat');
    const energyBar = $('energy');
    const energyValue = $('energy-value');
    let fatigue = 0;

    // Avoid rewriting identical live-region text every animation frame.
    function setText(element, text) {
      if (element.textContent !== text) element.textContent = text;
    }

    function paused() {
      return restart.open || completed.open || failed.open || complaint.open || powerDialog.open;
    }

    function bind({ onRestart, onRetry, onAdvance, onPowers, onAcknowledge }) {
      $('sound').addEventListener('click', () => {
        const muted = effects.toggleMute();
        $('sound').textContent = muted ? 'Unmute' : 'Mute';
        $('sound').setAttribute('aria-pressed', String(muted));
      });
      $('restart').addEventListener('click', onRestart);
      $('powers').addEventListener('click', onPowers);
      complaint.addEventListener('cancel', event => event.preventDefault());
      complaint.addEventListener('close', onAcknowledge);
      failed.addEventListener('cancel', event => event.preventDefault());
      failed.addEventListener('close', onRetry);
      restart.addEventListener('close', () => {
        if (restart.returnValue === 'restart') onRetry();
      });
      completed.addEventListener('cancel', event => event.preventDefault());
      completed.addEventListener('close', () => onAdvance(completed.returnValue === 'advance'));
    }

    function showPowers(levels, unlocked) {
      const list = $('power-list');
      list.replaceChildren();
      for (const [index, level] of levels.entries()) {
        const name = document.createElement('dt');
        name.textContent = level.power;
        const details = document.createElement('dd');
        const status = unlocked.has(level.power) ? 'Earned. ' : 'Unlock after level ' + (index + 1) + '. ';
        details.textContent = status + level.reward;
        list.append(name, details);
      }
      powerDialog.showModal();
    }

    function confirmRestart() {
      restart.returnValue = '';
      restart.showModal();
    }

    function showComplaint(exchange) {
      $('tim-line').textContent = exchange.line;
      $('reply-speaker').textContent = exchange.speaker;
      $('player-reply').textContent = exchange.reply;
      $('player-reply').parentElement.dataset.irritated = String(exchange.irritated);
      complaint.showModal();
    }

    function showFailure(topic, exchange) {
      $('failed-line').textContent = exchange.line;
      $('failed-reason').textContent = topic === 'litter'
        ? 'Four complaints ended the round. Tim reported the fronds left on the lawn.'
        : 'Four complaints ended the round. Tim reported the dying palms.';
      $('failed-reply').textContent = 'You: “' + exchange.reply + '”';
      failed.showModal();
    }

    function showCompletion({ level, levelNumber, disposed, earned, finalLevel }) {
      $('result-title').textContent = finalLevel ? 'Grove complete' : 'Level ' + levelNumber + ' complete';
      $('result-count').textContent = disposed + ' / ' + level.goal + ' fronds pruned and cleared';
      $('result-power').textContent = (earned ? 'Unlocked ' : 'Equipped ') + level.power + '. ' + level.reward;
      $('advance').textContent = finalLevel ? 'Replay grove' : 'Next level';
      $('advance').value = finalLevel ? 'replay' : 'advance';
      completed.returnValue = '';
      completed.showModal();
    }

    function showLevel(number, treeCount) {
      $('level').textContent = 'Level ' + number + ' · ' + treeCount + (treeCount === 1 ? ' palm' : ' palms');
    }

    function showCounts(grove, cleanup, goal) {
      const count = $('count');
      setText(count, grove.removed + ' / ' + goal + ' fronds removed');
      count.title = grove.unhealthy + ' unhealthy fronds available';
      setText($('cleanup'), cleanup.litter + ' on lawn · ' + cleanup.carried + ' / ' + bundleCapacity + ' carried');
    }

    function showEnergy(energy, maximum, dt) {
      energyBar.max = maximum;
      energyBar.value = energy;
      energyBar.classList.toggle('low', energy < 25);
      setText(energyValue, Math.ceil(energy) + ' / ' + maximum);
      // Only apply blur to the scene. Labels and controls stay legible under fatigue.
      const targetFatigue = clamp((0.38 - energy / maximum) / 0.38, 0, 1);
      fatigue = mix(fatigue, targetFatigue, Math.min(1, dt * 4));
      const active = fatigue > 0.012;
      const blur = (fatigue * 3.1).toFixed(2);
      const saturation = (1 - fatigue * 0.19).toFixed(2);
      view.canvas.style.filter = active ? 'blur(' + blur + 'px) saturate(' + saturation + ')' : '';
      sweat.classList.toggle('active', active);
      sweat.style.opacity = active ? fatigue.toFixed(2) : '0';
    }

    function labelAt(label, point, visible) {
      if (!visible) {
        label.hidden = true;
        return;
      }
      const { x, y } = view.screenPoint(point);
      label.hidden = x <= 20 || x >= view.viewport.clientWidth - 20 || y <= 35 || y >= view.viewport.clientHeight;
      if (!label.hidden) label.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
    }

    function showPalmCounts(grove) {
      for (const tree of grove.trees) {
        setText(tree.label, 'Palm ' + (tree.index + 1) + ' · ' + tree.cleared + ' / ' + grove.frondsPerPalm + ' cleared');
        tree.label.classList.toggle('cleared', tree.cleared === grove.frondsPerPalm);
        labelAt(tree.label, tree.center.clone().setY(0.65), grove.trees.length > 1);
      }
    }

    function showGuides(grove, selected, position, sawReach) {
      for (const frond of grove.fronds) {
        const visible = frond.dry && frond !== selected && !grove.detached(frond) &&
          !grove.reachMessage(frond, position, sawReach) && !grove.crossesTrunk(view.camera.position, frond.stem);
        frond.guide.hidden = !visible;
        if (!visible) continue;
        const { x, y } = view.screenPoint(frond.stem);
        frond.guide.style.transform = 'translate(' + x + 'px, ' + y + 'px) translate(-50%, -50%)';
      }
    }

    function showTarget(frond, reach, sagThreshold) {
      target.hidden = !frond;
      if (!frond) return;
      const { x, y } = view.screenPoint(frond.stem);
      target.style.left = x + 'px';
      target.style.top = y + 'px';
      target.classList.toggle('flip', x > view.viewport.clientWidth - 135);
      const progress = Math.floor(frond.progress);
      const percent = frond.phase === 'attached' ? Math.min(progress, sagThreshold - 1) : progress;
      const condition = frond.decay > 0 ? 'Decaying frond' : 'Healthy frond';
      setText($('target-text'), frond.dry ? (reach || percent + '% cut') : condition);
      cutProgress.hidden = !frond.dry || Boolean(reach);
      cutProgress.value = percent;
    }

    return {
      paused, bind, showPowers, confirmRestart, showComplaint, showFailure, showCompletion, showLevel,
      showCounts, showEnergy, showPalmCounts, showGuides, showTarget,
      showHint: text => setText(hint, text),
      showMarker: (id, point, visible) => labelAt($(id), point, visible)
    };
  };
})();
