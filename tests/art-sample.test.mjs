import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const modelDir = path.join(root, "assets", "art-sample", "models");
const textureDir = path.join(root, "assets", "art-sample", "textures");
const expectedModels = [
  "sample_hotel.glb",
  "sample_house.glb",
  "sample_palm.glb",
  "sample_player.glb",
  "sample_road.glb",
  "sample_shop.glb",
];

async function readGlb(filename) {
  const file = await readFile(path.join(modelDir, filename));
  assert.equal(file.toString("ascii", 0, 4), "glTF");
  assert.equal(file.readUInt32LE(4), 2);
  assert.equal(file.readUInt32LE(8), file.length);
  const jsonLength = file.readUInt32LE(12);
  assert.equal(file.toString("ascii", 16, 20), "JSON");
  const document = JSON.parse(file.toString("utf8", 20, 20 + jsonLength));
  return { file, document, binaryStart: 20 + jsonLength + 8 };
}

test("art-sample includes exactly the requested independent assets", async () => {
  assert.deepEqual((await readdir(modelDir)).sort(), expectedModels);
  assert.deepEqual((await readdir(textureDir)).sort(), ["coastal-art-atlas.png"]);
});

test("art-sample GLBs have valid UV, normals, and local texture references", async () => {
  for (const filename of expectedModels) {
    const { file, document, binaryStart } = await readGlb(filename);
    assert.equal(document.images[0].uri, "../textures/coastal-art-atlas.png");
    assert.equal(document.samplers[0].wrapS, 33071);
    assert.equal(document.samplers[0].wrapT, 33071);
    assert.equal(document.samplers[0].magFilter, 9728);

    for (const mesh of document.meshes) {
      for (const primitive of mesh.primitives) {
        const position = document.accessors[primitive.attributes.POSITION];
        const normal = document.accessors[primitive.attributes.NORMAL];
        const uv = document.accessors[primitive.attributes.TEXCOORD_0];
        assert.equal(normal.count, position.count);
        assert.equal(uv.count, position.count);

        const uvView = document.bufferViews[uv.bufferView];
        const uvOffset = binaryStart + (uvView.byteOffset ?? 0) + (uv.byteOffset ?? 0);
        for (let vertex = 0; vertex < uv.count; vertex++) {
          const u = file.readFloatLE(uvOffset + vertex * 8);
          const v = file.readFloatLE(uvOffset + vertex * 8 + 4);
          assert.ok(Number.isFinite(u) && u >= 0 && u <= 1);
          assert.ok(Number.isFinite(v) && v >= 0 && v <= 1);
        }

        const normalView = document.bufferViews[normal.bufferView];
        const normalOffset = binaryStart + (normalView.byteOffset ?? 0) + (normal.byteOffset ?? 0);
        for (let vertex = 0; vertex < normal.count; vertex++) {
          const x = file.readFloatLE(normalOffset + vertex * 12);
          const y = file.readFloatLE(normalOffset + vertex * 12 + 4);
          const z = file.readFloatLE(normalOffset + vertex * 12 + 8);
          assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-4);
        }
      }
    }

    await readFile(path.join(textureDir, "coastal-art-atlas.png"));
  }
});

test("art preview uses local Three.js, orbit controls, and independent sample assets", async () => {
  const preview = await readFile(path.join(root, "tests", "art-preview.html"), "utf8");
  const index = await readFile(path.join(root, "index.html"), "utf8");
  assert.match(preview, /vendor\/three\/build\/three\.module\.js/);
  assert.match(preview, /OrbitControls/);
  assert.match(preview, /sample_hotel\.glb/);
  assert.match(preview, /sample_house\.glb/);
  assert.match(preview, /sample_shop\.glb/);
  assert.match(preview, /sample_player\.glb/);
  assert.match(preview, /sample_palm\.glb/);
  assert.match(preview, /sample_road\.glb/);
  assert.doesNotMatch(index, /cdn\.jsdelivr\.net/);
});
