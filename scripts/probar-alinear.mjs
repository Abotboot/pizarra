// Pruebas de «Alinear y repartir» (Plan 13, components/formas/alinear.ts). Se
// lanzan con `npm run probar:alinear`:
//   node --experimental-strip-types --test scripts/probar-alinear.mjs
//
// Si algo de esto falla, el botón sale cuando no debe (y movería algo
// bloqueado o un grupo) o no sale cuando sí.

import assert from "node:assert/strict";
import { test } from "node:test";
import { ALINEAR, REPARTIR, puedeAlinear, unidades } from "../components/formas/alinear.ts";

const forma = (id, extra = {}) => ({ id, type: "rectangle", ...extra });

test("alinear con 2, repartir con 3", () => {
  assert.deepEqual(puedeAlinear([forma("a")], false), { alinear: false, repartir: false });
  assert.deepEqual(puedeAlinear([forma("a"), forma("b")], false), { alinear: true, repartir: false });
  assert.deepEqual(puedeAlinear([forma("a"), forma("b"), forma("c")], false), { alinear: true, repartir: true });
});

test("un grupo invisible cuenta como una cosa", () => {
  const g = { groupIds: ["g1"] };
  assert.equal(unidades([forma("a", g), forma("b", g)]), 1);
  assert.deepEqual(puedeAlinear([forma("a", g), forma("b", g)], false), { alinear: false, repartir: false });
  assert.deepEqual(puedeAlinear([forma("a", g), forma("b", g), forma("c")], false), { alinear: true, repartir: false });
  // grupos dentro de grupos: cuenta el de fuera (el último)
  assert.equal(unidades([forma("a", { groupIds: ["dentro", "fuera"] }), forma("b", { groupIds: ["fuera"] })]), 1);
});

test("nunca con un grupo de la Pizarra, algo bloqueado o escribiendo", () => {
  const tres = [forma("a"), forma("b"), forma("c")];
  assert.deepEqual(puedeAlinear([...tres, { id: "m", type: "frame" }], false), { alinear: false, repartir: false });
  assert.deepEqual(puedeAlinear([...tres, { id: "m", type: "magicframe" }], false), { alinear: false, repartir: false });
  assert.deepEqual(puedeAlinear([forma("a"), forma("b", { locked: true }), forma("c")], false), {
    alinear: false,
    repartir: false,
  });
  assert.deepEqual(puedeAlinear(tres, true), { alinear: false, repartir: false });
});

test("las 8 acciones, las de Excalidraw", () => {
  assert.deepEqual(
    [...ALINEAR, ...REPARTIR].map(([a]) => a),
    [
      "alignLeft",
      "alignHorizontallyCentered",
      "alignRight",
      "alignTop",
      "alignVerticallyCentered",
      "alignBottom",
      "distributeHorizontally",
      "distributeVertically",
    ],
  );
});
