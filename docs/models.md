# From Blender to the game

**English** · [Español](models.es.md)

The hand and the weapons are modelled in Blender, but the game doesn't load any 3D files. A script turns each model into lists of numbers, and those lists are part of the code.

```
models/weapons.blend  →  scripts/export-models.py  →  src/models.ts  →  src/arms.ts
      Blender               Python inside Blender        numbers        three.js geometry
```

A flat-coloured model only needs two things: a list of points, and a list saying which three points make up each triangle.

## 1. Getting the numbers out

Blender ships with Python, which can read any model. To see it for yourself, open the **Scripting** tab, select an object in Object Mode and type this in the console:

```python
[v.co[:] for v in bpy.context.object.data.vertices]
```

[`scripts/export-models.py`](../scripts/export-models.py) does the same for every model, and also:

- **Splits the faces into triangles**, which is what the graphics card draws (`calc_loop_triangles`).
- **Applies scale, rotation and modifiers**, so the result is what you see in Blender (`matrix_world` and `evaluated_get`).
- **Moves the origin to the centre of the fist.** The hand and the weapons then fit together with no adjustments.
- **Swaps the axes.** "Up" is Z in Blender and Y in three.js.
- **Groups the triangles by material**, so each part can have its own colour.

| In Blender | In the game | What it is |
| --- | --- | --- |
| +X | +Y | Towards the tip of the blade |
| −Y | −Z | Forward, where the fingers point |
| +Z | +X | The back of the hand |

## 2. Storing them

The result is [`src/models.ts`](../src/models.ts). Simplified:

```ts
export const dagger = {
  positions: [-0.0134, -0.1035, -0.0153, /* … */], // x, y, z of each point
  parts: { Iron: [56, 17, 21, /* … */] },          // one triangle: points 56, 17 and 21
}
```

It is a generated file, so don't edit it by hand.

## 3. Drawing them

In [`src/arms.ts`](../src/arms.ts), `build()` puts those lists into a three.js `BufferGeometry`, with one group per material. The colours don't come from Blender: `MATERIALS` and `ARMS` assign one to each material name. That is how the four heroes share the same hand with different skin and bracers.

The same file makes the adjustments done in code: slimming the dagger's blade, drawing the bowstring and bending the wrist.

## Changing a model

1. Edit `models/weapons.blend`. Each model is a single object, and the names the script looks for are listed in `OBJECTS`.
2. Generate the numbers again from the project folder. In PowerShell, using the path of your Blender version:

   ```powershell
   & "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup --disable-autoexec models/weapons.blend --python-exit-code 1 -P scripts/export-models.py
   ```

   `-b` runs Blender without a window, and `--disable-autoexec` stops any scripts saved inside the `.blend` from running. The model itself is not modified.
3. If you added a material, give it a colour in `MATERIALS`, or in all four heroes in `ARMS` if it belongs to the arm.
4. Check the result with `npm run dev`.

Before publishing a `.blend`, bear in mind that it can contain paths from your computer, including your username. The file is usually compressed, so an ordinary text search won't find them.

## Why not glTF?

The usual approach is to export to glTF (`.glb`) and load it with `GLTFLoader`. It is the better choice when there are textures, bones or animations. Here there are eight small, flat-coloured pieces: as code they need no loader and no extra download, and they are easy to reshape programmatically.
