#!/usr/bin/env python3
"""Build the independent Vice-Dale art-sample street models."""

import math
import os
import sys

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS_DIR)
sys.path.insert(0, TOOLS_DIR)

import build_art_assets as builder


SAMPLE_ROOT = os.path.join(ROOT, "assets", "art-sample")
MODEL_DIR = os.path.join(SAMPLE_ROOT, "models")
TEXTURE_DIR = os.path.join(SAMPLE_ROOT, "textures")

ATLAS = {
    "stucco": (0, 0, 256, 128),
    "brick": (256, 0, 512, 128),
    "asphalt": (0, 128, 256, 256),
    "sidewalk": (256, 128, 512, 256),
    "wood": (0, 256, 128, 384),
    "glass": (128, 256, 256, 384),
    "metal": (256, 256, 384, 384),
    "leaf": (384, 256, 512, 384),
    "skin": (0, 384, 256, 512),
    "shirt": (256, 384, 384, 512),
    "pants": (384, 384, 512, 512),
    "trim": (256, 256, 384, 384),
}

builder.ATLAS = ATLAS
builder.MODEL_DIR = MODEL_DIR
builder.TEXTURE_DIR = TEXTURE_DIR


def build_texture(name, image):
    os.makedirs(TEXTURE_DIR, exist_ok=True)
    image.save_png(os.path.join(TEXTURE_DIR, name))


def make_atlas():
    image = builder.Image(512, 512, (74, 82, 78, 255))
    image.rect(0, 0, 256, 128, (206, 188, 147, 255))
    for y in range(8, 128, 18):
        image.line(0, y, 255, y, (174, 155, 126, 255), 2)
    for x in range(24, 256, 48):
        image.line(x, 0, x + 2, 127, (225, 210, 176, 255), 1)
    for x, y in [(31, 42), (97, 71), (166, 29), (220, 96)]:
        image.circle(x, y, 2, (148, 132, 109, 255))

    image.rect(256, 0, 256, 128, (151, 98, 65, 255))
    for row in range(7):
        y = row * 18 + 4
        image.line(256, y, 511, y, (112, 73, 57, 255), 2)
        offset = 0 if row % 2 == 0 else 22
        for x in range(256 + offset, 512, 44):
            image.line(x, y, x, y + 17, (116, 76, 58, 255), 2)

    image.rect(0, 128, 256, 128, (67, 68, 65, 255))
    for i in range(420):
        x = (i * 73) % 256
        y = (i * 151) % 128
        shade = 58 + ((i * 29) % 44)
        image.rect(x, 128 + y, 1 + (i % 3), 1 + ((i % 2)), (shade, shade - 1, shade - 2, 255))
    for x, y, length in [(18, 168, 28), (84, 214, 19), (151, 173, 32), (204, 231, 18)]:
        image.line(x, y, x + length, y + 1, (36, 38, 37, 255), 2)

    image.rect(256, 128, 256, 128, (190, 180, 158, 255))
    for y in range(136, 256, 32):
        image.line(256, y, 511, y, (132, 125, 110, 255), 2)
    for x in range(288, 512, 32):
        image.line(x, 128, x, 255, (147, 139, 123, 255), 2)

    image.rect(0, 256, 128, 128, (105, 76, 52, 255))
    for y in range(264, 384, 20):
        image.line(0, y, 127, y, (137, 96, 61, 255), 2)

    image.rect(128, 256, 128, 128, (64, 112, 119, 255))
    image.rect(145, 270, 94, 100, (43, 78, 86, 255))
    image.rect(171, 270, 8, 100, (153, 167, 158, 255))

    image.rect(256, 256, 128, 128, (83, 91, 89, 255))
    for y in range(264, 384, 16):
        image.line(256, y, 383, y, (132, 137, 128, 255), 2)

    image.rect(384, 256, 128, 128, (70, 112, 57, 255))
    for y in range(264, 384, 12):
        image.line(384, y, 511, y + 4, (40, 78, 45, 255), 2)
    image.line(448, 256, 448, 383, (136, 154, 90, 255), 2)

    image.rect(0, 384, 256, 128, (184, 137, 104, 255))
    image.rect(44, 407, 22, 7, (44, 38, 34, 255))
    image.rect(190, 407, 22, 7, (44, 38, 34, 255))
    image.line(85, 459, 171, 459, (126, 68, 55, 255), 4)

    image.rect(256, 384, 128, 128, (209, 166, 112, 255))
    for x in range(264, 384, 16):
        image.line(x, 384, x, 511, (232, 197, 145, 255), 2)

    image.rect(384, 384, 128, 128, (56, 72, 75, 255))
    image.line(416, 384, 416, 511, (85, 96, 91, 255), 3)
    image.line(448, 384, 448, 511, (35, 54, 58, 255), 3)

    build_texture("coastal-art-atlas.png", image)


def cylinder(geo, cx, cy, cz, radius_bottom, radius_top, height, segments, material,
             axis="y", uv_segments=True):
    rings = [(cy, radius_bottom), (cy + height, radius_top)]
    for ring_index, (cy0, radius) in enumerate(rings):
        pass
    for side in range(segments):
        a0 = math.tau * side / segments
        a1 = math.tau * (side + 1) / segments
        if axis == "y":
            p0 = (cx + math.cos(a0) * radius_bottom, cy, cz + math.sin(a0) * radius_bottom)
            p1 = (cx + math.cos(a1) * radius_bottom, cy, cz + math.sin(a1) * radius_bottom)
            p2 = (cx + math.cos(a1) * radius_top, cy + height, cz + math.sin(a1) * radius_top)
            p3 = (cx + math.cos(a0) * radius_top, cy + height, cz + math.sin(a0) * radius_top)
        elif axis == "z":
            p0 = (cx + math.cos(a0) * radius_bottom, cy + math.sin(a0) * radius_bottom, cz)
            p1 = (cx + math.cos(a1) * radius_bottom, cy + math.sin(a1) * radius_bottom, cz)
            p2 = (cx + math.cos(a1) * radius_top, cy + math.sin(a1) * radius_top, cz + height)
            p3 = (cx + math.cos(a0) * radius_top, cy + math.sin(a0) * radius_top, cz + height)
        geo.quad([p0, p1, p2, p3], material)


def hotel():
    model = builder.Gltf("ArtSampleHotel", "coastal-art-atlas.png")
    geo = builder.Geometry()
    geo.box((-5.8, 0, -4.8, 5.8, 11.8, 4.8), {
        "front": "stucco", "back": "stucco", "side": "stucco", "top": "brick"
    })
    # Stepped Art-Deco crown and broad recessed entrance.
    geo.box((-6.2, 10.9, -5.2, 6.2, 12.3, 5.2), {"front": "stucco", "side": "stucco", "top": "brick"})
    geo.box((-4.8, 12.3, -4.3, 4.8, 13.2, 4.3), {"front": "stucco", "side": "stucco", "top": "brick"})
    geo.box((-1.6, 0.1, 4.82, 1.6, 4.0, 5.25), {"front": "wood", "side": "wood", "top": "wood"})
    geo.box((-1.18, 0.2, 5.27, 1.18, 3.45, 5.36), {"front": "glass", "side": "glass"})
    cylinder(geo, 0, 0.1, 5.55, 0.11, 0.11, 4.0, 8, "metal")
    for floor_y in (4.7, 7.0, 9.1):
        geo.box((-6.05, floor_y - 0.18, 4.86, 6.05, floor_y, 5.42),
                {"front": "sidewalk", "side": "sidewalk", "top": "sidewalk"})
        for x in (-4.5, -2.25, 0, 2.25, 4.5):
            geo.box((x - 0.72, floor_y + 0.18, 5.02, x + 0.72, floor_y + 1.72, 5.28),
                    {"front": "stucco", "side": "stucco", "top": "stucco"})
            geo.box((x - 0.48, floor_y + 0.28, 5.29, x + 0.48, floor_y + 1.62, 5.36),
                    {"front": "glass", "side": "glass"})
            geo.box((x - 0.82, floor_y - 0.04, 5.38, x + 0.82, floor_y + 0.08, 5.85),
                    {"front": "metal", "side": "metal", "top": "metal"})
        for x in range(-54, 55, 9):
            geo.box((x / 10 - 0.025, floor_y + 0.08, 5.78,
                     x / 10 + 0.025, floor_y + 0.62, 5.82),
                    {"front": "metal", "side": "metal"})
    model.mesh_node("ArtDecoHotelShell", geo, model.root)
    model.save("sample_hotel.glb")


def house():
    model = builder.Gltf("ArtSampleHouse", "coastal-art-atlas.png")
    geo = builder.Geometry()
    geo.box((-4.7, 0, -3.8, 4.7, 5.4, 3.8),
            {"front": "stucco", "back": "stucco", "side": "stucco", "top": "brick"})
    # Triangular gables and sloped roof planes.
    geo.triangle([(-4.7, 5.4, 3.82), (4.7, 5.4, 3.82), (0, 7.35, 3.82)], "stucco")
    geo.triangle([(4.7, 5.4, -3.82), (-4.7, 5.4, -3.82), (0, 7.35, -3.82)], "stucco")
    geo.quad([(-5.2, 5.42, -4.15), (0, 7.45, -4.15), (0, 7.45, 4.15), (-5.2, 5.42, 4.15)], "brick")
    geo.quad([(0, 7.45, -4.15), (5.2, 5.42, -4.15), (5.2, 5.42, 4.15), (0, 7.45, 4.15)], "brick")
    geo.box((-4.1, 0.15, 3.82, 4.1, 0.34, 6.0), {"front": "sidewalk", "top": "sidewalk"})
    for x in (-3.5, 3.5):
        cylinder(geo, x, 0.35, 5.15, 0.13, 0.13, 3.5, 10, "wood")
        geo.box((x - 0.85, 1.2, 3.86, x + 0.85, 3.45, 4.05),
                {"front": "stucco", "side": "stucco", "top": "stucco"})
        geo.box((x - 0.62, 1.45, 4.07, x + 0.62, 3.25, 4.14),
                {"front": "glass", "side": "glass"})
        for shutter_x in (x - 0.78, x + 0.78):
            geo.box((shutter_x - 0.11, 1.25, 4.12, shutter_x + 0.11, 3.48, 4.22),
                    {"front": "wood", "side": "wood"})
    geo.box((-0.72, 0.15, 3.86, 0.72, 2.55, 4.05), {"front": "wood", "side": "wood"})
    model.mesh_node("ClapboardCoastalHouse", geo, model.root)
    model.save("sample_house.glb")


def shop():
    model = builder.Gltf("ArtSampleShop", "coastal-art-atlas.png")
    geo = builder.Geometry()
    geo.box((-5.4, 0, -4.4, 5.4, 7.8, 4.4),
            {"front": "stucco", "back": "stucco", "side": "brick", "top": "brick"})
    geo.box((-5.55, 7.8, -4.55, 5.55, 8.35, 4.55), {"front": "stucco", "side": "stucco", "top": "brick"})
    geo.box((-4.9, 0.12, 4.42, 4.9, 3.25, 4.62),
            {"front": "glass", "side": "glass", "top": "glass"})
    for x in (-4.95, -2.45, 0, 2.45, 4.95):
        geo.box((x - 0.12, 0.05, 4.58, x + 0.12, 3.55, 4.82),
                {"front": "stucco", "side": "stucco"})
    geo.box((2.15, 0.08, 4.82, 3.15, 2.65, 4.93), {"front": "wood", "side": "wood"})
    # Canopy with alternating old-store fabric tones.
    geo.quad([(-5.15, 4.05, 4.55), (5.15, 4.05, 4.55),
              (4.55, 3.55, 5.45), (-4.55, 3.55, 5.45)], "wood")
    for x in (-4.3, -2.15, 0, 2.15, 4.3):
        geo.box((x - 0.66, 3.95, 5.42, x + 0.66, 4.08, 5.52),
                {"front": "shirt", "side": "shirt"})
    for y in (4.55, 6.1):
        for x in (-3.8, -1.25, 1.25, 3.8):
            geo.box((x - 0.62, y, 4.46, x + 0.62, y + 1.15, 4.58),
                    {"front": "stucco", "side": "stucco"})
            geo.box((x - 0.42, y + 0.12, 4.59, x + 0.42, y + 0.98, 4.66),
                    {"front": "glass", "side": "glass"})
    model.mesh_node("MiamiCornerShop", geo, model.root)
    model.save("sample_shop.glb")


def palm():
    model = builder.Gltf("ArtSamplePalm", "coastal-art-atlas.png")
    trunk = builder.Geometry()
    segments = 10
    for i in range(segments):
        y0, y1 = i * 0.58, (i + 1) * 0.58
        radius0 = 0.38 - i * 0.018
        radius1 = 0.38 - (i + 1) * 0.018
        center0 = 0.12 * i / segments
        center1 = 0.12 * (i + 1) / segments
        cylinder(trunk, center0, y0, 0, radius0, radius1, y1 - y0, 10, "wood")
    model.mesh_node("NaturalPalmTrunk", trunk, model.root)

    fronds = builder.Geometry()
    for leaf_index in range(12):
        angle = math.tau * leaf_index / 12
        dx, dz = math.cos(angle), math.sin(angle)
        side_x, side_z = -dz, dx
        crown = (0.12, 5.9, 0)
        mid = (0.12 + dx * 1.55, 5.62, dz * 1.55)
        tip = (0.12 + dx * 3.1, 4.95, dz * 3.1)
        left = (mid[0] + side_x * 0.48, mid[1] - 0.12, mid[2] + side_z * 0.48)
        right = (mid[0] - side_x * 0.48, mid[1] - 0.12, mid[2] - side_z * 0.48)
        fronds.triangle([crown, left, mid], "leaf")
        fronds.triangle([crown, mid, right], "leaf")
        fronds.triangle([left, tip, mid], "leaf")
        fronds.triangle([right, mid, tip], "leaf")
    model.mesh_node("PalmFrondCrown", fronds, model.root)
    model.save("sample_palm.glb")


def player():
    model = builder.Gltf("ArtSamplePlayer", "coastal-art-atlas.png")
    geo = builder.Geometry()
    # Natural proportions: head, neck, tapered torso, bent limb silhouettes.
    cylinder(geo, 0, 1.03, 0, 0.30, 0.38, 0.72, 12, "shirt")
    cylinder(geo, 0, 1.75, 0, 0.18, 0.22, 0.18, 10, "skin")
    cylinder(geo, 0, 1.93, 0, 0.24, 0.25, 0.42, 12, "skin")
    cylinder(geo, 0, 2.31, 0.02, 0.19, 0.19, 0.08, 12, "wood")
    for side in (-1, 1):
        cylinder(geo, side * 0.43, 1.45, 0, 0.10, 0.13, 0.60, 10, "skin")
        cylinder(geo, side * 0.15, 0.28, 0, 0.13, 0.16, 0.75, 10, "pants")
        geo.box((side * 0.15 - 0.14, 0.01, -0.20,
                 side * 0.15 + 0.14, 0.12, 0.24),
                {"front": "wood", "side": "wood", "top": "wood"})
    model.mesh_node("HumanPedestrian", geo, model.root)
    model.save("sample_player.glb")


def road():
    model = builder.Gltf("ArtSampleRoad", "coastal-art-atlas.png")
    geo = builder.Geometry()
    geo.box((-5.5, -0.02, -18, 5.5, 0.02, 18),
            {"front": "asphalt", "back": "asphalt", "side": "asphalt", "top": "asphalt"})
    for z in range(-16, 17, 8):
        geo.box((-0.06, 0.026, z - 2.2, 0.06, 0.028, z + 1.8),
                {"front": "sidewalk", "side": "sidewalk", "top": "sidewalk"})
    model.mesh_node("WornAsphaltSegment", geo, model.root)
    model.save("sample_road.glb")


def main():
    os.makedirs(MODEL_DIR, exist_ok=True)
    os.makedirs(TEXTURE_DIR, exist_ok=True)
    make_atlas()
    hotel()
    house()
    shop()
    palm()
    player()
    road()
    print("Built 6 independent art-sample GLBs and 1 original 512px texture atlas.")


if __name__ == "__main__":
    main()
