const shopping = (x) =>
  `Compra para ${x.title}:\n` +
  x.buys
    .filter((b) => b.qty)
    .map((b) => `- ${fmt(b.qty)} × ${b.name} a ${fmt(b.price)} (${b.city || "—"})`)
    .join("\n") +
  `\nVende en ${x.sellCity} a ${fmt(x.sellPrice)}`;
function routeCard(x, n) {
  const sp = SPEED[PL.speed],
    how = x.ctx?.buy || sp.buy,
    buy = how === "Con orden" ? "Pon órdenes de compra" : "Compra al instante";
  const make =
    x.kind === "flip"
      ? `Lleva la carga de ${x.buys[0].city} a ${x.sellCity}. Puedes perderla por el camino.`
      : x.kind === "refine"
        ? `Refina en ${x.makeCity} por tandas, reutilizando lo que te devuelve.${x.nobonus ? " Aquí no hay bonus de refinado: devuelve menos material." : ""}`
        : x.kind === "enchant"
          ? "Encanta los objetos."
          : "Fabrica por tandas, reutilizando lo que te devuelve.";
  const list =
    x.buys
      .filter((b) => b.qty)
      .map(
        (b) =>
          `<li><b>${fmt(b.qty)}</b> × ${b.name} a <b>${fmt(b.price)}</b> <span class="m">en ${b.city || "—"}</span></li>`,
      )
      .join("") || "<li>Nada: ya tienes todo.</li>";
  return `<div class="card route"><span class="tag">Opción ${n + 1}</span> <span class="tag ${x.trust === "Alta" ? "" : "w"}">Fiabilidad ${x.trust.toLowerCase()}</span><h2>${x.title}</h2>
 <p class="total">Gastas <b>${fmt(x.spend)}</b> y ganas <b class="ok">${fmt(x.gain)}</b></p>
 ${x.stops.length > 1 ? `<p><b>Recorrido:</b> ${x.stops.join(" → ")}</p>` : x.stops.length ? `<p><b>Todo en ${x.stops[0]}</b>, sin viajar.</p>` : ""}
 <div class="step"><h3>1. ${buy}</h3><ul>${list}</ul></div><div class="step"><h3>2. ${x.kind === "flip" ? "Transporta" : "Produce " + fmt(x.units)}</h3><p>${make}</p></div>
 <div class="step"><h3>3. Vende en ${x.sellCity}</h3><p>${sp.sell === "Con orden" ? "Pon órdenes de venta" : "Vende al instante"} a <b>${fmt(x.sellPrice)}</b>.</p></div>
 <p class="m">Precio de hace ${x.age == null ? "?" : x.age < 1 ? "menos de 1" : Math.round(x.age)} h · se venden unas ${fmt(x.vol)} al día${x.margin > 0.4 ? " · <b>margen muy alto: confírmalo en el juego</b>" : ""}</p>
 ${x.s?.h ? `<p class="m">Precio normal (30 días): ${fmt(x.s.h.med)} · ${trendTxt(x.s.h.trend)}</p>${x.s.raw ? `<p class="bad">${spikeTxt(x.s)}</p>` : ""}` : ""}
 <p class="m">${sellTimeTxt(x.units, x.vol, x.ctx?.sell || sp.sell)}</p>
 <p><button class="go" data-log="${n}">Apuntar compra</button> <button data-copy="${n}">Copiar lista</button> ${x.r ? `<button data-open="${n}">Ajustar cantidades</button>` : ""}</p></div>`;
}
function plan(v) {
  const sel = (k, l, o) =>
    `<label>${l}<select data-pl="${k}">${o.map((x) => `<option ${x === PL[k] ? "selected" : ""}>${x}</option>`).join("")}</select></label>`;
  const mats = [...new Set(planSet().flatMap((r) => r.i.map((x) => x[0])))].sort((a, b) =>
      N(a).localeCompare(N(b), "es"),
    ),
    have = Object.entries(STOCK);
  v.innerHTML = `<div class="card"><h2>Plan de hoy</h2><p class="m">Usa la plata y el tier de arriba y los oficios de <b>Mi personaje</b>.</p><div class="g">${sel("here", "¿En qué ciudad estás?", [ANY, ...CITIES])}${sel("speed", "¿Qué prefieres?", Object.keys(SPEED))}${sel("travel", "¿Quieres viajar entre ciudades?", ["No", "Sí"])}</div><p class="m">${PL.speed}: ${SPEED[PL.speed].txt}.</p>
 <details id="have" ${have.length ? "open" : ""}><summary>Lo que ya tengo (${have.length})</summary><ul>${have.map(([id, q]) => `<li>${fmt(q)} × ${N(id)} <button data-del="${id}" aria-label="Quitar ${N(id)}">Quitar</button></li>`).join("")}</ul><div class="g"><label>Material<select id="hm"><option value="">Elige…</option>${mats.map((i) => `<option value="${i}">${N(i)}</option>`).join("")}</select></label><label>Cantidad<input type="number" min="1" id="hq"></label><button id="ha">Añadir</button></div></details>
 <p><button class="go" id="go">${routes ? "Actualizar mi plan" : "Hacer mi plan"}</button></p></div>
 ${routes ? (routes.length ? routes.map(routeCard).join("") : `<div class="card"><h2>Hoy no sale nada con estas condiciones</h2><p class="m">Prueba otra preferencia, permite viajar o sube tu tier.</p></div>`) : ""}`;
  v.querySelectorAll("[data-pl]").forEach(
    (e) =>
      (e.onchange = () => {
        PL[e.dataset.pl] = e.value;
        savePL();
        draw();
      }),
  );
  v.querySelectorAll("[data-del]").forEach(
    (e) =>
      (e.onclick = () => {
        delete STOCK[e.dataset.del];
        saveStock();
        resetRoutes();
        draw();
      }),
  );
  $("#ha").onclick = () => {
    const i = $("#hm").value,
      q = Math.round(+$("#hq").value);
    if (!i || !(q > 0)) return toast("Elige material y cantidad");
    STOCK[i] = q;
    saveStock();
    resetRoutes();
    draw();
  };
  v.querySelectorAll("[data-log]").forEach(
    (e) =>
      (e.onclick = () => {
        const x = routes[e.dataset.log];
        addOp({
          title: x.title,
          units: x.units,
          spend: x.spend,
          owned: x.owned,
          price: x.sellPrice,
          est: sellDays(x.units, x.vol),
          gain: x.gain,
          sellMode: x.ctx?.sell || SPEED[PL.speed].sell,
        });
      }),
  );
  v.querySelectorAll("[data-copy]").forEach((e) => (e.onclick = () => copy(shopping(routes[e.dataset.copy]))));
  v.querySelectorAll("[data-open]").forEach(
    (e) =>
      (e.onclick = () => {
        const x = routes[e.dataset.open];
        detail(x.r, x.units, x.ctx);
      }),
  );
  $("#go").onclick = (e) =>
    run(e.target, async () => {
      await planRoutes();
      if (tab === "plan") draw();
    });
}
