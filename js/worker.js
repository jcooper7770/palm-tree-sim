'use strict';

// The player rig owns movement, limb animation, and the visible bundle.
(() => {
  const { V, up, tau, clamp, mix, material, mesh, alignBetween, bone } = PalmPruning;

  PalmPruning.createWorker = (scene, bundleCapacity) => {
    const worker = new THREE.Group();
    scene.add(worker);
    const shirt = material(0x3d7485);
    const denim = material(0x343f4a);
    const boot = material(0x4a362c);
    const skin = material(0xb78055);
    const glove = material(0xd6a04f);
    const hardhat = material(0xedb83b);
    const metal = material(0xc0cbd0);
    const grip = material(0x373b37);
    const polePaint = material(0xeaa34c);
    const torso = mesh(worker, new THREE.CapsuleGeometry(0.235, 0.32, 5, 12), shirt, 0, 1.28, 0);
    torso.scale.set(1, 1, 0.64);
    mesh(worker, new THREE.BoxGeometry(0.39, 0.22, 0.252), denim, 0, 0.91, 0);
    mesh(worker, new THREE.CylinderGeometry(0.068, 0.078, 0.16, 10), skin, 0, 1.61, 0);
    const head = mesh(worker, new THREE.SphereGeometry(0.147, 14, 11), skin, 0, 1.75, 0);
    head.scale.set(0.91, 1.16, 1);
    mesh(worker, new THREE.SphereGeometry(0.033, 7, 6), skin, 0, 1.73, 0.144);
    mesh(worker, new THREE.SphereGeometry(0.173, 16, 10, 0, tau, 0, Math.PI / 2), hardhat, 0, 1.805, 0);
    mesh(worker, new THREE.CylinderGeometry(0.184, 0.189, 0.028, 16), hardhat, 0, 1.805, 0.015);
    const limbs = [-1, 1].map(side => ({
      side,
      thigh: bone(worker, 0.091, denim), shin: bone(worker, 0.077, denim),
      boot: mesh(worker, new THREE.BoxGeometry(0.155, 0.135, 0.265), boot),
      upperArm: bone(worker, 0.066, shirt), forearm: bone(worker, 0.049, skin),
      hand: mesh(worker, new THREE.SphereGeometry(0.066, 9, 7), glove)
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

    const pebble = new THREE.IcosahedronGeometry(1, 0);
    const bundle = new THREE.Group();
    bundle.position.set(0, 1.18, -0.3);
    worker.add(bundle);
    for (let i = 0; i < bundleCapacity; i++) {
      const stick = new THREE.Group();
      bundle.add(stick);
      const x = (i - 1.5) * 0.13;
      alignBetween(bone(stick, 0.036, material(0xa47943)), V(x, -0.43, 0), V(x + 0.33, 0.63, -0.08));
      for (let j = 0; j < 3; j++) {
        const leaf = mesh(stick, pebble, material(0xab7e43), x + 0.09 + j * 0.10, -0.02 + j * 0.19, -0.04, false);
        leaf.scale.set(0.21, 0.047, 0.1);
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
        limb.boot.position.copy(ankle).add(V(0, -0.063, 0.049));
        const hand = side > 0 ? upperHand : lowerHand;
        const shoulder = V(side * 0.23, 1.49, 0.015);
        const elbow = shoulder.clone().lerp(hand, 0.5).add(V(side * 0.11, -0.17, 0.08));
        alignBetween(limb.upperArm, shoulder, elbow);
        alignBetween(limb.forearm, elbow, hand);
        limb.hand.position.copy(hand);
      }
    }

    return { position: worker.position, reset, move, pose, showBundle };
  };
})();
