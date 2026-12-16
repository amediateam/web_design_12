"""Bounded read-only public asset audit; outputs metadata, not source code."""
import hashlib
import json
import re
import time
import subprocess
import csv
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from urllib.error import HTTPError, URLError

ROOT = "https://anam.ai/"
MAX_BYTES = 4 * 1024 * 1024
ALLOWED = {"anam.ai", "www.anam.ai", "framerusercontent.com"}
report = {"origin": ROOT, "requests": [], "scripts": [], "maps": [], "frameworkHints": [], "stop": None}
def allowed(url):
    p = urlsplit(url)
    return p.scheme == "https" and p.hostname in ALLOWED and not p.username and not p.password and p.port in (None, 443)

class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            raise URLError("Redirect outside audit scope")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

opener = build_opener(SafeRedirect())
def fetch(url):
    if report["stop"] or not allowed(url):
        return None, {}, url
    time.sleep(0.8)
    record = {"url": url}
    report["requests"].append(record)
    try:
        with opener.open(Request(url, headers={"User-Agent": "PublicAssetMetadataAudit/1.0"}), timeout=12) as res:
            record.update(status=res.status, finalUrl=res.url, contentType=res.headers.get("Content-Type"))
            data = res.read(MAX_BYTES + 1)
            if len(data) > MAX_BYTES:
                record["result"] = "SIZE_LIMIT"
                return None, {}, res.url
            record.update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
            return data, res.headers, res.url
    except HTTPError as e:
        record["status"] = e.code
        if e.code in (401, 403, 429):
            report["stop"] = "ACCESS_LIMIT_" + str(e.code)
    except (URLError, TimeoutError, OSError) as e:
        record["error"] = str(e)
    return None, {}, url

class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts = []
        self.links = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("src"):
            self.scripts.append(a["src"])
        if tag == "link" and a.get("rel") in ("modulepreload", "preload") and a.get("href"):
            if a.get("rel") == "modulepreload" or a.get("as") == "script":
                self.links.append(a["href"])

def map_metadata(data):
    try:
        v = json.loads(data)
        if isinstance(v, dict) and v.get("version") == 3 and (isinstance(v.get("sources"), list) or isinstance(v.get("sections"), list)):
            return {"status": "MAP_V3", "sourceCount": len(v.get("sources", [])), "embeddedCount": sum(isinstance(s,str) for s in (v.get("sourcesContent") or [])), "sectionCount": len(v.get("sections", []))}
    except (ValueError, TypeError):
        pass
    return {"status": "NOT_VALIDATED_MAP"}


def audit():
    raw, _, base = fetch(ROOT)
    if raw is None: return
    html = raw.decode("utf-8", errors="replace")
    for marker in ("framerusercontent.com", "data-framer", "/_next/static/", "__NEXT_DATA__", "__vitePreload", "modulepreload"):
        if marker in html: report["frameworkHints"].append(marker)
    parser = Assets()
    parser.feed(html)
    seeds = json.loads(Path("recovery/v2-seeds.json").read_text())
    urls = list(dict.fromkeys(seeds + [urljoin(base,x) for x in parser.scripts + parser.links]))
    report["discoveredScriptUrls"] = urls
    report["outOfScope"] = [u for u in urls if not allowed(u)]
    queue = [u for u in urls if allowed(u)]
    seen = set()
    edges = set()
    while queue and len(seen) < 40 and not report["stop"]:
        url = queue.pop(0)
        if url in seen: continue
        seen.add(url)
        raw, headers, final = fetch(url)
        if raw is None: continue
        try:
            proc = subprocess.run(["node","scripts/esm-metadata.mjs"],input=raw,capture_output=True,timeout=30,check=True)
            meta = json.loads(proc.stdout)
        except (subprocess.SubprocessError, ValueError):
            meta = {"parseStatus":"FAILED","imports":[],"exportCount":None}
        for item in meta.pop("imports"):
            spec = item["specifier"]
            target = urljoin(final,spec) if spec.startswith(("./","../","/","https://")) else spec
            edges.add((final,target,item["kind"]))
            if target.startswith("https://") and allowed(target) and target not in seen and target not in queue: queue.append(target)
        report["scripts"].append({"url":final,"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw),**meta})
        js = raw.decode("utf-8",errors="replace")
        matches = re.findall(r"sourceMappingURL\s*=\s*([^\s*]+)",js)
        marker = headers.get("SourceMap") or headers.get("X-SourceMap") or (matches[-1] if matches else None)
        if marker and marker.startswith("data:"):
            report["maps"].append({"script":final,"status":"INLINE_REFERENCE_NOT_DECODED"})
            continue
        candidate = urljoin(final,marker) if marker else final.split("?",1)[0]+".map"
        if allowed(candidate):
            data, _, _ = fetch(candidate)
            report["maps"].append({"script":final,"url":candidate,**(map_metadata(data) if data is not None else {"status":"NOT_OBTAINED"})})
    report["remainingQueue"] = queue
    report["edges"] = [{"from":a,"to":b,"kind":c} for a,b,c in sorted(edges)]
    report["seedFetched"] = sum(u in {x["url"] for x in report["scripts"]} for u in seeds)
    report["seedCount"] = len(seeds)

if __name__ == "__main__":
    try:
        audit()
    finally:
        out = Path("artifacts")
        out.mkdir(exist_ok=True)
        (out/"esm-graph.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
        for name,rows,fields in [("modules",report["scripts"],["url","bytes","sha256","parseStatus","exportCount","dynamicNonliteralCount","importCount"]),("edges",report.get("edges",[]),["from","to","kind"])]:
            with (out/(name+".csv")).open("w",newline="",encoding="utf-8") as f:
                writer=csv.DictWriter(f,fieldnames=fields,extrasaction="ignore");writer.writeheader();writer.writerows(rows)
        print(json.dumps({"requests":len(report["requests"]),"scripts":len(report["scripts"]),"maps":len(report["maps"]),"emptyMaps":sum(m.get("status")=="MAP_V3" and m.get("sourceCount")==0 and m.get("sectionCount")==0 for m in report["maps"]),"edges":len(report.get("edges",[])),"seedFetched":report.get("seedFetched"),"seedCount":report.get("seedCount"),"parseOK":sum(s.get("parseStatus")=="OK" for s in report["scripts"]),"remaining":len(report.get("remainingQueue",[])),"stop":report["stop"]}))
