/* coste, ingreso y beneficio por unidad producida; ov = precios puestos a mano */
function calc(r, ov = {}) {
  const price = (id) => ov[id] ?? buyP(id)?.p ?? (r.m === "farm" && id === r.i[0][0] ? r.npc : undefined);
  const sale = ov.sale ?? saleOf(r)?.p;
  if (sale == null || r.i.some((x) => price(x[0]) == null)) return null;
  let cost, rev;
  if (r.m === "farm") {
    const sp = price(r.i[0][0]),
      ch = r.ch + (focus() ? r.bonus : 0);
    cost = sp * buyMul() - ch * sp;
    rev = sale * netMul() * yld();
  } else {
    const rrr = rrrOf(r);
    cost =
      r.i.reduce((a, [id, n, ret]) => a + price(id) * n * buyMul() * (ret ? 1 - rrr : 1), 0) +
      (r.v * 0.1125 * S.fee) / 100;
    rev = sale * netMul() * r.q;
    cost /= r.q;
    rev /= r.q;
  }
  return { cost, rev, sale, profit: rev - cost, margin: cost > 0 ? (rev - cost) / cost : 0 };
}
async function analyze(rs) {
  await loadPrices(idsOf(rs));
  const pre = rs.map((r) => ({ r, ...calc(r) })).filter((x) => x.profit > 0);
  const top = new Set(
    [...pre]
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 60)
      .concat([...pre].sort((a, b) => b.margin - a.margin).slice(0, 60))
      .map((x) => x.r),
  );
  await loadHist([...top].flatMap((r) => r.pool || [r.o]));
  return [...top]
    .map((r) => {
      const c = calc(r);
      if (!c || c.profit <= 0) return null;
      const s = saleOf(r);
      const vol = s?.vol;
      if (!(vol >= +S.minvol)) return null;
      const sellable = (vol * S.share) / 100;
      const perUnitCost = Math.max(r.m === "farm" ? (buyP(r.i[0][0])?.p ?? r.npc) * buyMul() : c.cost, 1);
      let units = Math.min(
        S.capital / perUnitCost,
        r.m === "farm" ? Math.min(S.plots * 9, sellable / yld()) : sellable,
      );
      const fc = focus() ? focusCost(r) : null;
      if (fc) units = Math.min(units, (10000 / fc) * r.q);
      units = Math.floor(units);
      const ds = [s.d, ...r.i.map((x) => buyP(x[0])?.d)].filter(Boolean),
        age = ds.length ? Math.max(...ds.map((d) => (Date.now() - Date.parse(d + "Z")) / 36e5)) : null;
      const buys = [...new Set(r.i.map((x) => buyP(x[0])?.city || "vendedor NPC"))];
      return units > 0 ? { r, ...c, vol, s, city: s.city, buys, age, units, day: c.profit * units } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.day - a.day);
}
/* ---------- tiempo de venta: cuánto tardas si te llevas tu parte de las ventas diarias ---------- */
const sellDays = (units, vol) => (vol > 0 && +S.share > 0 ? units / ((vol * S.share) / 100) : null);
const outUnits = (r, u) => (r.m === "farm" ? u * yld() : u);
/* ---------- pasos y calculadora ---------- */
const needOf = (r, q, c, ret) => {
  const rrr = rrrOf(r),
    runs = Math.ceil(q / r.q);
  return ret && rrr ? Math.min(runs * c, Math.ceil(runs * c * (1 - rrr) + c * rrr)) : runs * c;
};
/* máximo que se puede producir sin comprar nada */
function maxFromStock(r) {
  let lo = 0,
    hi = 1;
  const ok = (q) => r.i.every(([id, c, ret]) => needOf(r, q, c, ret) <= (STOCK[id] || 0));
  while (hi < 1e6 && ok(hi)) hi *= 2;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    ok(m) ? (lo = m) : (hi = m);
  }
  return lo;
}
function compute(r, q, ov) {
  const rrr = rrrOf(r),
    runs = Math.ceil(q / r.q);
  let total = 0,
    owned = 0,
    unknown = false;
  const buys = r.i.map(([id, c, ret]) => {
    const need = needOf(r, q, c, ret),
      have = Math.min(need, STOCK[id] || 0),
      qty = need - have,
      price = ov[id] || 0,
      cost = qty * price * buyMul();
    total += cost;
    owned += have * price * buyMul();
    if (have && !price) unknown = true;
    return {
      id,
      name: N(id),
      need,
      have,
      qty,
      price,
      cost,
      city: buyP(id)?.city || (r.m === "farm" ? "vendedor NPC" : null),
    };
  });
  const made = r.m === "farm" ? q * yld() : runs * r.q,
    fee = r.m === "farm" ? 0 : (runs * r.v * 0.1125 * S.fee) / 100,
    back = r.m === "farm" ? q * (r.ch + (focus() ? r.bonus : 0)) * (ov[r.i[0][0]] || 0) : 0;
  const income = made * (ov.sale || 0) * netMul();
  return {
    buys,
    total,
    owned,
    unknown,
    fee,
    back,
    made,
    income,
    gain: income - total - owned - fee + back,
    cash: income - total - fee + back,
    min: (total + owned + fee - back) / (made * netMul()),
    missing: !ov.sale || buys.some((b) => b.qty && !b.price),
  };
}
/* último precio conocido, aunque supere el límite de antigüedad */
function lastP(id, side) {
  let best = null;
  const [k, dk] =
    side === "buy"
      ? S.buy === "Con orden"
        ? ["buy_price_max", "buy_price_max_date"]
        : ["sell_price_min", "sell_price_min_date"]
      : S.sell === "Con orden"
        ? ["sell_price_min", "sell_price_min_date"]
        : ["buy_price_max", "buy_price_max_date"];
  for (const c of cities()) {
    const x = P[id]?.c[c];
    if (!x || !(x[k] > 1)) continue;
    if (!best || x[dk] > best.d)
      best = {
        p: x[k] + (k === "buy_price_max" && side === "buy" ? 1 : k === "sell_price_min" && side === "sell" ? -1 : 0),
        city: c,
        d: x[dk],
      };
  }
  return best;
}
const src = (id, side, r) => {
  const f = side === "buy" ? buyP(id) : saleOf(r);
  const x = f || (side === "sell" && r.pool ? null : lastP(id, side));
  if (!x) return { p: 0, city: null, note: "sin dato: míralo en el juego" };
  const h = x.d ? (Date.now() - Date.parse(x.d + "Z")) / 36e5 : null;
  return {
    p: x.p,
    city: x.city,
    old: !f,
    note:
      h == null
        ? ""
        : `hace ${h < 1 ? "menos de 1" : Math.round(h)} h${f ? "" : fresh(x.d) ? " (sin ventas recientes, confírmalo)" : " (antiguo, confírmalo)"}`,
  };
};
const prices = (r) => {
  const o = { sale: Math.round(src(r.o, "sell", r).p) };
  r.i.forEach(([id]) => (o[id] = Math.round(src(id, "buy", r).p || (r.m === "farm" ? r.npc : 0))));
  return o;
};
