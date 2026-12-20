"""
Decimates the high-density Oesophageal & Stomach Disease GLB (3M tris -> ~160k tris)
in Blender 5.3 while preserving vertex colors (COLOR_0), smooth shading, and materials.

Usage:
  blender -b --factory-startup --python scripts/decimate_stomach.py -- <input.glb> <output.glb>
"""

import sys
import os
import bpy

DECIMATE_RATIO = 0.055
MIN_POLYS_TO_DECIMATE = 500


def main():
    argv = sys.argv
    if "--" not in argv or len(argv) <= argv.index("--") + 2:
        raise SystemExit("Usage: blender -b --factory-startup --python scripts/decimate_stomach.py -- <in.glb> <out.glb>")

    idx = argv.index("--")
    in_path = os.path.abspath(argv[idx + 1])
    out_path = os.path.abspath(argv[idx + 2])
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    # Clear default startup scene
    bpy.ops.wm.read_factory_settings(use_empty=True)

    print(f"Importing {in_path}...")
    bpy.ops.import_scene.gltf(filepath=in_path)

    total_before = 0
    total_after = 0
    mesh_count = 0
    color_attr_count = 0

    for obj in bpy.data.objects:
        if obj.type != "MESH" or obj.data is None:
            continue
        mesh_count += 1
        polys_before = len(obj.data.polygons)
        total_before += polys_before

        if hasattr(obj.data, "color_attributes") and len(obj.data.color_attributes) > 0:
            color_attr_count += 1

        if polys_before >= MIN_POLYS_TO_DECIMATE:
            mod = obj.modifiers.new(name="Decimate", type="DECIMATE")
            mod.decimate_type = "COLLAPSE"
            mod.ratio = DECIMATE_RATIO
            mod.use_collapse_triangulate = True

        # Ensure smooth shading on all faces
        if len(obj.data.polygons) > 0:
            obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
            obj.data.update()

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for obj in bpy.data.objects:
        if obj.type != "MESH" or obj.data is None:
            continue
        eval_obj = obj.evaluated_get(depsgraph)
        eval_mesh = eval_obj.to_mesh()
        total_after += len(eval_mesh.polygons)
        eval_obj.to_mesh_clear()

    print(
        f"Meshes: {mesh_count} (with color_attributes: {color_attr_count}) | "
        f"Polys before: {total_before:,} -> after decimate: {total_after:,}"
    )

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_vertex_color="MATERIAL",
        export_yup=True,
    )
    print(f"Exported decimated GLB to {out_path}")


if __name__ == "__main__":
    main()
