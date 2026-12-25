import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const modelsDirectory = path.join(root, "assets", "models");
const expectedModels = [
  "curb.glb",
  "hotel.glb",
  "house.glb",
  "palm.glb",
  "player.glb",
  "shop.glb",
  "sidewalk.glb",
  "streetlight.glb",
];
const coastalAtlasRegions = [
  [0, 0, 160, 160],
  [160, 0, 320, 160],
  [320, 0, 512, 160],
  [0, 160, 128, 288],
  [128, 160, 256, 288],
  [256, 160, 384, 288],
  [384, 160, 512, 288],
  [0, 288, 128, 416],
  [128, 288, 256, 416],
  [256, 288, 512, 416],
  [0, 416, 128, 512],
  [128, 416, 256, 512],
  [256, 416, 384, 512],
  [384, 416, 448, 512],
  [448, 416, 512, 512],
];
const coastalAtlasSamples = [
  [[202, 180, 145], [113, 83, 65], [157, 105, 78]],
  [[80, 119, 124], [224, 207, 176], [176, 164, 143], [72, 73, 71]],
  [[122, 82, 57], [84, 91, 87], [229, 207, 166]],
  [[111, 75, 49], [67, 102, 62], [193, 139, 103], [196, 159, 104], [73, 89, 84]],
];

async function readGlb(filename) {
  const file = await readFile(path.join(modelsDirectory, filename));
  assert.equal(file.toString("ascii", 0, 4), "glTF");
  assert.equal(file.readUInt32LE(4), 2);
  assert.equal(file.readUInt32LE(8), file.length);
  const jsonLength = file.readUInt32LE(12);
  assert.equal(file.toString("ascii", 16, 20), "JSON");
  const document = JSON.parse(file.toString("utf8", 20, 20 + jsonLength));
  const binaryHeader = 20 + jsonLength;
  assert.equal(file.toString("ascii", binaryHeader + 4, binaryHeader + 8), "BIN\u0000");
  assert.equal(document.images.length, 1);
  assert.equal(document.textures.length, 1);
  assert.equal(document.materials.length, 1);
  assert.equal(document.textures[0].source, 0);
  assert.equal(document.materials[0].pbrMetallicRoughness.baseColorTexture.index, 0);
  assert.equal(document.samplers[0].wrapS, 33071, "atlas U must clamp to edge");
  assert.equal(document.samplers[0].wrapT, 33071, "atlas V must clamp to edge");
  assert.equal(document.samplers[0].magFilter, 9728, "nearest sampling avoids adjacent atlas colors");
  assert.equal(document.samplers[0].minFilter, 9728, "nearest sampling avoids atlas mip bleed");
  return { document, file, binaryStart: binaryHeader + 8 };
}

function decodePngRgba(file) {
  assert.equal(file.toString("hex", 0, 8), "89504e470d0a1a0a");
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  assert.equal(file[24], 8);
  assert.equal(file[25], 6);
  let offset = 8;
  const compressed = [];
  while (offset < file.length) {
    const length = file.readUInt32BE(offset);
    const type = file.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    if (type === "IDAT") compressed.push(file.subarray(dataStart, dataStart + length));
    offset = dataStart + length + 4;
    if (type === "IEND") break;
  }
  const decoded = inflateSync(Buffer.concat(compressed));
  const stride = width * 4;
  const pixels = Buffer.alloc(height * stride);
  let sourceOffset = 0;
  for (let y = 0; y < height; y++) {
    const filter = decoded[sourceOffset++];
    assert.equal(filter, 0, "authored PNG rows use the supported no-filter encoding");
    decoded.copy(pixels, y * stride, sourceOffset, sourceOffset + stride);
    sourceOffset += stride;
  }
  return { width, height, pixels };
}

test("each authored GLB has valid UV geometry and a resolvable local texture", async () => {
  const actualModels = (await readdir(modelsDirectory)).sort();
  assert.deepEqual(actualModels, expectedModels);

  for (const filename of expectedModels) {
    const { document, file, binaryStart } = await readGlb(filename);
    assert.ok(document.meshes.length > 0, `${filename} contains mesh geometry`);
    assert.ok(document.accessors.length > 0, `${filename} contains accessors`);
    for (const mesh of document.meshes) {
      for (const primitive of mesh.primitives) {
        const uv = document.accessors[primitive.attributes.TEXCOORD_0];
        const position = document.accessors[primitive.attributes.POSITION];
        const normal = document.accessors[primitive.attributes.NORMAL];
        assert.ok(uv, `${filename} primitive has UV coordinates`);
        assert.equal(uv.type, "VEC2");
        assert.equal(uv.count, position.count);
        assert.ok(normal, `${filename} primitive has normals`);
        assert.equal(normal.type, "VEC3");
        assert.equal(normal.count, position.count);

        const view = document.bufferViews[normal.bufferView];
        assert.equal(view.byteLength, normal.count * 3 * Float32Array.BYTES_PER_ELEMENT);
        const normalOffset = binaryStart + (view.byteOffset ?? 0) + (normal.byteOffset ?? 0);
        for (let vertex = 0; vertex < normal.count; vertex++) {
          const vector = [0, 1, 2].map((axis) => file.readFloatLE(normalOffset + (vertex * 3 + axis) * 4));
          assert.ok(vector.every(Number.isFinite), `${filename} normal ${vertex} has finite components`);
          assert.ok(Math.abs(Math.hypot(...vector) - 1) < 1e-4, `${filename} normal ${vertex} is normalized`);
        }

        assert.ok(primitive.material < document.materials.length, `${filename} material index is valid`);
        assert.equal(primitive.material, 0);
        const indexAccessor = document.accessors[primitive.indices];
        const indexView = document.bufferViews[indexAccessor.bufferView];
        const indexOffset = binaryStart + (indexView.byteOffset ?? 0) + (indexAccessor.byteOffset ?? 0);
        const indexFormat = indexAccessor.componentType === 5123 ? "H" : "I";
        const indices = Array.from({ length: indexAccessor.count }, (_, index) =>
          file.readUIntLE(indexOffset + index * (indexFormat === "H" ? 2 : 4), indexFormat === "H" ? 2 : 4));
        const uvView = document.bufferViews[uv.bufferView];
        const uvOffset = binaryStart + (uvView.byteOffset ?? 0) + (uv.byteOffset ?? 0);
        const uvValues = Array.from({ length: uv.count * 2 }, (_, index) => file.readFloatLE(uvOffset + index * 4));
        assert.ok(uvValues.every(Number.isFinite), `${filename} UV coordinates are finite`);
        for (let vertex = 0; vertex < uv.count; vertex++) {
          assert.ok(uvValues[vertex * 2] >= 0 && uvValues[vertex * 2] <= 1, `${filename} U stays inside the texture`);
          assert.ok(uvValues[vertex * 2 + 1] >= 0 && uvValues[vertex * 2 + 1] <= 1, `${filename} V stays inside the texture`);
        }
        if (filename !== "player.glb") {
          for (let triangle = 0; triangle < indices.length; triangle += 3) {
            const points = indices.slice(triangle, triangle + 3).map((vertex) => [
              uvValues[vertex * 2] * 512,
              (1 - uvValues[vertex * 2 + 1]) * 512,
            ]);
            const minU = Math.min(...points.map(([u]) => u));
            const maxU = Math.max(...points.map(([u]) => u));
            const minV = Math.min(...points.map(([, v]) => v));
            const maxV = Math.max(...points.map(([, v]) => v));
            assert.ok(
              coastalAtlasRegions.some(([left, top, right, bottom]) =>
                minU >= left + 0.49 && maxU <= right - 0.49 && minV >= top + 0.49 && maxV <= bottom - 0.49),
              `${filename} triangle ${triangle / 3} stays inside the inset atlas region without sampling its neighbors`,
            );
          }
        }
      }
    }

    const imageUri = document.images[0].uri;
    assert.equal(imageUri, filename === "player.glb" ? "../textures/character_uv_atlas.png" : "../textures/coastal_uv_atlas.png");
    const texturePath = path.resolve(modelsDirectory, imageUri);
    const png = await readFile(texturePath);
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.ok(document.textures.length > 0, `${filename} references a texture`);
  }
});

test("coastal atlas regions have the intended boundaries and representative material colors", async () => {
  const png = await readFile(path.join(root, "assets", "textures", "coastal_uv_atlas.png"));
  const { width, height, pixels } = decodePngRgba(png);
  assert.equal(width, 512);
  assert.equal(height, 512);
  const expectedColors = coastalAtlasSamples.flat();
  for (const [index, [left, top]] of coastalAtlasRegions.entries()) {
    const offset = ((top + 2) * width + left + 2) * 4;
    assert.deepEqual([...pixels.subarray(offset, offset + 3)], expectedColors[index]);
  }
});

test("road surface is a 128x128 grayscale asphalt crop, not a stretched atlas", async () => {
  const png = await readFile(path.join(root, "assets", "textures", "road_surface.png"));
  const { width, height, pixels } = decodePngRgba(png);
  assert.equal(width, 128);
  assert.equal(height, 128);
  const shades = new Set();
  for (let i = 0; i < pixels.length; i += 4) {
    // The warm asphalt fleck (112, 109, 99) has a measured maximum channel spread of 13.
    assert.ok(Math.abs(pixels[i] - pixels[i + 1]) <= 16, "asphalt RGB channel variation matches generated gray pixels");
    assert.ok(Math.abs(pixels[i] - pixels[i + 2]) <= 16, "asphalt RGB channel variation matches generated gray pixels");
    assert.equal(pixels[i + 3], 255, "asphalt is opaque");
    shades.add(pixels[i]);
  }
  assert.ok(shades.size > 2, "asphalt has subtle surface variation");
});

test("runtime roads use a repeated asphalt material, not a GLB atlas image", async () => {
  const world = await readFile(path.join(root, "src", "world", "createWorld.js"), "utf8");
  assert.match(world, /new THREE\.MeshLambertMaterial\(\{ color: "#d2cdc0", map: makeAsphaltTexture\(\) \}\)/);
  assert.match(world, /texture\.wrapS = texture\.wrapT = THREE\.RepeatWrapping/);
  assert.match(world, /texture\.repeat\.set\(8, 24\)/);
  assert.match(world, /new THREE\.Mesh\(new THREE\.BoxGeometry\(\.\.\.size\), asphalt\)/);
  assert.doesNotMatch(world, /assets\/models\/road\.glb/);
});

test("pedestrian asset exposes the rig pivots used by existing walk and run animation", async () => {
  const { document } = await readGlb("player.glb");
  const nodeNames = new Set(document.nodes.map((node) => node.name));
  for (const name of ["TorsoNeckHead", "LeftLegPivot", "RightLegPivot", "LeftArmPivot", "RightArmPivot"]) {
    assert.ok(nodeNames.has(name), `player.glb has node ${name}`);
  }
});
