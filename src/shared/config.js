const TIERS = ["tRef", "tCraft", "tFarm", "tFish"];
const T8 = [1, 2, 3, 4, 5, 6, 7, 8],
  YN = ["No", "Sí"],
  MODE = ["Con orden", "Al instante"];
/* [clave, etiqueta, tipo, opciones, por defecto, básico] */
const CFG = [
  ["premium", "¿Tienes premium?", "sel", YN, "No", 1],
  ["tier", "Tu tier", "sel", T8.slice(1), 4, 1],
  ["capital", "Plata para invertir", "num", 0, 1000000, 1],
  ["city", "Dónde compras y vendes", "sel", ["Todas las reales", ...CITIES], "Todas las reales", 1],
  ["server", "Servidor", "sel", Object.keys(HOST), "europe"],
  ["focus", "Usar foco (solo premium)", "sel", YN, "No"],
  ["tRef", "Tier refinado", "sel", T8.slice(1), 4],
  ["tCraft", "Tier fabricación", "sel", T8.slice(1), 4],
  ["tFarm", "Tier granja", "sel", T8, 4],
  ["tFish", "Tier pesca", "sel", T8, 4],
  ["plots", "Parcelas", "num", 0, 1],
  ["yield", "Cosecha por semilla (0 = auto)", "num", 0, 0],
  ["fee", "Tasa de estación por 100", "num", 0, 360],
  ["buy", "Cómo compras", "sel", MODE, "Con orden"],
  ["sell", "Cómo vendes", "sel", MODE, "Con orden"],
  ["hours", "Precios de hace como mucho (h)", "num", 0, 12],
  ["share", "% de las ventas del día que copas", "num", 0, 20],
  ["minvol", "Ventas/día mínimas", "num", 0, 5],
];
let S = store.read("albion-cfg", {});
CFG.forEach((c) => {
  if (S[c[0]] === undefined) S[c[0]] = c[4];
});
const prem = () => S.premium === "Sí",
  focus = () => prem() && S.focus === "Sí",
  tax = () => (prem() ? 0.04 : 0.08),
  SETUP = 0.025;
const yld = () => +S.yield || (prem() ? 9 : 4.5);
const cities = () => (S.city === "Todas las reales" ? CITIES.filter((c) => c !== "Caerleon") : [S.city]);
function saveCfg() {
  store.write("albion-cfg", S);
}
function setCfg(k, v) {
  S[k] = v;
  if (k === "tier") TIERS.forEach((t) => (S[t] = v));
  invalidate(k);
  saveCfg();
}
