import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

/* responde con cada paso en orden: un código HTTP o un error de red */
async function call(...steps) {
  let calls = 0;
  const { context, run } = load({
    fetch: async (url, options) => {
      assert.ok(options.signal, "toda llamada lleva tiempo límite");
      const step = steps[Math.min(calls++, steps.length - 1)];
      if (step instanceof Error) throw step;
      return new Response(JSON.stringify([1]), { status: step });
    },
  });
  run(`globalThis.done=getJSON("u").then(v=>({v}),e=>({e:e.message}))`);
  return { ...(await context.done), calls };
}

test("reintenta un fallo de red o del servidor", async () => {
  assert.equal((await call(new TypeError("red"), 503, 200)).calls, 3);
});
test("se rinde tras 3 intentos", async () => {
  const r = await call(500);
  assert.equal(r.calls, 3);
  assert.match(r.e, /500/);
});
test("no reintenta un error de la petición", async () => {
  assert.equal((await call(404)).calls, 1);
});
test("si la API limita, espera y lo explica", async () => {
  assert.match((await call(429)).e, /limitando/);
});
