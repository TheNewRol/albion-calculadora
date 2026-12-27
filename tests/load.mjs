/* Carga las capas sin interfaz (todo menos ui/) en un contexto aislado, con red y almacenamiento falsos. */
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const { layers } = JSON.parse(read("architecture.json"));
const domain = Object.entries(layers)
  .filter(([layer]) => layer !== "ui")
  .flatMap(([layer, spec]) => spec.files.map((file) => read(`src/${layer}/${file}.js`)))
  .join("\n");
const data = read("data/game.json");

export function load({ storage = {}, fetch = async () => Response.json([]) } = {}) {
  const context = vm.createContext({
    fetch,
    Response,
    AbortSignal,
    /* las esperas de reintento no frenan los tests */
    setTimeout: (fn) => setTimeout(fn, 0),
    localStorage: {
      getItem: (k) => storage[k] ?? null,
      setItem: (k, v) => (storage[k] = String(v)),
    },
  });
  vm.runInContext(`const D = ${data};\n${domain}`, context);
  /* evalúa una expresión dentro de la app y la devuelve como datos normales */
  const run = (code) => {
    const value = vm.runInContext(code, context);
    return value === undefined ? value : JSON.parse(JSON.stringify(value));
  };
  return { run, context, storage };
}

/* mercado falso: el mismo precio y 700 ventas al día en todas las ciudades */
export function market(priceOf) {
  const cities = ["Martlock", "Lymhurst", "Fort Sterling"];
  return async (url) => {
    const [, kind, list] = decodeURIComponent(url).match(/stats\/(prices|history)\/([^?]*)\.json/);
    const now = new Date().toISOString().slice(0, 19);
    const day = (k) => new Date(Date.now() - k * 864e5).toISOString().slice(0, 19);
    const rows = list.split(",").flatMap((id) =>
      cities.map((city) =>
        kind === "prices"
          ? {
              item_id: id,
              city,
              sell_price_min: priceOf(id),
              sell_price_min_date: now,
              buy_price_max: Math.floor(priceOf(id) * 0.9),
              buy_price_max_date: now,
            }
          : {
              item_id: id,
              location: city,
              data: Array.from({ length: 29 }, (_, k) => ({
                item_count: 700,
                avg_price: priceOf(id),
                timestamp: day(k + 1),
              })),
            },
      ),
    );
    return Response.json(rows);
  };
}
