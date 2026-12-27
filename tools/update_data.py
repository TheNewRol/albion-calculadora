"""Regenera data/game.json con los datos actuales del juego (unos 40 MB de descarga).
Solo hace falta tras un parche de Albion: python3 tools/update_data.py && python3 build.py"""
import json,re,os,sys,urllib.request,collections
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUMPS="https://raw.githubusercontent.com/ao-data/ao-bin-dumps/master/"
def dump(path,name):
    f=os.path.join(ROOT,".cache",name)
    if "--cache" not in sys.argv or not os.path.exists(f):
        os.makedirs(os.path.dirname(f),exist_ok=True); print("Descargando",path)
        open(f+".tmp","wb").write(urllib.request.urlopen(DUMPS+path,timeout=120).read()); os.replace(f+".tmp",f)
    return json.load(open(f,encoding="utf-8"))
d=dump("items.json","items.json")["items"]
al=[(k,i) for k,v in d.items() if isinstance(v,list) for i in v if isinstance(i,dict) and "@uniquename" in i]
by={i["@uniquename"]:i for _,i in al}
es={x["UniqueName"]:(x.get("LocalizedNames") or {}).get("ES-ES") for x in dump("formatted/items.json","names.json")}
L=lambda x:x if isinstance(x,list) else ([x] if x else [])
def mid(u):
    m=re.search(r"_LEVEL(\d)$",u)
    return f"{u}@{m[1]}" if m and "FISHSAUCE" not in u else u
NAMES={}
def reg(i):
    base,_,e=i.partition("@")
    n=es.get(i) or es.get(base) or base
    NAMES[i]=n+(f" .{e}" if e else "")
    return i
memo={}
def iv(u):
    if u in memo: return memo[u]
    memo[u]=0; it=by.get(u,{})
    if "@itemvalue" in it: v=float(it["@itemvalue"])
    else:
        r=L(it.get("craftingrequirements"))
        v=sum(int(x["@count"])*iv(x["@uniquename"]) for x in L(r[0].get("craftresource"))) if r else 0
    memo[u]=v; return v
def res(req):
    return [[reg(mid(x["@uniquename"])),int(x["@count"]),0 if x.get("@maxreturnamount")=="0" else 1] for x in L(req.get("craftresource"))]
def fee_iv(req): return sum(int(x["@count"])*iv(x["@uniquename"]) for x in L(req.get("craftresource")))
R=[]
def add(m,out,t,e,cat,q,inp,v=0,**k):
    reg(out); R.append(dict(m=m,o=out,t=t,e=e,c=cat,q=q,i=inp,v=v,**k))
REF={"METALBAR":"Metal","PLANKS":"Madera","CLOTH":"Tela","LEATHER":"Cuero","STONEBLOCK":"Piedra"}
GEAR={"bag","cape","tools","gatherergear","offhand","plate_shoes","plate_helmet","plate_armor","leather_helmet","leather_armor","leather_shoes","cloth_helmet","cloth_armor","cloth_shoes","dagger","bow","crossbow","cursestaff","firestaff","froststaff","arcanestaff","holystaff","naturestaff","spear","axe","sword","quarterstaff","hammer","mace","knuckles","shapeshifterstaff"}
for k,it in al:
    u=it["@uniquename"]; t=int(it.get("@tier","0") or 0); req=L(it.get("craftingrequirements"))
    if t<2: continue
    m=re.match(r"T\d_(METALBAR|PLANKS|CLOTH|LEATHER|STONEBLOCK)(_LEVEL(\d))?$",u)
    if m and req:
        add("refine",mid(u),t,int(m[3] or 0),REF[m[1]],int(req[0].get("@amountcrafted",1)),res(req[0]),fee_iv(req[0]),f=int(float(req[0].get("@craftingfocus",0)))); continue
    cat=it.get("@craftingcategory")
    if cat in GEAR and req and "UNIQUE" not in u:
        if res(req[0]): add("craft",u,t,0,cat,1,res(req[0]),fee_iv(req[0]),f=int(float(req[0].get("@craftingfocus",0))))
        ups=[]
        for en in L((it.get("enchantments") or {}).get("enchantment")):
            e=int(en["@enchantmentlevel"])
            if e>3: continue
            r=L(en.get("craftingrequirements"))
            if r: add("craft",f"{u}@{e}",t,e,cat,1,res(r[0]),fee_iv(r[0]),f=int(float(r[0].get("@craftingfocus",0))))
            up=en.get("upgraderequirements")
            if up:
                x=L(up["upgraderesource"])[0]
                ups.append((e,reg(x["@uniquename"]),int(x["@count"])))
        ups.sort()
        for a in range(len(ups)):
            start=ups[a][0]-1; mats=[[u if start==0 else f"{u}@{start}",1,0]]; reg(mats[0][0])
            for e,mat,c in ups[a:]:
                mats=mats+[[mat,c,0]]
                add("enchant",f"{u}@{e}",t,e,cat,1,list(mats),0,frm=start)
# artefactos
def base_cat(u):
    b=re.sub(r"_ARTEFACT","",u); c=by.get(b,{}).get("@craftingcategory") or ""
    if c in("sword","axe","mace","hammer","crossbow","knuckles") or c.startswith("plate"): return "Guerrero"
    if c in("bow","spear","naturestaff","dagger","quarterstaff","shapeshifterstaff") or c.startswith("leather"): return "Cazador"
    if c in("firestaff","holystaff","arcanestaff","froststaff","cursestaff") or c.startswith("cloth"): return "Mago"
    return "Otros"
pools={}
for k,it in al:
    u=it["@uniquename"]; m=re.match(r"T([4-8])_ARTEFACT_",u); req=L(it.get("craftingrequirements"))
    if not m or not req or "TOKEN" in u: continue
    inp=res(req[0])
    if not inp or not re.search(r"_(RUNE|SOUL|RELIC|SHARD_AVALONIAN|SHARD_CRYSTAL)$",inp[0][0]): continue
    c=base_cat(u); add("artifact",u,int(m[1]),0,c,1,inp,0)
    mat=inp[0][0]
    if not mat.endswith("CRYSTAL") and c!="Otros":
        pools.setdefault((int(m[1]),mat,c),[]).append(u); pools.setdefault((int(m[1]),mat,"General"),[]).append(u)
for (t,mat,c),p in sorted(pools.items()):
    o=f"POOL_{mat}_{c}"; NAMES[o]=f"Artefacto aleatorio {c} T{t} ({NAMES[mat]})"
    R.append(dict(m="artifact",o=o,t=t,e=0,c="Aleatorio "+c,q=1,i=[[mat,36 if c=="General" else 50,0]],v=0,pool=p))
# pescaderia
for n in (1,2,3):
    u=f"T1_FISHSAUCE_LEVEL{n}"; r=L(by[u]["craftingrequirements"])[0]; add("fish",u,1,0,"Salsa",1,res(r),0)
FAME_C={1:5,2:10,3:15,4:20,5:30,6:40,7:50,8:140}; FAME_R={3:50,5:100,7:150}
fish=[]
for r in L(by["T1_FISHCHOPS"]["craftingrequirements"]):
    x=L(r["craftresource"])[0]; u=x["@uniquename"]; t=int(u[1]); reg(u)
    add("fish","T1_FISHCHOPS",t,0,"Trocear",int(r["@amountcrafted"]),[[u,int(x["@count"]),0]],0,label="Trocear "+NAMES[u])
    f=(FAME_R if u.endswith("RARE") else FAME_C).get(t)
    if f: fish.append([u,t,f])
# cultivos
for k,it in al:
    u=it["@uniquename"]; m=re.match(r"T(\d)_FARM_(\w+)_SEED$",u)
    if not m or it.get("@kind")!="plant": continue
    h=it["harvest"]; crop=h["@lootlist"].replace("_LOOT","")
    if crop not in by: continue
    reg(u); add("farm",crop,int(m[1]),0,"Hierbas" if it.get("@shopsubcategory1")=="herbgarden" else "Cultivos",1,[[u,1,0]],0,
      ch=float(h["seed"]["@chance"]),bonus=float(it.get("@activefarmbonus",0)),npc=int(it["craftingrequirements"]["@silver"]))
counts=collections.Counter(r["m"] for r in R)
# nunca sustituir unos datos buenos por unos vacíos o rotos (cambios de formato en los dumps)
missing=[m for m in ("refine","craft","enchant","artifact","farm","fish") if not counts[m]]
if missing: sys.exit(f"Datos incompletos, no se toca data/game.json: faltan {missing}")
out=os.path.join(ROOT,"data","game.json")
open(out+".tmp","w",encoding="utf-8").write(json.dumps(dict(R=R,N=NAMES,fish=fish),separators=(",",":"),ensure_ascii=False)+"\n")
os.replace(out+".tmp",out)
print(dict(counts))
