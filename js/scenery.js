'use strict';

// Static neighborhood geometry. The grove supplies the number of palms on the shared bed.
(() => {
  const { V, material, mesh, block, random, tau, surface, rounded, fabric } = PalmPruning;

  PalmPruning.createScenery = (scene) => {
    const ground = mesh(scene, new THREE.PlaneGeometry(150, 150), surface('grass', 0x9aaa8b, 53, 53, 0.38), 0, 0, 0, false);
    ground.rotation.x = -Math.PI / 2;
    // The hills are distant scenery, outside the playable yard and its collision boundaries.
    for (const [radius, height, tone, phase] of [[88, 8, 0x83979b, 1], [71, 5, 0x74847a, 2]]) {
      const ridge = [];
      const faces = [];
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const theta = i / steps * tau;
        const x = Math.cos(theta) * radius;
        const z = Math.sin(theta) * radius;
        const peaks = 0.48 + Math.sin(theta * 5 + phase) * 0.20 + Math.sin(theta * 11 - phase) * 0.13;
        ridge.push(x, -2.0, z, x, height * peaks, z);
        if (i < steps) {
          const n = i * 2;
          faces.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
        }
      }
      const land = new THREE.BufferGeometry();
      land.setAttribute('position', new THREE.Float32BufferAttribute(ridge, 3));
      land.setIndex(faces);
      mesh(scene, land, new THREE.MeshBasicMaterial({ color: tone, side: THREE.DoubleSide }), 0, 0, 0, false);
    }

    const plantingBed = new THREE.Group();
    scene.add(plantingBed);
    const bedGeometry = new THREE.CircleGeometry(6.8, 72);
    const sand = mesh(plantingBed, bedGeometry, surface('mulch', 0xd3af8a, 6, 6, 0.76), 0, 0.018, 0, false);
    sand.rotation.x = -Math.PI / 2;
    sand.scale.set(1, 0.92, 1);
    const bedEdge = mesh(plantingBed, bedGeometry, surface('mulch', 0x987353, 7, 7, 0.55), 0, 0.012, 0, false);
    bedEdge.rotation.x = sand.rotation.x;
    bedEdge.scale.set(1.025, 0.944, 1);
    const pebble = new THREE.IcosahedronGeometry(1, 0);
    const stoneColors = [0x918573, 0xc5ae8a, 0xad9775].map(material);
    for (let i = 0; i < 42; i++) {
      const angle = random() * tau;
      const radius = 5.8 + random() * 0.65;
      const stone = mesh(plantingBed, pebble, stoneColors[i % 3], Math.cos(angle) * radius, 0.04, Math.sin(angle) * radius * 0.92, false);
      stone.scale.set(0.04 + random() * 0.12, 0.03 + random() * 0.05, 0.05 + random() * 0.12);
      stone.rotation.y = angle;
    }
    const lawn = surface('grass', 0xadb995, 16, 13, 0.54);
    const concrete = surface('concrete', 0xc1b8a7, 2, 2, 0.45);
    const street = surface('asphalt', 0x999999, 50, 3, 0.48);
    const trim = material(0xf0dfc5);
    const glass = new THREE.MeshStandardMaterial({ color: 0x43575b, roughness: 0.18, metalness: 0.51 });
    const charcoal = material(0x3b4f50);
    const yellow = material(0xe0c477);
    const foliage = [0x485a2d, 0x56693a, 0x526734, 0x656c3b].map(color => material(color));
    const cedar = material(0x7b5d43);
    const binMaterial = material(0x2e6f46);

    function house(x, z, width, siding, shingles, doorColor) {
      const home = new THREE.Group();
      home.position.set(x, 0, z);
      scene.add(home);
      const wall = fabric(siding);
      wall.bumpScale = 0.0007;
      const roof = surface('tiles', shingles, 3, 5, 0.78);
      const door = material(doorColor);
      const depth = 7.2;
      const front = depth / 2;
      block(home, concrete, 0, 0.2, 0, width + 0.25, 0.4, depth + 0.25);
      block(home, wall, 0, 1.95, 0, width, 3.25, depth);
      for (let i = 0; i < 11; i++) {
        const strip = block(home, wall, 0, 0.47 + i * 0.29, front + 0.015, width - 0.08, 0.035, 0.06, false);
        strip.material = i % 2 ? wall : trim;
        if (i % 2 === 0) strip.scale.y = 0.018;
      }
      const profile = new THREE.Shape();
      profile.moveTo(-width / 2 - 0.35, 3.5);
      profile.lineTo(0, 6.05);
      profile.lineTo(width / 2 + 0.35, 3.5);
      profile.closePath();
      mesh(home, new THREE.ExtrudeGeometry(profile, { depth, bevelEnabled: false }), wall, 0, 0, -front);
      const run = width / 2 + 0.4;
      const rise = 2.52;
      const incline = Math.atan2(rise, run);
      const slopeLength = Math.hypot(run, rise);
      for (const side of [-1, 1]) {
        const roofHalf = block(home, roof, side * run / 2, 4.82, 0, slopeLength + 0.15, 0.13, depth + 0.94);
        roofHalf.rotation.z = -side * incline;
        const rake = block(home, trim, side * run / 2, 4.72, front + 0.46, slopeLength + 0.17, 0.14, 0.10);
        rake.rotation.z = -side * incline;
      }
      block(home, trim, 0, 3.52, front + 0.06, width + 0.74, 0.14, 0.18);
      const shingleFlashing = material(0x65615c);
      block(home, shingleFlashing, -width * 0.2, 5.05, -0.6, 0.76, 1.9, 0.65);
      block(home, concrete, -width * 0.2, 6.02, -0.6, 0.94, 0.12, 0.81);
      block(home, door, 0, 1.44, front + 0.09, 1.14, 2.13, 0.14);
      block(home, trim, 0, 2.53, front + 0.16, 1.32, 0.13, 0.2);
      block(home, yellow, 0.41, 1.36, front + 0.19, 0.09, 0.09, 0.08);
      block(home, concrete, 0, 0.17, front + 0.73, 2.35, 0.35, 1.5);
      block(home, concrete, 0, 0.073, front + 1.48, 2.36, 0.14, 0.55);
      block(home, trim, 0, 2.69, front + 0.86, 2.8, 0.19, 1.93);
      const porchRoof = block(home, roof, 0, 2.91, front + 0.87, 3.0, 0.15, 2.06);
      porchRoof.rotation.x = -0.11;
      for (const side of [-1, 1]) {
        block(home, trim, side * 1.03, 1.44, front + 1.47, 0.16, 2.35, 0.16);
        block(home, concrete, side * 1.03, 0.44, front + 1.47, 0.29, 0.24, 0.29);
        block(home, door, side * 0.26, 1.53, front + 0.17, 0.36, 0.73, 0.04);
      }
      block(home, charcoal, -0.94, 2.05, front + 0.12, 0.15, 0.23, 0.13);
      for (const side of [-1, 1]) {
        const windowX = width * 0.29 * side;
        block(home, trim, windowX, 1.99, front + 0.058, 1.72, 1.58, 0.13);
        block(home, glass, windowX, 1.99, front + 0.132, 1.51, 1.36, 0.06);
        block(home, trim, windowX, 1.99, front + 0.181, 0.074, 1.4, 0.08);
        block(home, trim, windowX, 1.99, front + 0.181, 1.58, 0.074, 0.08);
        block(home, charcoal, windowX, 1.21, front + 0.18, 1.8, 0.12, 0.25);
        for (const edge of [-1, 1]) {
          block(home, door, windowX + edge * 1.04, 1.99, front + 0.12, 0.28, 1.57, 0.10);
          for (let slat = 0; slat < 9; slat++) {
            block(home, trim, windowX + edge * 1.04, 1.36 + slat * 0.151, front + 0.18, 0.21, 0.018, 0.026, false);
          }
        }
      }
    }

    block(scene, lawn, 0, 0.002, -5.1, 37, 0.008, 29, false);
    block(scene, street, 0, 0.014, 15, 150, 0.07, 8, false);
    function pavement(x, z, width, depth, y = 0.03, height = 0.035) {
      // Use world-sized repeats so the same aggregate scale works on long paths and small steps.
      const cement = surface('concrete', 0xe2ded3, width / 2.5, depth / 2.5, 0.32);
      block(scene, cement, x, y, z, width, height, depth, false);
    }

    pavement(0, 10.25, 150, 1.24, 0.04, 0.09);
    pavement(0, 19.6, 150, 1.24, 0.04, 0.09);
    for (let i = -10; i <= 10; i++) {
      block(scene, yellow, i * 6, 0.053, 15, 2.4, 0.012, 0.085, false);
    }
    house(0, -25.4, 15.8, 0xe2be92, 0x74675b, 0x536853);
    house(24, -21.0, 12, 0xc2d0ba, 0x59666f, 0x4f6c70);
    house(-24, -22.9, 13, 0xdab3a3, 0x70594f, 0x826447);
    house(20, 32, 13, 0xd5cfbb, 0x665c62, 0x61766d);
    house(-16, 34, 12, 0xd1b5a5, 0x6c625d, 0x566b72);
    pavement(11.55, -4.7, 3.0, 29.7);
    pavement(5.4, -17.85, 11.8, 1.3);
    pavement(22.6, -3.48, 2.0, 26.4);
    pavement(-23.7, -4.7, 2.0, 29.2);

    const fence = material(0xd5c5a6);
    for (const side of [-1, 1]) {
      const x = side * 15.1;
      for (let i = 0; i < 17; i++) {
        const z = -19.1 + i * 1.32;
        block(scene, fence, x, 0.48, z, 0.13, 0.96, 0.15);
      }
      for (const h of [0.28, 0.67]) block(scene, fence, x, h, -8.5, 0.09, 0.14, 21.3);
      const mailX = side * 7.8;
      block(scene, trim, mailX, 0.54, 8.7, 0.13, 1.08, 0.13);
      block(scene, side < 0 ? charcoal : binMaterial, mailX, 1.13, 8.7, 0.38, 0.35, 0.53);
      block(scene, yellow, mailX + 0.2, 1.19, 8.6, 0.06, 0.19, 0.07);
    }
    // Foliage uses a separate deterministic stream from the playable palms.
    let gardenSeed = 134;
    function gardenRandom() {
      gardenSeed = (Math.imul(gardenSeed, 1664525) + 1013904223) >>> 0;
      return gardenSeed / 4294967296;
    }

    const masses = foliage.map(() => []);
    const leafCluster = new THREE.IcosahedronGeometry(1, 2);
    const scatter = new THREE.Object3D();
    function planting(x, z, spread, height) {
      for (let j = 0; j < 18; j++) {
        const angle = j * 2.399;
        const radius = Math.sqrt(j / 18) * spread;
        const y = height * (0.33 + 0.55 * (1 - j / 18));
        const sz = height * (0.24 + gardenRandom() * 0.23);
        scatter.position.set(x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius * 0.78);
        scatter.scale.set(sz * 1.4, sz, sz);
        scatter.rotation.y = angle;
        scatter.updateMatrix();
        masses[j % foliage.length].push(scatter.matrix.clone());
      }
    }

    for (let i = -5; i <= 5; i++) {
      if (i !== 0) planting(i * 1.32, -20.65, 0.7, 0.66);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        block(scene, cedar, side * (18 + i * 4.4), 1.6, -28 - 2.5 * (i % 2), 0.32, 3.2, 0.28);
        planting(side * (18 + i * 4.4), -28 - 2.5 * (i % 2), 2.8, 4.2 + i * 0.24);
      }
    }

    masses.forEach((matrices, i) => {
      const greenery = new THREE.InstancedMesh(leafCluster, foliage[i], matrices.length);
      matrices.forEach((matrix, index) => greenery.setMatrixAt(index, matrix));
      greenery.receiveShadow = true;
      scene.add(greenery);
    });

    // Small grass clumps break up the low-angle view of the lawn without adding collision.
    const blades = [];
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.027;
      const tip = (j - 2) * 0.045;
      const height = 0.065 + (1 - Math.abs(j - 2) / 3) * 0.075;
      blades.push(x - 0.012, 0, 0, x + 0.012, 0, 0, tip, height, 0.045);
      blades.push(0, 0, x - 0.010, 0, 0, x + 0.010, 0.042, height * 0.92, tip);
    }
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
    tuft.computeVertexNormals();
    const lawnClumps = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({
      color: 0x8c9a66, side: THREE.DoubleSide, roughness: 0.9
    }), 600);
    lawnClumps.receiveShadow = true;
    for (let i = 0; i < lawnClumps.count; i++) {
      const angle = gardenRandom() * tau;
      const radius = 7.7 + gardenRandom() * 2.8;
      scatter.position.set(Math.cos(angle) * radius, 0.006, Math.sin(angle) * radius * 0.77 - 1);
      scatter.scale.setScalar(0.45 + gardenRandom() * 0.75);
      scatter.rotation.y = angle * 4.1;
      scatter.updateMatrix();
      lawnClumps.setMatrixAt(i, scatter.matrix);
      lawnClumps.setColorAt(i, new THREE.Color().setHSL(0.18 + gardenRandom() * 0.10, 0.25, 0.56 + gardenRandom() * 0.17));
    }
    scene.add(lawnClumps);

    const binPosition = V(3.7, 0, 4.4);
    const yardBin = new THREE.Group();
    yardBin.position.copy(binPosition);
    scene.add(yardBin);
    rounded(yardBin, binMaterial, 0, 0.63, 0, 0.94, 1.06, 0.77, 0.085);
    rounded(yardBin, binMaterial, 0, 1.18, 0, 1.07, 0.14, 0.89, 0.05);
    rounded(yardBin, charcoal, 0, 1.27, 0, 0.38, 0.065, 0.16, 0.024);
    block(yardBin, trim, 0, 0.77, 0.391, 0.25, 0.17, 0.012, false);
    for (let i = -2; i <= 2; i++) {
      block(yardBin, binMaterial, i * 0.155, 0.36, 0.39, 0.045, 0.50, 0.025);
    }
    for (const x of [-0.47, 0.47]) {
      const wheel = mesh(yardBin, new THREE.CylinderGeometry(0.14, 0.14, 0.10, 10), charcoal, x, 0.16, -0.26);
      wheel.rotation.z = Math.PI / 2;
    }

    const lemonadeTable = new THREE.Group();
    rounded(lemonadeTable, cedar, 0, 0.86, 0, 1.32, 0.13, 0.72, 0.034);
    for (let i = -2; i <= 2; i++) block(lemonadeTable, trim, i * 0.24, 0.92, 0, 0.017, 0.008, 0.64, false);
    for (const x of [-0.54, 0.54]) {
      for (const z of [-0.25, 0.25]) block(lemonadeTable, trim, x, 0.42, z, 0.09, 0.78, 0.09);
    }
    const lemonade = material(0xffd85e);
    const strawColor = material(0xa85042);
    mesh(lemonadeTable, new THREE.CylinderGeometry(0.13, 0.19, 0.33, 12), lemonade, -0.28, 1.08, 0);
    mesh(lemonadeTable, new THREE.TorusGeometry(0.1, 0.02, 6, 12), trim, -0.13, 1.09, 0);
    for (const x of [0.11, 0.35]) {
      mesh(lemonadeTable, new THREE.CylinderGeometry(0.064, 0.052, 0.147, 10), lemonade, x, 0.997, 0.11);
      const straw = block(lemonadeTable, strawColor, x + 0.016, 1.093, 0.11, 0.014, 0.13, 0.014);
      straw.rotation.z = -0.2;
    }

    const bedLayouts = [[0, 1, 1], [-0.5, 1.12, 1], [-1.3, 1.3, 1], [-2.2, 1.3, 1.15]];

    function fitPlantingBed(treeCount) {
      const [z, width, depth] = bedLayouts[treeCount - 1];
      plantingBed.position.z = z;
      plantingBed.scale.set(width, 1, depth);
    }

    return { binPosition, lemonadeTable, fitPlantingBed };
  };
})();
