/* ---------- API ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function chunks(ids){const out=[];let c=[],n=0;for(const i of ids){if(n+i.length>3300){out.push(c);c=[];n=0}c.push(i);n+=i.length+1}if(c.length)out.push(c);return out}
async function getJSON(u){for(let k=0;k<3;k++){const r=await fetch(u);if(r.status===429){status("Límite de la API: espero 30 s…");await sleep(30000);continue}if(!r.ok)throw Error("La API respondió "+r.status);return r.json()}throw Error("La API sigue limitando; prueba en unos minutos")}
const status=t=>{const e=$("#status");if(e)e.textContent=t};
async function loadPrices(ids){const now=Date.now(),need=[...new Set(ids)].filter(i=>!i.startsWith("POOL")&&!(P[i]&&now-P[i].at<3e5));const cs=chunks(need);
 for(let k=0;k<cs.length;k++){status(`Descargando precios ${k+1}/${cs.length}…`);
  const j=await getJSON(`${HOST[S.server]}/api/v2/stats/prices/${cs[k].join(",")}.json?locations=${encodeURIComponent(CITIES.join(","))}&qualities=1`);
  cs[k].forEach(i=>P[i]={at:now,c:{}});j.forEach(x=>{if(P[x.item_id])P[x.item_id].c[x.city]=x});if(cs.length>5)await sleep(400)}}
/* 30 días de ventas por ciudad: volumen reciente, precio mediano y tendencia */
function histStats(data){const age=x=>(Date.now()-Date.parse(x.timestamp.replace(/Z?$/,"Z")))/864e5;
 const mean=a=>{const u=a.reduce((s,x)=>s+x.item_count,0);return u?a.reduce((s,x)=>s+x.item_count*x.avg_price,0)/u:null};
 const days=data.filter(x=>x.item_count>0&&x.avg_price>0),week=days.filter(x=>age(x)>=1&&age(x)<8);if(!week.length)return null;
 const p=days.map(x=>x.avg_price).sort((a,b)=>a-b),med=(p[(p.length-1)>>1]+p[p.length>>1])/2;
 const rec=days.filter(x=>age(x)<=4),prev=days.filter(x=>age(x)>4&&age(x)<=15);
 return{vol:week.reduce((s,x)=>s+x.item_count,0)/7,med,n:days.length,trend:rec.length>=2&&prev.length>=4?mean(rec)/mean(prev)-1:null}}
async function loadHist(ids){const need=[...new Set(ids)].filter(i=>!i.startsWith("POOL")&&!H[i]);const d=new Date(Date.now()-30*864e5),ds=`${d.getUTCMonth()+1}-${d.getUTCDate()}-${d.getUTCFullYear()}`;const cs=chunks(need);
 for(let k=0;k<cs.length;k++){status(`Comprobando ventas ${k+1}/${cs.length}…`);
  const j=await getJSON(`${HOST[S.server]}/api/v2/stats/history/${cs[k].join(",")}.json?locations=${encodeURIComponent(CITIES.join(","))}&qualities=1&time-scale=24&date=${ds}`);
  cs[k].forEach(i=>H[i]={});j.forEach(x=>{const h=histStats(x.data);if(H[x.item_id]&&h)H[x.item_id][x.location]=h});if(cs.length>5)await sleep(400)}}
const SPIKE=1.2;
const trendTxt=t=>t==null?"sin tendencia clara (pocos datos)":t>=.05?`▲ subiendo ${Math.round(t*100)} %`:t<=-.05?`▼ bajando ${Math.round(-t*100)} %`:"≈ estable";
const spikeTxt=s=>s?.raw?`Pico raro: hoy piden ${fmt(s.raw)}, un ${Math.round((s.raw/s.h.med-1)*100)} % sobre lo normal. Calculo con ${fmt(s.p)}.`:"";
const fresh=d=>(Date.now()-Date.parse(d+"Z"))/36e5<=+S.hours;
function buyP(id){let best=null;for(const c of cities()){const x=P[id]?.c[c];if(!x)continue;const [v,d]=S.buy==="Con orden"?[x.buy_price_max+1,x.buy_price_max_date]:[x.sell_price_min,x.sell_price_min_date];
  if(v>1&&fresh(d)&&(!best||v<best.p))best={p:v,city:c,d}}return best}
function sellP(id){let best=null;for(const c of cities()){const x=P[id]?.c[c];if(!x)continue;let [v,d]=S.sell==="Con orden"?[x.sell_price_min-1,x.sell_price_min_date]:[x.buy_price_max,x.buy_price_max_date];
  if(!(v>0&&fresh(d)))continue;const h=H[id]?.[c];if(H[id]&&!h)continue;let raw;if(h&&h.n>=5&&v>h.med*SPIKE){raw=v;v=h.med*SPIKE}if(!best||v>best.p)best={p:v,city:c,d,vol:h?.vol,h,raw}}return best}
const buyMul=()=>S.buy==="Con orden"?1+SETUP:1, netMul=()=>1-tax()-(S.sell==="Con orden"?SETUP:0);
/* ---------- motor ---------- */
const rrrOf=r=>r.m==="refine"?rrrRef():r.m==="craft"?rrrCraft():0;
const label=r=>r.label||(r.m==="enchant"?`${bare(r.o)}: T${r.t}.${r.frm} → T${r.t}.${r.e}`:r.m==="farm"?`${N(r.o)} (T${r.t})`:r.m==="fish"||r.pool?N(r.o):`${bare(r.o)} - T${r.t}${r.e?"."+r.e:""}`);
const tierMax=m=>+({refine:S.tRef,craft:S.tCraft,enchant:S.tCraft,artifact:S.tCraft,farm:S.tFarm,fish:S.tFish}[m]);
const recipes=(m,cat)=>D.R.filter(r=>r.m===m&&r.t<=unlocked(r)&&(!cat||cat==="Todas"||r.c===cat));
let SK={};try{SK=JSON.parse(localStorage.getItem("albion-skills"))||{}}catch(e){}
SK.tier??={};SK.m??={};SK.s??={};
const saveSK=()=>{try{localStorage.setItem("albion-skills",JSON.stringify(SK))}catch(e){};results={};routes=null};
const skilled=r=>r.m==="refine"||r.m==="craft";
const unlocked=r=>skilled(r)&&SK.tier[r.c]!==undefined?SK.tier[r.c]:tierMax(r.m);
const specKey=r=>r.m==="refine"?String(r.t):r.o.split("@")[0].replace(/^T\d_/,"");
/* foco por fabricación: se divide entre 2 cada 10.000 de eficiencia */
function focusCost(r){if(!skilled(r)||!r.f)return null;const sp=SK.s[r.c]||{},own=sp[specKey(r)]||0,all=Object.values(sp).reduce((a,b)=>a+b,0);
 return r.f*Math.pow(.5,(30*(SK.m[r.c]||0)+30*(all-own)+250*own)/10000)}
const idsOf=rs=>rs.flatMap(r=>[...(r.pool||[r.o]),...r.i.map(x=>x[0])]);
function saleOf(r){if(!r.pool){return sellP(r.o)}const v=r.pool.map(sellP).filter(Boolean);if(v.length<r.pool.length*.6)return null;
  const vols=v.map(x=>x.vol||0);return{p:v.reduce((a,b)=>a+b.p,0)/v.length,city:`media de ${v.length}/${r.pool.length}`,vol:r.pool.some(i=>H[i])?vols.reduce((a,b)=>a+b,0):undefined}}
/* coste, ingreso y beneficio por unidad producida; ov = precios puestos a mano */
function calc(r,ov={}){const price=id=>ov[id]??buyP(id)?.p??(r.m==="farm"&&id===r.i[0][0]?r.npc:undefined);
 const sale=ov.sale??saleOf(r)?.p;if(sale==null||r.i.some(x=>price(x[0])==null))return null;
 let cost,rev;
 if(r.m==="farm"){const sp=price(r.i[0][0]),ch=r.ch+(focus()?r.bonus:0);cost=sp*buyMul()-ch*sp;rev=sale*netMul()*yld()}
 else{const rrr=rrrOf(r);cost=r.i.reduce((a,[id,n,ret])=>a+price(id)*n*buyMul()*(ret?1-rrr:1),0)+r.v*.1125*S.fee/100;rev=sale*netMul()*r.q;cost/=r.q;rev/=r.q}
 return{cost,rev,sale,profit:rev-cost,margin:cost>0?(rev-cost)/cost:0}}
async function analyze(rs){await loadPrices(idsOf(rs));
 const pre=rs.map(r=>({r,...calc(r)})).filter(x=>x.profit>0);
 const top=new Set([...pre].sort((a,b)=>b.profit-a.profit).slice(0,60).concat([...pre].sort((a,b)=>b.margin-a.margin).slice(0,60)).map(x=>x.r));
 await loadHist([...top].flatMap(r=>r.pool||[r.o]));
 return [...top].map(r=>{const c=calc(r);if(!c||c.profit<=0)return null;const s=saleOf(r);const vol=s?.vol;if(!(vol>=+S.minvol))return null;
  const sellable=vol*S.share/100;const perUnitCost=Math.max(r.m==="farm"?(buyP(r.i[0][0])?.p??r.npc)*buyMul():c.cost,1);
  let units=Math.min(S.capital/perUnitCost,r.m==="farm"?Math.min(S.plots*9,sellable/yld()):sellable);
  const fc=focus()?focusCost(r):null;if(fc)units=Math.min(units,10000/fc*r.q);units=Math.floor(units);const ds=[s.d,...r.i.map(x=>buyP(x[0])?.d)].filter(Boolean),age=ds.length?Math.max(...ds.map(d=>(Date.now()-Date.parse(d+"Z"))/36e5)):null;const buys=[...new Set(r.i.map(x=>buyP(x[0])?.city||"vendedor NPC"))];
  return units>0?{r,...c,vol,s,city:s.city,buys,age,units,day:c.profit*units}:null}).filter(Boolean).sort((a,b)=>b.day-a.day)}
