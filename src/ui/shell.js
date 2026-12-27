function drawCfg() {
  const f = ([k, l, t, o]) =>
    `<label>${l}` +
    (t === "sel"
      ? `<select data-k="${k}">${o.map((x) => `<option ${x == S[k] ? "selected" : ""}>${x}</option>`).join("")}</select>`
      : `<input type="number" min="0" data-k="${k}" value="${S[k]}">`) +
    "</label>";
  const open = $("#cfg details")?.open;
  $("#cfg").innerHTML = `<div class="g">${CFG.filter((c) => c[5])
    .map(f)
    .join(
      "",
    )}</div><details ${open ? "open" : ""}><summary>Ajustes avanzados (tiers por actividad, foco, tasas, filtros)</summary><div class="g">${CFG.filter(
    (c) => !c[5],
  )
    .map(f)
    .join("")}</div></details>`;
  $("#cfg")
    .querySelectorAll("[data-k]")
    .forEach(
      (e) =>
        (e.onchange = () => {
          setCfg(e.dataset.k, e.value);
          drawCfg();
          draw();
          toast("Guardado. Vuelve a analizar.");
        }),
    );
}
const DEF = { craft: "cape", enchant: "cape" };
const NOTES = {
  refine:
    "Refina en la ciudad con bonus: cuero en Martlock, tela en Lymhurst, metal en Thetford, madera en Fort Sterling, piedra en Bridgewatch.",
  craft: "Se calcula sin bonus de ciudad.",
  enchant: "Compras el objeto y las runas, almas o reliquias, lo encantas y lo vendes.",
  artifact: "Los aleatorios usan 50 fragmentos (36 en General). Es una media: una tirada puede salir muy por debajo.",
  farm: "Cada ciclo tarda unas 22 h. 9 semillas por parcela.",
  fish: "Trocear pescado y hacer salsas.",
};
const TABS = () => [
  ["plan", "★ Plan de hoy"],
  ["me", "👤 Mi personaje"],
  ["ops", "📒 Mis operaciones"],
  ["best", "Qué renta"],
  ...Object.entries(MODS),
];
let advOpen = false;
function draw() {
  const main = ["plan", "me", "ops"],
    open = !main.includes(tab) || advOpen,
    btn = ([k, v]) =>
      `<button data-t="${k}" class="${k === tab ? "on" : ""}" ${k === tab ? 'aria-current="page"' : ""}>${v}</button>`,
    all = TABS();
  $("#tabs").innerHTML =
    all
      .filter((x) => main.includes(x[0]))
      .map(btn)
      .join("") +
    `<button id="adv" aria-expanded="${open}">Calculadora avanzada ${open ? "▴" : "▾"}</button>` +
    (open
      ? `<span class="brk"></span>` +
        all
          .filter((x) => !main.includes(x[0]))
          .map(btn)
          .join("")
      : "");
  $("#adv").onclick = () => {
    if (main.includes(tab)) advOpen = !advOpen;
    else {
      advOpen = false;
      tab = "plan";
    }
    draw();
  };
  $("#tabs")
    .querySelectorAll("button[data-t]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          tab = b.dataset.t;
          query = "";
          sortKey = "day";
          status("");
          draw();
        }),
    );
  const v = $("#view");
  if (tab === "plan") return plan(v);
  if (tab === "ops") return operations(v);
  if (tab === "me") return character(v);
  if (tab === "best") {
    v.innerHTML = `<div class="card">${results.best ? "" : `<h2>Cómo funciona</h2><p>Revisa arriba tu premium, tier y plata, y pulsa el botón. Verás las mejores opciones y los pasos de cada una.</p>`}<button class="go" id="go">${results.best ? "Actualizar precios" : "Analizar el mercado"}</button></div><div id="out"></div>`;
    $("#go").onclick = (e) =>
      run(e.target, async () => {
        await analyzeTab("best");
        if (tab === "best") draw();
      });
    paint("best");
    return;
  }
  const m = tab,
    cat = (filt[m] ??= DEF[m] || "Todas"),
    rs = recipes(m, cat);
  v.innerHTML = `<div class="card"><div class="g"><label>Categoría<select id="cat">${["Todas", ...catsOf(m)].map((c) => `<option value="${c}" ${c === cat ? "selected" : ""}>${CAT[c] || c}</option>`).join("")}</select></label><button class="go" id="go">Ver qué renta</button>
 <label>O calcula uno concreto<select id="pick"><option value="">Elige…</option>${rs.map((r) => `<option value="${D.R.indexOf(r)}">${label(r)}</option>`).join("")}</select></label></div><p class="m">${NOTES[m]}</p></div><div id="out"></div>`;
  paint(m);
  $("#cat").onchange = (e) => {
    filt[m] = e.target.value;
    delete results[m];
    draw();
  };
  $("#pick").onchange = (e) => {
    const r = D.R[e.target.value];
    if (!r) return;
    run(e.target, async () => {
      try {
        await loadPrices(idsOf([r]));
      } finally {
        detail(r);
      }
    });
  };
  $("#go").onclick = (e) =>
    run(e.target, async () => {
      await analyzeTab(m);
      if (tab === m) draw();
    });
}
