const tierMax = (m) =>
  +{ refine: S.tRef, craft: S.tCraft, enchant: S.tCraft, artifact: S.tCraft, farm: S.tFarm, fish: S.tFish }[m];
let SK = store.read("albion-skills", {});
SK.tier ??= {};
SK.m ??= {};
SK.s ??= {};
const saveSK = () => {
  store.write("albion-skills", SK);
  invalidate();
};
const skilled = (r) => r.m === "refine" || r.m === "craft";
const unlocked = (r) => (skilled(r) && SK.tier[r.c] !== undefined ? SK.tier[r.c] : tierMax(r.m));
const specKey = (r) => (r.m === "refine" ? String(r.t) : r.o.split("@")[0].replace(/^T\d_/, ""));
/* foco por fabricación: se divide entre 2 cada 10.000 de eficiencia. El refinado no tiene maestría */
function focusCost(r) {
  if (!skilled(r) || !r.f) return null;
  const sp = SK.s[r.c] || {},
    own = sp[specKey(r)] || 0,
    all = Object.values(sp).reduce((a, b) => a + b, 0),
    mastery = r.m === "craft" ? SK.m[r.c] || 0 : 0;
  return r.f * Math.pow(0.5, (30 * mastery + 30 * (all - own) + 250 * own) / 10000);
}
