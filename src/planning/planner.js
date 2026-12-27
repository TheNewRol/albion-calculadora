const withS = (o, fn) => {
  const k = { ...S };
  Object.assign(S, o);
  try {
    return fn();
  } finally {
    Object.keys(o).forEach((x) => (x in k ? (S[x] = k[x]) : delete S[x]));
  }
};
const SPEED = {
  Rápido: { buy: "Al instante", sell: "Al instante", txt: "compras y vendes al momento" },
  Equilibrado: { buy: "Con orden", sell: "Al instante", txt: "esperas la compra y vendes al momento" },
  "Máximo beneficio": { buy: "Con orden", sell: "Con orden", txt: "esperas la compra y la venta" },
};
const ANY = "Sin indicar";
let PL = { speed: "Equilibrado", travel: "No", here: ANY };
Object.assign(PL, store.read("albion-plan", {}));
let routes = null;
const savePL = () => {
  store.write("albion-plan", PL);
  routes = null;
};
const planSet = () => [
  ...recipes("refine"),
  ...recipes("craft", "cape"),
  ...recipes("craft", "bag"),
  ...recipes("enchant", "cape"),
];
const hoursOf = (ds) => {
  const a = ds.filter(Boolean).map((d) => (Date.now() - Date.parse(d + "Z")) / 36e5);
  return a.length ? Math.max(...a) : null;
};
const trust = (age, share, margin, s) => {
  const l = ["Baja", "Media", "Alta"];
  let n = age <= 2 && share <= 0.1 && margin <= 0.4 ? 2 : age <= 6 && margin <= 0.6 ? 1 : 0;
  if (s?.raw || s?.h?.trend <= -0.1) n = Math.max(0, n - 1);
  return l[n];
};
const stuck = () => PL.travel === "No" && PL.here !== ANY;
const citiesFor = (r) =>
  stuck() ? [PL.here] : r.m === "refine" ? cities().filter((c) => c === REFCITY[r.c]) : cities();
/* paradas en orden, empezando donde estás */
const stopsOf = (list) =>
  [PL.here === ANY ? null : PL.here, ...list].filter(
    (c, i, a) =>
      c &&
      c !== "—" &&
      c !== "vendedor NPC" &&
      c !==
        a
          .slice(0, i)
          .filter((x) => x && x !== "—" && x !== "vendedor NPC")
          .pop(),
  );
async function planRoutes() {
  const sp = SPEED[PL.speed],
    rs = planSet(),
    flipIds =
      PL.travel === "Sí"
        ? [
            ...new Set(
              rs
                .filter((r) => r.m === "refine" || r.o.includes("_CAPE"))
                .flatMap((r) => [r.o, ...r.i.map((x) => x[0])]),
            ),
          ]
        : [];
  expireMarket();
  await loadPrices([...idsOf(rs), ...flipIds]);
  /* opciones: cada receta en cada ciudad (o comprando y vendiendo donde convenga) */
  const opts = (r) => (PL.travel === "Sí" ? [null] : citiesFor(r));
  const ctx = (c, r) => ({
    buy: sp.buy,
    sell: sp.sell,
    nobonus: !!(c && r?.m === "refine" && c !== REFCITY[r.c]),
    ...(c ? { city: c } : {}),
  });
  const pre = [];
  rs.forEach((r) =>
    opts(r).forEach((c) =>
      withS(ctx(c, r), () => {
        const x = calc(r);
        if (x && x.profit > 0) pre.push({ r, c, ...x });
      }),
    ),
  );
  const flips = [];
  for (const id of flipIds)
    for (const a of cities()) {
      const b0 = withS({ ...ctx(a) }, () => buyP(id));
      if (!b0) continue;
      for (const b of cities()) {
        if (a === b) continue;
        const s = withS(ctx(b), () => sellP(id));
        if (!s) continue;
        const cost = b0.p * (sp.buy === "Con orden" ? 1 + SETUP : 1),
          profit = s.p * withS(ctx(b), netMul) - cost;
        if (profit > 0 && profit / cost >= 0.05 && profit / cost <= 1.5) flips.push({ id, a, b, cost, profit });
      }
    }
  const top = [...pre]
    .sort((a, b) => b.profit / b.cost - a.profit / a.cost)
    .slice(0, 80)
    .concat([...pre].sort((a, b) => b.profit - a.profit).slice(0, 40));
  await loadHist([
    ...top.map((x) => x.r.o),
    ...[...flips]
      .sort((a, b) => b.profit / b.cost - a.profit / a.cost)
      .slice(0, 150)
      .map((x) => x.id),
  ]);
  const out = [];
  new Set(top).forEach((t) =>
    withS(ctx(t.c, t.r), () => {
      const r = t.r,
        x = calc(r),
        s = saleOf(r);
      if (!x || x.profit <= 0 || !(s?.vol >= +S.minvol)) return;
      const fc = focus() ? focusCost(r) : null;
      let units = Math.floor(Math.min(S.capital / x.cost, (s.vol * S.share) / 100, fc ? (1e4 / fc) * r.q : 1e12));
      if (units < 1) return;
      const ov = prices(r);
      let c = compute(r, units, ov);
      while (units > 1 && c.total + c.fee > S.capital) {
        units = Math.floor(units * 0.95);
        c = compute(r, units, ov);
      }
      if (c.total + c.fee > S.capital) return;
      const buys = c.buys.map((b) => ({ name: b.name, qty: b.qty, price: b.price, city: b.city }));
      const age = hoursOf([s.d, ...r.i.map((i) => buyP(i[0])?.d)]),
        margin = x.margin;
      out.push({
        kind: r.m,
        fam: r.m + r.c,
        title: label(r),
        r,
        ctx: ctx(t.c, r),
        nobonus: S.nobonus,
        makeCity: t.c || (r.m === "refine" ? REFCITY[r.c] : buys[buys.length - 1].city || s.city),
        units,
        buys,
        sellCity: s.city,
        sellPrice: Math.round(s.p),
        spend: c.total + c.fee,
        owned: c.owned,
        gain: c.gain,
        margin,
        age,
        vol: s.vol,
        s,
        trust: trust(age, units / s.vol, margin, s),
      });
    }),
  );
  flips.forEach((f) => {
    const h = H[f.id]?.[f.b];
    if (!h || h.vol < Math.max(50, +S.minvol)) return;
    const b0 = withS(ctx(f.a), () => buyP(f.id)),
      s = withS(ctx(f.b), () => sellP(f.id));
    if (!b0 || !s) return;
    const cost = b0.p * (sp.buy === "Con orden" ? 1 + SETUP : 1),
      profit = s.p * withS(ctx(f.b), netMul) - cost,
      units = Math.floor(Math.min(S.capital / cost, (h.vol * S.share) / 100));
    if (profit <= 0 || units < 1) return;
    const age = hoursOf([b0.d, s.d]),
      margin = profit / cost;
    out.push({
      kind: "flip",
      fam: "flip" + f.id.replace(/^T\d_/, "").split(/_LEVEL|@/)[0],
      title: "Transportar " + N(f.id),
      units,
      buys: [{ name: N(f.id), qty: units, price: Math.round(b0.p), city: f.a }],
      sellCity: f.b,
      sellPrice: Math.round(s.p),
      spend: units * cost,
      gain: units * profit,
      margin,
      age,
      vol: h.vol,
      s,
      trust: trust(age, units / h.vol, margin, s),
    });
  });
  /* tres rutas distintas: primero las fiables, por ganancia */
  const rank = { Alta: 1, Media: 0.7, Baja: 0.3 };
  out.forEach((x) => {
    x.stops = stopsOf([...x.buys.filter((b) => b.qty).map((b) => b.city), x.makeCity, x.sellCity]);
    x.score = x.gain * rank[x.trust] * Math.pow(0.9, Math.max(0, x.stops.length - 1));
  });
  out.sort((a, b) => b.score - a.score);
  const seen = new Set();
  routes = out.filter((x) => !seen.has(x.fam) && seen.add(x.fam)).slice(0, 3);
  return routes;
}
onInvalidate(() => (routes = null));
const resetRoutes = () => (routes = null);
