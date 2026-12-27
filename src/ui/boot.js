/* ---------- acceso automático: parámetros en la URL y window.albion ----------
   albion_app.html#premium=si&tier=5&capital=500000&city=Martlock&tab=craft&auto=1 */
window.albion = {
  help: "albion.set({premium:'Sí',tier:5,capital:500000}); await albion.analyze('best'|'refine'|'craft'|'enchant'|'artifact'|'farm'|'fish'); albion.report(); albion.plan(indice,cantidad)",
  set(o) {
    Object.entries(o).forEach(([k, v]) => {
      const c = CFG.find((x) => x[0] === k);
      if (!c) throw Error("Ajuste desconocido: " + k);
      if (c[2] === "sel") {
        v = c[3].find((x) => norm(x) === norm(v));
        if (v === undefined) throw Error(`${k} admite: ${c[3].join(", ")}`);
      }
      setCfg(k, v);
    });
    drawCfg();
    draw();
    return { ...S };
  },
  async analyze(key = "best") {
    const rows = await analyzeTab(key);
    tab = key;
    draw();
    return rows.slice(0, 15).map((x) => ({
      indice: D.R.indexOf(x.r),
      actividad: x.r.m,
      nombre: label(x.r),
      comprarEn: x.buys,
      venderEn: x.city,
      gananciaUd: Math.round(x.profit),
      unidades: x.units,
      gananciaDia: Math.round(x.day),
      antiguedadHoras: x.age,
    }));
  },
  report,
  plan(i, q = 10) {
    const r = D.R[i];
    return { nombre: label(r), ...compute(r, q, prices(r)) };
  },
};
drawCfg();
draw();
autoLoadCfg();
(function () {
  const h = new URLSearchParams(location.hash.slice(1));
  if (![...h.keys()].length) return;
  const o = {},
    bad = [];
  h.forEach((v, k) => {
    if (k === "tab" || k === "auto") return;
    try {
      albion.set({ [k]: v });
    } catch (e) {
      bad.push(e.message);
    }
  });
  const t = h.get("tab");
  if (t && TABS().some((x) => x[0] === t)) {
    tab = t;
    draw();
  }
  if (bad.length) status(bad.join(" · "));
  if (h.get("auto") === "1") $("#go")?.click();
})();
/* ---------- instalar como app (solo cuando se sirve por web) ---------- */
(function () {
  if (!/^https?:/.test(location.protocol)) return;
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return;
  const box = $("#install");
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    box.innerHTML = "<button>📲 Instalar app</button>";
    box.hidden = false;
    box.firstChild.onclick = async () => {
      box.hidden = true;
      e.prompt();
      await e.userChoice;
    };
  });
  addEventListener("appinstalled", () => (box.hidden = true));
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
    box.innerHTML =
      '<span class="m">Para instalarla: en Safari pulsa Compartir y luego «Añadir a pantalla de inicio».</span>';
    box.hidden = false;
  }
})();
