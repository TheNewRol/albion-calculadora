const $ = (s) => document.querySelector(s);
const trendTxt = (t) =>
  t == null
    ? "sin tendencia clara (pocos datos)"
    : t >= 0.05
      ? `▲ subiendo ${Math.round(t * 100)} %`
      : t <= -0.05
        ? `▼ bajando ${Math.round(-t * 100)} %`
        : "≈ estable";
const spikeTxt = (s) =>
  s?.raw
    ? `Pico raro: hoy piden ${fmt(s.raw)}, un ${Math.round((s.raw / s.h.med - 1) * 100)} % sobre lo normal. Calculo con ${fmt(s.p)}.`
    : "";
const timeTxt = (d) =>
  d == null
    ? "sin datos de ventas"
    : d < 1 / 24
      ? "menos de 1 h"
      : d < 1
        ? `unas ${Math.round(d * 24)} h`
        : d < 1.5
          ? "cerca de 1 día"
          : d > 30
            ? "más de un mes"
            : `unos ${Math.round(d)} días`;
const sellTimeTxt = (units, vol, mode) => {
  const t = timeTxt(sellDays(units, vol));
  if (sellDays(units, vol) == null) return "Tiempo de venta: " + t + ".";
  return mode === "Con orden"
    ? `Tiempo estimado de venta: <b>${t}</b> (suponiendo que consigues el ${+S.share} % de las ventas diarias).`
    : `Vendes al momento mientras haya compradores a ese precio. Si se agotan, cuenta con <b>${t}</b>.`;
};
/* ---------- interfaz ---------- */
const toast = (t) => {
  const e = $("#toast");
  e.textContent = t;
  e.style.display = "block";
  clearTimeout(e._t);
  e._t = setTimeout(() => (e.style.display = "none"), 2200);
};
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copiado");
  } catch (e) {
    const d = $("#detail");
    d.innerHTML = `<p>Copia este texto (Ctrl+C):</p><textarea class="copybox"></textarea><p><button data-x>Cerrar</button></p>`;
    d.querySelector("textarea").value = text;
    d.querySelector("[data-x]").onclick = () => d.close();
    if (!d.open) d.showModal();
    d.querySelector("textarea").select();
  }
}
const ageTag = (a) =>
  a == null
    ? ""
    : `<span class="tag ${a > 4 ? "w" : ""}">precio de hace ${a < 1 ? "menos de 1" : Math.round(a)} h</span>`;
status = (t) => {
  const e = $("#status");
  if (e) e.textContent = t;
};
notify = toast;
