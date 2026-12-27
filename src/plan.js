/* ---------- plan de hoy ---------- */
const REFCITY={Cuero:"Martlock",Tela:"Lymhurst",Metal:"Thetford",Madera:"Fort Sterling",Piedra:"Bridgewatch"};
const withS=(o,fn)=>{const k={...S};Object.assign(S,o);try{return fn()}finally{Object.keys(o).forEach(x=>x in k?S[x]=k[x]:delete S[x])}};
const SPEED={"Rápido":{buy:"Al instante",sell:"Al instante",txt:"compras y vendes al momento"},
 "Equilibrado":{buy:"Con orden",sell:"Al instante",txt:"esperas la compra y vendes al momento"},
 "Máximo beneficio":{buy:"Con orden",sell:"Con orden",txt:"esperas la compra y la venta"}};
const ANY="Sin indicar";
let PL={speed:"Equilibrado",travel:"No",here:ANY};try{Object.assign(PL,JSON.parse(localStorage.getItem("albion-plan")))}catch(e){}
let routes=null;
const savePL=()=>{try{localStorage.setItem("albion-plan",JSON.stringify(PL))}catch(e){};routes=null};
const planSet=()=>[...recipes("refine"),...recipes("craft","cape"),...recipes("craft","bag"),...recipes("enchant","cape")];
const hoursOf=ds=>{const a=ds.filter(Boolean).map(d=>(Date.now()-Date.parse(d+"Z"))/36e5);return a.length?Math.max(...a):null};
const trust=(age,share,margin,s)=>{const l=["Baja","Media","Alta"];let n=age<=2&&share<=.1&&margin<=.4?2:age<=6&&margin<=.6?1:0;
 if(s?.raw||s?.h?.trend<=-.1)n=Math.max(0,n-1);return l[n]};
const stuck=()=>PL.travel==="No"&&PL.here!==ANY;
const citiesFor=r=>stuck()?[PL.here]:r.m==="refine"?cities().filter(c=>c===REFCITY[r.c]):cities();
/* paradas en orden, empezando donde estás */
const stopsOf=list=>[PL.here===ANY?null:PL.here,...list].filter((c,i,a)=>c&&c!=="—"&&c!=="vendedor NPC"&&c!==a.slice(0,i).filter(x=>x&&x!=="—"&&x!=="vendedor NPC").pop());
async function planRoutes(){
 const sp=SPEED[PL.speed],rs=planSet(),flipIds=PL.travel==="Sí"?[...new Set(rs.filter(r=>r.m==="refine"||r.o.includes("_CAPE")).flatMap(r=>[r.o,...r.i.map(x=>x[0])]))]:[];
 Object.values(P).forEach(x=>x.at=0);H={};
 await loadPrices([...idsOf(rs),...flipIds]);
 /* opciones: cada receta en cada ciudad (o comprando y vendiendo donde convenga) */
 const opts=r=>PL.travel==="Sí"?[null]:citiesFor(r);
 const ctx=(c,r)=>({buy:sp.buy,sell:sp.sell,nobonus:!!(c&&r?.m==="refine"&&c!==REFCITY[r.c]),...(c?{city:c}:{})});
 const pre=[];rs.forEach(r=>opts(r).forEach(c=>withS(ctx(c,r),()=>{const x=calc(r);if(x&&x.profit>0)pre.push({r,c,...x})})));
 const flips=[];for(const id of flipIds)for(const a of cities()){const b0=withS({...ctx(a)},()=>buyP(id));if(!b0)continue;
  for(const b of cities()){if(a===b)continue;const s=withS(ctx(b),()=>sellP(id));if(!s)continue;const cost=b0.p*(sp.buy==="Con orden"?1+SETUP:1),profit=s.p*withS(ctx(b),netMul)-cost;if(profit>0&&profit/cost>=.05&&profit/cost<=1.5)flips.push({id,a,b,cost,profit})}}
 const top=[...pre].sort((a,b)=>b.profit/b.cost-a.profit/a.cost).slice(0,80).concat([...pre].sort((a,b)=>b.profit-a.profit).slice(0,40));
 await loadHist([...top.map(x=>x.r.o),...[...flips].sort((a,b)=>b.profit/b.cost-a.profit/a.cost).slice(0,150).map(x=>x.id)]);
 const out=[];
 new Set(top).forEach(t=>withS(ctx(t.c,t.r),()=>{const r=t.r,x=calc(r),s=saleOf(r);if(!x||x.profit<=0||!(s?.vol>=+S.minvol))return;
  const fc=focus()?focusCost(r):null;let units=Math.floor(Math.min(S.capital/x.cost,s.vol*S.share/100,fc?1e4/fc*r.q:1e12));if(units<1)return;
  const ov=prices(r);let c=compute(r,units,ov);while(units>1&&c.total+c.fee>S.capital){units=Math.floor(units*.95);c=compute(r,units,ov)}if(c.total+c.fee>S.capital)return;
  const buys=c.buys.map(b=>({name:b.name,qty:b.qty,price:b.price,city:b.city}));
  const age=hoursOf([s.d,...r.i.map(i=>buyP(i[0])?.d)]),margin=x.margin;
  out.push({kind:r.m,fam:r.m+r.c,title:label(r),r,ctx:ctx(t.c,r),nobonus:S.nobonus,makeCity:t.c||(r.m==="refine"?REFCITY[r.c]:buys[buys.length-1].city||s.city),units,buys,sellCity:s.city,sellPrice:Math.round(s.p),spend:c.total+c.fee,owned:c.owned,gain:c.gain,margin,age,vol:s.vol,s,trust:trust(age,units/s.vol,margin,s)})}));
 flips.forEach(f=>{const h=H[f.id]?.[f.b];if(!h||h.vol<Math.max(50,+S.minvol))return;
  const b0=withS(ctx(f.a),()=>buyP(f.id)),s=withS(ctx(f.b),()=>sellP(f.id));if(!b0||!s)return;
  const cost=b0.p*(sp.buy==="Con orden"?1+SETUP:1),profit=s.p*withS(ctx(f.b),netMul)-cost,units=Math.floor(Math.min(S.capital/cost,h.vol*S.share/100));if(profit<=0||units<1)return;
  const age=hoursOf([b0.d,s.d]),margin=profit/cost;
  out.push({kind:"flip",fam:"flip"+f.id.replace(/^T\d_/,"").split(/_LEVEL|@/)[0],title:"Transportar "+N(f.id),units,buys:[{name:N(f.id),qty:units,price:Math.round(b0.p),city:f.a}],sellCity:f.b,sellPrice:Math.round(s.p),spend:units*cost,gain:units*profit,margin,age,vol:h.vol,s,trust:trust(age,units/h.vol,margin,s)})});
 /* tres rutas distintas: primero las fiables, por ganancia */
 const rank={Alta:1,Media:.7,Baja:.3};
 out.forEach(x=>{x.stops=stopsOf([...x.buys.filter(b=>b.qty).map(b=>b.city),x.makeCity,x.sellCity]);x.score=x.gain*rank[x.trust]*Math.pow(.9,Math.max(0,x.stops.length-1))});out.sort((a,b)=>b.score-a.score);
 const seen=new Set();routes=out.filter(x=>!seen.has(x.fam)&&seen.add(x.fam)).slice(0,3);return routes}
const shopping=x=>`Compra para ${x.title}:\n`+x.buys.filter(b=>b.qty).map(b=>`- ${fmt(b.qty)} × ${b.name} a ${fmt(b.price)} (${b.city||"—"})`).join("\n")+`\nVende en ${x.sellCity} a ${fmt(x.sellPrice)}`;
function routeCard(x,n){const sp=SPEED[PL.speed],how=x.ctx?.buy||sp.buy,buy=how==="Con orden"?"Pon órdenes de compra":"Compra al instante";
 const make=x.kind==="flip"?`Lleva la carga de ${x.buys[0].city} a ${x.sellCity}. Puedes perderla por el camino.`:x.kind==="refine"?`Refina en ${x.makeCity} por tandas, reutilizando lo que te devuelve.${x.nobonus?" Aquí no hay bonus de refinado: devuelve menos material.":""}`:x.kind==="enchant"?"Encanta los objetos.":"Fabrica por tandas, reutilizando lo que te devuelve.";
 const list=x.buys.filter(b=>b.qty).map(b=>`<li><b>${fmt(b.qty)}</b> × ${b.name} a <b>${fmt(b.price)}</b> <span class="m">en ${b.city||"—"}</span></li>`).join("")||"<li>Nada: ya tienes todo.</li>";
 return `<div class="card route"><span class="tag">Opción ${n+1}</span> <span class="tag ${x.trust==="Alta"?"":"w"}">Fiabilidad ${x.trust.toLowerCase()}</span><h2>${x.title}</h2>
 <p class="total">Gastas <b>${fmt(x.spend)}</b> y ganas <b class="ok">${fmt(x.gain)}</b></p>
 ${x.stops.length>1?`<p><b>Recorrido:</b> ${x.stops.join(" → ")}</p>`:x.stops.length?`<p><b>Todo en ${x.stops[0]}</b>, sin viajar.</p>`:""}
 <div class="step"><h3>1. ${buy}</h3><ul>${list}</ul></div><div class="step"><h3>2. ${x.kind==="flip"?"Transporta":"Produce "+fmt(x.units)}</h3><p>${make}</p></div>
 <div class="step"><h3>3. Vende en ${x.sellCity}</h3><p>${sp.sell==="Con orden"?"Pon órdenes de venta":"Vende al instante"} a <b>${fmt(x.sellPrice)}</b>.</p></div>
 <p class="m">Precio de hace ${x.age==null?"?":x.age<1?"menos de 1":Math.round(x.age)} h · se venden unas ${fmt(x.vol)} al día${x.margin>.4?" · <b>margen muy alto: confírmalo en el juego</b>":""}</p>
 ${x.s?.h?`<p class="m">Precio normal (30 días): ${fmt(x.s.h.med)} · ${trendTxt(x.s.h.trend)}</p>${x.s.raw?`<p class="bad">${spikeTxt(x.s)}</p>`:""}`:""}
 <p class="m">${sellTimeTxt(x.units,x.vol,x.ctx?.sell||sp.sell)}</p>
 <p><button class="go" data-log="${n}">Apuntar compra</button> <button data-copy="${n}">Copiar lista</button> ${x.r?`<button data-open="${n}">Ajustar cantidades</button>`:""}</p></div>`}
function plan(v){
 const sel=(k,l,o)=>`<label>${l}<select data-pl="${k}">${o.map(x=>`<option ${x===PL[k]?"selected":""}>${x}</option>`).join("")}</select></label>`;
 const mats=[...new Set(planSet().flatMap(r=>r.i.map(x=>x[0])))].sort((a,b)=>N(a).localeCompare(N(b),"es")),have=Object.entries(STOCK);
 v.innerHTML=`<div class="card"><h2>Plan de hoy</h2><p class="m">Usa la plata y el tier de arriba y los oficios de <b>Mi personaje</b>.</p><div class="g">${sel("here","¿En qué ciudad estás?",[ANY,...CITIES])}${sel("speed","¿Qué prefieres?",Object.keys(SPEED))}${sel("travel","¿Quieres viajar entre ciudades?",["No","Sí"])}</div><p class="m">${PL.speed}: ${SPEED[PL.speed].txt}.</p>
 <details id="have" ${have.length?"open":""}><summary>Lo que ya tengo (${have.length})</summary><ul>${have.map(([id,q])=>`<li>${fmt(q)} × ${N(id)} <button data-del="${id}" aria-label="Quitar ${N(id)}">Quitar</button></li>`).join("")}</ul><div class="g"><label>Material<select id="hm"><option value="">Elige…</option>${mats.map(i=>`<option value="${i}">${N(i)}</option>`).join("")}</select></label><label>Cantidad<input type="number" min="1" id="hq"></label><button id="ha">Añadir</button></div></details>
 <p><button class="go" id="go">${routes?"Actualizar mi plan":"Hacer mi plan"}</button></p></div>
 ${routes?routes.length?routes.map(routeCard).join(""):`<div class="card"><h2>Hoy no sale nada con estas condiciones</h2><p class="m">Prueba otra preferencia, permite viajar o sube tu tier.</p></div>`:""}`;
 v.querySelectorAll("[data-pl]").forEach(e=>e.onchange=()=>{PL[e.dataset.pl]=e.value;savePL();draw()});
 v.querySelectorAll("[data-del]").forEach(e=>e.onclick=()=>{delete STOCK[e.dataset.del];saveStock();routes=null;draw()});
 $("#ha").onclick=()=>{const i=$("#hm").value,q=Math.round(+$("#hq").value);if(!i||!(q>0))return toast("Elige material y cantidad");STOCK[i]=q;saveStock();routes=null;draw()};
 v.querySelectorAll("[data-log]").forEach(e=>e.onclick=()=>{const x=routes[e.dataset.log];addOp({title:x.title,units:x.units,spend:x.spend,owned:x.owned,price:x.sellPrice,est:sellDays(x.units,x.vol),gain:x.gain,sellMode:x.ctx?.sell||SPEED[PL.speed].sell})});
 v.querySelectorAll("[data-copy]").forEach(e=>e.onclick=()=>copy(shopping(routes[e.dataset.copy])));
 v.querySelectorAll("[data-open]").forEach(e=>e.onclick=()=>{const x=routes[e.dataset.open];detail(x.r,x.units,x.ctx)});
 $("#go").onclick=e=>run(e.target,async()=>{await planRoutes();if(tab==="plan")draw()})}
