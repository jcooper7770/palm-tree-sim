'use strict';

// Shared artwork for the neighborhood and character rigs. The original gameplay rigs drive these meshes.
(() => {
  const { mesh, block, V, tau } = PalmPruning;
  const textures = new Map();
  const roundedGeometries = new Map();

  function texture(key, x = 1, y = x) {
    const id = key + ':' + x + ':' + y;
    if (textures.has(id)) return textures.get(id);
    const result = new THREE.TextureLoader().load(PalmPruning.artImages[key]);
    result.wrapS = result.wrapT = THREE.RepeatWrapping;
    result.repeat.set(x, y);
    result.anisotropy = 4;
    if (!key.endsWith('Normal')) result.colorSpace = THREE.SRGBColorSpace;
    textures.set(id, result);
    return result;
  }

  function surface(key, color, x = 1, y = x, strength = 0.42) {
    return new THREE.MeshStandardMaterial({
      color, map: texture(key + 'Color', x, y), normalMap: texture(key + 'Normal', x, y),
      normalScale: new THREE.Vector2(strength, strength), roughness: 0.87
    });
  }

  function fabric(color, ribbed = false) {
    const key = ribbed ? 'knit' : 'twill';
    if (!textures.has(key)) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const context = canvas.getContext('2d');
      const pixels = context.createImageData(128, 128);
      for (let y = 0; y < 128; y++) {
        for (let x = 0; x < 128; x++) {
          const i = (y * 128 + x) * 4;
          const ridge = ribbed ? Math.cos(x * Math.PI / 2) * 22 : Math.cos((x + y) * Math.PI / 2) * 16;
          const value = 158 + ridge + (x * 17 ^ y * 23) % 23;
          pixels.data.set([value, value, value, 255], i);
        }
      }
      context.putImageData(pixels, 0, 0);
      const bump = new THREE.CanvasTexture(canvas);
      bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
      bump.repeat.set(3, 2);
      textures.set(key, bump);
    }
    return new THREE.MeshStandardMaterial({
      color, roughness: 0.91, bumpMap: textures.get(key), bumpScale: ribbed ? 0.009 : 0.003
    });
  }

  // Rounded boxes keep real dimensions while softening hard-surface highlights.
  function rounded(parent, surface, x, y, z, width, height, depth, radius = 0.035) {
    const key = [width, height, depth, radius].join(':');
    if (!roundedGeometries.has(key)) {
      const margin = Math.min(width, height, depth) * 0.46;
      const r = Math.min(radius, margin);
      const a = width / 2 - r;
      const b = height / 2 - r;
      const shape = new THREE.Shape();
      shape.moveTo(-a, -b);
      shape.lineTo(a, -b);
      shape.lineTo(a, b);
      shape.lineTo(-a, b);
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: depth - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, steps: 1
      });
      geometry.translate(0, 0, -depth / 2 + r);
      roundedGeometries.set(key, geometry);
    }
    return mesh(parent, roundedGeometries.get(key), surface, x, y, z);
  }

  function oval(parent, surface, x, y, z, width, height, depth) {
    const result = mesh(parent, sphere, surface, x, y, z);
    result.scale.set(width, height, depth);
    return result;
  }

  const sphere = new THREE.SphereGeometry(1, 24, 16);

  // Ring profiles add believable drape to the original limb axes and joint locations.
  function shapedCloth(parent, surface, profile, depth = 1) {
    const points = profile.map(([height, radius]) => new THREE.Vector2(radius, height));
    const geometry = new THREE.LatheGeometry(points, 24);
    geometry.scale(1, 1, depth);
    return mesh(parent, geometry, surface);
  }

  function head(parent, skin, older = false) {
    const group = new THREE.Group();
    parent.add(group);
    const { positions, indices } = PalmPruning.headMesh;
    const shape = new THREE.BufferGeometry();
    const coords = new Float32Array(positions.length);
    const colors = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
      const neck = y < 1.58;
      coords[i] = neck ? x * 0.6 : x * (older ? 1.04 : 0.98);
      coords[i + 1] = Math.max(1.55, y);
      coords[i + 2] = (z - 0.018) * 0.94;
      const flush = y > 1.63 && y < 1.76 && z > 0.095 ? 0.07 : 0;
      const shade = 0.91 + Math.sin(y * 21 + z * 8) * 0.055;
      colors.set([shade, shade - flush, shade - flush * 0.76], i);
    }
    shape.setAttribute('position', new THREE.BufferAttribute(coords, 3));
    shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    const complexion = skin.clone();
    complexion.vertexColors = true;
    mesh(group, shape, complexion);

    const ivory = new THREE.MeshStandardMaterial({ color: 0xded4bf, roughness: 0.42 });
    const iris = new THREE.MeshStandardMaterial({ color: older ? 0x353d36 : 0x34261e, roughness: 0.36 });
    const brow = fabric(older ? 0x7e756b : 0x34271c);
    for (const side of [-1, 1]) {
      oval(group, ivory, side * 0.047, 1.749, 0.115, 0.018, 0.008, 0.014);
      oval(group, iris, side * 0.047, 1.749, 0.128, 0.006, 0.006, 0.003);
      const eyebrow = oval(group, brow, side * 0.047, 1.774, 0.12, 0.024, 0.004, 0.008);
      eyebrow.rotation.z = -side * 0.18;
    }
    if (older) {
      const silver = fabric(0xc9c5b5, true);
      const hairline = mesh(group, new THREE.SphereGeometry(1, 32, 16, 0, tau, 0, Math.PI * 0.59), silver, 0, 1.793, -0.026);
      hairline.scale.set(0.104, 0.088, 0.114);
      for (const side of [-1, 1]) oval(group, silver, side * 0.027, 1.672, 0.136, 0.027, 0.009, 0.016);
    }
    return group;
  }

  Object.assign(PalmPruning, { texture, surface, fabric, rounded, oval, shapedCloth, head });
})();
