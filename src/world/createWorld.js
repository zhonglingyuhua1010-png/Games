import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { region01 } from "./region01.js";

const material = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const windowGeometry = new THREE.BoxGeometry(0.94, 1.15, 0.13);
const windowFrameGeometry = new THREE.BoxGeometry(1.12, 1.34, 0.16);

function makeStuccoTexture(seed) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#e8d8ba";
  context.fillRect(0, 0, 128, 128);
  let state = seed + 1;
  for (let i = 0; i < 900; i++) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const lightness = 118 + (state % 42);
    const alpha = 0.035 + ((state >>> 8) % 12) / 100;
    context.fillStyle = `rgba(${lightness + 35},${lightness + 20},${lightness},${alpha})`;
    const x = state % 128;
    const y = (state >>> 16) % 128;
    context.fillRect(x, y, 1 + (state % 5), 1 + ((state >>> 4) % 3));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

function makeAsphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#55595a";
  context.fillRect(0, 0, 128, 128);
  let seed = 41;
  for (let i = 0; i < 1500; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const shade = 55 + (seed % 65);
    context.fillStyle = `rgba(${shade},${shade},${shade},0.12)`;
    context.fillRect(seed % 128, (seed >>> 16) % 128, 1 + (seed % 2), 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 24);
  return texture;
}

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

function addFacadeWindow(building, x, y, z, scale = 1, rotation = 0) {
  const assembly = new THREE.Group();
  assembly.position.set(x, y, z);
  assembly.rotation.y = rotation;
  building.add(assembly);
  const frame = new THREE.Mesh(windowFrameGeometry, facadeTrim);
  frame.scale.set(scale, scale, 1);
  assembly.add(frame);
  const pane = new THREE.Mesh(windowGeometry, windowGlass);
  pane.position.z = 0.045;
  pane.scale.set(scale, scale, 1);
  assembly.add(pane);
  const sill = new THREE.Mesh(boxGeometry, facadeTrim);
  sill.scale.set(scale * 1.2, 0.1, 0.22);
  sill.position.set(0, -0.67 * scale, 0.07);
  assembly.add(sill);
}

const facadeTrim = material("#f1dfbd");
const windowGlass = new THREE.MeshStandardMaterial({ color: "#5e9299", roughness: 0.35, metalness: 0.12 });
const balconyMetal = material("#53686a", 0.62);
const groundGlass = new THREE.MeshStandardMaterial({ color: "#557c7d", roughness: 0.28, metalness: 0.08 });

function addBuilding(group, colliders, lot, palette, styleIndex) {
  const { x, z, width, depth, height } = lot;
  const building = new THREE.Group();
  building.position.set(x, 0, z);
  group.add(building);
  const stucco = new THREE.MeshStandardMaterial({
    color: palette[styleIndex % palette.length],
    map: makeStuccoTexture(styleIndex),
    roughness: 0.94,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), stucco);
  body.name = "stucco-building";
  body.position.y = height / 2;
  body.castShadow = body.receiveShadow = true;
  building.add(body);

  const trimColor = styleIndex % 2 === 0 ? "#f0ddba" : "#f2e7d4";
  box(building, "raised-plinth", [width + 0.18, 0.48, depth + 0.18], [0, 0.24, 0], trimColor);
  box(building, "cornice-band", [width + 0.35, 0.42, depth + 0.35], [0, height - 0.2, 0], trimColor);
  box(building, "parapet-cap", [width + 0.55, 0.28, depth + 0.55], [0, height + 0.18, 0], "#d9c6a5");
  const pilasterCount = Math.max(2, Math.floor(width / 3.4));
  for (let i = 0; i <= pilasterCount; i++) {
    const px = -width / 2 + (i * width) / pilasterCount;
    box(building, "facade-pilaster", [0.17, height - 0.9, 0.16], [px, height / 2 + 0.12, depth / 2 + 0.08], trimColor);
  }

  const isShop = lot.style === "shop";
  const windowsAcross = Math.max(2, Math.floor(width / 2.5));
  const upperRows = Math.max(1, Math.floor((height - 3.7) / 2.75));
  for (let row = 0; row < upperRows; row++) {
    const y = 3.35 + row * 2.55;
    for (let col = 0; col < windowsAcross; col++) {
      const wx = -width / 2 + ((col + 1) * width) / (windowsAcross + 1);
      addFacadeWindow(building, wx, y, depth / 2 + 0.08, height > 13 ? 1 : 0.85);
      if (row === 0 && lot.style === "hotel") {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.13, 0.09, 0.1), balconyMetal);
        rail.position.set(wx, y - 0.38, depth / 2 + 0.34);
        building.add(rail);
        for (const side of [-0.5, 0.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.07), balconyMetal);
          post.position.set(wx + side, y - 0.52, depth / 2 + 0.34);
          building.add(post);
        }
      }
    }
  }

  if (isShop) {
    const storefrontWidth = width * 0.68;
    const storefront = new THREE.Mesh(new THREE.BoxGeometry(storefrontWidth, 2.05, 0.1), groundGlass);
    storefront.position.set(-width * 0.05, 1.53, depth / 2 + 0.12);
    building.add(storefront);
    box(building, "shop-door", [0.92, 2.15, 0.24], [width * 0.33, 1.08, depth / 2 + 0.15], "#524b42");
    box(building, "shop-door-glass", [0.63, 1.45, 0.08], [width * 0.33, 1.32, depth / 2 + 0.29], "#83a8a2");
    box(building, "shop-awning", [Math.min(width * 0.82, 6), 0.24, 1.08], [-width * 0.05, 2.66, depth / 2 + 0.56], styleIndex % 2 ? "#d9785f" : "#dfb052");
    box(building, "shop-sign", [Math.min(width * 0.68, 4.8), 0.48, 0.12], [-width * 0.05, 3.12, depth / 2 + 0.16], "#f2dfb6");
    box(building, "shop-sign-lettering", [Math.min(width * 0.4, 2.4), 0.1, 0.04], [-width * 0.05, 3.12, depth / 2 + 0.24], "#d16d50", { castShadow: false });
  }

  const sideWindowCount = Math.max(1, Math.floor(depth / 3));
  for (let col = 0; col < sideWindowCount; col++) {
    const wz = -depth / 2 + ((col + 1) * depth) / (sideWindowCount + 1);
    addFacadeWindow(building, width / 2 + 0.07, 3.4, wz, 0.82, Math.PI / 2);
  }
  colliders.push({
    minX: x - width / 2 - 0.22,
    maxX: x + width / 2 + 0.22,
    minY: 0,
    maxY: height + 0.5,
    minZ: z - depth / 2 - 0.22,
    maxZ: z + depth / 2 + 0.22,
  });
}

function addPalmInstances(group) {
  const trunkGeometry = new THREE.CylinderGeometry(0.22, 0.42, 5.2, 5);
  const trunkMaterial = material("#a9784e");
  const positions = [];
  const indices = [];
  const leafSteps = 8;
  for (let step = 0; step <= leafSteps; step++) {
    const t = step / leafSteps;
    const halfWidth = Math.sin(t * Math.PI) * 0.36;
    const z = t * 3.9;
    const y = -t * t * 1.5;
    positions.push(-halfWidth, y, z, 0, y + 0.035, z, halfWidth, y, z);
    if (step < leafSteps) {
      const start = step * 3;
      indices.push(start, start + 3, start + 1, start + 1, start + 3, start + 4);
      indices.push(start + 1, start + 4, start + 2, start + 2, start + 4, start + 5);
    }
  }
  const leafGeometry = new THREE.BufferGeometry();
  leafGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  leafGeometry.setIndex(indices);
  leafGeometry.computeVertexNormals();
  const leafMaterial = material("#417d59");
  const trunk = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, region01.palms.length);
  const fronds = new THREE.InstancedMesh(leafGeometry, leafMaterial, region01.palms.length * 6);
  const dummy = new THREE.Object3D();

  region01.palms.forEach(({ x, z }, i) => {
    dummy.position.set(x, 2.6, z);
    dummy.rotation.set(0, (i % 3) * 0.16, (i % 2 ? 1 : -1) * 0.045);
    dummy.updateMatrix();
    trunk.setMatrixAt(i, dummy.matrix);
    for (let leaf = 0; leaf < 6; leaf++) {
      const angle = (leaf / 6) * Math.PI * 2 + (i % 3) * 0.18;
      dummy.position.set(x, 5.1, z);
      dummy.rotation.set(-0.03, -angle, Math.cos(angle) * 0.22);
      dummy.updateMatrix();
      fronds.setMatrixAt(i * 6 + leaf, dummy.matrix);
    }
  });
  trunk.instanceMatrix.needsUpdate = true;
  fronds.instanceMatrix.needsUpdate = true;
  trunk.castShadow = true;
  fronds.castShadow = true;
  group.add(trunk, fronds);
  return region01.palms;
}

function addRoadMarkings(group, roads) {
  const paint = material("#e8d6a5");
  for (const road of roads) {
    const alongZ = road.axis === "z";
    const count = Math.floor((road.length - 16) / 8);
    for (let i = 0; i < count; i++) {
      const offset = -road.length / 2 + 8 + i * 8;
      const dash = new THREE.Mesh(
        alongZ ? new THREE.BoxGeometry(0.14, 0.025, 2.8) : new THREE.BoxGeometry(2.8, 0.025, 0.14),
        paint,
      );
      dash.position.set(road.x + (alongZ ? 0 : offset), 0.035, road.z + (alongZ ? offset : 0));
      group.add(dash);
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

  const asphalt = new THREE.MeshStandardMaterial({ color: "#bcbab3", map: makeAsphaltTexture(), roughness: 0.98 });
  const roadMapData = [];
  for (const road of region01.roads) {
    const alongZ = road.axis === "z";
    const size = alongZ ? [road.width, 0.11, road.length] : [road.length, 0.11, road.width];
    const roadMesh = new THREE.Mesh(new THREE.BoxGeometry(...size), asphalt);
    roadMesh.position.set(road.x, 0, road.z);
    roadMesh.receiveShadow = true;
    roadMesh.name = road.name;
    world.add(roadMesh);
    roadMapData.push([road.x, road.z, size[0], size[2]]);

    for (const side of [-1, 1]) {
      if (alongZ) {
        const x = road.x + side * (road.width / 2 + 2.7 + 0.17);
        box(world, "paved-sidewalk", [5.4, 0.12, road.length - 10], [x, 0.035, road.z], "#cdb997", { castShadow: false });
        box(world, "raised-curb", [0.34, 0.2, road.length - 10], [road.x + side * (road.width / 2 + 0.17), 0.13, road.z], "#eee0c6", { castShadow: false });
      } else {
        const z = road.z + side * (road.width / 2 + 2.7 + 0.17);
        box(world, "paved-sidewalk", [road.length - 10, 0.12, 5.4], [road.x, 0.035, z], "#cdb997", { castShadow: false });
        box(world, "raised-curb", [road.length - 10, 0.2, 0.34], [road.x, 0.13, road.z + side * (road.width / 2 + 0.17)], "#eee0c6", { castShadow: false });
      }
    }
  }
  addRoadMarkings(world, region01.roads);

  const palette = ["#dc9873", "#e7c68e", "#8ea99a", "#c77b69", "#d9d3bb", "#88a6ac"];
  const blocks = region01.blocks.map(({ x, z, width, depth }) => [x, z, width, depth]);
  region01.blocks.forEach((lot, i) => addBuilding(world, colliders, lot, palette, i));

  const palmLocations = addPalmInstances(world);
  for (const { x, z } of palmLocations) colliders.push({ minX: x - 0.55, maxX: x + 0.55, minY: 0, maxY: 5.4, minZ: z - 0.55, maxZ: z + 0.55 });

  const lampMaterial = material("#485354");
  const lampShade = material("#f1d29a");
  for (const side of [-1, 1]) {
    for (const z of [-38, -20, 0, 20, 38]) {
      const x = side * 11.6;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 5.2, 7), lampMaterial);
      pole.position.set(x, 2.6, z);
      pole.castShadow = true;
      world.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), lampMaterial);
      arm.position.set(x - side * 0.38, 5.05, z);
      world.add(arm);
      const shade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), lampShade);
      shade.position.set(x - side * 0.76, 4.96, z);
      world.add(shade);
      colliders.push({ minX: x - 0.25, maxX: x + 0.25, minY: 0, maxY: 5.2, minZ: z - 0.25, maxZ: z + 0.25 });
    }
  }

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
    mapData: { roads: roadMapData, blocks, palms: palmLocations, regionName: region01.name },
    update() {},
  };
}
