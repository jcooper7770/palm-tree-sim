'use strict';

// Shared Three.js helpers, renderer setup, and camera projection.
(() => {
  const $ = id => document.getElementById(id);
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const material = color => new THREE.MeshStandardMaterial({ color, roughness: 0.83 });
  const up = V(0, 1, 0);
  const tau = Math.PI * 2;
  const clamp = THREE.MathUtils.clamp;
  const mix = THREE.MathUtils.lerp;
  // A seeded stream keeps the procedural yard and palms consistent between launches.
  let seed = 257;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function mesh(parent, geometry, surface, x = 0, y = 0, z = 0, shadow = true) {
    const result = new THREE.Mesh(geometry, surface);
    result.position.set(x, y, z);
    result.castShadow = shadow;
    result.receiveShadow = true;
    parent.add(result);
    return result;
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  function block(parent, surface, x, y, z, width, height, depth, shadow = true) {
    const part = mesh(parent, unitBox, surface, x, y, z, shadow);
    part.scale.set(width, height, depth);
    return part;
  }

  // Bones use a unit cylinder along its local Y axis, so scale.y is the joint distance.
  function alignBetween(object, start, end) {
    const axis = end.clone().sub(start);
    object.position.copy(start).lerp(end, 0.5);
    object.quaternion.setFromUnitVectors(up, axis.clone().normalize());
    object.scale.y = axis.length();
  }

  function bone(parent, width, surface) {
    return mesh(parent, new THREE.CylinderGeometry(width * 0.85, width, 1, 8), surface);
  }

  PalmPruning.createView = () => {
    const viewport = $('game');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xb8dfe4);
    scene.fog = new THREE.FogExp2(0xcbd9da, 0.0105);
    const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 110);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch (error) {
      $('hint').textContent = 'This game needs a browser with WebGL enabled.';
      throw error;
    }
    viewport.prepend(renderer.domElement);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const sky = PalmPruning.texture('sky');
    sky.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = sky;
    scene.environment = sky;
    const canvas = renderer.domElement;

    scene.add(new THREE.HemisphereLight(0xe3edff, 0xaf9982, 1.28));
    const sun = new THREE.DirectionalLight(0xffe4bd, 2.95);
    sun.position.set(-8, 16, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -10, far: 37 });
    sun.shadow.normalBias = 0.024;
    sun.shadow.bias = -0.00012;
    scene.add(sun, sun.target);

    function resize() {
      renderer.setSize(viewport.clientWidth, viewport.clientHeight);
      camera.aspect = viewport.clientWidth / viewport.clientHeight;
      // Leave room for the touch buttons below the player on narrow portrait screens.
      camera.fov = viewport.clientWidth <= 600 && camera.aspect < 1 ? 51 : 43;
      camera.updateProjectionMatrix();
    }

    function screenPoint(point) {
      const projected = point.clone().project(camera);
      return new THREE.Vector2(
        (projected.x + 1) * viewport.clientWidth / 2,
        (1 - projected.y) * viewport.clientHeight / 2
      );
    }

    function positionCamera(position, treeCount, { angle, elevation, distance }) {
      const follow = treeCount === 1 ? mix(0.27, 0.78, clamp((-position.z - 4) / 4, 0, 1)) : 0.78;
      const focus = V(position.x * follow, 3.8, position.z * follow);
      // Center the sun's shadow coverage on the playable area in view.
      sun.position.set(focus.x - 8, 16, focus.z + 9);
      sun.target.position.set(focus.x, 2, focus.z);
      const spread = Math.cos(elevation) * distance;
      camera.position.set(Math.sin(angle) * spread, Math.sin(elevation) * distance, Math.cos(angle) * spread).add(focus);
      camera.position.y = Math.max(0.72, camera.position.y);
      camera.lookAt(focus);
      camera.updateMatrixWorld();
    }

    window.addEventListener('resize', resize);
    resize();
    return { viewport, scene, camera, renderer, canvas, screenPoint, positionCamera };
  };

  Object.assign(PalmPruning, { $, V, material, up, tau, clamp, mix, random, mesh, block, alignBetween, bone });
})();
