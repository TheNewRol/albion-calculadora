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
function character(v) {
  const row = (m) =>
    catsOf(m)
      .map((c) => {
        const t = SK.tier[c],
          num = (attr, val, label) =>
            `<input type="number" min="0" max="100" ${attr} value="${val || ""}" placeholder="0" aria-label="${label}" style="width:74px">`;
        return `<tr><td data-l="Oficio">${CAT[c] || c}</td><td data-l="Tier desbloqueado"><select data-sk="tier" data-c="${c}" aria-label="Tier de ${CAT[c] || c}"><option value="">El de arriba</option><option value="0" ${t === 0 ? "selected" : ""}>Ninguno</option>${[2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${t === n ? "selected" : ""}>T${n}</option>`).join("")}</select></td><td data-l="Maestría">${num(`data-sk="m" data-c="${c}"`, SK.m[c], "Maestría " + (CAT[c] || c))}</td>${m === "refine" ? [4, 5, 6, 7, 8].map((n) => `<td data-l="Espec. T${n}">${num(`data-sk="s" data-c="${c}" data-key="${n}"`, SK.s[c]?.[n], "Especialización T" + n + " " + c)}</td>`).join("") : ""}</tr>`;
      })
      .join("");
  v.innerHTML = `<div class="card"><h2>Mi personaje</h2><p>Se guarda solo en este navegador. El <b>tier</b> decide qué recetas te propone la app. La <b>maestría</b> y la <b>especialización</b> (0–100) reducen el foco que gastas y, al fabricar equipo, mejoran la probabilidad de calidad. <b>Sin foco no cambian los materiales ni el retorno.</b></p></div>
 <div class="card"><h3>Archivo de configuración</h3><p class="m">Guarda estos datos en <b>${PJFILE}</b> para llevarlos a otro equipo. Si la app está en un servidor y el archivo está en la misma carpeta, se carga solo al abrirla y cada vez que lo cambies.</p>${pjNote ? `<p><span class="tag w">${esc(pjNote)}</span></p>` : ""}<p><button id="pjs">Guardar ${PJFILE}</button> <button id="pjl">Cargar archivo…</button><input type="file" id="pjf" accept=".json,application/json" hidden></p></div>
 <div class="card scroll"><h3>Refinado</h3><table class="stack"><tr><th>Oficio</th><th>Tier desbloqueado</th><th>Maestría</th>${[4, 5, 6, 7, 8].map((n) => `<th>Espec. T${n}</th>`).join("")}</tr>${row("refine")}</table></div>
 <div class="card scroll"><h3>Fabricación</h3><p class="m">La especialización de cada objeto se apunta al abrir su receta.</p><table class="stack"><tr><th>Oficio</th><th>Tier desbloqueado</th><th>Maestría</th></tr>${row("craft")}</table></div>`;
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
        toast("Guardado. Vuelve a analizar.");
      }),
  );
}
