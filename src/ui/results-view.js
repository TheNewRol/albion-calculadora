const travel = (x) => x.buys.length > 1 || x.buys[0] !== x.city;
const invest = (x) => {
  const c = compute(x.r, x.units, prices(x.r));
  return c.total + c.fee;
};
function rowsFor(key) {
  let rows = results[key] || [];
  const q = query.toLowerCase();
  if (q) rows = rows.filter((x) => (label(x.r) + " " + MODS[x.r.m]).toLowerCase().includes(q));
  return [...rows].sort((a, b) => b[sortKey] - a[sortKey]);
}
function table(key) {
  const all = rowsFor(key),
    best = key === "best";
  const th = (k, l) => `<th data-s="${k}" tabindex="0">${l}${sortKey === k ? " ▼" : ""}</th>`;
  return (
    `<div class="card"><div class="g" style="justify-content:space-between"><input id="q" type="search" placeholder="Buscar por nombre…" value="${query}" aria-label="Buscar"><button id="rep">Copiar informe</button></div>
 <div class="scroll"><table><tr><th>Qué hacer</th><th>Comprar en → vender en</th><th data-s="profit" tabindex="0" class="hm">Ganas/ud</th><th data-s="margin" tabindex="0" class="hm">Margen</th>${th("day", "Ganancia/día")}</tr>` +
    all
      .slice(0, 40)
      .map(
        (x) =>
          `<tr class="r" tabindex="0" data-i="${D.R.indexOf(x.r)}" data-u="${x.units}"><td>${label(x.r)}<br>${best ? `<span class="tag">${MODS[x.r.m]}</span> ` : ""}${ageTag(x.age)} ${x.s.h ? `<span class="tag ${x.s.raw || x.s.h.trend <= -0.1 ? "w" : ""}">${x.s.raw ? "pico de precio" : trendTxt(x.s.h.trend)}</span>` : ""}</td><td>${x.buys.join(" + ")} → ${x.city}</td><td class="ok hm">${fmt(x.profit)}</td><td class="hm">${Math.round(x.margin * 100)}%</td><td class="ok"><b>${fmt(x.day)}</b><br><span class="m">venta: ${timeTxt(sellDays(outUnits(x.r, x.units), x.vol))}</span></td></tr>`,
      )
      .join("") +
    `</table></div>${all.length ? `<p class="m">${Math.min(40, all.length)} de ${all.length}. Pulsa una fila para ver los pasos.</p>` : `<p class="m">Ningún nombre coincide con la búsqueda.</p>`}</div>`
  );
}
function results_html(key) {
  const rows = results[key];
  if (!rows) return "";
  if (!rows.length)
    return `<div class="card"><h2>No hay nada rentable con estos filtros</h2><p class="m">Suele ser porque faltan precios recientes.</p><button id="relax" class="go">Aceptar precios de hasta 48 h y analizar</button></div>`;
  let cards = "";
  if (key === "best") {
    const seen = new Set(),
      top = [];
    [...rows]
      .sort((a, b) => b.day - a.day)
      .forEach((x) => {
        if (!seen.has(x.r.m) && top.length < 3) {
          seen.add(x.r.m);
          top.push(x);
        }
      });
    cards = `<h2>Lo que más renta ahora, una opción por actividad</h2><div class="top">${top.map((x, n) => `<div class="pick"><span class="tag">${n + 1}. ${MODS[x.r.m]}</span><strong>${label(x.r)}</strong><b class="big">+${fmt(x.day)} / día</b><span>${fmt(x.units)} uds · inviertes ${fmt(invest(x))} · margen ${Math.round(x.margin * 100)}%</span><span class="m">Compra en ${x.buys.join(" y ")}, vende en ${x.city}${travel(x) ? " (hay que viajar)" : ""}</span>${ageTag(x.age)}<span class="m">Venta: ${timeTxt(sellDays(outUnits(x.r, x.units), x.vol))}</span><button class="go" data-i="${D.R.indexOf(x.r)}" data-u="${x.units}">Ver pasos</button></div>`).join("")}</div>`;
  }
  return cards + table(key);
}
function paint(key) {
  const out = $("#out");
  out.innerHTML = results_html(key);
  out.querySelectorAll("[data-i]").forEach((t) => {
    t.onclick = () => detail(D.R[t.dataset.i], +t.dataset.u || 10);
    t.onkeydown = (e) => {
      if (e.key === "Enter") t.click();
    };
  });
  out.querySelectorAll("[data-s]").forEach((t) => {
    t.onclick = () => {
      sortKey = t.dataset.s;
      paint(key);
    };
    t.onkeydown = (e) => {
      if (e.key === "Enter") t.click();
    };
  });
  const q = out.querySelector("#q");
  if (q)
    q.oninput = () => {
      query = q.value;
      const p = q.selectionStart;
      paint(key);
      const n = $("#q");
      n.focus();
      try {
        n.setSelectionRange(p, p);
      } catch (e) {}
    };
  const rp = out.querySelector("#rep");
  if (rp) rp.onclick = () => copy(report(key));
  const rx = out.querySelector("#relax");
  if (rx)
    rx.onclick = () => {
      setCfg("hours", 48);
      drawCfg();
      $("#go").click();
    };
}
/* informe en texto, pensado para pegarlo en un chat */
function report(key = tab) {
  const cfg = [
    "premium",
    "focus",
    "tier",
    "tRef",
    "tCraft",
    "tFarm",
    "tFish",
    "capital",
    "city",
    "server",
    "fee",
    "buy",
    "sell",
    "hours",
    "share",
  ]
    .map((k) => `${k}=${S[k]}`)
    .join(", ");
  return (
    `INFORME ALBION (${new Date().toLocaleString("es-ES")})\nAjustes: ${cfg}\n| actividad | qué | comprar en | vender en | coste/ud | venta/ud | gana/ud | uds | ganancia/día | antigüedad h |\n|---|---|---|---|---|---|---|---|---|---|\n` +
    rowsFor(key)
      .slice(0, 15)
      .map(
        (x) =>
          `| ${MODS[x.r.m]} | ${label(x.r)} | ${x.buys.join(" + ")} | ${x.city} | ${Math.round(x.cost)} | ${Math.round(x.sale)} | ${Math.round(x.profit)} | ${x.units} | ${Math.round(x.day)} | ${x.age == null ? "?" : x.age.toFixed(1)} |`,
      )
      .join("\n")
  );
}
async function run(btn, fn) {
  const txt = btn.textContent;
  btn.disabled = true;
  if (btn.tagName === "BUTTON") btn.textContent = "Analizando…";
  try {
    await fn();
    status("Actualizado a las " + new Date().toLocaleTimeString("es-ES"));
  } catch (e) {
    status(
      e instanceof TypeError
        ? "No se puede conectar con la API desde aquí. Si estás viendo el archivo en la vista previa del chat, descárgalo y ábrelo con doble clic en Chrome o Edge."
        : "No se pudo consultar el mercado (" +
            e.message +
            "). Vuelve a pulsar en unos minutos; la calculadora funciona con precios a mano.",
    );
  }
  btn.disabled = false;
  btn.textContent = txt;
}
async function analyzeTab(key) {
  expireMarket();
  results[key] = await analyze(key === "best" ? bestSet() : recipes(key, (filt[key] ??= DEF[key] || "Todas")));
  return results[key];
}
