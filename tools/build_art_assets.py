#!/usr/bin/env python3
"""Build original, UV-mapped low-poly GLB art assets with standard-library Python."""

import json
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(ROOT, "assets", "models")
TEXTURE_DIR = os.path.join(ROOT, "assets", "textures")
ATLAS_W = 512
ATLAS_H = 512

# Atlas coordinates (top-left origin) are deliberately shared by buildings,
# street props, and foliage. Character faces and garments use their own atlas.
ATLAS = {
    "stucco": (0, 0, 160, 160),
    "roof": (160, 0, 320, 160),
    "brick": (320, 0, 512, 160),
    "glass": (0, 160, 128, 288),
    "trim": (128, 160, 256, 288),
    "concrete": (256, 160, 384, 288),
    "asphalt": (384, 160, 512, 288),
    "wood": (0, 288, 128, 416),
    "metal": (128, 288, 256, 416),
    "sign": (256, 288, 512, 416),
    "bark": (0, 416, 128, 512),
    "leaf": (128, 416, 256, 512),
    "skin": (256, 416, 384, 512),
    "shirt": (384, 416, 448, 512),
    "pants": (448, 416, 512, 512),
}


class Image:
    def __init__(self, width, height, color):
        self.width = width
        self.height = height
        self.pixels = bytearray(color * (width * height))

    def rect(self, x, y, width, height, color):
        x0, y0 = max(0, int(x)), max(0, int(y))
        x1 = min(self.width, int(x + width))
        y1 = min(self.height, int(y + height))
        for py in range(y0, y1):
            start = (py * self.width + x0) * 4
            self.pixels[start:start + (x1 - x0) * 4] = bytes(color) * (x1 - x0)

    def line(self, x0, y0, x1, y1, color, thickness=1):
        x0, y0, x1, y1 = map(int, (x0, y0, x1, y1))
        dx, dy = abs(x1 - x0), abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        error = dx - dy
        while True:
            self.rect(x0 - thickness // 2, y0 - thickness // 2, thickness, thickness, color)
            if x0 == x1 and y0 == y1:
                break
            doubled = error * 2
            if doubled > -dy:
                error -= dy
                x0 += sx
            if doubled < dx:
                error += dx
                y0 += sy

    def circle(self, cx, cy, radius, color):
        for y in range(-radius, radius + 1):
            for x in range(-radius, radius + 1):
                if x * x + y * y <= radius * radius:
                    self.rect(cx + x, cy + y, 1, 1, color)

    def crop(self, x, y, width, height):
        image = Image(width, height, (0, 0, 0, 0))
        for row in range(height):
            source = ((y + row) * self.width + x) * 4
            destination = row * width * 4
            image.pixels[destination:destination + width * 4] = self.pixels[source:source + width * 4]
        return image

    def save_png(self, path):
        raw = bytearray()
        stride = self.width * 4
        for y in range(self.height):
            raw.append(0)
            raw.extend(self.pixels[y * stride:(y + 1) * stride])

        def chunk(name, data):
            return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data) & 0xFFFFFFFF)

        png = b"\x89PNG\r\n\x1a\n"
        png += chunk(b"IHDR", struct.pack(">2I5B", self.width, self.height, 8, 6, 0, 0, 0))
        png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        png += chunk(b"IEND", b"")
        with open(path, "wb") as output:
            output.write(png)


def build_coastal_atlas():
    image = Image(ATLAS_W, ATLAS_H, (100, 100, 100, 255))
    for name, (x, y, right, bottom) in ATLAS.items():
        w, h = right - x, bottom - y
        base = {
            "stucco": (202, 180, 145, 255), "roof": (113, 83, 65, 255),
            "brick": (157, 105, 78, 255), "glass": (80, 119, 124, 255),
            "trim": (224, 207, 176, 255), "concrete": (176, 164, 143, 255),
            "asphalt": (72, 73, 71, 255), "wood": (122, 82, 57, 255),
            "metal": (84, 91, 87, 255), "sign": (229, 207, 166, 255),
            "bark": (111, 75, 49, 255), "leaf": (67, 102, 62, 255),
            "skin": (193, 139, 103, 255), "shirt": (196, 159, 104, 255),
            "pants": (73, 89, 84, 255),
        }[name]
        image.rect(x, y, w, h, base)
        if name == "stucco":
            for yy in range(y + 8, y + h, 22):
                image.line(x, yy, x + w - 1, yy, (175, 151, 121, 255))
            for xx in range(x + 13, x + w, 37):
                image.line(xx, y, xx, y + h, (217, 197, 165, 255))
            for px, py in [(13, 18), (44, 49), (82, 19), (111, 92), (65, 132), (146, 111)]:
                image.line(x + px, y + py, x + px + 7, y + py + 1, (151, 126, 101, 255))
        elif name == "roof":
            for yy in range(y + 4, y + h, 16):
                image.line(x, yy, x + w, yy, (75, 60, 53, 255), 2)
                for xx in range(x + ((yy // 16) % 2) * 18, x + w, 36):
                    image.line(xx, yy, xx, yy + 14, (147, 112, 82, 255))
        elif name == "brick":
            for row, yy in enumerate(range(y + 4, y + h, 18)):
                image.line(x, yy, x + w, yy, (100, 70, 59, 255))
                offset = 0 if row % 2 == 0 else 20
                for xx in range(x + offset, x + w, 40):
                    image.line(xx, yy, xx, yy + 17, (107, 73, 59, 255))
        elif name in ("glass",):
            image.rect(x + 4, y + 4, w - 8, h - 8, (63, 101, 108, 255))
            image.rect(x + 9, y + 8, max(5, w // 5), h - 18, (127, 158, 151, 255))
            image.line(x + w // 2, y + 7, x + w // 2, y + h - 8, (184, 176, 148, 255), 3)
            image.line(x + 7, y + h // 2, x + w - 8, y + h // 2, (184, 176, 148, 255), 3)
        elif name == "trim":
            for yy in range(y + 12, y + h, 28):
                image.line(x + 5, yy, x + w - 6, yy, (243, 230, 202, 255), 3)
        elif name == "concrete":
            for xx in range(x + 32, x + w, 32):
                image.line(xx, y, xx, y + h, (141, 132, 116, 255))
            for yy in range(y + 32, y + h, 32):
                image.line(x, yy, x + w, yy, (143, 132, 115, 255))
            for px, py in [(13, 20), (67, 54), (100, 91), (31, 108)]:
                image.line(x + px, y + py, x + px + 5, y + py - 2, (120, 115, 104, 255))
        elif name == "asphalt":
            for px, py, ln in [(12, 22, 16), (87, 13, 20), (46, 74, 25), (104, 101, 12), (21, 118, 18)]:
                image.line(x + px, y + py, x + px + ln, y + py + 2, (43, 45, 44, 255), 2)
            for px, py in [(20, 54), (68, 34), (93, 82), (39, 101), (116, 44)]:
                image.circle(x + px, y + py, 2, (112, 109, 99, 255))
        elif name == "wood":
            for xx in range(x + 17, x + w, 23):
                image.line(xx, y, xx + 2, y + h, (82, 58, 44, 255), 2)
            image.line(x + 4, y + 31, x + w - 4, y + 31, (161, 119, 79, 255))
        elif name == "metal":
            for yy in range(y + 10, y + h, 20):
                image.line(x + 4, yy, x + w - 4, yy, (129, 133, 123, 255), 2)
            for xx in range(x + 16, x + w, 32):
                image.circle(xx, y + 9, 2, (183, 162, 124, 255))
        elif name == "sign":
            image.rect(x + 5, y + 5, w - 10, h - 10, (228, 213, 181, 255))
            image.rect(x + 9, y + 9, w - 18, 5, (164, 75, 57, 255))
            image.rect(x + 9, y + h - 17, w - 18, 5, (164, 75, 57, 255))
            for i in range(5):
                image.rect(x + 25 + i * 33, y + 31, 16, 5, (87, 58, 47, 255))
                image.rect(x + 30 + i * 33, y + 36, 6, 13, (87, 58, 47, 255))
        elif name == "bark":
            for xx in range(x + 7, x + w, 15):
                image.line(xx, y, xx + 8, y + h, (73, 54, 41, 255), 2)
            for yy in range(y + 18, y + h, 23):
                image.line(x, yy, x + w, yy - 3, (150, 103, 61, 255))
        elif name == "leaf":
            for yy in range(y + 8, y + h - 4, 17):
                image.line(x + 4, yy, x + w - 4, yy + 10, (39, 76, 48, 255), 2)
                image.line(x + 5, yy + 1, x + w - 5, yy + 9, (117, 139, 75, 255))
        elif name == "skin":
            image.rect(x + 7, y + 4, w - 14, h - 8, (199, 145, 108, 255))
            image.rect(x + 24, y + 28, 8, 4, (47, 42, 37, 255))
            image.rect(x + 70, y + 28, 8, 4, (47, 42, 37, 255))
            image.line(x + 35, y + 63, x + 76, y + 63, (129, 73, 61, 255), 3)
        elif name == "shirt":
            for xx in range(x + 11, x + w, 18):
                image.line(xx, y + 4, xx, y + h - 4, (220, 192, 139, 255), 2)
            image.rect(x + 5, y + 12, w - 10, 5, (118, 92, 63, 255))
        elif name == "pants":
            image.line(x + 20, y + 5, x + 20, y + h - 4, (46, 63, 62, 255), 2)
            image.line(x + 44, y + 5, x + 44, y + h - 4, (106, 112, 94, 255), 2)
            image.rect(x + 8, y + 17, 15, 20, (62, 77, 74, 255))
    image.save_png(os.path.join(TEXTURE_DIR, "coastal_uv_atlas.png"))
    asphalt_x, asphalt_y, asphalt_w, asphalt_h = ATLAS["asphalt"]
    image.crop(asphalt_x, asphalt_y, asphalt_w - asphalt_x, asphalt_h - asphalt_y).save_png(
        os.path.join(TEXTURE_DIR, "road_surface.png")
    )


class Geometry:
    def __init__(self):
        self.positions = []
        self.uvs = []
        self.indices = []

    def quad(self, points, material, uv_override=None):
        x0, y0, x1, y1 = ATLAS[material]
        if uv_override:
            uvs_px = uv_override
        else:
            uvs_px = [
                (x0 + 0.5, y0 + 0.5),
                (x1 - 0.5, y0 + 0.5),
                (x1 - 0.5, y1 - 0.5),
                (x0 + 0.5, y1 - 0.5),
            ]
        base = len(self.positions) // 3
        for (px, py, pz), (u, v) in zip(points, uvs_px):
            self.positions.extend((px, py, pz))
            # glTF 2.0 的 UV 原点在图像左上角，v 轴向下；PNG 行序也是自上而下，
            # 因此 v 无需翻转（翻转会导致整张贴图上下镜像、区域错位）。
            self.uvs.extend((u / ATLAS_W, v / ATLAS_H))
        self.indices.extend((base, base + 1, base + 2, base, base + 2, base + 3))

    def triangle(self, points, material):
        x0, y0, x1, y1 = ATLAS[material]
        base = len(self.positions) // 3
        coords = [
            (x0 + 0.5, y0 + 0.5),
            (x1 - 0.5, y0 + 0.5),
            ((x0 + x1) / 2, y1 - 0.5),
        ]
        for (px, py, pz), (u, v) in zip(points, coords):
            self.positions.extend((px, py, pz))
            self.uvs.extend((u / ATLAS_W, v / ATLAS_H))
        self.indices.extend((base, base + 1, base + 2))

    def box(self, bounds, materials):
        x0, y0, z0, x1, y1, z1 = bounds
        faces = [
            ([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)], materials.get("front", "stucco")),
            ([(x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)], materials.get("back", "stucco")),
            ([(x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1)], materials.get("side", "stucco")),
            ([(x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)], materials.get("side", "stucco")),
            ([(x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0)], materials.get("top", "trim")),
            ([(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)], materials.get("bottom", "stucco")),
        ]
        for points, material in faces:
            self.quad(points, material)


class Gltf:
    def __init__(self, name, texture_name):
        self.name = name
        self.texture_name = texture_name
        self.geometries = []
        self.nodes = []
        self.root = self.node(name)
        self.material = None

    def node(self, name, parent=None, translation=None):
        node = {"name": name}
        if translation:
            node["translation"] = translation
        index = len(self.nodes)
        self.nodes.append(node)
        if parent is not None:
            self.nodes[parent].setdefault("children", []).append(index)
        return index

    def mesh_node(self, name, geometry, parent, translation=None):
        mesh_index = len(self.geometries)
        self.geometries.append(geometry)
        node_index = self.node(name, parent, translation)
        self.nodes[node_index]["mesh"] = mesh_index
        return node_index

    def save(self, filename):
        binary = bytearray()
        views = []
        accessors = []

        def add_view(data, target=None):
            while len(binary) % 4:
                binary.append(0)
            offset = len(binary)
            binary.extend(data)
            entry = {"buffer": 0, "byteOffset": offset, "byteLength": len(data)}
            if target:
                entry["target"] = target
            views.append(entry)
            return len(views) - 1

        meshes = []
        for index, geometry in enumerate(self.geometries):
            positions = geometry.positions
            normals = [0.0] * len(positions)
            for i in range(0, len(geometry.indices), 3):
                a, b, c = geometry.indices[i:i + 3]
                p0 = positions[a * 3:a * 3 + 3]
                p1 = positions[b * 3:b * 3 + 3]
                p2 = positions[c * 3:c * 3 + 3]
                u = [p1[j] - p0[j] for j in range(3)]
                v = [p2[j] - p0[j] for j in range(3)]
                n = (u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0])
                for vertex in (a, b, c):
                    for axis in range(3):
                        normals[vertex * 3 + axis] += n[axis]
            for vertex in range(len(positions) // 3):
                normal = normals[vertex * 3:vertex * 3 + 3]
                length = math.sqrt(sum(component * component for component in normal))
                if length < 1e-8:
                    raise ValueError(f"{self.name} contains a vertex with no valid face normal")
                normals[vertex * 3:vertex * 3 + 3] = [component / length for component in normal]
            pview = add_view(struct.pack("<%sf" % len(positions), *positions), 34962)
            nview = add_view(struct.pack("<%sf" % len(normals), *normals), 34962)
            uvview = add_view(struct.pack("<%sf" % len(geometry.uvs), *geometry.uvs), 34962)
            iview = add_view(struct.pack("<%sH" % len(geometry.indices), *geometry.indices), 34963)
            vertex_count = len(positions) // 3
            accessors.extend([
                {"bufferView": pview, "componentType": 5126, "count": vertex_count, "type": "VEC3",
                 "min": [min(positions[i::3]) for i in range(3)], "max": [max(positions[i::3]) for i in range(3)]},
                {"bufferView": nview, "componentType": 5126, "count": vertex_count, "type": "VEC3"},
                {"bufferView": uvview, "componentType": 5126, "count": vertex_count, "type": "VEC2"},
                {"bufferView": iview, "componentType": 5123, "count": len(geometry.indices), "type": "SCALAR",
                 "min": [min(geometry.indices)], "max": [max(geometry.indices)]},
            ])
            meshes.append({
                "name": self.name + "_mesh_" + str(index),
                "primitives": [{"attributes": {"POSITION": len(accessors)-4, "NORMAL": len(accessors)-3, "TEXCOORD_0": len(accessors)-2},
                                "indices": len(accessors)-1, "material": 0, "mode": 4}],
            })

        image_uri = "../textures/" + self.texture_name
        doc = {
            "asset": {"version": "2.0", "generator": "Vice-Dale original low-poly art asset builder"},
            "scene": 0,
            "scenes": [{"nodes": [self.root]}],
            "nodes": self.nodes,
            "meshes": meshes,
            "materials": [{
                "name": "Low-resolution painted diffuse",
                "pbrMetallicRoughness": {
                    "baseColorTexture": {"index": 0},
                    "metallicFactor": 0.0,
                    "roughnessFactor": 1.0,
                },
                "doubleSided": True,
            }],
            "textures": [{"sampler": 0, "source": 0}],
            "samplers": [{"magFilter": 9728, "minFilter": 9728, "wrapS": 33071, "wrapT": 33071}],
            "images": [{"uri": image_uri}],
            "buffers": [{"byteLength": len(binary)}],
            "bufferViews": views,
            "accessors": accessors,
        }
        json_chunk = json.dumps(doc, separators=(",", ":"), ensure_ascii=True).encode("utf-8")
        json_chunk += b" " * ((4 - len(json_chunk) % 4) % 4)
        while len(binary) % 4:
            binary.append(0)
        total_length = 12 + 8 + len(json_chunk) + 8 + len(binary)
        glb = struct.pack("<4sII", b"glTF", 2, total_length)
        glb += struct.pack("<I4s", len(json_chunk), b"JSON") + json_chunk
        glb += struct.pack("<I4s", len(binary), b"BIN\x00") + binary
        with open(os.path.join(MODEL_DIR, filename), "wb") as output:
            output.write(glb)


def hotel():
    model = Gltf("ArtDecoHotel", "coastal_uv_atlas.png")
    geo = Geometry()
    geo.box((-6, 0, -5, 6, 15, 5), {"front": "stucco", "back": "stucco", "side": "stucco", "top": "roof"})
    # Recessed entrance, tall pilasters, continuous floor bands and parapet.
    geo.box((-2.2, 0, 5.01, 2.2, 0.48, 5.3), {"front": "brick"})
    geo.box((-0.65, 0.05, 5.32, 0.65, 2.8, 5.39), {"front": "wood"})
    geo.box((-0.5, 0.5, 5.4, 0.5, 2.35, 5.43), {"front": "glass"})
    for x in [-5.55, -3.7, -1.85, 0, 1.85, 3.7, 5.55]:
        geo.box((x-0.09, 0, 5.08, x+0.09, 14.3, 5.22), {"front": "trim"})
    for y in [3.1, 6.2, 9.3, 12.4, 14.7]:
        geo.box((-6.18, y, 5.07, 6.18, y+0.2, 5.24), {"front": "trim"})
    for floor in range(4):
        base_y = 3.55 + floor * 3.0
        for x in [-4.6, -2.35, 0, 2.35, 4.6]:
            geo.box((x-0.58, base_y, 5.12, x+0.58, base_y+1.48, 5.26), {"front": "trim"})
            geo.box((x-0.47, base_y+0.12, 5.28, x+0.47, base_y+1.36, 5.32), {"front": "glass"})
            geo.box((x-0.69, base_y-0.18, 5.56, x+0.69, base_y-0.04, 6.1), {"front": "concrete"})
            geo.box((x-0.58, base_y+1.55, 5.14, x+0.58, base_y+1.68, 5.32), {"front": "trim"})
        # Art-deco balcony walkways with repeated railings.
        geo.box((-5.1, base_y-0.05, 5.32, 5.1, base_y+0.08, 6.05), {"top": "concrete", "front": "concrete"})
        geo.box((-5.1, base_y+0.42, 5.95, 5.1, base_y+0.52, 6.08), {"front": "metal"})
        for x in [i * 0.5 - 5 for i in range(21)]:
            geo.box((x, base_y+0.08, 5.96, x+0.045, base_y+0.42, 6.0), {"front": "metal"})
    # Rooftop parapet and modest mechanical plant.
    geo.box((-6.25, 15.0, -5.25, 6.25, 15.5, -4.95), {"front": "trim"})
    geo.box((-6.25, 15.0, 4.95, 6.25, 15.5, 5.25), {"front": "trim"})
    geo.box((-6.25, 15.0, -5, -5.95, 15.5, 5), {"front": "trim"})
    geo.box((5.95, 15.0, -5, 6.25, 15.5, 5), {"front": "trim"})
    geo.box((-2.0, 15.05, -1.5, 1.0, 16.25, 1.0), {"front": "concrete", "top": "roof"})
    model.mesh_node("HotelFacadeAndDetails", geo, model.root)
    model.save("hotel.glb")


def house():
    model = Gltf("BungalowHouse", "coastal_uv_atlas.png")
    geo = Geometry()
    # Main bungalow walls and gable end.
    geo.box((-5.4, 0, -4.5, 5.4, 6.1, 4.5), {"front": "stucco", "side": "stucco", "top": "roof"})
    geo.triangle([(-5.4,6.1,4.52),(5.4,6.1,4.52),(0,9.0,4.52)], "stucco")
    geo.triangle([(5.4,6.1,-4.52),(-5.4,6.1,-4.52),(0,9.0,-4.52)], "stucco")
    # Pitched roof planes with visible tile pattern.
    geo.quad([(-6.0,6.12,0),(0,9.15,0),(0,9.15,4.9),(-6.0,6.12,4.9)], "roof")
    geo.quad([(0,9.15,0),(6.0,6.12,0),(6.0,6.12,4.9),(0,9.15,4.9)], "roof")
    geo.quad([(6.0,6.12,0),(0,9.15,0),(0,9.15,-4.9),(6.0,6.12,-4.9)], "roof")
    geo.quad([(0,9.15,0),(-6.0,6.12,0),(-6.0,6.12,-4.9),(0,9.15,-4.9)], "roof")
    # Eaves, porch slab, columns, door, and two shuttered windows.
    geo.box((-6.1,6.0,-4.95,6.1,6.2,4.95), {"front":"trim","top":"roof"})
    geo.box((-2.5,0.12,4.55,3.8,0.32,7.3), {"top":"concrete"})
    for x in [-2.15, -0.5, 1.2, 3.45]:
        geo.box((x-0.09,0.3,6.3,x+0.09,5.1,6.48), {"front":"trim"})
    geo.box((-0.15,0.05,4.57,1.35,2.7,4.68), {"front":"wood"})
    geo.box((0.05,0.45,4.71,0.95,2.2,4.75), {"front":"glass"})
    for x in [-3.6, 3.0]:
        geo.box((x-0.9,1.65,4.56,x+0.9,4.0,4.68), {"front":"trim"})
        geo.box((x-0.73,1.82,4.7,x+0.73,3.8,4.75), {"front":"glass"})
        for shutter in [-1,1]:
            geo.box((x+shutter*0.92,1.65,4.7,x+shutter*1.12,4.0,4.85), {"front":"wood"})
        geo.box((x-1.0,1.48,4.83,x+1.0,1.62,5.0), {"front":"trim"})
        geo.box((x-1.0,4.0,4.83,x+1.0,4.14,5.0), {"front":"trim"})
    model.mesh_node("BungalowArchitecture", geo, model.root)
    model.save("house.glb")


def shop():
    model = Gltf("CornerShop", "coastal_uv_atlas.png")
    geo = Geometry()
    geo.box((-6,0,-5,6,9,5), {"front":"stucco","side":"brick","top":"roof"})
    # Streetfront storefront glazing with separate piers and a recessed door.
    geo.box((-5.2,0.15,5.05,5.2,3.4,5.22), {"front":"glass"})
    for x in [-5.25,-2.8,0.0,2.8,5.25]:
        geo.box((x-0.14,0.05,5.24,x+0.14,3.65,5.46), {"front":"brick"})
    geo.box((2.3,0.05,5.48,3.45,2.75,5.54), {"front":"wood"})
    geo.box((2.48,0.35,5.56,3.24,2.35,5.59), {"front":"glass"})
    geo.box((-5.45,3.62,5.05,5.45,3.9,5.48), {"front":"trim"})
    geo.box((-5.2,3.95,5.08,5.2,4.85,5.5), {"front":"sign"})
    # Canvas awning with scalloped edge and wall brackets.
    geo.quad([(-5.45,5.25,5.08),(5.45,5.25,5.08),(5.45,4.2,6.15),(-5.45,4.2,6.15)], "wood")
    for x in [-4.8,-3.2,-1.6,0,1.6,3.2,4.8]:
        geo.box((x-0.06,4.05,6.12,x+0.06,5.28,6.22), {"front":"metal"})
    # Upper apartments, lintels and shallow wrought-iron balconies.
    for y in [5.55,7.2]:
        for x in [-3.8,-1.3,1.3,3.8]:
            geo.box((x-0.56,y,5.06,x+0.56,y+1.12,5.22), {"front":"trim"})
            geo.box((x-0.44,y+0.12,5.24,x+0.44,y+0.98,5.28), {"front":"glass"})
            geo.box((x-0.72,y-0.16,5.27,x+0.72,y-0.04,5.95), {"front":"concrete"})
            geo.box((x-0.72,y+0.24,5.9,x+0.72,y+0.32,5.98), {"front":"metal"})
            for i in range(7):
                xx=x-0.64+i*0.21
                geo.box((xx,y-0.04,5.91,xx+0.035,y+0.24,5.94), {"front":"metal"})
    geo.box((-6.2,8.85,-5.2,6.2,9.2,5.2), {"front":"trim","top":"roof"})
    model.mesh_node("StorefrontAndApartments", geo, model.root)
    model.save("shop.glb")


def palm():
    model = Gltf("CoastalPalmetto", "coastal_uv_atlas.png")
    trunk_geo = Geometry()
    segments = 8
    for i in range(segments):
        t0, t1 = i / segments, (i + 1) / segments
        y0, y1 = t0 * 6.0, t1 * 6.0
        x0, x1 = 0.14 * t0 * t0, 0.14 * t1 * t1
        r0, r1 = 0.34 * (1 - 0.58*t0), 0.34 * (1 - 0.58*t1)
        sides = 6
        for side in range(sides):
            a0, a1 = side * math.tau/sides, (side+1) * math.tau/sides
            trunk_geo.quad([
                (x0+math.cos(a0)*r0,y0,math.sin(a0)*r0),
                (x0+math.cos(a1)*r0,y0,math.sin(a1)*r0),
                (x1+math.cos(a1)*r1,y1,math.sin(a1)*r1),
                (x1+math.cos(a0)*r1,y1,math.sin(a0)*r1),
            ], "bark")
    model.mesh_node("CurvedRingedPalmTrunk", trunk_geo, model.root)

    leaves = Geometry()
    leaf_count, steps = 9, 9
    for leaf in range(leaf_count):
        angle = math.tau * leaf / leaf_count
        dx, dz = math.cos(angle), math.sin(angle)
        px, pz = -dz, dx
        length = 3.1 + (leaf % 3) * 0.18
        start = (0.14, 6.05, 0)
        previous_center = start
        for step in range(1, steps + 1):
            t = step / steps
            center = (start[0]+dx*length*t, 6.05-1.1*t*t, start[2]+dz*length*t)
            width = math.sin(math.pi*t) * 0.32
            if width < 1e-8:
                previous_center = center
                continue
            left = (center[0]+px*width, center[1], center[2]+pz*width)
            right = (center[0]-px*width, center[1], center[2]-pz*width)
            leaves.triangle([previous_center, left, center], "leaf")
            leaves.triangle([previous_center, center, right], "leaf")
            previous_center = center
    model.mesh_node("LowPolyPalmFronds", leaves, model.root)
    model.save("palm.glb")


def streetlight():
    model = Gltf("MiamiStreetLamp", "coastal_uv_atlas.png")
    geo = Geometry()
    sides = 8
    for i in range(sides):
        a0, a1 = math.tau*i/sides, math.tau*(i+1)/sides
        geo.quad([
            (math.cos(a0)*0.12,0,math.sin(a0)*0.12),
            (math.cos(a1)*0.12,0,math.sin(a1)*0.12),
            (math.cos(a1)*0.075,5.6,math.sin(a1)*0.075),
            (math.cos(a0)*0.075,5.6,math.sin(a0)*0.075),
        ], "metal")
    geo.box((-0.34,0,-0.34,0.34,0.22,0.34), {"front":"metal","top":"metal"})
    geo.box((-0.08,5.4,-0.08,0.82,5.52,0.08), {"front":"metal"})
    geo.box((0.62,5.18,-0.18,1.02,5.42,0.18), {"front":"trim","top":"trim"})
    geo.box((0.67,5.12,-0.14,0.97,5.18,0.14), {"front":"sign"})
    model.mesh_node("OctagonalStreetLamp", geo, model.root)
    model.save("streetlight.glb")


def sidewalk():
    model = Gltf("TiledSidewalkSection", "coastal_uv_atlas.png")
    geo = Geometry()
    geo.box((-2.5,0,-5,2.5,0.16,5), {"top":"concrete","front":"concrete","side":"concrete"})
    model.mesh_node("ConcreteWalkway", geo, model.root)
    model.save("sidewalk.glb")


def curb():
    model = Gltf("StreetCurbSection", "coastal_uv_atlas.png")
    geo = Geometry()
    geo.box((-0.17,0,-5,0.17,0.24,5), {"front":"concrete","side":"trim","top":"trim"})
    model.mesh_node("RaisedCurb", geo, model.root)
    model.save("curb.glb")


def character():
    model = Gltf("ViceDalePedestrian", "character_uv_atlas.png")
    torso_geo = Geometry()
    torso_geo.box((-0.29,1.0,-0.16,0.29,1.78,0.16), {"front":"shirt","back":"shirt","side":"shirt","top":"shirt"})
    torso_geo.box((-0.12,0.0,-0.12,0.12,0.24,0.12), {"front":"skin","side":"skin","top":"skin"})
    torso_geo.box((-0.16,1.79,-0.16,0.16,2.22,0.16), {"front":"skin","back":"skin","side":"skin","top":"skin"})
    # Face inset: eyes, nose, and mouth are painted in the atlas UV region.
    torso_geo.quad([(-0.115,1.93,0.164),(0.115,1.93,0.164),(0.115,2.1,0.164),(-0.115,2.1,0.164)], "skin")
    model.mesh_node("TorsoNeckHead", torso_geo, model.root)

    for name, side in [("LeftLegPivot",-1),("RightLegPivot",1)]:
        pivot=model.node(name,model.root,[side*0.15,0.98,0])
        leg=Geometry()
        leg.box((-0.115,-0.48,-0.12,0.115,0.02,0.12),{"front":"pants","back":"pants","side":"pants","top":"pants"})
        leg.box((-0.12,-0.55,-0.2,0.12,-0.46,0.16),{"front":"wood","side":"wood","top":"wood"})
        model.mesh_node(name.replace("Pivot","Mesh"),leg,pivot)
    for name, side in [("LeftArmPivot",-1),("RightArmPivot",1)]:
        pivot=model.node(name,model.root,[side*0.37,1.67,0])
        arm=Geometry()
        arm.box((-0.11,-0.4,-0.12,0.11,0.08,0.12),{"front":"shirt","back":"shirt","side":"shirt","top":"shirt"})
        arm.box((-0.09,-0.49,-0.1,0.09,-0.38,0.1),{"front":"skin","side":"skin","top":"skin"})
        model.mesh_node(name.replace("Pivot","Mesh"),arm,pivot)
    model.save("player.glb")


def build_character_atlas():
    image = Image(ATLAS_W, ATLAS_H, (90, 90, 90, 255))
    for name in ("skin", "shirt", "pants", "wood", "stucco", "glass", "trim"):
        x, y, w, h = ATLAS[name]
        color = {
            "skin": (197,145,111,255), "shirt": (202,165,109,255),
            "pants": (72,91,87,255), "wood": (110,78,56,255),
            "stucco": (197,145,111,255), "glass": (197,145,111,255),
            "trim": (197,145,111,255),
        }[name]
        image.rect(x, y, w, h, color)
    x, y, w, h = ATLAS["skin"]
    image.rect(x+14,y+23,27,5,(46,39,35,255))
    image.rect(x+78,y+23,27,5,(46,39,35,255))
    image.line(x+39,y+72,x+92,y+72,(133,72,61,255),4)
    image.line(x+62,y+35,x+66,y+61,(154,102,77,255),2)
    sx, sy, sw, sh = ATLAS["shirt"]
    for xx in range(sx+7,sx+sw,14):
        image.line(xx,sy+4,xx,sy+sh-4,(227,201,148,255),2)
    image.rect(sx+5,sy+12,sw-10,5,(118,92,63,255))
    px, py, pw, ph = ATLAS["pants"]
    image.line(px+21,py+5,px+21,py+ph-4,(46,63,62,255),2)
    image.line(px+46,py+5,px+46,py+ph-4,(106,112,94,255),2)
    wx, wy, ww, wh = ATLAS["wood"]
    for i in range(5):
        image.line(wx+5,wy+12+i*20,wx+ww-5,wy+12+i*20,(155,116,80,255),2)
    image.save_png(os.path.join(TEXTURE_DIR,"character_uv_atlas.png"))


def main():
    os.makedirs(MODEL_DIR, exist_ok=True)
    os.makedirs(TEXTURE_DIR, exist_ok=True)
    build_coastal_atlas()
    build_character_atlas()
    for builder in [hotel, house, shop, palm, streetlight, sidewalk, curb, character]:
        builder()
    print("Built 8 UV-mapped GLB assets and 2 original PNG texture atlases.")


if __name__ == "__main__":
    main()
