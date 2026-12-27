const VERB = {
  refine: "Refina",
  craft: "Fabrica",
  enchant: "Encanta",
  artifact: "Crea el artefacto",
  farm: "Planta y cosecha",
  fish: "Procesa",
};
async function detail(r, n = 10, ctx = {}) {
  const d = $("#detail");
  let failed = false;
  if (idsOf([r]).some((i) => !i.startsWith("POOL") && !P[i])) {
    status("Descargando precios…");
    try {
      await loadPrices(idsOf([r]));
      status("");
    } catch (e) {
      failed = true;
      status("No se pudo consultar el mercado: " + e.message);
    }
  }
  try {
    await loadHist(r.pool || [r.o]);
    status("");
  } catch (e) {}
  const render = () => {
    const ov = prices(r),
      where = saleOf(r)?.city;
    d.innerHTML = `<div class="g" style="justify-content:space-between"><h2>${label(r)}</h2><button data-x aria-label="Cerrar">✕ Cerrar</button></div>
 ${failed ? '<p class="bad">No se puede conectar con la API desde aquí. Si estás viendo el archivo en la vista previa del chat, descárgalo y ábrelo con doble clic en Chrome o Edge. También puedes escribir los precios a mano.</p>' : ""}
 <div class="g"><label>${r.m === "farm" ? "Semillas a plantar" : "Cuántas quieres hacer"}<input type="number" id="qn" value="${n}" min="1"></label><button id="mx">Hacer solo con lo que tengo</button>${skilled(r) ? `<label>${r.m === "refine" ? "Tu especialización T" + r.t : "Tu especialización en este objeto"}<input type="number" id="sp" min="0" max="100" value="${SK.s[r.c]?.[specKey(r)] || ""}" placeholder="0"></label>` : ""}</div>
 ${skilled(r) && r.t > unlocked(r) ? `<p class="bad">Según tus datos aún no tienes desbloqueado el T${r.t} en ${CAT[r.c] || r.c}.</p>` : ""}
 <div class="step"><h3>1. Compra</h3><div class="scroll"><table class="stack"><tr><th>Material</th><th>Necesitas</th><th>Ya tengo</th><th>Comprar</th><th>Precio/ud</th><th>Dónde</th><th>Total</th></tr>${r.i.map(([id], k) => `<tr><td data-l="Material">${N(id)}</td><td data-l="Necesitas" id="n${k}"></td><td data-l="Ya tengo"><input type="number" min="0" data-have="${id}" value="${STOCK[id] || ""}" placeholder="0" aria-label="Ya tengo de ${N(id)}" style="width:90px"></td><td data-l="Comprar"><b id="c${k}"></b></td><td data-l="Precio/ud"><input type="number" min="0" data-id="${id}" value="${ov[id]}" aria-label="Precio de ${N(id)}"></td><td data-l="Dónde">${src(id, "buy", r).city || (r.m === "farm" ? "vendedor NPC" : "—")}<br><span class="tag ${src(id, "buy", r).old ? "w" : ""}">${src(id, "buy", r).note}</span></td><td data-l="Total" id="t${k}"></td></tr>`).join("")}</table></div><p><button id="cl">Copiar lista de compra</button></p></div>
 <div class="step"><h3>2. ${VERB[r.m]}</h3><p id="s2"></p></div>
 <div class="step"><h3>3. Vende${where ? " en " + where : ""}</h3><div class="g"><label>Precio de venta por unidad<input type="number" min="0" id="qs" value="${ov.sale}"></label></div><p class="m">Precio de la API ${src(r.o, "sell", r).note}</p>${((s) => (s?.h ? `<p class="m">Precio normal (30 días): <b>${fmt(s.h.med)}</b> · ${trendTxt(s.h.trend)}</p>${s.raw ? `<p class="bad">${spikeTxt(s)}</p>` : ""}` : ""))(saleOf(r))}</div>
 <p id="sum" class="total"></p><p id="st" class="m"></p><p><button id="log" class="go">Apuntar compra</button></p><p id="fc" class="m"></p>`;
    let last;
    const up = () =>
      withS(ctx, () => {
        ov.sale = +$("#qs").value;
        d.querySelectorAll("[data-id]").forEach((e) => (ov[e.dataset.id] = +e.value));
        d.querySelectorAll("[data-have]").forEach((e) => {
          const v = Math.max(0, Math.round(+e.value) || 0);
          v ? (STOCK[e.dataset.have] = v) : delete STOCK[e.dataset.have];
        });
        saveStock();
        const q = Math.max(1, Math.round(+$("#qn").value) || 1),
          c = (last = compute(r, q, ov));
        c.buys.forEach((b, k) => {
          $("#n" + k).textContent = fmt(b.need);
          $("#c" + k).textContent = fmt(b.qty);
          $("#t" + k).textContent = fmt(b.cost);
        });
        const sale = saleOf(r);
        $("#st").innerHTML = sellTimeTxt(c.made, sale?.vol, S.sell);
        const fc = focusCost(r);
        $("#fc").textContent =
          focus() && fc
            ? `Foco estimado: ${fmt(fc * Math.ceil(q / r.q))} (unos ${fmt(fc)} por fabricación). Compáralo con el que te muestra el juego.`
            : "";
        $("#s2").textContent =
          `Obtienes ${fmt(c.made)} unidades` +
          (c.fee ? ` y pagas ${fmt(c.fee)} de tasa de estación` : "") +
          (rrrOf(r) ? ". Fabrica por tandas, reutilizando lo que te devuelve" : "") +
          (c.back ? `. Recuperas de media ${fmt(c.back)} en semillas` : "") +
          ".";
        $("#sum").innerHTML = c.missing
          ? `<span class="bad">Faltan precios: escribe a mano los que estén a 0.</span>`
          : `Ahora gastas <b>${fmt(c.total + c.fee)}</b> y al vender ingresas <b>${fmt(c.income)}</b>${c.back ? " (más las semillas devueltas)" : ""}<br>${c.unknown ? `<span class="m">Pon el precio de lo que ya tienes para calcular el beneficio real.</span>` : `Beneficio real: <b class="${c.gain > 0 ? "ok" : "bad"}">${fmt(c.gain)}</b>${c.owned ? ` <span class="m">(descontando ${fmt(c.owned)} que valen tus materiales)</span>` : ""}<br><span class="m">Vende por encima de ${fmt(c.min)} para no perder.</span>`}${c.total + c.fee > +S.capital ? `<br><span class="bad">Supera la plata que has indicado.</span>` : ""}`;
      });
    d.querySelectorAll("input").forEach((e) => (e.oninput = up));
    up();
    if ($("#sp"))
      $("#sp").oninput = () => {
        const n = Math.min(100, Math.max(0, Math.round(+$("#sp").value) || 0));
        SK.s[r.c] ??= {};
        n ? (SK.s[r.c][specKey(r)] = n) : delete SK.s[r.c][specKey(r)];
        saveSK();
        up();
      };
    d.querySelector("[data-x]").onclick = () => d.close();
    $("#log").onclick = () =>
      withS(ctx, () => {
        if (last.missing || last.unknown) return toast("Faltan precios para apuntarla");
        addOp({
          title: label(r),
          units: Math.round(last.made),
          spend: last.total + last.fee,
          owned: last.owned,
          back: last.back,
          est: sellDays(last.made, saleOf(r)?.vol),
          price: ov.sale,
          gain: last.gain,
        });
      });
    $("#mx").onclick = () => {
      const q = maxFromStock(r);
      if (!q) return toast("Con lo que has apuntado no llega para ninguna");
      $("#qn").value = q;
      up();
    };
    $("#cl").onclick = () =>
      copy(
        `Compra para ${label(r)}:\n` +
          last.buys
            .filter((b) => b.qty)
            .map((b) => `- ${fmt(b.qty)} × ${b.name} a ${fmt(b.price)}${b.city ? " (" + b.city + ")" : ""}`)
            .join("\n"),
      );
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  };
  withS(ctx, render);
}
