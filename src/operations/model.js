/* ---------- mis operaciones: previsto contra real ---------- */
let OPS = store.read("albion-ops", []);
const saveOps = () => {
  if (!store.write("albion-ops", OPS)) notify("No se pudo guardar en este navegador");
};
/* o = {title, units, spend: plata que sale, owned: valor de lo que ya tenías, price: venta prevista, gain: beneficio previsto, sellMode} */
function addOp(o) {
  OPS.unshift({
    id: Date.now() + Math.random(),
    date: Date.now(),
    sold: 0,
    income: 0,
    soldDate: null,
    sellMode: S.sell,
    ...o,
    spend: Math.round(o.spend),
    back: Math.round(o.back || 0),
    owned: Math.round(o.owned || 0),
    price: Math.round(o.price || 0),
    gain: Math.round(o.gain || 0),
  });
  saveOps();
  notify("Apuntada en Mis operaciones");
}
const netOf = (o, qty, price) => qty * price * (1 - tax() - (o.sellMode === "Con orden" ? SETUP : 0));
/* beneficio real de la parte ya vendida */
const realGain = (o) =>
  o.sold ? o.income - (o.spend + o.owned - (o.back || 0)) * Math.min(1, o.sold / o.units) : null;
const expectedPart = (o) => (o.sold ? o.gain * Math.min(1, o.sold / o.units) : null);
