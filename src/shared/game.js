const bare = (i) => (D.N[i] || i).replace(/ \.\d$/, ""),
  N = (i) =>
    (D.N[i] || i).replace(/ \.(\d)$/, (m, e) => {
      const t = /^T(\d)/.exec(i);
      return t ? ` T${t[1]}.${e}` : m;
    }),
  fmt = (v) => (v == null || !isFinite(v) ? "—" : Math.round(v).toLocaleString("es-ES"));
const HOST = {
  europe: "https://europe.albion-online-data.com",
  west: "https://west.albion-online-data.com",
  east: "https://east.albion-online-data.com",
};
const CITIES = ["Bridgewatch", "Martlock", "Lymhurst", "Fort Sterling", "Thetford", "Caerleon", "Brecilien"];
const MODS = {
  refine: "Refinado",
  craft: "Fabricación",
  enchant: "Encantamientos",
  artifact: "Artefactos",
  farm: "Cultivos",
  fish: "Pescadería",
};
const label = (r) =>
  r.label ||
  (r.m === "enchant"
    ? `${bare(r.o)}: T${r.t}.${r.frm} → T${r.t}.${r.e}`
    : r.m === "farm"
      ? `${N(r.o)} (T${r.t})`
      : r.m === "fish" || r.pool
        ? N(r.o)
        : `${bare(r.o)} - T${r.t}${r.e ? "." + r.e : ""}`);
const CAT = {
  cape: "Capas",
  bag: "Bolsas",
  tools: "Herramientas",
  gatherergear: "Equipo de recolector",
  offhand: "Mano secundaria",
  plate_shoes: "Botas de placas",
  plate_helmet: "Casco de placas",
  plate_armor: "Armadura de placas",
  leather_helmet: "Capucha de cuero",
  leather_armor: "Chaqueta de cuero",
  leather_shoes: "Zapatos de cuero",
  cloth_helmet: "Capirote de tela",
  cloth_armor: "Túnica de tela",
  cloth_shoes: "Sandalias de tela",
  dagger: "Dagas",
  bow: "Arcos",
  crossbow: "Ballestas",
  cursestaff: "Bastones malditos",
  firestaff: "Bastones de fuego",
  froststaff: "Bastones de escarcha",
  arcanestaff: "Bastones arcanos",
  holystaff: "Bastones sagrados",
  naturestaff: "Bastones de naturaleza",
  spear: "Lanzas",
  axe: "Hachas",
  sword: "Espadas",
  quarterstaff: "Varas",
  hammer: "Martillos",
  mace: "Mazas",
  knuckles: "Guanteletes",
  shapeshifterstaff: "Bastones cambiaformas",
};
const norm = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
