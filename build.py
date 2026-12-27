"""Une src/ y data/game.json en index.html. Sin descargas ni librerías: el resultado solo depende del repositorio."""
import json,os
ROOT=os.path.dirname(os.path.abspath(__file__))
read=lambda *p:open(os.path.join(ROOT,*p),encoding="utf-8").read()
arch=json.loads(read("architecture.json"))
app="".join(read("src",layer,f+".js") for layer,spec in arch["layers"].items() for f in spec["files"])
html=read("src","template.html").replace("/*APP*/",app).replace("/*DATA*/",read("data","game.json").strip())
open(os.path.join(ROOT,"index.html"),"w",encoding="utf-8",newline="\n").write(html)
print("index.html",len(html)//1024,"KB")
