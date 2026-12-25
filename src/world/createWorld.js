import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const material = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);

function box(parent, name, size, position, color, options = {}) {
  const mesh = new THREE.Mesh(boxGeometry, material(color));
  mesh.name = name;
  mesh.scale.set(...size);
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBuilding(group, colliders, x, z, width, depth, height, palette, style = 0) {
  const building = new THREE.Group();
  building.position.set(x, 0, z);
  group.add(building);
  const bodyColor = palette[style % palette.length];
  box(building, "building-body", [width, height, depth], [0, height / 2, 0], bodyColor);

  const roofColor = style % 3 === 0 ? "#e8d0aa" : "#c2a784";
  box(building, "flat-roof", [width + 0.45, 0.36, depth + 0.45], [0, height + 0.13, 0], roofColor);

  const windowMat = material("#79aeb0");
  const rows = Math.max(1, Math.floor((height - 1.2) / 2.15));
  const columns = Math.max(2, Math.floor(width / 2.1));
  const windowGeometry = new THREE.BoxGeometry(0.82, 0.82, 0.12);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const windowMesh = new THREE.Mesh(windowGeometry, windowMat);
      windowMesh.position.set(-width / 2 + ((col + 1) * width) / (columns + 1), 1.35 + row * 2.1, depth / 2 + 0.06);
      building.add(windowMesh);
    }
  }
  box(building, "shop-awning", [Math.min(width * 0.7, 4), 0.28, 1.05], [0, 2.35, depth / 2 + 0.5], style % 2 ? "#e07f60" : "#f2b34c");
  colliders.push({ minX: x - width / 2 - 0.22, maxX: x + width / 2 + 0.22, minZ: z - depth / 2 - 0.22, maxZ: z + depth / 2 + 0.22 });
}

function addPalmInstances(group) {
  const trunkGeometry = new THREE.CylinderGeometry(0.22, 0.42, 5.2, 5);
  const trunkMaterial = material("#a9784e");
  const leafGeometry = new THREE.ConeGeometry(0.72, 4.1, 4);
  const leafMaterial = material("#417d59");
  const trunk = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, 18);
  const fronds = new THREE.InstancedMesh(leafGeometry, leafMaterial, 18 * 5);
  const dummy = new THREE.Object3D();
  const locations = [];

  for (let i = 0; i < 18; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const x = side * 13.7;
    const z = -31 + row * 9;
    locations.push({ x, z });
    dummy.position.set(x, 2.6, z);
    dummy.rotation.set(0, (i % 3) * 0.2, side * 0.08);
    dummy.updateMatrix();
    trunk.setMatrixAt(i, dummy.matrix);
    for (let leaf = 0; leaf < 5; leaf++) {
      const angle = (leaf / 5) * Math.PI * 2 + (i % 3) * 0.18;
      dummy.position.set(x + Math.sin(angle) * 1.1, 5.1, z + Math.cos(angle) * 1.1);
      dummy.rotation.set(-0.2, -angle, Math.cos(angle) * 0.3);
      dummy.updateMatrix();
      fronds.setMatrixAt(i * 5 + leaf, dummy.matrix);
    }
  }
  trunk.castShadow = true;
  fronds.castShadow = true;
  group.add(trunk, fronds);
  return locations;
}

function addRoadMarkings(group) {
  const paint = material("#e8d6a5");
  const dashGeometry = new THREE.BoxGeometry(0.14, 0.025, 2.8);
  for (let z = -49; z < 50; z += 8) {
    const dash = new THREE.Mesh(dashGeometry, paint);
    dash.position.set(0, 0.035, z);
    group.add(dash);
  }
  for (let z = -7; z <= 7; z += 2.2) {
    for (const x of [-7, 7]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.025, 1.15), paint);
      stripe.position.set(x, 0.04, z);
      group.add(stripe);
    }
  }
}

export function createWorld(scene) {
  const world = new THREE.Group();
  scene.add(world);
  const colliders = [];

  const hemi = new THREE.HemisphereLight("#d9f2ed", "#b07855", 2.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff0cf", 3.2);
  sun.position.set(-28, 48, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -48;
  sun.shadow.camera.right = 48;
  sun.shadow.camera.top = 48;
  sun.shadow.camera.bottom = -48;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), material("#b2ad7b"));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.06;
  ground.receiveShadow = true;
  world.add(ground);

  box(world, "main-road", [13, 0.12, 200], [0, 0, 0], "#454b4d", { castShadow: false });
  box(world, "cross-road", [200, 0.12, 13], [0, 0, 0], "#454b4d", { castShadow: false });
  box(world, "west-sidewalk", [5.4, 0.2, 190], [-9.2, 0.03, 0], "#d3b994", { castShadow: false });
  box(world, "east-sidewalk", [5.4, 0.2, 190], [9.2, 0.03, 0], "#d3b994", { castShadow: false });
  box(world, "north-sidewalk", [190, 0.2, 5.4], [0, 0.03, -9.2], "#d3b994", { castShadow: false });
  box(world, "south-sidewalk", [190, 0.2, 5.4], [0, 0.03, 9.2], "#d3b994", { castShadow: false });
  addRoadMarkings(world);

  const palette = ["#dc9873", "#e7c68e", "#8ea99a", "#c77b69", "#d9d3bb", "#88a6ac"];
  const blocks = [
    [-19, -20, 10, 11, 12], [20, -20, 11, 10, 16], [-20, 1, 10, 12, 10], [20, 1, 12, 10, 13],
    [-20, 22, 12, 10, 15], [20, 22, 10, 12, 11], [-37, -20, 11, 12, 9], [37, -20, 12, 11, 12],
    [-37, 22, 11, 12, 11], [37, 22, 12, 11, 15],
  ];
  blocks.forEach(([x, z, w, d, h], i) => addBuilding(world, colliders, x, z, w, d, h, palette, i));

  const palmLocations = addPalmInstances(world);
  for (const { x, z } of palmLocations) colliders.push({ minX: x - 0.55, maxX: x + 0.55, minZ: z - 0.55, maxZ: z + 0.55 });

  const bench = material("#75583e");
  for (const [x, z] of [[-11.2, -13], [11.2, 13], [-11.2, 23], [11.2, -23]]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.55), bench);
    seat.position.set(x, 0.68, z);
    world.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 0.14), bench);
    back.position.set(x, 1.06, z + 0.22);
    world.add(back);
  }

  return {
    colliders,
    mapData: { roads: [[0, 0, 13, 200], [0, 0, 200, 13]], blocks, palms: palmLocations },
    update() {},
  };
}
