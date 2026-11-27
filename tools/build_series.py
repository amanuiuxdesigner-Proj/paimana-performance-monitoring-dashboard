"""Step 2: turn series_raw.json into series/<sector>.js files used by charts.js."""
import json,re,datetime,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
d=json.load(open('series_raw.json'))
def num(v):
    if isinstance(v,(int,float)) or v is None: return v
    if isinstance(v,str) and re.fullmatch(r'-?\d+(\.\d+)?(E[+-]?\d+)?',v): 
        f=float(v); return round(f,4) if abs(f)<1e15 else f
    return v
def clean(v):
    v=num(v)
    if isinstance(v,float): v=round(v,4); 
    if isinstance(v,float) and v.is_integer(): v=int(v)
    return v
out={}; stats=[]
for k,r in d.items():
    sets=[]; seen=set()
    for v in r.get('visuals') or []:
        if not v.get('rows'): continue
        cols=[{'name':re.sub(r'^(Sum|Count|Average) of ','',c['name'].strip()),'kind':'val' if c['role'] in ('Y','Y2','Values') else 'dim'} for c in v['columns']]
        # tables with only Values: treat non-numeric value columns as dims
        rows=[[clean(x) for x in row] for row in v['rows']]
        for i,c in enumerate(cols):
            if c['kind']=='val':
                vals=[row[i] for row in rows if row[i] is not None]
                if vals and sum(isinstance(x,(int,float)) for x in vals)<len(vals)*0.8: c['kind']='dim'
            if c['kind']=='dim':
                for row in rows:
                    if isinstance(row[i],(int,float)) and not isinstance(row[i],bool): row[i]=str(row[i])
        # timestamps (epoch ms) in dims -> date string
        sig=json.dumps([rows[:80],len(rows)])
        if sig in seen: continue
        seen.add(sig)
        sets.append({'cols':cols,'rows':rows})
    if sets: out[k]={'page':r.get('source_page'),'sets':sets[:2]}
    stats.append((k,sum(len(s['rows']) for s in sets)))
import os
base=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','series')
os.makedirs(base,exist_ok=True)
old=''
if os.path.exists(old): os.remove(old)
bysec={}
for k,v in out.items():
    sec,cat,kpi=k.split('/'); bysec.setdefault(sec,{})[cat+'/'+kpi]=v
tot=0
for sec,obj in bysec.items():
    js='/* Series behind each %s indicator, read from the published Power BI reports linked on paimana-perf.mospi.gov.in (%s). */\nwindow.PAIMANA_SERIES = window.PAIMANA_SERIES || {};\nwindow.PAIMANA_SERIES[%s] = %s;\n'%(sec,datetime.date.today().isoformat(),json.dumps(sec),json.dumps(obj,ensure_ascii=False,separators=(',',':')))
    open(f'{base}/{sec}.js','w').write(js); tot+=len(js); print(sec,len(js)//1024,'KB')
import sys; sys.exit(0)
# dims cardinality survey
from collections import Counter
for k,v in list(out.items()):
    s=v['sets'][0]; dims=[c['name'] for c in s['cols'] if c['kind']=='dim']
    card=[len(set(r[i] for r in s['rows'])) for i,c in enumerate(s['cols']) if c['kind']=='dim']
    vals=[c['name'] for c in s['cols'] if c['kind']=='val']
    print(k.split('/')[-1][:45].ljust(46), list(zip(dims,card)), vals[:4], len(s['rows']))
