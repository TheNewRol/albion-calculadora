/* ---------- interfaz ---------- */
const toast=t=>{const e=$("#toast");e.textContent=t;e.style.display="block";clearTimeout(e._t);e._t=setTimeout(()=>e.style.display="none",2200)};
async function copy(text){try{await navigator.clipboard.writeText(text);toast("Copiado")}catch(e){const d=$("#detail");d.innerHTML=`<p>Copia este texto (Ctrl+C):</p><textarea class="copybox"></textarea><p><button data-x>Cerrar</button></p>`;d.querySelector("textarea").value=text;d.querySelector("[data-x]").onclick=()=>d.close();if(!d.open)d.showModal();d.querySelector("textarea").select()}}
function setCfg(k,v){S[k]=v;routes=null;if(k==="tier")TIERS.forEach(t=>S[t]=v);if(k==="server"){P={};H={}}results={};saveCfg()}
function drawCfg(){const f=([k,l,t,o])=>`<label>${l}`+(t==="sel"?`<select data-k="${k}">${o.map(x=>`<option ${x==S[k]?"selected":""}>${x}</option>`).join("")}</select>`:`<input type="number" min="0" data-k="${k}" value="${S[k]}">`)+"</label>";
 const open=$("#cfg details")?.open;
 $("#cfg").innerHTML=`<div class="g">${CFG.filter(c=>c[5]).map(f).join("")}</div><details ${open?"open":""}><summary>Ajustes avanzados (tiers por actividad, foco, tasas, filtros)</summary><div class="g">${CFG.filter(c=>!c[5]).map(f).join("")}</div></details>`;
 $("#cfg").querySelectorAll("[data-k]").forEach(e=>e.onchange=()=>{setCfg(e.dataset.k,e.value);drawCfg();draw();toast("Guardado. Vuelve a analizar.")})}
const ageTag=a=>a==null?"":`<span class="tag ${a>4?"w":""}">precio de hace ${a<1?"menos de 1":Math.round(a)} h</span>`;
const travel=x=>x.buys.length>1||x.buys[0]!==x.city;
const invest=x=>{const c=compute(x.r,x.units,prices(x.r));return c.total+c.fee};
const bestSet=()=>[...recipes("refine"),...recipes("craft","cape"),...recipes("craft","bag"),...recipes("enchant","cape"),...recipes("artifact").filter(r=>!r.pool),...recipes("farm"),...recipes("fish")];
function rowsFor(key){let rows=results[key]||[];const q=query.toLowerCase();if(q)rows=rows.filter(x=>(label(x.r)+" "+MODS[x.r.m]).toLowerCase().includes(q));return [...rows].sort((a,b)=>b[sortKey]-a[sortKey])}
function table(key){const all=rowsFor(key),best=key==="best";
 const th=(k,l)=>`<th data-s="${k}" tabindex="0">${l}${sortKey===k?" ▼":""}</th>`;
 return `<div class="card"><div class="g" style="justify-content:space-between"><input id="q" type="search" placeholder="Buscar por nombre…" value="${query}" aria-label="Buscar"><button id="rep">Copiar informe</button></div>
 <div class="scroll"><table><tr><th>Qué hacer</th><th>Comprar en → vender en</th><th data-s="profit" tabindex="0" class="hm">Ganas/ud</th><th data-s="margin" tabindex="0" class="hm">Margen</th>${th("day","Ganancia/día")}</tr>`+
 all.slice(0,40).map(x=>`<tr class="r" tabindex="0" data-i="${D.R.indexOf(x.r)}" data-u="${x.units}"><td>${label(x.r)}<br>${best?`<span class="tag">${MODS[x.r.m]}</span> `:""}${ageTag(x.age)} ${x.s.h?`<span class="tag ${x.s.raw||x.s.h.trend<=-.1?"w":""}">${x.s.raw?"pico de precio":trendTxt(x.s.h.trend)}</span>`:""}</td><td>${x.buys.join(" + ")} → ${x.city}</td><td class="ok hm">${fmt(x.profit)}</td><td class="hm">${Math.round(x.margin*100)}%</td><td class="ok"><b>${fmt(x.day)}</b><br><span class="m">venta: ${timeTxt(sellDays(outUnits(x.r,x.units),x.vol))}</span></td></tr>`).join("")+
 `</table></div>${all.length?`<p class="m">${Math.min(40,all.length)} de ${all.length}. Pulsa una fila para ver los pasos.</p>`:`<p class="m">Ningún nombre coincide con la búsqueda.</p>`}</div>`}
function results_html(key){const rows=results[key];if(!rows)return "";
 if(!rows.length)return `<div class="card"><h2>No hay nada rentable con estos filtros</h2><p class="m">Suele ser porque faltan precios recientes.</p><button id="relax" class="go">Aceptar precios de hasta 48 h y analizar</button></div>`;
 let cards="";if(key==="best"){const seen=new Set(),top=[];[...rows].sort((a,b)=>b.day-a.day).forEach(x=>{if(!seen.has(x.r.m)&&top.length<3){seen.add(x.r.m);top.push(x)}});
  cards=`<h2>Lo que más renta ahora, una opción por actividad</h2><div class="top">${top.map((x,n)=>`<div class="pick"><span class="tag">${n+1}. ${MODS[x.r.m]}</span><strong>${label(x.r)}</strong><b class="big">+${fmt(x.day)} / día</b><span>${fmt(x.units)} uds · inviertes ${fmt(invest(x))} · margen ${Math.round(x.margin*100)}%</span><span class="m">Compra en ${x.buys.join(" y ")}, vende en ${x.city}${travel(x)?" (hay que viajar)":""}</span>${ageTag(x.age)}<span class="m">Venta: ${timeTxt(sellDays(outUnits(x.r,x.units),x.vol))}</span><button class="go" data-i="${D.R.indexOf(x.r)}" data-u="${x.units}">Ver pasos</button></div>`).join("")}</div>`}
 return cards+table(key)}
function paint(key){const out=$("#out");out.innerHTML=results_html(key);
 out.querySelectorAll("[data-i]").forEach(t=>{t.onclick=()=>detail(D.R[t.dataset.i],+t.dataset.u||10);t.onkeydown=e=>{if(e.key==="Enter")t.click()}});
 out.querySelectorAll("[data-s]").forEach(t=>{t.onclick=()=>{sortKey=t.dataset.s;paint(key)};t.onkeydown=e=>{if(e.key==="Enter")t.click()}});
 const q=out.querySelector("#q");if(q)q.oninput=()=>{query=q.value;const p=q.selectionStart;paint(key);const n=$("#q");n.focus();try{n.setSelectionRange(p,p)}catch(e){}};
 const rp=out.querySelector("#rep");if(rp)rp.onclick=()=>copy(report(key));
 const rx=out.querySelector("#relax");if(rx)rx.onclick=()=>{setCfg("hours",48);drawCfg();$("#go").click()}}
/* informe en texto, pensado para pegarlo en un chat */
function report(key=tab){const cfg=["premium","focus","tier","tRef","tCraft","tFarm","tFish","capital","city","server","fee","buy","sell","hours","share"].map(k=>`${k}=${S[k]}`).join(", ");
 return `INFORME ALBION (${new Date().toLocaleString("es-ES")})\nAjustes: ${cfg}\n| actividad | qué | comprar en | vender en | coste/ud | venta/ud | gana/ud | uds | ganancia/día | antigüedad h |\n|---|---|---|---|---|---|---|---|---|---|\n`+
 rowsFor(key).slice(0,15).map(x=>`| ${MODS[x.r.m]} | ${label(x.r)} | ${x.buys.join(" + ")} | ${x.city} | ${Math.round(x.cost)} | ${Math.round(x.sale)} | ${Math.round(x.profit)} | ${x.units} | ${Math.round(x.day)} | ${x.age==null?"?":x.age.toFixed(1)} |`).join("\n")}
async function run(btn,fn){const txt=btn.textContent;btn.disabled=true;if(btn.tagName==="BUTTON")btn.textContent="Analizando…";
 try{await fn();status("Actualizado a las "+new Date().toLocaleTimeString("es-ES"))}catch(e){status(e instanceof TypeError?"No se puede conectar con la API desde aquí. Si estás viendo el archivo en la vista previa del chat, descárgalo y ábrelo con doble clic en Chrome o Edge.":"No se pudo consultar el mercado ("+e.message+"). Vuelve a pulsar en unos minutos; la calculadora funciona con precios a mano.")}
 btn.disabled=false;btn.textContent=txt}
/* ---------- pasos y calculadora ---------- */
const needOf=(r,q,c,ret)=>{const rrr=rrrOf(r),runs=Math.ceil(q/r.q);return ret&&rrr?Math.min(runs*c,Math.ceil(runs*c*(1-rrr)+c*rrr)):runs*c};
/* máximo que se puede producir sin comprar nada */
function maxFromStock(r){let lo=0,hi=1;const ok=q=>r.i.every(([id,c,ret])=>needOf(r,q,c,ret)<=(STOCK[id]||0));while(hi<1e6&&ok(hi))hi*=2;while(hi-lo>1){const m=(lo+hi)>>1;ok(m)?lo=m:hi=m}return lo}
function compute(r,q,ov){const rrr=rrrOf(r),runs=Math.ceil(q/r.q);let total=0,owned=0,unknown=false;
 const buys=r.i.map(([id,c,ret])=>{const need=needOf(r,q,c,ret),have=Math.min(need,STOCK[id]||0),qty=need-have,price=ov[id]||0,cost=qty*price*buyMul();total+=cost;owned+=have*price*buyMul();if(have&&!price)unknown=true;return{id,name:N(id),need,have,qty,price,cost,city:buyP(id)?.city||(r.m==="farm"?"vendedor NPC":null)}});
 const made=r.m==="farm"?q*yld():runs*r.q,fee=r.m==="farm"?0:runs*r.v*.1125*S.fee/100,back=r.m==="farm"?q*(r.ch+(focus()?r.bonus:0))*(ov[r.i[0][0]]||0):0;
 const income=made*(ov.sale||0)*netMul();
 return{buys,total,owned,unknown,fee,back,made,income,gain:income-total-owned-fee+back,cash:income-total-fee+back,min:(total+owned+fee-back)/(made*netMul()),missing:!ov.sale||buys.some(b=>b.qty&&!b.price)}}
/* último precio conocido, aunque supere el límite de antigüedad */
function lastP(id,side){let best=null;const [k,dk]=side==="buy"?(S.buy==="Con orden"?["buy_price_max","buy_price_max_date"]:["sell_price_min","sell_price_min_date"]):(S.sell==="Con orden"?["sell_price_min","sell_price_min_date"]:["buy_price_max","buy_price_max_date"]);
 for(const c of cities()){const x=P[id]?.c[c];if(!x||!(x[k]>1))continue;if(!best||x[dk]>best.d)best={p:x[k]+(k==="buy_price_max"&&side==="buy"?1:k==="sell_price_min"&&side==="sell"?-1:0),city:c,d:x[dk]}}return best}
const src=(id,side,r)=>{const f=side==="buy"?buyP(id):saleOf(r);const x=f||(side==="sell"&&r.pool?null:lastP(id,side));if(!x)return{p:0,city:null,note:"sin dato: míralo en el juego"};
 const h=x.d?(Date.now()-Date.parse(x.d+"Z"))/36e5:null;return{p:x.p,city:x.city,old:!f,note:h==null?"":`hace ${h<1?"menos de 1":Math.round(h)} h${f?"":fresh(x.d)?" (sin ventas recientes, confírmalo)":" (antiguo, confírmalo)"}`}};
const prices=r=>{const o={sale:Math.round(src(r.o,"sell",r).p)};r.i.forEach(([id])=>o[id]=Math.round(src(id,"buy",r).p||(r.m==="farm"?r.npc:0)));return o};
const VERB={refine:"Refina",craft:"Fabrica",enchant:"Encanta",artifact:"Crea el artefacto",farm:"Planta y cosecha",fish:"Procesa"};
let STOCK={};try{STOCK=JSON.parse(localStorage.getItem("albion-stock"))||{}}catch(e){}
const saveStock=()=>{try{localStorage.setItem("albion-stock",JSON.stringify(STOCK))}catch(e){}};
async function detail(r,n=10,ctx={}){const d=$("#detail");let failed=false;
 if(idsOf([r]).some(i=>!i.startsWith("POOL")&&!P[i])){status("Descargando precios…");try{await loadPrices(idsOf([r]));status("")}catch(e){failed=true;status("No se pudo consultar el mercado: "+e.message)}}
 try{await loadHist(r.pool||[r.o]);status("")}catch(e){}
 const render=()=>{
 const ov=prices(r),where=saleOf(r)?.city;
 d.innerHTML=`<div class="g" style="justify-content:space-between"><h2>${label(r)}</h2><button data-x aria-label="Cerrar">✕ Cerrar</button></div>
 ${failed?'<p class="bad">No se puede conectar con la API desde aquí. Si estás viendo el archivo en la vista previa del chat, descárgalo y ábrelo con doble clic en Chrome o Edge. También puedes escribir los precios a mano.</p>':""}
 <div class="g"><label>${r.m==="farm"?"Semillas a plantar":"Cuántas quieres hacer"}<input type="number" id="qn" value="${n}" min="1"></label><button id="mx">Hacer solo con lo que tengo</button>${skilled(r)?`<label>${r.m==="refine"?"Tu especialización T"+r.t:"Tu especialización en este objeto"}<input type="number" id="sp" min="0" max="100" value="${SK.s[r.c]?.[specKey(r)]||""}" placeholder="0"></label>`:""}</div>
 ${skilled(r)&&r.t>unlocked(r)?`<p class="bad">Según tus datos aún no tienes desbloqueado el T${r.t} en ${CAT[r.c]||r.c}.</p>`:""}
 <div class="step"><h3>1. Compra</h3><div class="scroll"><table class="stack"><tr><th>Material</th><th>Necesitas</th><th>Ya tengo</th><th>Comprar</th><th>Precio/ud</th><th>Dónde</th><th>Total</th></tr>${r.i.map(([id],k)=>`<tr><td data-l="Material">${N(id)}</td><td data-l="Necesitas" id="n${k}"></td><td data-l="Ya tengo"><input type="number" min="0" data-have="${id}" value="${STOCK[id]||""}" placeholder="0" aria-label="Ya tengo de ${N(id)}" style="width:90px"></td><td data-l="Comprar"><b id="c${k}"></b></td><td data-l="Precio/ud"><input type="number" min="0" data-id="${id}" value="${ov[id]}" aria-label="Precio de ${N(id)}"></td><td data-l="Dónde">${src(id,"buy",r).city||(r.m==="farm"?"vendedor NPC":"—")}<br><span class="tag ${src(id,"buy",r).old?"w":""}">${src(id,"buy",r).note}</span></td><td data-l="Total" id="t${k}"></td></tr>`).join("")}</table></div><p><button id="cl">Copiar lista de compra</button></p></div>
 <div class="step"><h3>2. ${VERB[r.m]}</h3><p id="s2"></p></div>
 <div class="step"><h3>3. Vende${where?" en "+where:""}</h3><div class="g"><label>Precio de venta por unidad<input type="number" min="0" id="qs" value="${ov.sale}"></label></div><p class="m">Precio de la API ${src(r.o,"sell",r).note}</p>${(s=>s?.h?`<p class="m">Precio normal (30 días): <b>${fmt(s.h.med)}</b> · ${trendTxt(s.h.trend)}</p>${s.raw?`<p class="bad">${spikeTxt(s)}</p>`:""}`:"")(saleOf(r))}</div>
 <p id="sum" class="total"></p><p id="st" class="m"></p><p><button id="log" class="go">Apuntar compra</button></p><p id="fc" class="m"></p>`;
 let last;const up=()=>withS(ctx,()=>{ov.sale=+$("#qs").value;d.querySelectorAll("[data-id]").forEach(e=>ov[e.dataset.id]=+e.value);d.querySelectorAll("[data-have]").forEach(e=>{const v=Math.max(0,Math.round(+e.value)||0);v?STOCK[e.dataset.have]=v:delete STOCK[e.dataset.have]});saveStock();const q=Math.max(1,Math.round(+$("#qn").value)||1),c=last=compute(r,q,ov);
  c.buys.forEach((b,k)=>{$("#n"+k).textContent=fmt(b.need);$("#c"+k).textContent=fmt(b.qty);$("#t"+k).textContent=fmt(b.cost)});
  const sale=saleOf(r);$("#st").innerHTML=sellTimeTxt(c.made,sale?.vol,S.sell);const fc=focusCost(r);$("#fc").textContent=focus()&&fc?`Foco estimado: ${fmt(fc*Math.ceil(q/r.q))} (unos ${fmt(fc)} por fabricación). Compáralo con el que te muestra el juego.`:"";
  $("#s2").textContent=`Obtienes ${fmt(c.made)} unidades`+(c.fee?` y pagas ${fmt(c.fee)} de tasa de estación`:"")+(rrrOf(r)?". Fabrica por tandas, reutilizando lo que te devuelve":"")+(c.back?`. Recuperas de media ${fmt(c.back)} en semillas`:"")+".";
  $("#sum").innerHTML=c.missing?`<span class="bad">Faltan precios: escribe a mano los que estén a 0.</span>`:`Ahora gastas <b>${fmt(c.total+c.fee)}</b> y al vender ingresas <b>${fmt(c.income)}</b>${c.back?" (más las semillas devueltas)":""}<br>${c.unknown?`<span class="m">Pon el precio de lo que ya tienes para calcular el beneficio real.</span>`:`Beneficio real: <b class="${c.gain>0?"ok":"bad"}">${fmt(c.gain)}</b>${c.owned?` <span class="m">(descontando ${fmt(c.owned)} que valen tus materiales)</span>`:""}<br><span class="m">Vende por encima de ${fmt(c.min)} para no perder.</span>`}${c.total+c.fee>+S.capital?`<br><span class="bad">Supera la plata que has indicado.</span>`:""}`});
 d.querySelectorAll("input").forEach(e=>e.oninput=up);up();
 if($("#sp"))$("#sp").oninput=()=>{const n=Math.min(100,Math.max(0,Math.round(+$("#sp").value)||0));SK.s[r.c]??={};n?SK.s[r.c][specKey(r)]=n:delete SK.s[r.c][specKey(r)];saveSK();up()};
 d.querySelector("[data-x]").onclick=()=>d.close();
 $("#log").onclick=()=>withS(ctx,()=>{if(last.missing||last.unknown)return toast("Faltan precios para apuntarla");addOp({title:label(r),units:Math.round(last.made),spend:last.total+last.fee,owned:last.owned,back:last.back,est:sellDays(last.made,saleOf(r)?.vol),price:ov.sale,gain:last.gain})});
 $("#mx").onclick=()=>{const q=maxFromStock(r);if(!q)return toast("Con lo que has apuntado no llega para ninguna");$("#qn").value=q;up()};
 $("#cl").onclick=()=>copy(`Compra para ${label(r)}:\n`+last.buys.filter(b=>b.qty).map(b=>`- ${fmt(b.qty)} × ${b.name} a ${fmt(b.price)}${b.city?" ("+b.city+")":""}`).join("\n"));
 if(!d.open)d.showModal();d.scrollTop=0};
 withS(ctx,render)}
/* ---------- vistas ---------- */
const catsOf=m=>[...new Set(D.R.filter(r=>r.m===m).map(r=>r.c))].sort();
const CAT={cape:"Capas",bag:"Bolsas",tools:"Herramientas",gatherergear:"Equipo de recolector",offhand:"Mano secundaria",plate_shoes:"Botas de placas",plate_helmet:"Casco de placas",plate_armor:"Armadura de placas",leather_helmet:"Capucha de cuero",leather_armor:"Chaqueta de cuero",leather_shoes:"Zapatos de cuero",cloth_helmet:"Capirote de tela",cloth_armor:"Túnica de tela",cloth_shoes:"Sandalias de tela",dagger:"Dagas",bow:"Arcos",crossbow:"Ballestas",cursestaff:"Bastones malditos",firestaff:"Bastones de fuego",froststaff:"Bastones de escarcha",arcanestaff:"Bastones arcanos",holystaff:"Bastones sagrados",naturestaff:"Bastones de naturaleza",spear:"Lanzas",axe:"Hachas",sword:"Espadas",quarterstaff:"Varas",hammer:"Martillos",mace:"Mazas",knuckles:"Guanteletes",shapeshifterstaff:"Bastones cambiaformas"};
const DEF={craft:"cape",enchant:"cape"};
const NOTES={refine:"Refina en la ciudad con bonus: cuero en Martlock, tela en Lymhurst, metal en Thetford, madera en Fort Sterling, piedra en Bridgewatch.",
 craft:"Se calcula sin bonus de ciudad.",enchant:"Compras el objeto y las runas, almas o reliquias, lo encantas y lo vendes.",
 artifact:"Los aleatorios usan 50 fragmentos (36 en General). Es una media: una tirada puede salir muy por debajo.",
 farm:"Cada ciclo tarda unas 22 h. 9 semillas por parcela.",fish:"Trocear pescado y hacer salsas."};
const TABS=()=>[["plan","★ Plan de hoy"],["me","👤 Mi personaje"],["ops","📒 Mis operaciones"],["best","Qué renta"],...Object.entries(MODS)];
let advOpen=false;
function draw(){const main=["plan","me","ops"],open=!main.includes(tab)||advOpen,btn=([k,v])=>`<button data-t="${k}" class="${k===tab?"on":""}" ${k===tab?'aria-current="page"':""}>${v}</button>`,all=TABS();
 $("#tabs").innerHTML=all.filter(x=>main.includes(x[0])).map(btn).join("")+`<button id="adv" aria-expanded="${open}">Calculadora avanzada ${open?"▴":"▾"}</button>`+(open?`<span class="brk"></span>`+all.filter(x=>!main.includes(x[0])).map(btn).join(""):"");
 $("#adv").onclick=()=>{if(main.includes(tab))advOpen=!advOpen;else{advOpen=false;tab="plan"}draw()};
 $("#tabs").querySelectorAll("button[data-t]").forEach(b=>b.onclick=()=>{tab=b.dataset.t;query="";sortKey="day";status("");draw()});const v=$("#view");
 if(tab==="plan")return plan(v);
 if(tab==="ops")return operations(v);
 if(tab==="me")return character(v);
 if(tab==="best"){v.innerHTML=`<div class="card">${results.best?"":`<h2>Cómo funciona</h2><p>Revisa arriba tu premium, tier y plata, y pulsa el botón. Verás las mejores opciones y los pasos de cada una.</p>`}<button class="go" id="go">${results.best?"Actualizar precios":"Analizar el mercado"}</button></div><div id="out"></div>`;
  $("#go").onclick=e=>run(e.target,async()=>{await analyzeTab("best");if(tab==="best")draw()});paint("best");return}
 const m=tab,cat=filt[m]??=DEF[m]||"Todas",rs=recipes(m,cat);
 v.innerHTML=`<div class="card"><div class="g"><label>Categoría<select id="cat">${["Todas",...catsOf(m)].map(c=>`<option value="${c}" ${c===cat?"selected":""}>${CAT[c]||c}</option>`).join("")}</select></label><button class="go" id="go">Ver qué renta</button>
 <label>O calcula uno concreto<select id="pick"><option value="">Elige…</option>${rs.map(r=>`<option value="${D.R.indexOf(r)}">${label(r)}</option>`).join("")}</select></label></div><p class="m">${NOTES[m]}</p></div><div id="out"></div>`;paint(m);
 $("#cat").onchange=e=>{filt[m]=e.target.value;delete results[m];draw()};
 $("#pick").onchange=e=>{const r=D.R[e.target.value];if(!r)return;run(e.target,async()=>{try{await loadPrices(idsOf([r]))}finally{detail(r)}})};
 $("#go").onclick=e=>run(e.target,async()=>{await analyzeTab(m);if(tab===m)draw()})}
async function analyzeTab(key){Object.values(P).forEach(x=>x.at=0);H={};results[key]=await analyze(key==="best"?bestSet():recipes(key,filt[key]??=DEF[key]||"Todas"));return results[key]}
/* ---------- archivo de configuración de Mi personaje (personaje.json) ---------- */
const PJFILE="personaje.json", PJSEC={refinado:"refine",fabricacion:"craft"};
const isObj=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
const esc=t=>String(t).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
function skillsToCfg(){const out={version:1};for(const [sec,m] of Object.entries(PJSEC)){out[sec]={};for(const c of catsOf(m)){const sp=SK.s[c]||{},o={tier:SK.tier[c]??null,maestria:SK.m[c]||0};
  if(m==="refine")o.especializacion=Object.fromEntries([4,5,6,7,8].map(n=>["T"+n,sp[n]||0]));
  else o.objetos={...(c==="cape"?{CAPE:0}:c==="bag"?{BAG:0}:{}),...sp};
  out[sec][CAT[c]||c]=o}}return out}
/* sustituye lo que hay en Mi personaje por lo del archivo; si algo está mal no cambia nada */
function cfgToSkills(cfg){if(!isObj(cfg)||!(isObj(cfg.refinado)||isObj(cfg.fabricacion)))throw Error("faltan los apartados «refinado» o «fabricacion»");
 const next={tier:{},m:{},s:{}},bad=[];
 const lvl=(v,w)=>{if(v===undefined||v===null||v==="")return 0;if(typeof v!=="number"||!Number.isInteger(v)||v<0||v>100){bad.push(w+" debe ser un número de 0 a 100");return 0}return v};
 for(const [sec,m] of Object.entries(PJSEC))for(const [name,o] of Object.entries(cfg[sec]||{})){
  const c=catsOf(m).find(x=>norm(CAT[x]||x)===norm(name)||norm(x)===norm(name));if(!c){bad.push(`oficio desconocido en ${sec}: ${name}`);continue}
  if(!isObj(o)){bad.push(name+" no tiene el formato esperado");continue}
  if(o.tier!==null&&o.tier!==undefined){if([0,2,3,4,5,6,7,8].includes(o.tier))next.tier[c]=o.tier;else bad.push(name+": tier debe ser null, 0 o de 2 a 8")}
  const mm=lvl(o.maestria,name+": maestria");if(mm)next.m[c]=mm;
  for(const [k,v] of Object.entries((m==="refine"?o.especializacion:o.objetos)||{})){const key=m==="refine"?k.replace(/^T/i,""):k.toUpperCase();
   const known=m==="refine"?/^[2-8]$/.test(key):D.R.some(r=>r.m==="craft"&&r.c===c&&specKey(r)===key);
   if(!known){bad.push(`${name}: «${k}» no existe`);continue}const n=lvl(v,`${name} ${k}`);if(n){next.s[c]??={};next.s[c][key]=n}}}
 if(bad.length)throw Error(bad.slice(0,3).join(" · "));
 SK.tier=next.tier;SK.m=next.m;SK.s=next.s;saveSK()}
let pjNote="";
function loadCfgText(text){try{cfgToSkills(JSON.parse(text.replace(/^\uFEFF/,"")));pjNote="";return true}catch(e){pjNote=`No se ha cargado ${PJFILE}: ${e.message}`;return false}}
/* si la app está en un servidor, lee el archivo que tenga al lado; solo lo vuelve a aplicar cuando cambia */
async function autoLoadCfg(){if(!/^https?:/.test(location.protocol))return;let text;
 try{const r=await fetch(PJFILE,{cache:"no-store"});if(!r.ok)return;text=await r.text()}catch(e){return}
 let last=null;try{last=localStorage.getItem("albion-pj")}catch(e){}
 if(text===last)return;if(loadCfgText(text)){try{localStorage.setItem("albion-pj",text)}catch(e){}toast("Mi personaje cargado de "+PJFILE)}else toast(pjNote);draw()}
function saveCfgFile(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(skillsToCfg(),null,2)+"\n"],{type:"application/json"}));a.download=PJFILE;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function character(v){
 const row=m=>catsOf(m).map(c=>{const t=SK.tier[c],num=(attr,val,label)=>`<input type="number" min="0" max="100" ${attr} value="${val||""}" placeholder="0" aria-label="${label}" style="width:74px">`;
  return `<tr><td data-l="Oficio">${CAT[c]||c}</td><td data-l="Tier desbloqueado"><select data-sk="tier" data-c="${c}" aria-label="Tier de ${CAT[c]||c}"><option value="">El de arriba</option><option value="0" ${t===0?"selected":""}>Ninguno</option>${[2,3,4,5,6,7,8].map(n=>`<option value="${n}" ${t===n?"selected":""}>T${n}</option>`).join("")}</select></td><td data-l="Maestría">${num(`data-sk="m" data-c="${c}"`,SK.m[c],"Maestría "+(CAT[c]||c))}</td>${m==="refine"?[4,5,6,7,8].map(n=>`<td data-l="Espec. T${n}">${num(`data-sk="s" data-c="${c}" data-key="${n}"`,SK.s[c]?.[n],"Especialización T"+n+" "+c)}</td>`).join(""):""}</tr>`}).join("");
 v.innerHTML=`<div class="card"><h2>Mi personaje</h2><p>Se guarda solo en este navegador. El <b>tier</b> decide qué recetas te propone la app. La <b>maestría</b> y la <b>especialización</b> (0–100) reducen el foco que gastas y, al fabricar equipo, mejoran la probabilidad de calidad. <b>Sin foco no cambian los materiales ni el retorno.</b></p></div>
 <div class="card"><h3>Archivo de configuración</h3><p class="m">Guarda estos datos en <b>${PJFILE}</b> para llevarlos a otro equipo. Si la app está en un servidor y el archivo está en la misma carpeta, se carga solo al abrirla y cada vez que lo cambies.</p>${pjNote?`<p><span class="tag w">${esc(pjNote)}</span></p>`:""}<p><button id="pjs">Guardar ${PJFILE}</button> <button id="pjl">Cargar archivo…</button><input type="file" id="pjf" accept=".json,application/json" hidden></p></div>
 <div class="card scroll"><h3>Refinado</h3><table class="stack"><tr><th>Oficio</th><th>Tier desbloqueado</th><th>Maestría</th>${[4,5,6,7,8].map(n=>`<th>Espec. T${n}</th>`).join("")}</tr>${row("refine")}</table></div>
 <div class="card scroll"><h3>Fabricación</h3><p class="m">La especialización de cada objeto se apunta al abrir su receta.</p><table class="stack"><tr><th>Oficio</th><th>Tier desbloqueado</th><th>Maestría</th></tr>${row("craft")}</table></div>`;
 $("#pjs").onclick=saveCfgFile;$("#pjl").onclick=()=>$("#pjf").click();
 $("#pjf").onchange=async e=>{const f=e.target.files[0];if(!f)return;const ok=loadCfgText(await f.text());draw();toast(ok?"Mi personaje cargado. Vuelve a analizar.":pjNote)};
 v.querySelectorAll("[data-sk]").forEach(e=>e.onchange=()=>{const {sk,c,key}=e.dataset,n=e.value===""?null:Math.min(100,Math.max(0,Math.round(+e.value)||0));if(e.tagName==="INPUT"&&n!==null)e.value=n;
  if(sk==="s"){SK.s[c]??={};n?SK.s[c][key]=n:delete SK.s[c][key]}else if(n===null)delete SK[sk][c];else SK[sk][c]=n;saveSK();toast("Guardado. Vuelve a analizar.")})}
/* ---------- acceso automático: parámetros en la URL y window.albion ----------
   albion_app.html#premium=si&tier=5&capital=500000&city=Martlock&tab=craft&auto=1 */
window.albion={
 help:"albion.set({premium:'Sí',tier:5,capital:500000}); await albion.analyze('best'|'refine'|'craft'|'enchant'|'artifact'|'farm'|'fish'); albion.report(); albion.plan(indice,cantidad)",
 set(o){Object.entries(o).forEach(([k,v])=>{const c=CFG.find(x=>x[0]===k);if(!c)throw Error("Ajuste desconocido: "+k);if(c[2]==="sel"){v=c[3].find(x=>norm(x)===norm(v));if(v===undefined)throw Error(`${k} admite: ${c[3].join(", ")}`)}setCfg(k,v)});drawCfg();draw();return {...S}},
 async analyze(key="best"){const rows=await analyzeTab(key);tab=key;draw();return rows.slice(0,15).map(x=>({indice:D.R.indexOf(x.r),actividad:x.r.m,nombre:label(x.r),comprarEn:x.buys,venderEn:x.city,gananciaUd:Math.round(x.profit),unidades:x.units,gananciaDia:Math.round(x.day),antiguedadHoras:x.age}))},
 report, plan(i,q=10){const r=D.R[i];return{nombre:label(r),...compute(r,q,prices(r))}}};
const norm=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
drawCfg();draw();autoLoadCfg();
(function(){const h=new URLSearchParams(location.hash.slice(1));if(![...h.keys()].length)return;const o={},bad=[];h.forEach((v,k)=>{if(k==="tab"||k==="auto")return;try{albion.set({[k]:v})}catch(e){bad.push(e.message)}});
 const t=h.get("tab");if(t&&TABS().some(x=>x[0]===t)){tab=t;draw()}if(bad.length)status(bad.join(" · "));if(h.get("auto")==="1")$("#go")?.click()})();
/* ---------- instalar como app (solo cuando se sirve por web) ---------- */
(function(){
 if(!/^https?:/.test(location.protocol))return;
 if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
 if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)return;
 const box=$("#install");
 addEventListener("beforeinstallprompt",e=>{e.preventDefault();box.innerHTML="<button>📲 Instalar app</button>";box.hidden=false;
  box.firstChild.onclick=async()=>{box.hidden=true;e.prompt();await e.userChoice}});
 addEventListener("appinstalled",()=>box.hidden=true);
 if(/iphone|ipad|ipod/i.test(navigator.userAgent)){box.innerHTML='<span class="m">Para instalarla: en Safari pulsa Compartir y luego «Añadir a pantalla de inicio».</span>';box.hidden=false}
})();
</script></body></html>
