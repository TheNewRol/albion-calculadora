import test from "node:test";
import assert from "node:assert/strict";
import { load, market } from "./load.mjs";

const LEATHER = `recipes("refine","Cuero").find(r=>r.t===4&&!r.e)`;
const price = (id) => (id === "T4_LEATHER" ? 900 : 100);

test("los datos del juego traen recetas de todas las actividades", () => {
  const { run } = load();
  for (const m of ["refine", "craft", "enchant", "artifact", "farm", "fish"])
    assert.ok(run(`D.R.filter(r=>r.m==="${m}").length`) > 0, m);
});

test("beneficio de refinar cuero: coste con retorno, tasa e impuesto", async () => {
  const { run, context } = load({ fetch: market(price) });
  run(`globalThis.done=loadPrices(idsOf([${LEATHER}]))`);
  await context.done;
  const r = run(LEATHER);
  const c = run(`calc(${LEATHER})`);
  const buy = (id) => run(`buyP("${id}").p`) * 1.025;
  const inputs = r.i.reduce((sum, [id, n, ret]) => sum + buy(id) * n * (ret ? 1 - 0.367 : 1), 0);
  assert.ok(Math.abs(c.cost - (inputs + r.v * 0.1125 * 3.6) / r.q) < 1e-6);
  assert.ok(Math.abs(c.profit - (c.sale * (1 - 0.08 - 0.025) - c.cost)) < 1e-6);
});

test("con lo que ya tienes no hace falta comprarlo, pero cuenta como gasto", () => {
  const { run } = load();
  const ids = run(`${LEATHER}.i.map(x=>x[0])`);
  run(`STOCK=${JSON.stringify(Object.fromEntries(ids.map((id) => [id, 1000])))}`);
  const c = run(`compute(${LEATHER},10,{sale:900,${ids.map((id) => `"${id}":100`)}})`);
  assert.equal(c.total, 0);
  assert.ok(c.owned > 0);
  assert.ok(run(`maxFromStock(${LEATHER})`) >= 10);
});

test("un precio disparado se recorta al 120 % del precio normal", () => {
  const { run } = load();
  run(`P={X:{at:1,c:{Martlock:{sell_price_min:500,sell_price_min_date:new Date().toISOString().slice(0,19)}}}}`);
  run(`H={X:{Martlock:{n:20,med:100,vol:50}}}`);
  assert.deepEqual(run(`[sellP("X").p, sellP("X").raw]`), [120, 499]);
});

test("el plan propone como mucho 3 rutas rentables y distintas", async () => {
  const { run, context } = load({ fetch: market(price) });
  run(`globalThis.done=planRoutes()`);
  await context.done;
  const routes = run("routes");
  assert.ok(routes.length >= 1 && routes.length <= 3);
  assert.equal(new Set(routes.map((r) => r.fam)).size, routes.length);
  for (const r of routes) assert.ok(r.gain > 0 && r.spend <= 1000000, r.title);
});

test("lo guardado roto en el navegador no rompe la app", () => {
  const { run } = load({ storage: { "albion-ops": "{mal", "albion-cfg": "[1]", "albion-stock": "null" } });
  assert.deepEqual(run("[OPS, S.tier, STOCK]"), [[], 4, {}]);
});

test("Mi personaje: guardar y volver a cargar da lo mismo", () => {
  const { run } = load();
  assert.equal(run(`loadCfgText(JSON.stringify({version:1,refinado:{Cuero:{tier:5,maestria:30}}}))`), true);
  const out = run("skillsToCfg()");
  assert.equal(out.refinado.Cuero.tier, 5);
  assert.equal(run(`loadCfgText(${JSON.stringify(JSON.stringify(out))})`), true);
  assert.deepEqual(run("skillsToCfg()"), out);
});

test("Mi personaje: un archivo con errores o de otra versión no cambia nada", () => {
  const { run } = load();
  run(`loadCfgText(JSON.stringify({fabricacion:{Arcos:{maestria:30}}}))`);
  for (const bad of [{ fabricacion: { Arcos: { maestria: 500 } } }, { version: 2, refinado: {} }, {}])
    assert.equal(run(`loadCfgText(${JSON.stringify(JSON.stringify(bad))})`), false, JSON.stringify(bad));
  assert.equal(run("SK.m.bow"), 30);
});

test("el archivo de ejemplo se puede cargar", async () => {
  const { readFileSync } = await import("node:fs");
  const text = readFileSync(new URL("../personaje.example.json", import.meta.url), "utf8");
  const { run } = load();
  assert.equal(run(`loadCfgText(${JSON.stringify(text)})`), true, run("pjNote"));
});

test("mis operaciones: beneficio real de la parte vendida", () => {
  const { run, storage } = load();
  run(`addOp({title:"x",units:10,spend:1000,price:200,gain:840})`);
  run(`Object.assign(OPS[0],{sold:5,income:920})`);
  assert.equal(run("realGain(OPS[0])"), 420);
  assert.equal(JSON.parse(storage["albion-ops"]).length, 1);
});

test("el refinado no tiene maestría: ni reduce el foco ni se guarda", () => {
  const { run } = load({ storage: { "albion-skills": JSON.stringify({ m: { Cuero: 100 } }) } });
  assert.equal(run(`focusCost(${LEATHER})`), run(`${LEATHER}.f`));
  assert.equal(run(`loadCfgText(JSON.stringify({refinado:{Cuero:{maestria:500}}}))`), true);
  assert.equal(run("skillsToCfg().refinado.Cuero.maestria"), undefined);
  assert.equal(run("skillsToCfg().fabricacion.Arcos.maestria"), 0);
});
