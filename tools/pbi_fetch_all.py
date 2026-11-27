"""Step 1: read every indicator's published Power BI report and save raw rows to series_raw.json."""
import json,re,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,'.')
from pbi_extract import extract
src=open(os.path.join(HERE,'..','data.js')).read()
data=json.loads(src[src.index('=')+1:].strip().rstrip(';'))
jobs=[]
for s in data['sectors']:
  for c in s['categories']:
    for d in c['dimensions']:
      for k in d['kpis']:
        if k['viz']: jobs.append((s['slug'],c['slug'],k['slug'],k['viz']))
def work(j):
  try: return j,extract(j[3])
  except Exception as e: return j,{'error':str(e)[:300]}
out={}
with ThreadPoolExecutor(6) as ex:
  for j,r in ex.map(work,jobs):
    out[f"{j[0]}/{j[1]}/{j[2]}"]=r
json.dump(out,open('series_raw.json','w'))
ok=sum(1 for r in out.values() if r.get('visuals') and any(v.get('rows') for v in r['visuals']))
print('total',len(out),'with rows',ok)
for k,r in out.items():
  if not (r.get('visuals') and any(v.get('rows') for v in r['visuals'])):
    print('NO DATA',k, r.get('error') or [ (v.get('type'),v.get('error')) for v in r.get('visuals',[])][:3], r.get('pages'))
