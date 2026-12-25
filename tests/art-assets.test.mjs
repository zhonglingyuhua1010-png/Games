import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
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
  return { document, file };
}

test("each authored GLB has valid UV geometry and a resolvable local texture", async () => {
  const actualModels = (await readdir(modelsDirectory)).sort();
  assert.deepEqual(actualModels, expectedModels);

  for (const filename of expectedModels) {
    const { document } = await readGlb(filename);
    assert.ok(document.meshes.length > 0, `${filename} contains mesh geometry`);
    assert.ok(document.accessors.length > 0, `${filename} contains accessors`);
    for (const mesh of document.meshes) {
      for (const primitive of mesh.primitives) {
        const uv = document.accessors[primitive.attributes.TEXCOORD_0];
        const position = document.accessors[primitive.attributes.POSITION];
        assert.ok(uv, `${filename} primitive has UV coordinates`);
        assert.equal(uv.type, "VEC2");
        assert.equal(uv.count, position.count);
      }
    }

    const imageUri = document.images[0].uri;
    const texturePath = path.resolve(modelsDirectory, imageUri);
    const png = await readFile(texturePath);
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.ok(document.textures.length > 0, `${filename} references a texture`);
  }
});

test("pedestrian asset exposes the rig pivots used by existing walk and run animation", async () => {
  const { document } = await readGlb("player.glb");
  const nodeNames = new Set(document.nodes.map((node) => node.name));
  for (const name of ["TorsoNeckHead", "LeftLegPivot", "RightLegPivot", "LeftArmPivot", "RightArmPivot"]) {
    assert.ok(nodeNames.has(name), `player.glb has node ${name}`);
  }
});
