'use strict';

// Tim’s visit schedule, complaints, dialogue, and walk animation.
(() => {
  const { $, V, up, tau, mesh, block, material, alignBetween, bone, fabric, oval, rounded, shapedCloth, head } = PalmPruning;

  PalmPruning.createNeighbor = (scene, onComplaint) => {
    const charcoal = material(0x3b4f50);
    const tim = new THREE.Group();
    const timHome = V(14.7, 0, 5.7);
    scene.add(tim);
    const cardigan = fabric(0x796554, true);
    const timPants = fabric(0x777366);
    const timSkin = new THREE.MeshStandardMaterial({ color: 0xd3a782, roughness: 0.82 });
    const oxford = fabric(0xa5b1ac);
    const glasses = new THREE.MeshStandardMaterial({ color: 0x39312a, metalness: 0.47, roughness: 0.32 });
    const cane = new THREE.MeshStandardMaterial({ color: 0x62442f, roughness: 0.52 });
    const torso = shapedCloth(tim, cardigan, [
      [0.90, 0], [0.90, 0.178], [1.08, 0.206], [1.23, 0.189],
      [1.38, 0.208], [1.43, 0.144], [1.49, 0.075], [1.49, 0]
    ], 0.71);
    torso.rotation.x = 0.065;
    oval(tim, timSkin, 0, 1.45, 0.035, 0.071, 0.089, 0.068);
    const timHead = head(tim, timSkin, true);
    timHead.position.set(0, -0.153, 0.035);
    rounded(tim, timPants, 0, 0.855, 0, 0.337, 0.205, 0.227, 0.055);
    rounded(tim, oxford, 0, 1.377, 0.131, 0.083, 0.16, 0.028, 0.012);
    rounded(tim, cardigan, 0, 1.135, 0.150, 0.035, 0.35, 0.025, 0.012);
    for (let i = 0; i < 4; i++) {
      oval(tim, cane, 0.005, 1.266 - i * 0.088, 0.169, 0.011, 0.011, 0.006);
    }
    for (const side of [-1, 1]) {
      const frame = mesh(timHead, new THREE.TorusGeometry(0.035, 0.004, 9, 28), glasses, side * 0.052, 1.752, 0.126);
      frame.scale.y = 0.78;
      rounded(timHead, glasses, side * 0.081, 1.763, 0.077, 0.008, 0.008, 0.102, 0.003);
      const arm = shapedCloth(tim, cardigan, [[-0.55, 0.051], [-0.37, 0.058], [0.22, 0.067], [0.53, 0.059]], 0.94);
      alignBetween(arm, V(side * 0.19, 1.33, 0), V(side * 0.24, 0.93, 0.13));
      oval(tim, timSkin, side * 0.24, 0.93, 0.13, 0.043, 0.055, 0.035);
    }
    rounded(timHead, glasses, 0, 1.759, 0.13, 0.034, 0.007, 0.012, 0.003);
    const caneShaft = bone(tim, 0.019, cane);
    alignBetween(caneShaft, V(0.28, 0.07, 0.25), V(0.24, 0.94, 0.13));
    rounded(tim, cane, 0.24, 0.955, 0.15, 0.041, 0.038, 0.148, 0.018);
    const timLegs = [-1, 1].map(side => ({
      side,
      leg: shapedCloth(tim, timPants, [[-0.56, 0.066], [-0.42, 0.072], [-0.15, 0.077], [0.31, 0.089], [0.56, 0.080]], 0.88),
      shoe: rounded(tim, charcoal, 0, 0, 0, 0.139, 0.104, 0.241, 0.036)
    }));

    const complaintLimit = 4;
    const cleanupPerComplaint = 3;
    let timState = 'home';
    let timSince = 0;
    let timNextVisit = 9;
    let timTopic = '';
    let complaints = 0;
    let complaintCleanup = 0;
    let timWalk = 0;
    let timVisits = 0;

    function showComplaints() {
      const label = $('complaints');
      label.textContent = 'Tim’s complaints · ' + complaints + ' / ' + complaintLimit;
      label.classList.toggle('warning', complaints >= complaintLimit - 1);
      document.querySelector('.complaint-rule').textContent = complaints && complaintCleanup
        ? 'Clear ' + (cleanupPerComplaint - complaintCleanup) + ' more to remove a complaint.'
        : 'Clear ' + cleanupPerComplaint + ' fronds to remove a complaint.';
    }

    function creditCleanup(count) {
      if (!complaints) return;
      complaintCleanup += count;
      while (complaintCleanup >= cleanupPerComplaint && complaints > 0) {
        complaintCleanup -= cleanupPerComplaint;
        complaints--;
      }
      if (!complaints) complaintCleanup = 0;
      showComplaints();
    }

    function reset() {
      timState = 'home';
      timSince = 0;
      timNextVisit = 9;
      timTopic = '';
      complaints = 0;
      complaintCleanup = 0;
      timWalk = 0;
      timVisits = 0;
      tim.position.copy(timHome);
      tim.rotation.y = -Math.PI / 2;
      tim.visible = false;
      $('tim-marker').hidden = true;
      showComplaints();
    }

    function neighborTopic({ litter, litterSince, removed, goal, time, unhealthy, trees }) {
      if (litter >= 3 || (litter > 0 && (removed >= goal || time - litterSince >= 15))) return 'litter';
      if (unhealthy >= trees.length + 1) return 'palms';
      return '';
    }

    function timTransition(state) {
      timState = state;
      timSince = 0;
    }

    const timExchanges = [
      {
        palms: 'Those brown fronds are piling up.',
        litter: 'You’ve left fronds all over the lawn.',
        argument: 'The houses and lawns should look like they belong together. It keeps the block looking nice and helps property values.',
        reply: 'Of course you’ve got an opinion about my yard.'
      },
      {
        palms: 'Those palms still need a trim.',
        litter: 'That pile is still there.',
        argument: 'I’ve lived here since they built this block in the ’70s. I don’t want it looking like Santa Ana.',
        reply: 'Then enjoy looking at your own lawn, Tim.'
      },
      {
        palms: 'My lawn guy, José, wouldn’t leave those brown fronds up there.',
        litter: 'My lawn guy, José, would’ve hauled those fronds away already.',
        argument: '',
        reply: 'José’s good at his job. Can you let me do mine?'
      },
      {
        palms: 'I can still see brown fronds from my window.',
        litter: 'I can still see the mess from my window.',
        argument: 'If José did your yard, I wouldn’t have to keep coming over.',
        reply: 'Tim, I’m sick of hearing what you think of my yard. Go home.'
      }
    ];

    function nextExchange() {
      const index = Math.min(timVisits, timExchanges.length - 1);
      timVisits++;
      const exchange = timExchanges[index];
      const warning = complaints === complaintLimit - 1 ? ' One more complaint and I’m filing a report.' : '';
      const argument = exchange.argument ? ' ' + exchange.argument : '';
      return {
        line: exchange[timTopic] + argument + warning,
        speaker: ['You · Bothered', 'You · Annoyed', 'You · Fed up', 'You · Furious'][index],
        reply: exchange.reply,
        irritated: index >= 2
      };
    }

    function acknowledge() {
      if (timState === 'talking') timTransition('leaving');
    }

    function update(dt, yard) {
      // The complaint dialog owns the conversation time. Tim leaves only after it closes.
      if (timState === 'talking') return;
      timSince += dt;
      if (timState === 'home') {
        if (yard.time < timNextVisit) return;
        timTopic = neighborTopic(yard);
        if (!timTopic) return;
        tim.visible = true;
        timTransition('approaching');
      }
      let destination = yard.playerPosition;
      let walking = false;
      // Recheck on arrival because the player may have cleared the issue while Tim walked over.
      if (timState === 'approaching' && (tim.position.distanceTo(destination) <= 2.5 || timSince >= 8)) {
        timTopic = neighborTopic(yard);
        if (timTopic) {
          complaints++;
          showComplaints();
          timTransition('talking');
          onComplaint(nextExchange(), complaints >= complaintLimit ? timTopic : null);
          return;
        }
        timTransition('leaving');
      }
      if (timState === 'leaving') destination = timHome;
      if (timState === 'leaving' && tim.position.distanceToSquared(timHome) <= 0.04) {
        tim.visible = false;
        timNextVisit = yard.time + 15;
        timTransition('home');
        return;
      }
      const direction = destination.clone().sub(tim.position);
      if (direction.lengthSq() > 0.04) {
        walking = timState === 'approaching' || timState === 'leaving';
        direction.normalize();
        if (walking) {
          for (const tree of yard.trees) {
            const away = tim.position.clone().sub(tree.center);
            if (away.lengthSq() >= 1.85 ** 2 || away.dot(direction) >= 0) continue;
            const bypass = away.normalize().applyAxisAngle(up, Math.PI / 2);
            direction.addScaledVector(bypass, 1.2).normalize();
          }
          tim.position.addScaledVector(direction, dt * 1.75);
        }
        tim.rotation.y = Math.atan2(direction.x, direction.z);
      }
      timWalk += walking ? dt * 7 : 0;
      for (const {side, leg, shoe} of timLegs) {
        const swing = walking ? Math.sin(timWalk) * side * 0.16 : 0;
        const ankle = V(side * 0.115, 0.11 + Math.max(0, swing) * 0.28, swing);
        alignBetween(leg, V(side * 0.11, 0.89, 0), ankle);
        shoe.position.copy(ankle).add(V(0, -0.048, 0.045));
      }
    }

    return { reset, update, acknowledge, creditCleanup, model: tim };
  };
})();
