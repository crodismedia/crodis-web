#!/usr/bin/env python3
"""Read-only official-site hours audit. No credentials; never writes Supabase."""
import concurrent.futures, ipaddress, json, re, socket, sys, unicodedata
import urllib.request, urllib.error, urllib.parse, urllib.robotparser
from pathlib import Path
from datetime import datetime, timezone

UA = "TallerMapHoursAudit/1.0 (+https://www.tallermap.es/)"
DAYS = dict(zip(("Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"),
                ("lunes","martes","miercoles","jueves","viernes","sabado","domingo")))
TYPES = {"AutoRepair","AutoBodyShop","MotorcycleRepair","TireShop"}
TIME = re.compile(r"^(?:[01]\d|2[0-3]):[0-5]\d$")
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
def safe_url(url):
    u = urllib.parse.urlsplit(url)
    if u.scheme != "https" or not u.hostname or u.username or u.password or u.port not in (None,443):
        raise ValueError("URL not allowed")
    if not re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}",u.hostname):
        raise ValueError("Host not allowed")
    for item in socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(item[4][0]).is_global:
            raise ValueError("Nonpublic address")
    return u
def fetch(url, limit=1000000):
    safe_url(url)
    req = urllib.request.Request(url,headers={"User-Agent":UA,"Accept":"text/html,text/plain"})
    with OPENER.open(req,timeout=8) as response:
        body = response.read(limit+1)
        if len(body)>limit: raise ValueError("Response too large")
        return body.decode(response.headers.get_content_charset() or "utf-8",errors="replace")
def permitted(url):
    u=safe_url(url)
    root=f"https://{u.netloc}/robots.txt"
    try:
        robots=fetch(root,250000)
    except urllib.error.HTTPError as e:
        return e.code in (404,410)
    parser=urllib.robotparser.RobotFileParser()
    parser.parse(robots.splitlines())
    return parser.can_fetch(UA,url)
def norm(s):
    return " ".join(re.sub(r"[^a-z0-9 ]"," ",unicodedata.normalize("NFKD",str(s)).encode("ascii","ignore").decode().lower()).split())
def phone(s):
    d=re.sub(r"\D","",str(s or ""))
    return d[-9:] if len(d) in (9,11,13) else ""
def nodes(v):
    if isinstance(v,dict):
        yield v
        for item in v.values():
            if isinstance(item,(dict,list)): yield from nodes(item)
    elif isinstance(v,list):
        for item in v: yield from nodes(item)
def array(x):
    return x if isinstance(x,list) else [x] if x is not None else []
def parse_specs(specs):
    hours={}
    for s in array(specs):
        if not isinstance(s,dict) or s.get("validFrom") or s.get("validThrough"): continue
        a,b=s.get("opens",""),s.get("closes","")
        if not isinstance(a,str) or not isinstance(b,str) or not TIME.fullmatch(a) or not TIME.fullmatch(b): continue
        closed=a==b=="00:00"
        if not closed and a>=b: continue
        for day in array(s.get("dayOfWeek")):
            d=DAYS.get(str(day).rstrip("/").split("/")[-1])
            if not d: continue
            entry=hours.setdefault(d,{"cerrado":closed,"turnos":[]})
            if entry["cerrado"] != closed: return {}
            if not closed:
                turn={"apertura":a,"cierre":b}
                if turn not in entry["turnos"]: entry["turnos"].append(turn)
    for entry in hours.values():
        entry["turnos"].sort(key=lambda t:t["apertura"])
        if any(a["cierre"]>b["apertura"] for a,b in zip(entry["turnos"],entry["turnos"][1:])): return {}
    return hours
def extract(html,row):
    result=[]
    for script in re.findall(r'<script\b[^>]*type\s*=\s*["\x27]application/ld\+json["\x27][^>]*>([\s\S]*?)</script\s*>',html,re.I):
        try: doc=json.loads(script)
        except (ValueError,RecursionError): continue
        for n in nodes(doc):
            types={str(t).rstrip("/").split("/")[-1] for t in array(n.get("@type"))}
            if not TYPES.intersection(types): continue
            address=n.get("address")
            if not isinstance(address,dict): continue
            locality=norm(address.get("addressLocality",""))
            if not locality or locality not in [norm(c) for c in row["ciudad"].split("/")]: continue
            if not phone(row.get("telefono")) or not any(phone(t)==phone(row["telefono"]) for t in array(n.get("telephone"))): continue
            name=norm(n.get("name","")); expected=norm(row["nombre"])
            if not name or not (name==expected or (len(name)>=8 and name in expected) or (len(expected)>=8 and expected in name)): continue
            hours=parse_specs(n.get("openingHoursSpecification"))
            if hours and hours not in result: result.append(hours)
    return result[0] if len(result)==1 else {}
def inspect(row):
    out={k:row[k] for k in ("id","slug","nombre","ciudad","web")}
    try:
        if not permitted(row["web"]):
            return dict(out,estado="robots_o_acceso_no_permitido")
        hours=extract(fetch(row["web"]),row)
        if not hours: return dict(out,estado="sin_horario_estructurado_coincidente")
        return dict(out,estado="candidato_revision",horarios=hours,dias_no_informados=[d for d in DAYS.values() if d not in hours],fuente=row["web"])
    except Exception as e:
        return dict(out,estado="error_o_no_accesible",detalle=type(e).__name__)
def selftest():
    spec={"@type":"AutoRepair","name":"Taller Ejemplo","telephone":"+34 961234567","address":{"addressLocality":"Albal"},"openingHoursSpecification":{"dayOfWeek":["https://schema.org/Monday","Friday"],"opens":"09:00","closes":"18:00"}}
    row={"nombre":"Taller Ejemplo","telefono":"961234567","ciudad":"Albal"}
    html='<script type="application/ld+json">'+json.dumps(spec)+'</script>'
    assert set(extract(html,row))=={"lunes","viernes"}
    assert not extract(html,dict(row,telefono="999999999"))
    assert not extract(html,dict(row,ciudad="Valencia"))
    assert not parse_specs({"dayOfWeek":"Monday","opens":"18:00","closes":"09:00"})
    assert not extract(html.replace("AutoRepair","AutoDealer"),row)
if __name__=="__main__":
    selftest()
    if "--test" in sys.argv:
        print("Pruebas del analizador superadas")
        sys.exit(0)
    queue=json.loads(Path("audit-reports/horarios-worker-queue.json").read_text())["talleres"]
    results=[]
    for start in range(0,len(queue),40):
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            results.extend(pool.map(inspect,queue[start:start+40]))
    report={"fecha":datetime.now(timezone.utc).isoformat(),"revisados":len(results),"candidatos":sum(x["estado"]=="candidato_revision" for x in results),"actualizaciones_supabase":0,"resultados":results}
    Path("horarios-worker-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False,indent=2))
