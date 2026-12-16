"""Compare unchanged local V3/V4 screenshot paths, not original website pixels."""
import json,hashlib
from pathlib import Path
from PIL import Image,ImageChops
base=Path("baseline-browser/test-results")
current=Path("test-results")
rows=[]
for p in sorted(base.rglob("*.png")):
    rel=p.relative_to(base); q=current/rel
    row={"path":str(rel),"exists":q.exists()}
    if q.exists():
        with Image.open(p) as a,Image.open(q) as b:
            a=a.convert("RGB");b=b.convert("RGB")
            row.update(baselineSize=a.size,currentSize=b.size,byteEqual=hashlib.sha256(p.read_bytes()).digest()==hashlib.sha256(q.read_bytes()).digest())
            if a.size==b.size:
                diff=ImageChops.difference(a,b)
                hist=diff.histogram()
                row.update(changedPixels=sum(1 for r,g,b in diff.getdata() if r or g or b),mae=sum((i%256)*n for i,n in enumerate(hist))/(3*a.width*a.height),bbox=diff.getbbox())
    rows.append(row)
out=Path("artifacts/raster-v4.json")
summary={"pairs":len(rows),"comparable":sum("changedPixels" in r for r in rows),"pixelExact":sum(r.get("changedPixels")==0 for r in rows),"byteExact":sum(r.get("byteEqual",False) for r in rows),"rows":rows}
out.write_text(json.dumps(summary,indent=2))
print(json.dumps({k:v for k,v in summary.items() if k!="rows"}))
assert len(rows)==54 and summary["comparable"]==54, "Incomplete raster coverage"
assert summary['pixelExact']==54 and summary['byteExact']==54, 'Protected V3 raster regression'
