/* ---------- tiempo de venta: cuánto tardas si te llevas tu parte de las ventas diarias ---------- */
const sellDays=(units,vol)=>vol>0&&+S.share>0?units/(vol*S.share/100):null;
const outUnits=(r,u)=>r.m==="farm"?u*yld():u;
const timeTxt=d=>d==null?"sin datos de ventas":d<1/24?"menos de 1 h":d<1?`unas ${Math.round(d*24)} h`:d<1.5?"cerca de 1 día":d>30?"más de un mes":`unos ${Math.round(d)} días`;
const sellTimeTxt=(units,vol,mode)=>{const t=timeTxt(sellDays(units,vol));if(sellDays(units,vol)==null)return "Tiempo de venta: "+t+".";
 return mode==="Con orden"?`Tiempo estimado de venta: <b>${t}</b> (suponiendo que consigues el ${+S.share} % de las ventas diarias).`:`Vendes al momento mientras haya compradores a ese precio. Si se agotan, cuenta con <b>${t}</b>.`};
/* ---------- mis operaciones: previsto contra real ---------- */
let OPS=[];try{OPS=JSON.parse(localStorage.getItem("albion-ops"))||[]}catch(e){}
const saveOps=()=>{try{localStorage.setItem("albion-ops",JSON.stringify(OPS))}catch(e){toast("No se pudo guardar en este navegador")}};
/* o = {title, units, spend: plata que sale, owned: valor de lo que ya tenías, price: venta prevista, gain: beneficio previsto, sellMode} */
function addOp(o){OPS.unshift({id:Date.now()+Math.random(),date:Date.now(),sold:0,income:0,soldDate:null,sellMode:S.sell,...o,spend:Math.round(o.spend),back:Math.round(o.back||0),owned:Math.round(o.owned||0),price:Math.round(o.price||0),gain:Math.round(o.gain||0)});saveOps();toast("Apuntada en Mis operaciones")}
const netOf=(o,qty,price)=>qty*price*(1-tax()-(o.sellMode==="Con orden"?SETUP:0));
/* beneficio real de la parte ya vendida */
const realGain=o=>o.sold?o.income-(o.spend+o.owned-(o.back||0))*Math.min(1,o.sold/o.units):null;
const expectedPart=o=>o.sold?o.gain*Math.min(1,o.sold/o.units):null;
const daysTxt=ms=>{const h=ms/36e5;return h<1?"menos de 1 h":h<48?`${Math.round(h)} h`:`${Math.round(h/24)} días`};
function operations(v){
 const sold=OPS.filter(o=>o.sold),real=sold.reduce((a,o)=>a+realGain(o),0),exp=sold.reduce((a,o)=>a+expectedPart(o),0),open=OPS.filter(o=>o.sold<o.units).reduce((a,o)=>a+(o.spend)*(1-o.sold/o.units),0);
 const card=(o,i)=>{const g=realGain(o),done=o.sold>=o.units;return `<div class="card op"><span class="tag ${done?"":"w"}">${done?"Vendida":o.sold?"Vendida en parte":"Pendiente"}</span> <span class="m">${new Date(o.date).toLocaleDateString("es-ES")}</span>
 <h3>${o.title.replace(/</g,"&lt;")}</h3>
 <div class="g"><label>Plata gastada<input type="number" min="0" data-op="${i}" data-f="spend" value="${o.spend}"></label><label>Unidades<input type="number" min="1" data-op="${i}" data-f="units" value="${o.units}"></label></div>
 <p class="m">Previsto: vender a ${fmt(o.price)} y ganar ${fmt(o.gain)}${o.owned?` (contando ${fmt(o.owned)} en materiales que ya tenías)`:""}.${o.est!=null?` Venta estimada: ${timeTxt(o.est)}.`:""}</p>
 ${done?"":`<div class="g"><label>He vendido (unidades)<input type="number" min="1" id="sq${i}" value="${o.units-o.sold}"></label><label>A (precio por unidad)<input type="number" min="1" id="sp${i}" value="${o.price||""}"></label><button class="go" data-sell="${i}">Apuntar venta</button></div>`}
 ${o.sold?`<p>Vendidas ${fmt(o.sold)} de ${fmt(o.units)} en ${daysTxt(o.soldDate-o.date)}. Beneficio real: <b class="${g>=0?"ok":"bad"}">${fmt(g)}</b> <span class="m">(previsto para esas unidades: ${fmt(expectedPart(o))})</span></p>`:""}
 <p>${o.sold?`<button data-undo="${i}">Borrar ventas</button> `:""}<button data-rm="${i}">Eliminar operación</button></p></div>`};
 v.innerHTML=`<div class="card"><h2>Mis operaciones</h2>${OPS.length?`<p class="total">Beneficio real: <b class="${real>=0?"ok":"bad"}">${fmt(real)}</b></p><p class="m">Previsto para lo ya vendido: ${fmt(exp)}. Plata pendiente de recuperar: ${fmt(open)}. Se guarda solo en este navegador.</p><button id="csv">Copiar todo (para una hoja de cálculo)</button>`:`<p>Todavía no hay ninguna. Pulsa <b>Apuntar compra</b> en una opción del Plan de hoy o en una receta, o añádela aquí.</p>`}
 <details><summary>Añadir a mano</summary><div class="g"><label>Qué<input type="text" id="at"></label><label>Plata gastada<input type="number" min="0" id="as"></label><label>Unidades<input type="number" min="1" id="au"></label><label>Precio de venta previsto<input type="number" min="0" id="ap"></label><button id="add">Añadir</button></div></details></div>${OPS.map(card).join("")}`;
 v.querySelectorAll("[data-op]").forEach(e=>e.onchange=()=>{const o=OPS[e.dataset.op],n=Math.round(+e.value);if(!(n>=(e.dataset.f==="units"?Math.max(1,o.sold):0)))return draw();
  o[e.dataset.f]=n;if(o.price)o.gain=Math.round(netOf(o,o.units,o.price)-o.spend-o.owned+(o.back||0));saveOps();draw()});
 v.querySelectorAll("[data-sell]").forEach(b=>b.onclick=()=>{const i=b.dataset.sell,o=OPS[i],q=Math.round(+$("#sq"+i).value),p=+$("#sp"+i).value;if(!(q>0&&p>0))return toast("Pon unidades y precio");
  const n=Math.min(q,o.units-o.sold);o.sold+=n;o.income+=netOf(o,n,p);o.soldDate=Date.now();saveOps();draw()});
 v.querySelectorAll("[data-undo]").forEach(b=>b.onclick=()=>{Object.assign(OPS[b.dataset.undo],{sold:0,income:0,soldDate:null});saveOps();draw()});
 v.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{if(b.dataset.ok){OPS.splice(+b.dataset.rm,1);saveOps();draw()}else{b.dataset.ok=1;b.textContent="Pulsa otra vez para eliminar";setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.textContent="Eliminar operación"}},3000)}});
 $("#add").onclick=()=>{const t=$("#at").value.trim(),s=+$("#as").value,u=Math.round(+$("#au").value),p=+$("#ap").value||0;if(!t||!(s>=0)||!(u>0))return toast("Faltan datos");addOp({title:t,spend:s,units:u,price:p,gain:p?netOf({sellMode:S.sell},u,p)-s:0});draw()};
 const c=$("#csv");if(c)c.onclick=()=>copy(["fecha\tqué\tunidades\tgastado\tprevisto\tvendidas\tingreso neto\tbeneficio real",...OPS.map(o=>[new Date(o.date).toLocaleDateString("es-ES"),o.title,o.units,o.spend,o.gain,o.sold,Math.round(o.income),o.sold?Math.round(realGain(o)):""].join("\t"))].join("\n"))}
