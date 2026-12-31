"""Convierte el .blend de las armas en src/models.ts, sin cargadores ni archivos aparte.

blender -b --factory-startup --disable-autoexec models/weapons.blend --python-exit-code 1 -P scripts/export-models.py

Ejes: en Blender el filo apunta a +X, los dedos a -Y y el dorso a +Z.
En el juego la empuñadura es vertical (+Y), se mira hacia -Z y el dorso queda a la derecha (+X).
El origen es el centro del agarre.
"""
import json
import os

import bpy

GRIP = (0.0, -0.3557, -0.0248)
OBJECTS = {
    "hand": "RightHand.Sized",
    "sword": "Sword",
    "dagger": "Dagger",
    "bow": "Bow",
    "ropeRelaxed": "BowRopeRelax",
    "ropeDrawn": "BowRopeTensed",
    "arrow": "Arrow",
    "staff": "StaffIcosphere",
}

depsgraph = bpy.context.evaluated_depsgraph_get()
models = {}
for name, source in OBJECTS.items():
    obj = bpy.data.objects[source]
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    mesh.calc_loop_triangles()
    positions = []
    for vertex in mesh.vertices:
        x, y, z = obj.matrix_world @ vertex.co
        positions += [round(z - GRIP[2], 4), round(x - GRIP[0], 4), round(y - GRIP[1], 4)]
    parts = {}
    for triangle in mesh.loop_triangles:
        material = evaluated.material_slots[triangle.material_index].material.name
        parts.setdefault(material, []).extend(triangle.vertices)
    models[name] = {"positions": positions, "parts": parts}
    print(name, len(mesh.vertices), "vertices", {k: len(v) // 3 for k, v in parts.items()})
    evaluated.to_mesh_clear()

target = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "models.ts")
with open(target, "w", encoding="utf-8", newline="\n") as file:
    file.write("// Generado por scripts/export-models.py a partir del modelo de Blender. No editar a mano.\n")
    file.write("export type Model = { positions: number[]; parts: Record<string, number[]> }\n\n")
    for name, model in models.items():
        file.write(f"export const {name}: Model = {json.dumps(model, separators=(',', ':'))}\n")
