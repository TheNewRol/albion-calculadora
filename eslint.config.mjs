/* Test de arquitectura: cada capa de src/ solo puede usar lo que exponen las capas declaradas en architecture.json.
   Usar algo interno de otra capa da "no-undef"; escribir en su estado da "no-global-assign". */
import { readFileSync } from "node:fs";
import { parse } from "acorn";

const { layers } = JSON.parse(readFileSync(new URL("./architecture.json", import.meta.url), "utf8"));
const path = (layer, file) => `src/${layer}/${file}.js`;

function declared(layer, file) {
  const code = readFileSync(new URL(path(layer, file), import.meta.url), "utf8");
  return parse(code, { ecmaVersion: "latest" }).body.flatMap((node) =>
    node.declarations ? node.declarations.map((d) => d.id.name) : node.id ? [node.id.name] : [],
  );
}

/* el navegador que puede ver cada sitio: el dominio no toca el DOM ni el almacenamiento */
const RUNTIME = ["fetch", "AbortSignal", "setTimeout", "clearTimeout"];
const BROWSER = [
  ...RUNTIME,
  "window",
  "document",
  "navigator",
  "location",
  "matchMedia",
  "addEventListener",
  "URL",
  "URLSearchParams",
  "Blob",
  "albion",
];
const names = (list, mode) => Object.fromEntries(list.map((n) => [n, mode]));

const configs = Object.entries(layers).flatMap(([layer, spec]) =>
  spec.files.map((file) => {
    const others = spec.files.filter((f) => f !== file).flatMap((f) => declared(layer, f));
    const imported = spec.uses.flatMap((used) => layers[used].exposes);
    return {
      files: [path(layer, file)],
      languageOptions: {
        sourceType: "script",
        globals: {
          ...names(layer === "ui" ? BROWSER : RUNTIME, "readonly"),
          ...(file === "storage" ? { localStorage: "readonly" } : {}),
          ...names(imported, "readonly"),
          D: "readonly",
          ...names(others, "writable"),
          /* avisos que la interfaz sustituye al arrancar */
          ...(layer === "ui" ? { status: "writable", notify: "writable" } : {}),
        },
      },
    };
  }),
);

export default [
  {
    files: ["src/**/*.js"],
    rules: {
      "no-undef": "error",
      "no-global-assign": "error",
      "no-redeclare": "error",
      "no-dupe-keys": "error",
      "no-unreachable": "error",
    },
  },
  ...configs,
  {
    files: ["tests/**/*.mjs"],
    languageOptions: {
      globals: { URL: "readonly", Response: "readonly", AbortSignal: "readonly", setTimeout: "readonly" },
    },
    rules: { "no-undef": "error" },
  },
];
