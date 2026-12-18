'use strict';

// Palm generation and per-frond lifecycle, from decay to cut, sag, and ground settlement.
(() => {
  const { V, up, tau, clamp, mix, material, mesh, alignBetween, random } = PalmPruning;

  PalmPruning.createGrove = ({ scene, viewport }, { lemonadeTable, fitPlantingBed }, { sound, sawdust }) => {
    const crownHeight = 6.65;
    const trunkColors = [0x958068, 0x776451, 0xb29b7c, 0xa28a6c].map(material);
    const barkGeometry = new THREE.CylinderGeometry(1, 1.07, 1, 14);
    const crownGeometry = new THREE.SphereGeometry(0.47, 14, 9);
    const crownMaterial = material(0x6a7d3d);
    const frondStemGeometry = new THREE.CylinderGeometry(0.85, 1, 1, 7);
    const leafMaterial = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true, roughness: 0.91 });
    const brownStem = new THREE.Color(0x95612e);
    const greenStem = new THREE.Color(0x697d37);
    const cutSurface = material(0xffd29b);


    // Each frond has an attachment pivot, a separate flex joint, and a fixed contact point.
    // The saw can keep targeting the same contact point even when the canopy starts to sag.
    function createFrond(tree, angle, height, length, dry, layer = 0) {
      const anchor = V(Math.cos(angle) * 0.46, height, Math.sin(angle) * 0.46);
      const pivot = new THREE.Group();
      pivot.position.copy(anchor);
      pivot.rotation.y = -angle;
      tree.group.add(pivot);
      const blade = new THREE.Group();
      pivot.add(blade);

      function stemPoint(t) {
        return V(
          length * t,
          Math.sin(Math.PI * t) * (dry ? 0.28 : 0.8 + layer * 0.15) - t * t * (dry ? 1.2 : 0.56 - layer * 0.15),
          0.17 * Math.sin(t * Math.PI)
        );
      }

      const segments = 20;
      // Instance the stem sections so a curved stem takes one draw call.
      const stemMesh = new THREE.InstancedMesh(
        frondStemGeometry, material(dry ? brownStem : greenStem), segments
      );
      const stemSection = new THREE.Object3D();
      for (let j = 0; j < segments; j++) {
        const width = mix(dry ? 0.082 : 0.074, 0.012, j / segments);
        stemSection.scale.set(width, 1, width);
        alignBetween(stemSection, stemPoint(j / segments), stemPoint((j + 1) / segments));
        stemSection.updateMatrix();
        stemMesh.setMatrixAt(j, stemSection.matrix);
      }
      stemMesh.castShadow = true;
      stemMesh.receiveShadow = true;
      blade.add(stemMesh);

      const vertices = [];
      const colors = [];
      const palette = (dry ? [0xb77c3a, 0xca8e49, 0x9b632e, 0xd7a460] : [0x4f7831, 0x668a37, 0x739945, 0x426d35]).map(hex => new THREE.Color(hex));
      function triangle(a, b, c, color) {
        for (const point of [a, b, c]) {
          vertices.push(point.x, point.y, point.z);
          colors.push(color.r, color.g, color.b);
        }
      }

      for (let j = 0; j < 23; j++) {
        const t = 0.12 + j * 0.036;
        for (const side of [-1, 1]) {
          if (dry && random() < 0.16) continue;
          const root = stemPoint(t);
          const span = Math.pow(Math.sin(t * Math.PI), 0.76) * (dry ? 0.53 : 0.72) * (0.79 + random() * 0.32);
          const bend = (dry ? 0.27 : 0.14) * (0.7 + random() * 0.6);
          const tip = root.clone().add(V(span * 0.85, -bend, span * side));
          const middle = root.clone().lerp(tip, 0.46).add(V(0, 0.07, 0));
          const width = span * (dry ? 0.125 : 0.15);
          const front = middle.clone().add(V(width, -0.028, 0));
          const back = middle.clone().add(V(-width, -0.036, 0));
          const color = palette[Math.floor(random() * palette.length)];
          triangle(root, front, middle, color);
          triangle(middle, front, tip, color);
          const shade = color.clone().multiplyScalar(0.79);
          triangle(root, middle, back, shade);
          triangle(middle, tip, back, shade);
        }
      }
      const leaves = new THREE.BufferGeometry();
      leaves.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      leaves.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      leaves.computeVertexNormals();
      mesh(blade, leaves, leafMaterial);
      const notch = mesh(blade, new THREE.BoxGeometry(0.042, 0.12, 0.14), cutSurface, 0.08, 0.036, 0);
      notch.visible = false;
      const guide = document.createElement('span');
      guide.className = 'stem-guide';
      guide.hidden = true;
      guide.setAttribute('aria-hidden', 'true');
      viewport.append(guide);
      const contact = stemPoint(0.055).applyAxisAngle(up, -angle);
      // The pivot lives under its tree group, while the saw aims at a world-space stem.
      const stem = contact.clone().add(anchor).add(tree.center);
      tree.fronds.push({
        angle, anchor, pivot, blade, span: length, notch, stem, dry, guide, tree,
        initiallyDry: dry, colorAttribute: leaves.getAttribute('color'), originalColors: colors,
        stemColor: stemMesh.material.color, decayAt: Infinity, decay: 0,
        progress: 0, sagAge: 0, phase: 'attached', fallAge: 0,
        velocity: V(), restY: 0
      });
    }

    function createTree(x, z, index) {
      const center = V(x, 0, z);
      const group = new THREE.Group();
      group.position.copy(center);
      scene.add(group);
      const station = lemonadeTable.clone();
      const [stationX, stationZ] = lemonadeOffsets[index];
      station.position.set(stationX, 0, stationZ);
      group.add(station);
      const label = document.createElement('span');
      label.className = 'world-label palm-label';
      label.hidden = true;
      viewport.append(label);
      const tree = { index, center, group, fronds: [], label, cleared: 0, lemonade: station.position.clone().add(center) };
      const rings = trunkColors.map(() => []);
      for (let i = 0; i < 39; i++) {
        const t = i / 38;
        const y = (i + 0.5) * crownHeight / 39;
        const radius = 0.4 - t * 0.105 + 0.14 * Math.exp(-i / 2.3);
        rings[i % 4].push([y, radius, 0.172, i * 0.29]);
        rings[i % 2 ? 2 : 1].push([y - 0.053, radius * 1.056, 0.04, i * 0.29]);
      }
      const ring = new THREE.Object3D();
      rings.forEach((instances, color) => {
        const bark = new THREE.InstancedMesh(barkGeometry, trunkColors[color], instances.length);
        instances.forEach(([y, radius, height, angle], i) => {
          ring.position.y = y;
          ring.scale.set(radius, height, radius);
          ring.rotation.y = angle;
          ring.updateMatrix();
          bark.setMatrixAt(i, ring.matrix);
        });
        bark.castShadow = true;
        bark.receiveShadow = true;
        group.add(bark);
      });
      mesh(group, crownGeometry, crownMaterial, 0, crownHeight, 0).scale.y = 1.32;
      const offset = index * 0.36;
      for (let i = 0; i < startingUnhealthy; i++) {
        createFrond(tree, offset + Math.PI / 2 + i * tau / startingUnhealthy, 6.12 + (i % 2) * 0.25, 2.7 + random() * 0.58, true);
      }
      for (let i = 0; i < 10; i++) {
        createFrond(tree, offset + i * tau / 10 + 0.19, 6.72 + (i % 2) * 0.19, 3.15 + random() * 0.66, false, 0.7);
      }
      for (let i = 0; i < 5; i++) {
        createFrond(tree, offset + i * tau / 5 + 0.48, 7.15, 2.3 + random() * 0.44, false, 2.7);
      }
      tree.nextFrond = tree.fronds[startingUnhealthy + (index * 3 + 2) % 10];
      return tree;
    }

    const treeSites = [[0, 0], [-4.1, -2.3], [4.1, -2.3], [0, -5.5]];
    const lemonadeOffsets = [[2.6, -1.8], [-2.55, -1.1], [2.55, -1.1], [1.8, -2.6]];

    const firstDecay = 14;
    const startingUnhealthy = 2;
    const frondsPerPalm = startingUnhealthy + 1;
    const decayStagger = 3;
    const decayDuration = 10;
    const sagThreshold = 75;
    const trees = [];
    let activeTrees = [];
    let fronds = [];
    let removed = 0;
    let landed = 0;
    let totalDry = 0;
    let stroke = -1;

    function reset(treeCount) {
      removed = 0;
      landed = 0;
      while (trees.length < treeCount) {
        const index = trees.length;
        trees.push(createTree(...treeSites[index], index));
      }
      activeTrees = trees.slice(0, treeCount);
      fitPlantingBed(treeCount);
      fronds = activeTrees.flatMap(tree => tree.fronds);
      // Keep the geometry and labels alive between rounds. Reset only simulation state.
      for (const tree of trees) {
        tree.group.visible = tree.index < treeCount;
        tree.cleared = 0;
        tree.label.hidden = true;
        for (const frond of tree.fronds) {
          frond.guide.hidden = true;
          frond.progress = 0;
          frond.sagAge = 0;
          frond.phase = 'attached';
          frond.fallAge = 0;
          frond.dry = frond.initiallyDry;
          frond.decay = 0;
          frond.decayAt = Infinity;
          colorFrond(frond, 0);
          frond.pivot.visible = true;
          frond.pivot.position.copy(frond.anchor);
          frond.pivot.rotation.set(0, -frond.angle, 0);
          frond.blade.rotation.set(0, 0, 0);
          frond.notch.visible = false;
        }
      }
      totalDry = fronds.filter(frond => frond.dry).length;
    }

    function colorFrond(frond, decay) {
      const dried = frond.initiallyDry ? 1 : decay;
      const values = frond.colorAttribute.array;
      const original = frond.originalColors;
      if (!frond.initiallyDry) {
        for (let i = 0; i < values.length; i += 3) {
          const shade = original[i + 1];
          values[i] = mix(original[i], shade * 2.0, dried);
          values[i + 1] = mix(shade, shade * 0.87, dried);
          values[i + 2] = mix(original[i + 2], shade * 0.31, dried);
        }
        frond.colorAttribute.needsUpdate = true;
      }
      frond.stemColor.copy(greenStem).lerp(brownStem, dried);
    }

    function updateDecay(levelTime) {
      for (const { nextFrond: frond } of activeTrees) {
        if (frond.dry || levelTime < frond.decayAt) continue;
        const elapsed = Math.floor((levelTime - frond.decayAt) * 2) / 2;
        const next = Math.min(1, elapsed / decayDuration);
        if (next === frond.decay) continue;
        frond.decay = next;
        colorFrond(frond, next);
        if (next === 1) {
          frond.dry = true;
          totalDry++;
        }
      }
    }

    function crossesTrunk(from, to) {
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const lengthSquared = dx * dx + dz * dz || 1;
      return activeTrees.some(({ center }) => {
        const x = from.x - center.x;
        const z = from.z - center.z;
        const fraction = clamp(-(x * dx + z * dz) / lengthSquared, 0, 1);
        const height = mix(from.y, to.y, fraction);
        return height < crownHeight && Math.hypot(x + dx * fraction, z + dz * fraction) < 0.31;
      });
    }

    function reachMessage(frond, position, sawReach) {
      const shoulder = position.clone().add(V(0, 1.48, 0));
      if (shoulder.distanceTo(frond.stem) > sawReach) return 'Move closer';
      if (crossesTrunk(shoulder, frond.stem)) return 'Try another angle';
      return '';
    }

    function detached(frond) {
      return frond.phase !== 'attached' && frond.phase !== 'hanging';
    }

    function cut(frond, dt, time, levelTime, rate) {
      const strokeIndex = Math.floor(time * 7.64);
      if (strokeIndex !== stroke) {
        stroke = strokeIndex;
        sound(2500, 0.095, 0.26);
        sawdust(frond.stem);
        sawdust(frond.stem);
      }
      frond.progress = Math.min(100, frond.progress + dt * rate);
      frond.notch.visible = true;
      frond.notch.scale.y = Math.max(0.06, frond.progress / 100);
      if (frond.progress >= sagThreshold && frond.phase === 'attached') {
        frond.phase = 'hanging';
        sound(560, 0.5, 0.24, false);
      }
      // Let the hinge animation finish even if a fast saw reaches 100% first.
      if (frond.progress === 100 && frond.sagAge >= 0.49) {
        frond.phase = 'falling';
        frond.fallAge = 0;
        frond.velocity.set(Math.cos(frond.angle) * 0.65, -0.55, Math.sin(frond.angle) * 0.65);
        sound(1150, 0.19, 0.56);
        removed++;
        // One replacement per palm keeps later levels from being clearable on a single tree.
        if (frond.initiallyDry && frond.tree.nextFrond.decayAt === Infinity) {
          frond.tree.nextFrond.decayAt = Math.max(levelTime, firstDecay + frond.tree.index * decayStagger);
        }
      }
    }

    function updateFrond(frond, dt, time, vibratingFrond, onLanding) {
      const pivot = frond.pivot;
      const blade = frond.blade;
      if (frond.phase === 'attached') {
        // Newly dried fronds droop gradually before they become eligible to cut.
        blade.rotation.z = -frond.decay * 0.22 + Math.sin(time * 1.6 + frond.angle) * (frond.dry ? 0.023 : 0.044);
        if (vibratingFrond === frond) blade.rotation.z += Math.sin(time * 36) * 0.018;
      } else if (frond.phase === 'hanging') {
        frond.sagAge += dt;
        const t = Math.min(frond.sagAge / 0.45, 1);
        const sway = Math.sin(frond.sagAge * 9) * Math.exp(-frond.sagAge * 2.9) * 0.06 * t;
        pivot.rotation.z = -0.53 * (t * t * (3 - 2 * t)) + sway;
        blade.rotation.z = -frond.decay * 0.22 + Math.sin(time * 1.7 + frond.angle) * 0.012;
      } else if (frond.phase === 'falling') {
        frond.fallAge += dt;
        frond.velocity.y -= 9.8 * dt;
        pivot.position.addScaledVector(frond.velocity, dt);
        pivot.rotation.z = mix(pivot.rotation.z, 0.44, Math.min(1, dt * 1.7));
        pivot.rotateY(dt * 0.49);
        blade.rotation.z = Math.sin(frond.fallAge * 10) * 0.055;
        // The stem curves below its pivot. Leave clearance for the leaf tips.
        frond.restY = Math.max(0.31, 1.46 - Math.sin(pivot.rotation.z) * frond.span);
        if (pivot.position.y <= frond.restY) {
          pivot.position.y = frond.restY;
          frond.phase = 'settling';
          frond.fallAge = 0;
          sound(350, 0.24, 0.32);
        }
      } else if (frond.phase === 'settling') {
        frond.fallAge = Math.min(frond.fallAge + dt, 0.42);
        const t = frond.fallAge / 0.42;
        pivot.position.addScaledVector(frond.velocity.setY(0), dt * (1 - t));
        pivot.position.y = mix(frond.restY, 0.33, t) + Math.sin(t * Math.PI) * (1 - t) * 0.26;
        pivot.rotation.z = mix(pivot.rotation.z, Math.atan2(1.18, frond.span), t);
        blade.rotation.z *= 1 - t;
        if (t === 1) {
          frond.phase = 'landed';
          landed++;
          onLanding();
        }
      }
    }

    function tick(dt, time, vibratingFrond, onLanding) {
      for (const frond of fronds) updateFrond(frond, dt, time, vibratingFrond, onLanding);
    }

    function select(view, controls) {
      if (controls.orbiting) return null;
      const { pointer } = controls;
      // Keep the active stem selected while the pointer drifts over nearby leaves.
      if (controls.locked) {
        if (detached(controls.locked)) return null;
        if (view.screenPoint(controls.locked.stem).distanceTo(pointer) <= 44) return controls.locked;
        controls.locked = null;
      }
      let selected = null;
      let radius = 32;
      for (const frond of fronds) {
        if (detached(frond)) continue;
        const distance = view.screenPoint(frond.stem).distanceTo(pointer);
        if (distance > radius || crossesTrunk(view.camera.position, frond.stem)) continue;
        radius = distance;
        selected = frond;
      }
      return selected;
    }

    return {
      reset, updateDecay, select, reachMessage, crossesTrunk, detached, cut, tick, sagThreshold, frondsPerPalm,
      get trees() { return activeTrees; },
      get fronds() { return fronds; },
      get removed() { return removed; },
      get landed() { return landed; },
      get unhealthy() { return totalDry - removed; }
    };
  };
})();
