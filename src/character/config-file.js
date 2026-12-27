/* ---------- archivo de configuración de Mi personaje (personaje.json) ---------- */
const PJFILE = "personaje.json",
  PJSEC = { refinado: "refine", fabricacion: "craft" };
const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
function skillsToCfg() {
  const out = { version: 1 };
  for (const [sec, m] of Object.entries(PJSEC)) {
    out[sec] = {};
    for (const c of catsOf(m)) {
      const sp = SK.s[c] || {},
        o = { tier: SK.tier[c] ?? null, ...(m === "craft" ? { maestria: SK.m[c] || 0 } : {}) };
      if (m === "refine") o.especializacion = Object.fromEntries([4, 5, 6, 7, 8].map((n) => ["T" + n, sp[n] || 0]));
      else o.objetos = { ...(c === "cape" ? { CAPE: 0 } : c === "bag" ? { BAG: 0 } : {}), ...sp };
      out[sec][CAT[c] || c] = o;
    }
  }
  return out;
}
/* sustituye lo que hay en Mi personaje por lo del archivo; si algo está mal no cambia nada */
function cfgToSkills(cfg) {
  if (!isObj(cfg) || !(isObj(cfg.refinado) || isObj(cfg.fabricacion)))
    throw Error("faltan los apartados «refinado» o «fabricacion»");
  if (cfg.version !== undefined && cfg.version !== 1) throw Error("versión de archivo no admitida: " + cfg.version);
  const next = { tier: {}, m: {}, s: {} },
    bad = [];
  const lvl = (v, w) => {
    if (v === undefined || v === null || v === "") return 0;
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 100) {
      bad.push(w + " debe ser un número de 0 a 100");
      return 0;
    }
    return v;
  };
  for (const [sec, m] of Object.entries(PJSEC))
    for (const [name, o] of Object.entries(cfg[sec] || {})) {
      const c = catsOf(m).find((x) => norm(CAT[x] || x) === norm(name) || norm(x) === norm(name));
      if (!c) {
        bad.push(`oficio desconocido en ${sec}: ${name}`);
        continue;
      }
      if (!isObj(o)) {
        bad.push(name + " no tiene el formato esperado");
        continue;
      }
      if (o.tier !== null && o.tier !== undefined) {
        if ([0, 2, 3, 4, 5, 6, 7, 8].includes(o.tier)) next.tier[c] = o.tier;
        else bad.push(name + ": tier debe ser null, 0 o de 2 a 8");
      }
      /* los archivos antiguos traen maestria en el refinado: se ignora */
      const mm = m === "craft" ? lvl(o.maestria, name + ": maestria") : 0;
      if (mm) next.m[c] = mm;
      for (const [k, v] of Object.entries((m === "refine" ? o.especializacion : o.objetos) || {})) {
        const key = m === "refine" ? k.replace(/^T/i, "") : k.toUpperCase();
        const known =
          m === "refine" ? /^[2-8]$/.test(key) : D.R.some((r) => r.m === "craft" && r.c === c && specKey(r) === key);
        if (!known) {
          bad.push(`${name}: «${k}» no existe`);
          continue;
        }
        const n = lvl(v, `${name} ${k}`);
        if (n) {
          next.s[c] ??= {};
          next.s[c][key] = n;
        }
      }
    }
  if (bad.length) throw Error(bad.slice(0, 3).join(" · "));
  SK.tier = next.tier;
  SK.m = next.m;
  SK.s = next.s;
  saveSK();
}
let pjNote = "";
function loadCfgText(text) {
  try {
    cfgToSkills(JSON.parse(text.replace(/^\uFEFF/, "")));
    pjNote = "";
    return true;
  } catch (e) {
    pjNote = `No se ha cargado ${PJFILE}: ${e.message}`;
    return false;
  }
}
