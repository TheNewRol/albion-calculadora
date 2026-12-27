"""Abre index.html en un navegador con la API simulada y recorre todas las pestañas y la receta.
Requiere: pip install playwright && playwright install chromium"""
import datetime, json, pathlib, sys, urllib.parse
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parent.parent / "index.html").as_uri()


def api(route):
    url = urllib.parse.unquote(route.request.url)
    kind = "history" if "/history/" in url else "prices"
    ids = url.split(f"/{kind}/")[1].split(".json")[0].split(",")
    today = datetime.datetime.now(datetime.timezone.utc)
    stamp = lambda days: (today - datetime.timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%S")
    price = lambda i: 900 if i.endswith("LEATHER") else 100
    rows = []
    for i in ids:
        for city in ("Martlock", "Lymhurst", "Fort Sterling"):
            if kind == "prices":
                rows.append(dict(item_id=i, city=city, sell_price_min=price(i), sell_price_min_date=stamp(0),
                                 buy_price_max=price(i) - 10, buy_price_max_date=stamp(0)))
            else:
                data = [dict(item_count=700, avg_price=price(i), timestamp=stamp(k)) for k in range(1, 30)]
                rows.append(dict(item_id=i, location=city, data=data))
    route.fulfill(status=200, content_type="application/json", body=json.dumps(rows),
                  headers={"Access-Control-Allow-Origin": "*"})


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (390, 1000):
        page = browser.new_page(viewport={"width": width, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        page.route("**/*albion-online-data.com/**", api)
        page.goto(PAGE)
        page.click("#go")
        page.wait_for_selector(".route")
        page.click("[data-log]")
        page.click("[data-open]")
        page.fill("#qn", "20")
        page.click("#detail [data-x]")
        for tab in ("me", "ops", "plan"):
            page.click(f"[data-t={tab}]")
        page.click("#adv")
        for tab in ("best", "refine", "craft", "enchant", "artifact", "farm", "fish"):
            page.click(f"[data-t={tab}]")
        page.click("[data-t=refine]")
        page.click("#go")
        page.wait_for_selector("#out tr.r")
        page.click("#out tr.r")
        page.wait_for_selector("#detail[open]")
        page.click("#detail [data-x]")
        page.select_option("#cfg [data-k=premium]", "Sí")
        overflow = page.evaluate("document.documentElement.scrollWidth > innerWidth")
        if errors or overflow:
            sys.exit(f"{width}px: errores={errors} desborda={overflow}")
        print(f"{width}px ok")
    browser.close()
