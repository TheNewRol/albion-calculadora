const rrrRef = () => (S.nobonus ? (focus() ? 0.435 : 0.152) : focus() ? 0.539 : 0.367),
  rrrCraft = () => (focus() ? 0.435 : 0.152);
/* ---------- motor ---------- */
const rrrOf = (r) => (r.m === "refine" ? rrrRef() : r.m === "craft" ? rrrCraft() : 0);
const recipes = (m, cat) =>
  D.R.filter((r) => r.m === m && r.t <= unlocked(r) && (!cat || cat === "Todas" || r.c === cat));
const idsOf = (rs) => rs.flatMap((r) => [...(r.pool || [r.o]), ...r.i.map((x) => x[0])]);
function saleOf(r) {
  if (!r.pool) {
    return sellP(r.o);
  }
  const v = r.pool.map(sellP).filter(Boolean);
  if (v.length < r.pool.length * 0.6) return null;
  const vols = v.map((x) => x.vol || 0);
  return {
    p: v.reduce((a, b) => a + b.p, 0) / v.length,
    city: `media de ${v.length}/${r.pool.length}`,
    vol: r.pool.some((i) => H[i]) ? vols.reduce((a, b) => a + b, 0) : undefined,
  };
}
/* ---------- plan de hoy ---------- */
const REFCITY = {
  Cuero: "Martlock",
  Tela: "Lymhurst",
  Metal: "Thetford",
  Madera: "Fort Sterling",
  Piedra: "Bridgewatch",
};
const bestSet = () => [
  ...recipes("refine"),
  ...recipes("craft", "cape"),
  ...recipes("craft", "bag"),
  ...recipes("enchant", "cape"),
  ...recipes("artifact").filter((r) => !r.pool),
  ...recipes("farm"),
  ...recipes("fish"),
];
/* ---------- vistas ---------- */
const catsOf = (m) => [...new Set(D.R.filter((r) => r.m === m).map((r) => r.c))].sort();
