const esc = (t) =>
  String(t).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
/* si la app está en un servidor, lee el archivo que tenga al lado; solo lo vuelve a aplicar cuando cambia */
async function autoLoadCfg() {
  if (!/^https?:/.test(location.protocol)) return;
  let text;
  try {
    const r = await fetch(PJFILE, { cache: "no-store" });
    if (!r.ok) return;
    text = await r.text();
  } catch (e) {
    return;
  }
  const last = store.readText("albion-pj");
  if (text === last) return;
  if (loadCfgText(text)) {
    store.writeText("albion-pj", text);
    toast("Mi personaje cargado de " + PJFILE);
  } else toast(pjNote);
  draw();
}
function saveCfgFile() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(skillsToCfg(), null, 2) + "\n"], { type: "application/json" }));
  a.download = PJFILE;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/* resumen que se ve con el oficio plegado */
function skillSummary(m, c) {
  const t = SK.tier[c],
    out = [t === undefined ? "Tier de arriba" : t === 0 ? "Sin desbloquear" : "T" + t];
  if (m === "craft" && SK.m[c]) out.push("maestría " + SK.m[c]);
  const specs = Object.entries(SK.s[c] || {});
  if (specs.length)
    out.push(m === "refine" ? specs.map(([k, n]) => `T${k}: ${n}`).join(", ") : `${specs.length} objetos con espec.`);
  return out.join(" · ");
}
function skillBlock(m, c) {
  const t = SK.tier[c],
    name = CAT[c] || c,
    num = (attr, val, text, label) =>
      `<label>${text}<input type="number" inputmode="numeric" min="0" max="100" ${attr} value="${val || ""}" placeholder="0" aria-label="${label}"></label>`;
  const tier = `<label>Tier desbloqueado<select data-sk="tier" data-c="${c}" aria-label="Tier de ${name}"><option value="">El de arriba</option><option value="0" ${t === 0 ? "selected" : ""}>Ninguno</option>${[2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${t === n ? "selected" : ""}>T${n}</option>`).join("")}</select></label>`;
  const levels =
    m === "refine"
      ? `<p class="m">Especialización (0–100)</p><div class="specs">${[4, 5, 6, 7, 8].map((n) => num(`data-sk="s" data-c="${c}" data-key="${n}"`, SK.s[c]?.[n], "T" + n, `Especialización T${n} de ${name}`)).join("")}</div>`
      : num(`data-sk="m" data-c="${c}"`, SK.m[c], "Maestría (0–100)", "Maestría de " + name);
  return `<details class="skill"><summary><b>${name}</b><span class="m" data-sum="${c}">${skillSummary(m, c)}</span></summary><div class="body">${tier}${levels}</div></details>`;
}
function character(v) {
  const list = (m) =>
    `<div class="skills">${catsOf(m)
      .map((c) => skillBlock(m, c))
      .join("")}</div>`;
  v.innerHTML = `<div class="card"><h2>Mi personaje</h2><p class="m">Se guarda solo en este navegador. Toca un oficio para rellenarlo. El <b>tier</b> decide qué recetas te propone la app; la <b>especialización</b>, y al fabricar también la <b>maestría</b>, reducen el foco que gastas. <b>Sin foco no cambian los materiales ni el retorno.</b></p></div>
 <div class="card"><h3>Refinado</h3>${list("refine")}</div>
 <div class="card"><h3>Fabricación</h3><p class="m">La especialización de cada objeto se apunta al abrir su receta.</p>${list("craft")}</div>
 <div class="card"><h3>Archivo de configuración</h3><p class="m">Guarda estos datos en <b>${PJFILE}</b> para llevarlos a otro equipo. Si la app está en un servidor y el archivo está en la misma carpeta, se carga solo al abrirla y cada vez que lo cambies.</p>${pjNote ? `<p><span class="tag w">${esc(pjNote)}</span></p>` : ""}<p class="actions"><button id="pjs">Guardar ${PJFILE}</button><button id="pjl">Cargar archivo…</button><input type="file" id="pjf" accept=".json,application/json" hidden></p></div>`;
  $("#pjs").onclick = saveCfgFile;
  $("#pjl").onclick = () => $("#pjf").click();
  $("#pjf").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const ok = loadCfgText(await f.text());
    draw();
    toast(ok ? "Mi personaje cargado. Vuelve a analizar." : pjNote);
  };
  v.querySelectorAll("[data-sk]").forEach(
    (e) =>
      (e.onchange = () => {
        const { sk, c, key } = e.dataset,
          n = e.value === "" ? null : Math.min(100, Math.max(0, Math.round(+e.value) || 0));
        if (e.tagName === "INPUT" && n !== null) e.value = n;
        if (sk === "s") {
          SK.s[c] ??= {};
          n ? (SK.s[c][key] = n) : delete SK.s[c][key];
        } else if (n === null) delete SK[sk][c];
        else SK[sk][c] = n;
        saveSK();
        v.querySelector(`[data-sum="${c}"]`).textContent = skillSummary(
          e.closest(".skill").querySelector('[data-sk="s"]') ? "refine" : "craft",
          c,
        );
        toast("Guardado. Vuelve a analizar.");
      }),
  );
}
