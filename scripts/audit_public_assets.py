"""Bounded read-only public asset audit; outputs metadata, not source code."""
import hashlib
import json
import re
import time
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
    time.sleep(0.5)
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
    if raw is None:
        return
    html = raw.decode("utf-8", errors="replace")
    for marker in ("framerusercontent.com", "data-framer", "/_next/static/", "__NEXT_DATA__", "__vitePreload", "modulepreload"):
        if marker in html:
            report["frameworkHints"].append(marker)
    parser = Assets()
    parser.feed(html)
    urls = list(dict.fromkeys(urljoin(base, x) for x in parser.scripts + parser.links))
    report["discoveredScriptUrls"] = urls
    queue = [u for u in urls if allowed(u)]
    seen = set()
    maps_seen = set()
    while queue and len(seen) < 8 and not report["stop"]:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        raw, headers, final = fetch(url)
        if raw is None:
            continue
        js = raw.decode("utf-8", errors="replace")
        # Literal ESM references only; not a complete JS parser.
        refs = re.findall(r"""(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)["']([^"']+)["']""", js)
        children = list(dict.fromkeys(urljoin(final, x) for x in refs if x.startswith(("./","../","/","https://"))))
        for child in children:
            if allowed(child) and child not in seen and child not in queue:
                queue.append(child)
        matches = re.findall(r"sourceMappingURL\s*=\s*([^\s*]+)", js)
        marker = headers.get("SourceMap") or headers.get("X-SourceMap") or (matches[-1] if matches else None)
        report["scripts"].append({"url": final, "literalImportCount": len(children), "literalImports": children[:100], "explicitMap": bool(marker)})
        if marker and marker.startswith("data:"):
            report["maps"].append({"script": final, "status": "INLINE_REFERENCE_NOT_DECODED"})
            continue
        candidate = urljoin(final, marker) if marker else final.split("?", 1)[0] + ".map"
        if candidate in maps_seen or not allowed(candidate):
            continue
        maps_seen.add(candidate)
        data, _, _ = fetch(candidate)
        report["maps"].append({"script": final, "url": candidate, "method": "declared" if marker else "adjacent_suffix", **(map_metadata(data) if data is not None else {"status": "NOT_OBTAINED"})})
    report["remainingQueueCount"] = len(queue)

if __name__ == "__main__":
    try:
        audit()
    finally:
        out = Path("artifacts/public-asset-audit.json")
        out.parent.mkdir(exist_ok=True)
        out.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps({"requests": len(report["requests"]), "scripts":len(report["scripts"]), "maps":len(report["maps"]), "stop":report["stop"]}))
