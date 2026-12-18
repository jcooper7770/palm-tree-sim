'use strict';

// The player rig owns movement, limb animation, and the visible bundle.
(() => {
  const { V, up, tau, clamp, mix, material, mesh, alignBetween, bone, fabric, oval, rounded, shapedCloth, head } = PalmPruning;

  PalmPruning.createWorker = (scene, bundleCapacity) => {
    const worker = new THREE.Group();
    scene.add(worker);
    const shirt = fabric(0x4d6464);
    const denim = fabric(0x34404c);
    const denimSeam = fabric(0x65737d);
    const boot = new THREE.MeshStandardMaterial({ color: 0x493021, roughness: 0.64 });
    const outsole = new THREE.MeshStandardMaterial({ color: 0x222323, roughness: 0.94 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xc68c63, roughness: 0.77 });
    const glove = fabric(0xa67a43);
    const vest = fabric(0xb86630, true);
    const tape = new THREE.MeshStandardMaterial({ color: 0xdcc5a1, roughness: 0.44 });
    const hardhat = new THREE.MeshStandardMaterial({ color: 0xe8a63a, roughness: 0.26 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xc1c8d2, roughness: 0.25, metalness: 0.79 });
    const grip = fabric(0x292b27, true);
    const polePaint = new THREE.MeshStandardMaterial({ color: 0xd8a448, roughness: 0.44, metalness: 0.26 });

    const torso = shapedCloth(worker, vest, [
      [0.95, 0], [0.95, 0.18], [1.11, 0.19], [1.28, 0.217],
      [1.42, 0.238], [1.50, 0.225], [1.55, 0.12], [1.58, 0.075], [1.58, 0]
    ], 0.71);
    torso.rotation.y = 0.05;
    rounded(worker, denim, 0, 0.935, 0, 0.37, 0.22, 0.255, 0.063);
    shapedCloth(worker, grip, [[1.004, 0.193], [1.045, 0.192]], 0.73);
    rounded(worker, metal, 0, 1.024, 0.146, 0.068, 0.047, 0.022, 0.006);
    oval(worker, skin, 0, 1.59, -0.004, 0.070, 0.108, 0.067);
    head(worker, skin);

    // Reflective tape follows the vest contour without hiding the rig’s arm joints.
    for (const side of [-1, 1]) {
      for (const facing of [-1, 1]) {
        const stripe = rounded(worker, tape, side * 0.103, 1.313, facing * 0.145, 0.034, 0.333, 0.014, 0.005);
        stripe.rotation.z = -side * 0.09;
        stripe.rotation.y = facing * side * 0.16;
      }
      rounded(worker, shirt, side * 0.122, 1.18, 0.165, 0.11, 0.087, 0.021, 0.009);
      const backPocket = rounded(worker, denimSeam, side * 0.103, 0.928, -0.137, 0.098, 0.105, 0.012, 0.006);
      backPocket.rotation.z = -side * 0.06;
    }
    shapedCloth(worker, tape, [[1.118, 0.198], [1.151, 0.202]], 0.76);

    const shell = mesh(worker, new THREE.SphereGeometry(1, 36, 18, 0, tau, 0, Math.PI * 0.49), hardhat, 0, 1.817, -0.007);
    shell.scale.set(0.119, 0.116, 0.137);
    oval(worker, hardhat, 0, 1.82, 0.035, 0.124, 0.012, 0.177);
    oval(worker, hardhat, 0, 1.907, -0.014, 0.032, 0.031, 0.088);
    const visor = new THREE.MeshStandardMaterial({ color: 0x4d5753, roughness: 0.22, metalness: 0.20 });
    for (const side of [-1, 1]) {
      const lens = rounded(worker, visor, side * 0.048, 1.753, 0.114, 0.078, 0.033, 0.022, 0.009);
      lens.rotation.y = side * 0.18;
      rounded(worker, outsole, side * 0.086, 1.759, 0.058, 0.012, 0.011, 0.119, 0.004);
    }
    rounded(worker, outsole, 0, 1.756, 0.121, 0.025, 0.012, 0.014, 0.004);

    function makeBoot() {
      const shoe = new THREE.Group();
      worker.add(shoe);
      rounded(shoe, outsole, 0, 0.023, 0.026, 0.146, 0.043, 0.262, 0.019);
      rounded(shoe, boot, 0, 0.057, 0.05, 0.137, 0.067, 0.228, 0.028);
      oval(shoe, boot, 0, 0.103, -0.029, 0.064, 0.09, 0.077);
      for (let i = 0; i < 4; i++) {
        rounded(shoe, denimSeam, 0, 0.097 - i * 0.004, 0.018 + i * 0.019, 0.067, 0.009, 0.011, 0.004);
      }
      return shoe;
    }

    function makeGlove() {
      const hand = new THREE.Group();
      worker.add(hand);
      oval(hand, glove, 0, 0, 0, 0.052, 0.063, 0.036);
      for (let i = 0; i < 4; i++) {
        oval(hand, glove, (i - 1.5) * 0.022, 0.035, 0.027, 0.014, 0.033, 0.019);
      }
      oval(hand, grip, 0.041, 0.001, 0.023, 0.02, 0.039, 0.022);
      return hand;
    }

    const limbs = [-1, 1].map(side => ({
      side,
      thigh: shapedCloth(worker, denim, [[-0.62, 0.074], [-0.49, 0.086], [-0.28, 0.098], [0.07, 0.104], [0.47, 0.109], [0.58, 0.072]]),
      shin: shapedCloth(worker, denim, [[-0.59, 0.062], [-0.46, 0.068], [-0.20, 0.073], [0.12, 0.080], [0.44, 0.086], [0.58, 0.072]]),
      knee: oval(worker, denim, 0, 0, 0, 0.080, 0.092, 0.083),
      boot: makeBoot(),
      upperArm: shapedCloth(worker, shirt, [[-0.60, 0.053], [-0.39, 0.057], [-0.13, 0.071], [0.30, 0.081], [0.60, 0.069]]),
      forearm: shapedCloth(worker, skin, [[-0.52, 0.040], [-0.24, 0.047], [0.20, 0.056], [0.51, 0.049]]),
      elbow: oval(worker, shirt, 0, 0, 0, 0.057, 0.065, 0.056),
      hand: makeGlove()
    }));
    const shaft = bone(worker, 0.03, polePaint);
    const sleeve = bone(worker, 0.038, grip);
    const coupler = bone(worker, 0.037, metal);
    const saw = new THREE.Group();
    worker.add(saw);
    const sawShape = new THREE.Shape();
    sawShape.moveTo(-0.04, -0.33);
    sawShape.quadraticCurveTo(0.12, -0.02, 0.03, 0.31);
    sawShape.lineTo(-0.032, 0.26);
    for (let i = 0; i < 9; i++) {
      const y = 0.26 - i * 0.061;
      sawShape.lineTo(-0.066 + i * 0.003, y - 0.032);
      sawShape.lineTo(-0.025 + i * 0.003, y - 0.061);
    }
    sawShape.closePath();
    mesh(saw, new THREE.ExtrudeGeometry(sawShape, { depth: 0.019, bevelEnabled: false }), metal);

    const leafShape = new THREE.SphereGeometry(1, 12, 8);
    const bundle = new THREE.Group();
    bundle.position.set(0, 1.18, -0.3);
    worker.add(bundle);
    for (let i = 0; i < bundleCapacity; i++) {
      const stick = new THREE.Group();
      bundle.add(stick);
      const x = (i - 1.5) * 0.13;
      alignBetween(bone(stick, 0.036, material(0xa47943)), V(x, -0.43, 0), V(x + 0.33, 0.63, -0.08));
      for (let j = 0; j < 3; j++) {
        const leaf = mesh(stick, leafShape, material(0xab7e43), x + 0.09 + j * 0.10, -0.02 + j * 0.19, -0.04, false);
        leaf.scale.set(0.21, 0.018, 0.065);
        leaf.rotation.z = j * 0.4 - 0.7;
      }
    }

    const aim = V();
    let step = 0;
    let stride = 0;

    function reset() {
      worker.position.set(0, 0, 3.65);
      worker.rotation.y = Math.PI;
      aim.set(0, 3.9, 0.85);
    }

    function showBundle(count) {
      bundle.visible = count > 0;
      bundle.children.forEach((stick, index) => { stick.visible = index < count; });
    }

    function move(dt, keys, angle, activeTrees, exhausted) {
      const leftRight = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
      const frontBack = Number(keys.has('KeyS')) - Number(keys.has('KeyW'));
      const moving = leftRight !== 0 || frontBack !== 0;
      if (moving) {
        const movement = V(leftRight, 0, frontBack).normalize().applyAxisAngle(up, angle);
        worker.position.addScaledVector(movement, (exhausted ? 1.5 : 2.65) * dt);
        const left = activeTrees.length >= 2 ? -13 : -6.7;
        const right = activeTrees.length >= 3 ? 13 : 6.7;
        const back = -20.65;
        worker.position.x = clamp(worker.position.x, left, right);
        worker.position.z = clamp(worker.position.z, back, 6.7);
        for (const tree of activeTrees) {
          const offset = worker.position.clone().sub(tree.center);
          if (offset.lengthSq() < 0.78 ** 2) {
            if (offset.lengthSq() < 0.000001) offset.copy(movement).negate();
            worker.position.copy(tree.center).add(offset.setLength(0.78));
          }
        }
        step += dt * (exhausted ? 5 : 8.9);
      }
      stride = mix(stride, moving ? 1 : 0, Math.min(dt * 12, 1));
      return moving;
    }

    function pose(target, cutting, dt, time, activeTrees, sawReach) {
      const nearestTree = activeTrees.reduce((nearest, tree) =>
        tree.center.distanceToSquared(worker.position) < nearest.center.distanceToSquared(worker.position) ? tree : nearest
      );
      const destination = target ? target.stem : nearestTree.center.clone().lerp(worker.position, 0.42).setY(4.2);
      aim.lerp(destination, cutting ? 1 : Math.min(dt * 13, 1));
      const heading = Math.atan2(aim.x - worker.position.x, aim.z - worker.position.z);
      let turn = heading - worker.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      worker.rotation.y += turn * Math.min(dt * 15, 1);
      worker.updateMatrixWorld();
      // The target is in world space. Limbs and the saw are posed relative to the worker.
      const bladeTip = worker.worldToLocal(aim.clone());
      const upperHand = V(0.23, 1.59, 0.39);
      const toolAxis = bladeTip.clone().sub(upperHand).normalize();
      if (cutting) bladeTip.addScaledVector(toolAxis, Math.sin(time * 24) * 0.14);
      const length = target ? sawReach + 0.38 : Math.max(3.5, bladeTip.distanceTo(upperHand) + 0.95);
      const groundLimit = (bladeTip.y - 0.15) / Math.max(0.01, toolAxis.y);
      const foot = bladeTip.clone().addScaledVector(toolAxis, -Math.min(length, groundLimit));
      const lowerHand = upperHand.clone().addScaledVector(toolAxis, -0.48);
      upperHand.addScaledVector(toolAxis, cutting ? Math.sin(time * 24) * 0.12 : 0);
      lowerHand.addScaledVector(toolAxis, cutting ? Math.sin(time * 24) * 0.12 : 0);
      alignBetween(shaft, foot, bladeTip);
      alignBetween(sleeve, lowerHand.clone().addScaledVector(toolAxis, -0.24), upperHand);
      alignBetween(coupler, bladeTip.clone().addScaledVector(toolAxis, -0.3), bladeTip);
      saw.position.copy(bladeTip);
      saw.quaternion.setFromUnitVectors(up, toolAxis);

      for (const limb of limbs) {
        const side = limb.side;
        const swing = Math.sin(step) * side * stride;
        const ankle = V(side * 0.14, 0.13 + Math.max(0, Math.cos(step) * side) * 0.17 * stride, swing * 0.26);
        const knee = V(side * 0.13, 0.51, 0.075 + swing * 0.12);
        alignBetween(limb.thigh, V(side * 0.115, 0.92, 0), knee);
        alignBetween(limb.shin, knee, ankle);
        limb.knee.position.copy(knee);
        limb.boot.position.copy(ankle).add(V(0, -0.063, 0.049));
        const hand = side > 0 ? upperHand : lowerHand;
        const shoulder = V(side * 0.23, 1.49, 0.015);
        const elbow = shoulder.clone().lerp(hand, 0.5).add(V(side * 0.11, -0.17, 0.08));
        alignBetween(limb.upperArm, shoulder, elbow);
        alignBetween(limb.forearm, elbow, hand);
        limb.elbow.position.copy(elbow);
        limb.hand.position.copy(hand);
        limb.hand.quaternion.copy(saw.quaternion);
      }
    }

    return { position: worker.position, reset, move, pose, showBundle };
  };
})();
