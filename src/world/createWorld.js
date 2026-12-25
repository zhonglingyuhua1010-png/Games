import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { region01 } from "./region01.js";
import { loadModel } from "../assets/modelLoader.js";

const material = (color) => new THREE.MeshLambertMaterial({ color });
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const windowGeometry = new THREE.BoxGeometry(0.94, 1.15, 0.13);
const windowFrameGeometry = new THREE.BoxGeometry(1.12, 1.34, 0.16);

function makeStuccoTexture(seed, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#f4eee2";
  context.fillRect(0, 0, 128, 128);
  let state = seed + 1;
  for (let i = 0; i < 1150; i++) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const lightness = 175 + (state % 75);
    const alpha = 0.035 + ((state >>> 8) % 10) / 100;
    context.fillStyle = `rgba(${lightness},${lightness},${lightness},${alpha})`;
    const x = state % 128;
    const y = (state >>> 16) % 128;
    context.fillRect(x, y, 1 + (state % 4), 1 + ((state >>> 4) % 3));
  }
  context.fillStyle = "rgba(132, 103, 76, 0.11)";
  for (let i = 0; i < 7; i++) {
    const x = (seed * 19 + i * 31) % 128;
    context.fillRect(x, 0, 1 + (i % 2), 128);
  }
  context.strokeStyle = "rgba(117, 91, 72, 0.16)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(13 + seed % 29, 0);
  context.lineTo(15 + seed % 29, 39);
  context.lineTo(12 + seed % 29, 41);
  context.lineTo(16 + seed % 29, 78);
  context.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(Math.max(1, width / 4.5), Math.max(1, height / 3.5));
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

function makeAsphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#575754";
  context.fillRect(0, 0, 128, 128);
  let seed = 41;
  for (let i = 0; i < 1900; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const shade = 68 + (seed % 58);
    context.fillStyle = `rgba(${shade},${shade},${shade},0.2)`;
    context.fillRect(seed % 128, (seed >>> 16) % 128, 1 + (seed % 3), 1 + (seed % 2));
  }
  context.strokeStyle = "rgba(32, 32, 31, 0.34)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(17, 8);
  context.lineTo(20, 17);
  context.lineTo(15, 25);
  context.moveTo(92, 54);
  context.lineTo(88, 63);
  context.lineTo(94, 72);
  context.moveTo(48, 101);
  context.lineTo(54, 108);
  context.stroke();
  context.fillStyle = "rgba(35, 35, 34, 0.16)";
  context.fillRect(4, 38, 27, 8);
  context.fillRect(77, 117, 34, 6);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 24);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

function makeConcreteTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  context.fillStyle = "#c5b89f";
  context.fillRect(0, 0, 64, 64);
  let seed = 907;
  for (let i = 0; i < 260; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const tone = 105 + (seed % 90);
    context.fillStyle = `rgba(${tone},${tone},${tone},0.16)`;
    context.fillRect(seed % 64, (seed >>> 16) % 64, 1 + (seed % 3), 1 + (seed % 2));
  }
  context.strokeStyle = "rgba(91, 82, 67, 0.19)";
  context.lineWidth = 1;
  context.strokeRect(0.5, 0.5, 63, 63);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 24);
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

function makeGroundTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#8c8a6c";
  context.fillRect(0, 0, 128, 128);
  let seed = 1201;
  for (let i = 0; i < 720; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const palette = ["#9a956f", "#777d5d", "#b09c72", "#686f58", "#a38d69"];
    context.globalAlpha = 0.2 + ((seed >>> 8) % 35) / 100;
    context.fillStyle = palette[seed % palette.length];
    context.fillRect(seed % 128, (seed >>> 16) % 128, 1 + (seed % 3), 1 + ((seed >>> 3) % 2));
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

function makeWornPaintTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 32;
  const context = canvas.getContext("2d");
  context.fillStyle = "#f4eee0";
  context.fillRect(0, 0, 64, 32);
  let seed = 271;
  for (let i = 0; i < 110; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    context.clearRect(seed % 64, (seed >>> 16) % 32, 1 + (seed % 4), 1 + (seed % 2));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

function makeSignTexture(label, accent) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 32;
  const context = canvas.getContext("2d");
  context.fillStyle = "#e7d6b7";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = accent;
  context.fillRect(0, 0, canvas.width, 4);
  context.fillRect(0, canvas.height - 4, canvas.width, 4);
  context.fillStyle = "#593b33";
  context.font = "bold 18px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, canvas.width / 2, canvas.height / 2 + 1, 116);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

function makeAwningTexture(accent) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 32;
  const context = canvas.getContext("2d");
  context.fillStyle = "#ead8b8";
  context.fillRect(0, 0, 64, 32);
  context.fillStyle = accent;
  for (let x = 0; x < 64; x += 16) context.fillRect(x, 0, 8, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

function box(parent, name, size, position, color, options = {}) {
  const mesh = new THREE.Mesh(boxGeometry, options.material ?? material(color));
  mesh.name = name;
  mesh.scale.set(...size);
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function modelUrl(filename) {
  return new URL(`../../assets/models/${filename}`, import.meta.url).href;
}

function logAssetLoadFailure(filename, error) {
  console.error(`Could not load original ${filename} model; keeping fallback scene object.`, error);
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
const windowGlass = new THREE.MeshLambertMaterial({ color: "#547980" });
const balconyMetal = material("#53686a");
const groundGlass = new THREE.MeshLambertMaterial({ color: "#668588" });

function addBuilding(group, colliders, lot, palette, styleIndex) {
  const { x, z, width, depth, height } = lot;
  const building = new THREE.Group();
  building.position.set(x, 0, z);
  group.add(building);
  const stucco = new THREE.MeshLambertMaterial({
    color: palette[styleIndex % palette.length],
    map: makeStuccoTexture(styleIndex, width, height),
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
        const balconyFloor = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.62), facadeTrim);
        balconyFloor.position.set(wx, y - 0.72, depth / 2 + 0.34);
        building.add(balconyFloor);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.13, 0.09, 0.1), balconyMetal);
        rail.position.set(wx, y - 0.34, depth / 2 + 0.6);
        building.add(rail);
        for (const side of [-0.5, 0.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.07), balconyMetal);
          post.position.set(wx + side, y - 0.52, depth / 2 + 0.6);
          building.add(post);
        }
        for (let railPost = -2; railPost <= 2; railPost++) {
          const baluster = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.27, 0.04), balconyMetal);
          baluster.position.set(wx + railPost * 0.19, y - 0.51, depth / 2 + 0.6);
          building.add(baluster);
        }
      }
    }
  }

  if (isShop) {
    const accent = styleIndex % 2 ? "#b95849" : "#54797a";
    const storefrontWidth = width * 0.68;
    const storefront = new THREE.Mesh(new THREE.BoxGeometry(storefrontWidth, 2.05, 0.1), groundGlass);
    storefront.position.set(-width * 0.05, 1.53, depth / 2 + 0.12);
    building.add(storefront);
    box(building, "shop-door", [0.92, 2.15, 0.24], [width * 0.33, 1.08, depth / 2 + 0.15], "#524b42");
    box(building, "shop-door-glass", [0.63, 1.45, 0.08], [width * 0.33, 1.32, depth / 2 + 0.29], "#83a8a2");
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(width * 0.82, 6), 0.24, 1.08),
      new THREE.MeshLambertMaterial({ map: makeAwningTexture(accent) }),
    );
    awning.name = "striped-shop-awning";
    awning.position.set(-width * 0.05, 2.66, depth / 2 + 0.56);
    building.add(awning);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(width * 0.68, 4.8), 0.48),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture(lot.sign ?? ["LA PALMA CAFE", "BAY MARKET", "MOTEL PALMA"][styleIndex % 3], accent),
      }),
    );
    sign.name = "original-shop-sign";
    sign.position.set(-width * 0.05, 3.12, depth / 2 + 0.24);
    building.add(sign);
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
  const fallback = new THREE.Group();
  group.add(fallback);
  const trunkGeometry = new THREE.CylinderGeometry(0.22, 0.42, 5.2, 5);
  const trunkMaterial = material("#a9784e");
  const positions = [];
  const indices = [];
  const rachisSteps = 10;
  for (let step = 0; step <= rachisSteps; step++) {
    const t = step / rachisSteps;
    const z = t * 3.8;
    const y = -t * t * 1.25;
    const vertex = positions.length / 3;
    positions.push(-0.035, y, z, 0.035, y, z);
    if (step < rachisSteps) {
      indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
    }

    if (step === 0 || step === rachisSteps) continue;
    const leafletLength = Math.sin(t * Math.PI) * 1.05;
    for (const side of [-1, 1]) {
      const base = positions.length / 3;
      positions.push(
        0, y, z,
        side * leafletLength * 0.72, y - 0.2, z + 0.16,
        side * leafletLength, y - 0.52, z + 0.38,
      );
      indices.push(base, base + 1, base + 2);
    }
  }
  const leafGeometry = new THREE.BufferGeometry();
  leafGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  leafGeometry.setIndex(indices);
  leafGeometry.computeVertexNormals();
  const leafMaterial = new THREE.MeshLambertMaterial({ color: "#416447", side: THREE.DoubleSide });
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
  fallback.add(trunk, fronds);
  return fallback;
}

function addRoadMarkings(group, roads) {
  const paint = new THREE.MeshLambertMaterial({ color: "#eee2bf", map: makeWornPaintTexture(), transparent: true });
  const centerPaint = new THREE.MeshLambertMaterial({ color: "#d0a45f", map: makeWornPaintTexture(), transparent: true });
  for (const road of roads) {
    const alongZ = road.axis === "z";
    const count = Math.floor((road.length - 16) / 8);
    for (let i = 0; i < count; i++) {
      const offset = -road.length / 2 + 8 + i * 8;
      for (const laneOffset of [-3.1, 3.1]) {
        const divider = new THREE.Mesh(
          alongZ ? new THREE.BoxGeometry(0.12, 0.018, 2.4) : new THREE.BoxGeometry(2.4, 0.018, 0.12),
          paint,
        );
        divider.position.set(road.x + (alongZ ? laneOffset : offset), 0.067, road.z + (alongZ ? offset : laneOffset));
        group.add(divider);
      }
    }

    for (const centerOffset of [-0.12, 0.12]) {
      const centerLine = new THREE.Mesh(
        alongZ ? new THREE.BoxGeometry(0.075, 0.018, road.length - 16) : new THREE.BoxGeometry(road.length - 16, 0.018, 0.075),
        centerPaint,
      );
      centerLine.position.set(road.x + (alongZ ? centerOffset : 0), 0.067, road.z + (alongZ ? 0 : centerOffset));
      group.add(centerLine);
    }
  }
}

export function createWorld(scene) {
  const world = new THREE.Group();
  scene.add(world);
  const colliders = [];

  const hemi = new THREE.HemisphereLight("#c9e2dd", "#92785f", 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffe0ad", 1.3);
  sun.position.set(-32, 38, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(768, 768);
  sun.shadow.bias = -0.00025;
  sun.shadow.radius = 3;
  sun.shadow.camera.left = -48;
  sun.shadow.camera.right = 48;
  sun.shadow.camera.top = 48;
  sun.shadow.camera.bottom = -48;
  scene.add(sun);

  const groundMaterial = new THREE.MeshLambertMaterial({ color: "#e5ddc8", map: makeGroundTexture() });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.06;
  ground.receiveShadow = true;
  world.add(ground);

  const asphalt = new THREE.MeshLambertMaterial({ color: "#d2cdc0", map: makeAsphaltTexture() });
  const roadTextureUrl = new URL("../../assets/textures/road_surface.png", import.meta.url).href;
  new THREE.TextureLoader().load(
    roadTextureUrl,
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(8, 24);
      texture.magFilter = THREE.NearestFilter;
      asphalt.map.dispose();
      asphalt.map = texture;
      asphalt.color.set("#ffffff");
      asphalt.needsUpdate = true;
    },
    undefined,
    (error) => console.error("Could not load road_surface.png; using generated fallback texture.", error),
  );
  const concrete = new THREE.MeshLambertMaterial({ color: "#ded3bd", map: makeConcreteTexture() });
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

    const sidewalkFallback = new THREE.Group();
    world.add(sidewalkFallback);
    for (const side of [-1, 1]) {
      if (alongZ) {
        const x = road.x + side * (road.width / 2 + 2.7 + 0.17);
        box(sidewalkFallback, "paved-sidewalk", [5.4, 0.12, road.length - 10], [x, 0.035, road.z], "#cdb997", { castShadow: false, material: concrete });
        box(sidewalkFallback, "raised-curb", [0.34, 0.2, road.length - 10], [road.x + side * (road.width / 2 + 0.17), 0.13, road.z], "#eee0c6", { castShadow: false });
      } else {
        const z = road.z + side * (road.width / 2 + 2.7 + 0.17);
        box(sidewalkFallback, "paved-sidewalk", [road.length - 10, 0.12, 5.4], [road.x, 0.035, z], "#cdb997", { castShadow: false, material: concrete });
        box(sidewalkFallback, "raised-curb", [road.length - 10, 0.2, 0.34], [road.x, 0.13, road.z + side * (road.width / 2 + 0.17)], "#eee0c6", { castShadow: false });
      }
    }
    loadModel(modelUrl("sidewalk.glb")).then((sidewalkTemplate) => {
      loadModel(modelUrl("curb.glb")).then((curbTemplate) => {
        for (const side of [-1, 1]) {
          for (let segment = 0; segment < (road.length - 10) / 10; segment++) {
            const offset = -road.length / 2 + 10 + segment * 10;
            const sidewalkModel = sidewalkTemplate.clone(true);
            const curbModel = curbTemplate.clone(true);
            const orientation = alongZ ? 0 : Math.PI / 2;
            sidewalkModel.rotation.y = orientation;
            curbModel.rotation.y = orientation;
            if (alongZ) {
              const x = road.x + side * (road.width / 2 + 2.7 + 0.17);
              sidewalkModel.position.set(x, 0.035, road.z + offset);
              curbModel.position.set(road.x + side * (road.width / 2 + 0.17), 0.01, road.z + offset);
            } else {
              const z = road.z + side * (road.width / 2 + 2.7 + 0.17);
              sidewalkModel.position.set(road.x + offset, 0.035, z);
              curbModel.position.set(road.x + offset, 0.01, road.z + side * (road.width / 2 + 0.17));
            }
            sidewalkModel.scale.set(1.08, 0.75, 1);
            world.add(sidewalkModel, curbModel);
          }
        }
        world.remove(sidewalkFallback);
      }).catch((error) => logAssetLoadFailure("curb", error));
    }).catch((error) => logAssetLoadFailure("sidewalk", error));
  }
  addRoadMarkings(world, region01.roads);

  const palette = ["#bd7963", "#d5b67e", "#8caaa0", "#a96859", "#c7bca3", "#75949a"];
  const blocks = region01.blocks.map(({ x, z, width, depth }) => [x, z, width, depth]);
  region01.blocks.forEach((lot, i) => {
    const fallback = new THREE.Group();
    world.add(fallback);
    addBuilding(fallback, colliders, lot, palette, i);
    const filename = lot.style === "shop" ? (i === 6 ? "house.glb" : "shop.glb") : "hotel.glb";
    loadModel(modelUrl(filename)).then((model) => {
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const sx = lot.width / size.x;
      const sy = lot.height / size.y;
      const sz = lot.depth / size.z;
      model.scale.set(sx, sy, sz);
      model.position.set(lot.x - center.x * sx, -bounds.min.y * sy, lot.z - center.z * sz);
      model.traverse((object) => {
        if (object.isMesh) object.castShadow = object.receiveShadow = true;
      });
      world.add(model);
      world.remove(fallback);
    }).catch((error) => logAssetLoadFailure(filename, error));
  });

  const palmFallback = addPalmInstances(world);
  const palmLocations = region01.palms;
  loadModel(modelUrl("palm.glb")).then((palmTemplate) => {
    world.remove(palmFallback);
    for (const { x, z } of palmLocations) {
      const palmModel = palmTemplate.clone(true);
      palmModel.position.set(x, 0, z);
      palmModel.scale.set(1, 1.45, 1);
      palmModel.traverse((object) => {
        if (object.isMesh) object.castShadow = object.receiveShadow = true;
      });
      world.add(palmModel);
    }
  }).catch((error) => logAssetLoadFailure("palm", error));
  for (const { x, z } of palmLocations) colliders.push({ minX: x - 0.55, maxX: x + 0.55, minY: 0, maxY: 5.4, minZ: z - 0.55, maxZ: z + 0.55 });

  const lampMaterial = material("#485354");
  const lampShade = material("#f1d29a");
  const lampFallback = new THREE.Group();
  world.add(lampFallback);
  const lampPositions = [];
  for (const side of [-1, 1]) {
    for (const z of [-38, -20, 0, 20, 38]) {
      const x = side * 11.6;
      lampPositions.push({ x, z, side });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 5.2, 7), lampMaterial);
      pole.position.set(x, 2.6, z);
      pole.castShadow = true;
      lampFallback.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), lampMaterial);
      arm.position.set(x - side * 0.38, 5.05, z);
      lampFallback.add(arm);
      const shade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), lampShade);
      shade.position.set(x - side * 0.76, 4.96, z);
      lampFallback.add(shade);
      colliders.push({ minX: x - 0.25, maxX: x + 0.25, minY: 0, maxY: 5.2, minZ: z - 0.25, maxZ: z + 0.25 });
    }
  }
  loadModel(modelUrl("streetlight.glb")).then((lampTemplate) => {
    world.remove(lampFallback);
    for (const { x, z, side } of lampPositions) {
      const lampModel = lampTemplate.clone(true);
      lampModel.position.set(x, 0, z);
      lampModel.rotation.y = side > 0 ? Math.PI : 0;
      lampModel.traverse((object) => {
        if (object.isMesh) object.castShadow = object.receiveShadow = true;
      });
      world.add(lampModel);
    }
  }).catch((error) => logAssetLoadFailure("streetlight", error));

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
