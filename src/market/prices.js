let P = {},
  H = {};
/* ---------- API ---------- */
function chunks(ids) {
  const out = [];
  let c = [],
    n = 0;
  for (const i of ids) {
    if (n + i.length > 3300) {
      out.push(c);
      c = [];
      n = 0;
    }
    c.push(i);
    n += i.length + 1;
  }
  if (c.length) out.push(c);
  return out;
}
async function loadPrices(ids) {
  const now = Date.now(),
    need = [...new Set(ids)].filter((i) => !i.startsWith("POOL") && !(P[i] && now - P[i].at < 3e5));
  const cs = chunks(need);
  for (let k = 0; k < cs.length; k++) {
    status(`Descargando precios ${k + 1}/${cs.length}…`);
    const j = await getJSON(
      `${HOST[S.server]}/api/v2/stats/prices/${cs[k].join(",")}.json?locations=${encodeURIComponent(CITIES.join(","))}&qualities=1`,
    );
    cs[k].forEach((i) => (P[i] = { at: now, c: {} }));
    j.forEach((x) => {
      if (P[x.item_id]) P[x.item_id].c[x.city] = x;
    });
    if (cs.length > 5) await sleep(400);
  }
}
/* 30 días de ventas por ciudad: volumen reciente, precio mediano y tendencia */
function histStats(data) {
  const age = (x) => (Date.now() - Date.parse(x.timestamp.replace(/Z?$/, "Z"))) / 864e5;
  const mean = (a) => {
    const u = a.reduce((s, x) => s + x.item_count, 0);
    return u ? a.reduce((s, x) => s + x.item_count * x.avg_price, 0) / u : null;
  };
  const days = data.filter((x) => x.item_count > 0 && x.avg_price > 0),
    week = days.filter((x) => age(x) >= 1 && age(x) < 8);
  if (!week.length) return null;
  const p = days.map((x) => x.avg_price).sort((a, b) => a - b),
    med = (p[(p.length - 1) >> 1] + p[p.length >> 1]) / 2;
  const rec = days.filter((x) => age(x) <= 4),
    prev = days.filter((x) => age(x) > 4 && age(x) <= 15);
  return {
    vol: week.reduce((s, x) => s + x.item_count, 0) / 7,
    med,
    n: days.length,
    trend: rec.length >= 2 && prev.length >= 4 ? mean(rec) / mean(prev) - 1 : null,
  };
}
async function loadHist(ids) {
  const need = [...new Set(ids)].filter((i) => !i.startsWith("POOL") && !H[i]);
  const d = new Date(Date.now() - 30 * 864e5),
    ds = `${d.getUTCMonth() + 1}-${d.getUTCDate()}-${d.getUTCFullYear()}`;
  const cs = chunks(need);
  for (let k = 0; k < cs.length; k++) {
    status(`Comprobando ventas ${k + 1}/${cs.length}…`);
    const j = await getJSON(
      `${HOST[S.server]}/api/v2/stats/history/${cs[k].join(",")}.json?locations=${encodeURIComponent(CITIES.join(","))}&qualities=1&time-scale=24&date=${ds}`,
    );
    cs[k].forEach((i) => (H[i] = {}));
    j.forEach((x) => {
      const h = histStats(x.data);
      if (H[x.item_id] && h) H[x.item_id][x.location] = h;
    });
    if (cs.length > 5) await sleep(400);
  }
}
const SPIKE = 1.2;
const fresh = (d) => (Date.now() - Date.parse(d + "Z")) / 36e5 <= +S.hours;
function buyP(id) {
  let best = null;
  for (const c of cities()) {
    const x = P[id]?.c[c];
    if (!x) continue;
    const [v, d] =
      S.buy === "Con orden" ? [x.buy_price_max + 1, x.buy_price_max_date] : [x.sell_price_min, x.sell_price_min_date];
    if (v > 1 && fresh(d) && (!best || v < best.p)) best = { p: v, city: c, d };
  }
  return best;
}
function sellP(id) {
  let best = null;
  for (const c of cities()) {
    const x = P[id]?.c[c];
    if (!x) continue;
    let [v, d] =
      S.sell === "Con orden" ? [x.sell_price_min - 1, x.sell_price_min_date] : [x.buy_price_max, x.buy_price_max_date];
    if (!(v > 0 && fresh(d))) continue;
    const h = H[id]?.[c];
    if (H[id] && !h) continue;
    let raw;
    if (h && h.n >= 5 && v > h.med * SPIKE) {
      raw = v;
      v = h.med * SPIKE;
    }
    if (!best || v > best.p) best = { p: v, city: c, d, vol: h?.vol, h, raw };
  }
  return best;
}
const buyMul = () => (S.buy === "Con orden" ? 1 + SETUP : 1),
  netMul = () => 1 - tax() - (S.sell === "Con orden" ? SETUP : 0);
onInvalidate((key) => {
  if (key === "server") {
    P = {};
    H = {};
  }
});
/* para volver a pedirlo todo al analizar: los precios quedan como caducados y el histórico se borra */
const expireMarket = () => {
  Object.values(P).forEach((x) => (x.at = 0));
  H = {};
};
