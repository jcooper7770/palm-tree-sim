'use strict';

// Static neighborhood geometry. The grove supplies the number of palms on the shared bed.
(() => {
  const { V, material, mesh, block, random, tau } = PalmPruning;

  PalmPruning.createScenery = (scene) => {
    const ground = mesh(scene, new THREE.PlaneGeometry(150, 150), material(0x9aaf72), 0, 0, 0, false);
    ground.rotation.x = -Math.PI / 2;
    const plantingBed = new THREE.Group();
    scene.add(plantingBed);
    const bedGeometry = new THREE.CircleGeometry(6.8, 72);
    const sand = mesh(plantingBed, bedGeometry, material(0xd9c698), 0, 0.018, 0, false);
    sand.rotation.x = -Math.PI / 2;
    sand.scale.set(1, 0.92, 1);
    const bedEdge = mesh(plantingBed, bedGeometry, material(0xb3996d), 0, 0.012, 0, false);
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
    const lawn = material(0x85a460);
    const concrete = material(0xc0b8a5);
    const street = material(0x5c6364);
    const trim = material(0xf0dfc5);
    const glass = material(0x527f8c);
    const charcoal = material(0x3b4f50);
    const yellow = material(0xe0c477);
    const hedge = material(0x587640);
    const binMaterial = material(0x2e6f46);

    function house(x, z, width, siding, shingles, doorColor) {
      const home = new THREE.Group();
      home.position.set(x, 0, z);
      scene.add(home);
      const wall = material(siding);
      const roof = material(shingles);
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
      mesh(home, new THREE.ExtrudeGeometry(profile, {depth: depth + 0.7, bevelEnabled: false}), roof, 0, 0, -front - 0.35);
      block(home, trim, 0, 3.52, front + 0.37, width + 0.74, 0.16, 0.14);
      block(home, door, 0, 1.44, front + 0.09, 1.14, 2.13, 0.14);
      block(home, trim, 0, 2.53, front + 0.16, 1.32, 0.13, 0.2);
      block(home, yellow, 0.41, 1.36, front + 0.19, 0.09, 0.09, 0.08);
      block(home, concrete, 0, 0.17, front + 0.73, 2.35, 0.35, 1.5);
      for (const side of [-1, 1]) {
        const windowX = width * 0.29 * side;
        block(home, trim, windowX, 1.99, front + 0.058, 1.72, 1.58, 0.13);
        block(home, glass, windowX, 1.99, front + 0.132, 1.51, 1.36, 0.06);
        block(home, trim, windowX, 1.99, front + 0.181, 0.074, 1.4, 0.08);
        block(home, trim, windowX, 1.99, front + 0.181, 1.58, 0.074, 0.08);
        block(home, charcoal, windowX, 1.21, front + 0.18, 1.8, 0.12, 0.25);
      }
    }

    block(scene, lawn, 0, 0.002, -5.1, 37, 0.008, 29, false);
    block(scene, street, 0, 0.014, 15, 150, 0.07, 8, false);
    block(scene, concrete, 0, 0.04, 10.25, 150, 0.09, 1.24, false);
    block(scene, concrete, 0, 0.04, 19.6, 150, 0.09, 1.24, false);
    for (let i = -10; i <= 10; i++) {
      block(scene, yellow, i * 6, 0.053, 15, 2.4, 0.012, 0.085, false);
    }
    house(0, -25.4, 15.8, 0xe2be92, 0x74675b, 0x536853);
    house(24, -21.0, 12, 0xc2d0ba, 0x59666f, 0x4f6c70);
    house(-24, -22.9, 13, 0xdab3a3, 0x70594f, 0x826447);
    house(20, 32, 13, 0xd5cfbb, 0x665c62, 0x61766d);
    house(-16, 34, 12, 0xd1b5a5, 0x6c625d, 0x566b72);
    block(scene, concrete, 11.55, 0.03, -4.7, 3.0, 0.035, 29.7, false);
    block(scene, concrete, 5.4, 0.03, -17.85, 11.8, 0.037, 1.3, false);
    block(scene, concrete, 22.6, 0.03, -3.48, 2.0, 0.038, 26.4, false);
    block(scene, concrete, -23.7, 0.03, -4.7, 2.0, 0.038, 29.2, false);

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
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue;
      const shrub = mesh(scene, pebble, hedge, i * 1.32, 0.41, -20.8, false);
      shrub.scale.set(0.86, 0.6, 0.55);
    }

    const binPosition = V(3.7, 0, 4.4);
    const yardBin = new THREE.Group();
    yardBin.position.copy(binPosition);
    scene.add(yardBin);
    const binBody = mesh(yardBin, new THREE.CylinderGeometry(0.53, 0.43, 1.08, 8), binMaterial, 0, 0.63, 0);
    binBody.scale.z = 0.85;
    block(yardBin, binMaterial, 0, 1.19, 0, 1.07, 0.12, 0.89);
    block(yardBin, charcoal, 0, 1.28, 0, 0.38, 0.07, 0.16);
    for (const x of [-0.47, 0.47]) {
      const wheel = mesh(yardBin, new THREE.CylinderGeometry(0.14, 0.14, 0.10, 10), charcoal, x, 0.16, -0.26);
      wheel.rotation.z = Math.PI / 2;
    }

    const lemonadeTable = new THREE.Group();
    block(lemonadeTable, trim, 0, 0.86, 0, 1.32, 0.13, 0.72);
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
