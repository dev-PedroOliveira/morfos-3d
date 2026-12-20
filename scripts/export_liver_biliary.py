"""
Extracts and builds the Liver, Gallbladder & Biliary Tree specimen (liver_biliary)
from Z-Anatomy Startup.blend with wet organic PBR materials (Netter/Sobotta palette).

Usage (Blender 5.3 headless):
  blender -b <path/to/Startup.blend> --python scripts/export_liver_biliary.py -- <output_raw.glb>
"""

import sys
import os
import bpy
import bmesh
from mathutils import Vector

TARGET_OBJECTS = [
    ("Liver", "liver", True),
    ("Gallbladder", "gallbladder", True),
    ("Bile duct", "bile_duct", False),
    ("Hepatic portal vein", "portal_vein", False),
    ("Common hepatic artery", "hepatic_artery", False),
    ("Proper hepatic artery", "hepatic_artery", False),
    ("Hepatic veins", "hepatic_veins", False),
    ("Inferior vena cava (abdominal part)", "ivc", False),
    ("Inferior vena cava (thoracic part)", "ivc", False),
    ("Cystic node", "cystic_node", False),
]

# Hex colors (sRGB) + PBR parameters (Netter/Sobotta palette)
MATERIAL_SPECS = {
    "liver": {"hex": "#6e2020", "roughness": 0.24, "coat": 0.25},
    "gallbladder": {"hex": "#3b7a38", "roughness": 0.26, "coat": 0.20},
    "bile_duct": {"hex": "#5da844", "roughness": 0.28, "coat": 0.15},
    "portal_vein": {"hex": "#65479c", "roughness": 0.28, "coat": 0.15},
    "hepatic_artery": {"hex": "#cf272d", "roughness": 0.24, "coat": 0.20},
    "hepatic_veins": {"hex": "#2c62ab", "roughness": 0.28, "coat": 0.15},
    "ivc": {"hex": "#2c62ab", "roughness": 0.28, "coat": 0.15},
    "cystic_node": {"hex": "#c9a646", "roughness": 0.35, "coat": 0.10},
}

# Retrohepatic IVC Z clipping bounds (world meters in Z-Anatomy Startup.blend)
# Keep retrohepatic segment + hepatic vein confluence without occluding the porta hepatis below
IVC_Z_MIN = 1.158
IVC_Z_MAX = 1.272


def srgb_to_linear(c: float) -> float:
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(hex_str: str):
    h = hex_str.lstrip("#")
    r = srgb_to_linear(int(h[0:2], 16) / 255.0)
    g = srgb_to_linear(int(h[2:4], 16) / 255.0)
    b = srgb_to_linear(int(h[4:6], 16) / 255.0)
    return (r, g, b, 1.0)


def create_pbr_material(mat_key: str):
    spec = MATERIAL_SPECS[mat_key]
    mat = bpy.data.materials.new(name=f"mat_{mat_key}")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = hex_to_linear_rgba(spec["hex"])
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = spec["roughness"]
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = spec["coat"]
    if "Coat Roughness" in bsdf.inputs:
        bsdf.inputs["Coat Roughness"].default_value = 0.12
    return mat


def bisect_mesh_z(mesh_obj, z_min: float, z_max: float):
    bm = bmesh.new()
    bm.from_mesh(mesh_obj.data)
    mat_w = mesh_obj.matrix_world
    mat_inv = mat_w.inverted()

    # Transform to world space for clean Z-plane clipping
    bmesh.ops.transform(bm, matrix=mat_w, verts=bm.verts)

    geom_all = list(bm.verts) + list(bm.edges) + list(bm.faces)
    bmesh.ops.bisect_plane(
        bm,
        geom=geom_all,
        plane_co=Vector((0.0, 0.0, z_min)),
        plane_no=Vector((0.0, 0.0, 1.0)),
        clear_inner=True,
        clear_outer=False,
    )

    geom_all = list(bm.verts) + list(bm.edges) + list(bm.faces)
    bmesh.ops.bisect_plane(
        bm,
        geom=geom_all,
        plane_co=Vector((0.0, 0.0, z_max)),
        plane_no=Vector((0.0, 0.0, -1.0)),
        clear_inner=True,
        clear_outer=False,
    )

    bmesh.ops.transform(bm, matrix=mat_inv, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh_obj.data)
    bm.free()
    mesh_obj.data.update()


def main():
    argv = sys.argv
    if "--" not in argv or len(argv) <= argv.index("--") + 1:
        raise SystemExit("Missing output .glb path after '--'")
    out_path = os.path.abspath(argv[argv.index("--") + 1])
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    # Create a clean collection for the extracted specimen
    export_col = bpy.data.collections.new("LiverBiliaryExport")
    bpy.context.scene.collection.children.link(export_col)

    materials = {key: create_pbr_material(key) for key in MATERIAL_SPECS}
    depsgraph = bpy.context.evaluated_depsgraph_get()
    exported_objs = []

    for obj_name, mat_key, apply_subsurf in TARGET_OBJECTS:
        src = bpy.data.objects.get(obj_name)
        if src is None:
            print(f"[WARN] Object not found in blend: {obj_name}")
            continue

        # Smooth curve bevels before evaluation
        if src.type == "CURVE":
            src.data.resolution_u = max(src.data.resolution_u, 16)
            src.data.bevel_resolution = max(src.data.bevel_resolution, 6)
            depsgraph.update()

        eval_obj = src.evaluated_get(depsgraph)
        mesh_data = bpy.data.meshes.new_from_object(
            eval_obj, preserve_all_data_layers=False, depsgraph=depsgraph
        )
        mesh_data.name = f"{obj_name}_mesh"

        new_obj = bpy.data.objects.new(obj_name, mesh_data)
        new_obj.matrix_world = src.matrix_world.copy()
        export_col.objects.link(new_obj)

        # Clip retrohepatic IVC to keep specimen compact
        if mat_key == "ivc":
            bisect_mesh_z(new_obj, IVC_Z_MIN, IVC_Z_MAX)

        # Optional 1-level Catmull-Clark subsurf for smooth organic silhouettes
        if apply_subsurf:
            sub = new_obj.modifiers.new(name="Subsurf", type="SUBSURF")
            sub.levels = 1
            sub.render_levels = 1
            depsgraph.update()
            eval_sub = new_obj.evaluated_get(depsgraph)
            sub_mesh = bpy.data.meshes.new_from_object(
                eval_sub, preserve_all_data_layers=False, depsgraph=depsgraph
            )
            old_mesh = new_obj.data
            new_obj.modifiers.clear()
            new_obj.data = sub_mesh
            bpy.data.meshes.remove(old_mesh)

        # Recalculate outward normals and enforce smooth shading
        bm = bmesh.new()
        bm.from_mesh(new_obj.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for face in bm.faces:
            face.smooth = True
        bm.to_mesh(new_obj.data)
        bm.free()
        new_obj.data.update()

        # Assign clean wet PBR material
        new_obj.data.materials.clear()
        new_obj.data.materials.append(materials[mat_key])

        exported_objs.append(new_obj)
        print(
            f"[OK] {obj_name:40s} | mat={mat_key:15s} | polys={len(new_obj.data.polygons)}"
        )

    # Select only our exported objects and export GLB
    bpy.ops.object.select_all(action="DESELECT")
    for obj in exported_objs:
        obj.select_set(True)
    if exported_objs:
        bpy.context.view_layer.objects.active = exported_objs[0]

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_yup=True,
    )
    print(f"Exported {len(exported_objs)} objects to {out_path}")


if __name__ == "__main__":
    main()
