# De Blender al juego

[English](models.md) · **Español**

La mano y las armas están modeladas en Blender, pero el juego no carga ningún archivo 3D. Un script convierte cada modelo en listas de números, y esas listas forman parte del código.

```
models/weapons.blend  →  scripts/export-models.py  →  src/models.ts  →  src/arms.ts
      Blender              Python dentro de Blender      números         geometría de three.js
```

Un modelo de colores planos solo necesita dos cosas: una lista de puntos y otra que diga qué tres puntos forman cada triángulo.

## 1. Sacar los números

Blender incluye Python, y desde ahí se puede leer cualquier modelo. Para verlo, abre la pestaña **Scripting**, selecciona un objeto en Modo Objeto y escribe en la consola:

```python
[v.co[:] for v in bpy.context.object.data.vertices]
```

[`scripts/export-models.py`](../scripts/export-models.py) hace lo mismo con todos los modelos y, además:

- **Parte las caras en triángulos**, que es lo que dibuja la tarjeta gráfica (`calc_loop_triangles`).
- **Aplica la escala, el giro y los modificadores**, para que el resultado sea lo que se ve en Blender (`matrix_world` y `evaluated_get`).
- **Mueve el origen al centro del puño.** Así la mano y las armas encajan sin ajustar nada.
- **Cambia los ejes.** En Blender «arriba» es Z; en three.js es Y.
- **Agrupa los triángulos por material**, para poder pintar cada parte de un color.

| En Blender | En el juego | Qué es |
| --- | --- | --- |
| +X | +Y | Hacia la punta de la hoja |
| −Y | −Z | Hacia delante, donde apuntan los dedos |
| +Z | +X | El dorso de la mano |

## 2. Guardarlos

El resultado es [`src/models.ts`](../src/models.ts). Simplificado:

```ts
export const dagger = {
  positions: [-0.0134, -0.1035, -0.0153, /* … */], // x, y, z de cada punto
  parts: { Iron: [56, 17, 21, /* … */] },          // un triángulo: los puntos 56, 17 y 21
}
```

Es un archivo generado: no se edita a mano.

## 3. Dibujarlos

En [`src/arms.ts`](../src/arms.ts), `build()` mete esas listas en una `BufferGeometry` de three.js, con un grupo por material. Los colores no salen de Blender: `MATERIALS` y `ARMS` asignan uno a cada nombre de material. Por eso los cuatro héroes comparten la misma mano con distinta piel y distinto brazal.

En ese archivo también se hacen los retoques por código: afinar la hoja de la daga, tensar la cuerda del arco y doblar la muñeca.

## Cambiar un modelo

1. Edita `models/weapons.blend`. Cada modelo es un solo objeto, y los nombres que busca el script están en `OBJECTS`.
2. Vuelve a generar los números desde la carpeta del proyecto. En PowerShell, con la ruta de tu versión de Blender:

   ```powershell
   & "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup --disable-autoexec models/weapons.blend --python-exit-code 1 -P scripts/export-models.py
   ```

   `-b` abre Blender sin ventana y `--disable-autoexec` impide que se ejecuten scripts guardados dentro del `.blend`. El modelo no se modifica.
3. Si has añadido un material, dale un color en `MATERIALS`, o en los cuatro héroes de `ARMS` si es del brazo.
4. Comprueba el resultado con `npm run dev`.

Antes de publicar un `.blend`, ten en cuenta que puede guardar rutas de tu ordenador, con tu nombre de usuario. Suele estar comprimido, así que una búsqueda de texto normal no las encuentra.

## ¿Por qué no glTF?

Lo habitual es exportar a glTF (`.glb`) y cargarlo con `GLTFLoader`. Es la mejor opción si hay texturas, huesos o animaciones. Aquí son ocho piezas pequeñas de colores planos: como código no hace falta cargador ni otra descarga, y es fácil deformarlas por programa.
