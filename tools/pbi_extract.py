import json,base64,urllib.request,gzip,copy,sys,re
CL="https://wabi-india-central-a-primary-api.analysis.windows.net/"
def call(url,key,data=None):
    req=urllib.request.Request(url,data=json.dumps(data).encode() if data is not None else None,headers={'X-PowerBI-ResourceKey':key,'Content-Type':'application/json','User-Agent':'Mozilla/5.0','Origin':'https://app.powerbi.com','Referer':'https://app.powerbi.com/'})
    b=urllib.request.urlopen(req,timeout=90).read()
    if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
    return json.loads(b)

CHARTS=('clusteredColumnChart','lineChart','clusteredBarChart','columnChart','barChart','stackedColumnChart','stackedBarChart','hundredPercentStackedColumnChart','lineClusteredColumnComboChart','areaChart','stackedAreaChart','lineStackedColumnComboChart','donutChart','pieChart','ribbonChart','waterfallChart','funnel')
TABLES=('pivotTable','tableEx','table','matrix')

def entities_in(o,acc):
    if isinstance(o,dict):
        sr=o.get('SourceRef')
        if isinstance(sr,dict) and 'Entity' in sr: acc.add(sr['Entity'])
        for v in o.values(): entities_in(v,acc)
    elif isinstance(o,list):
        for v in o: entities_in(v,acc)
def to_source(o,alias):
    if isinstance(o,dict):
        sr=o.get('SourceRef')
        if isinstance(sr,dict) and 'Entity' in sr: o['SourceRef']={'Source':alias[sr['Entity']]}
        for v in o.values(): to_source(v,alias)
    elif isinstance(o,list):
        for v in o: to_source(v,alias)
def remap_filter(f,alias,extra_from,tag):
    f=copy.deepcopy(f); local={}
    for x in f.get('From',[]):
        if 'Entity' in x and x['Entity'] in alias: local[x['Name']]=alias[x['Entity']]
        elif 'Entity' in x:
            return None
        else:
            nn=f"{tag}_{x['Name']}"; y=dict(x); y['Name']=nn; extra_from.append(y); local[x['Name']]=nn
    def rec(o):
        if isinstance(o,dict):
            sr=o.get('SourceRef')
            if isinstance(sr,dict) and 'Source' in sr and sr['Source'] in local: o['SourceRef']={'Source':local[sr['Source']]}
            for k,v in o.items():
                if k!='Subquery': rec(v)
        elif isinstance(o,list):
            for v in o: rec(v)
    w=f.get('Where',[]); rec(w); return w

def decode(res):
    r0=res['results'][0]['result']['data']
    if 'dsr' not in r0 or 'DS' not in r0['dsr']: raise Exception('query error: '+json.dumps(r0)[:300])
    ds=r0['dsr']['DS'][0]
    dicts=ds.get('ValueDicts',{})
    ph=ds['PH'][0] if ds.get('PH') else {}
    dk=[k for k in ph if k.startswith('DM')]
    rows=ph[dk[0]] if dk else []
    schema=None; prev=None; out=[]
    for row in rows:
        if 'S' in row: schema=row['S']; prev=[None]*len(schema)
        if schema is None: continue
        n=len(schema); R=row.get('R',0); Z=row.get('\u00d8',0); C=iter(row.get('C',[])); vals=[]
        for i in range(n):
            if (R>>i)&1: v=prev[i]
            elif (Z>>i)&1: v=None
            else:
                v=next(C,None)
                dn=schema[i].get('DN')
                if dn and isinstance(v,int): v=dicts[dn][v]
            vals.append(v)
        prev=vals; out.append(vals)
    return out

def run_visual(key,mid,dbname,report_id,vis):
    roles_order=[('Category','dim'),('Rows','dim'),('Columns','dim'),('Series','dim'),('Legend','dim'),('Y','val'),('Y2','val'),('Values','val')]
    projs=[]
    for r,kind in roles_order:
        for field,name in vis['roles'].get(r,[]):
            projs.append((r,kind,field,name))
    if not projs: return None
    ents=set(); entities_in([p[2] for p in projs],ents)
    alias={e:'t%d'%i for i,e in enumerate(sorted(ents))}
    sel=[]
    for i,(r,kind,field,name) in enumerate(projs):
        e=copy.deepcopy(field); to_source(e,alias); e['Name']='c%d'%i; sel.append(e)
    where=[]; extra=[]
    for j,f in enumerate(vis['filters']):
        w=remap_filter(f,alias,extra,'f%d'%j)
        if w: where+=w
    query={'Version':2,'From':[{'Name':a,'Entity':e,'Type':0} for e,a in alias.items()]+extra,'Select':sel}
    if where: query['Where']=where
    body={'version':'1.0.0','queries':[{'Query':{'Commands':[{'SemanticQueryDataShapeCommand':{'Query':query,'Binding':{'Primary':{'Groupings':[{'Projections':list(range(len(sel)))}]},'DataReduction':{'DataVolume':4,'Primary':{'Window':{'Count':30000}}},'Version':1},'ExecutionMetricsKind':1}}]},'QueryId':'','ApplicationContext':{'DatasetId':dbname,'Sources':[{'ReportId':report_id}]}}],'cancelQueries':[],'modelId':mid}
    try:
        rows=decode(call(f"{CL}public/reports/querydata?synchronous=true",key,body))
    except Exception as e:
        if not where or 'query error' not in str(e): raise  # network errors must not drop the report's filters
        query.pop('Where'); query['From']=query['From'][:len(alias)]
        rows=decode(call(f"{CL}public/reports/querydata?synchronous=true",key,body))
    cols=[{'role':r,'kind':k,'name':name} for r,k,_,name in projs]
    return {'type':vis['type'],'columns':cols,'rows':rows}

def fl(lst):
    return [f['filter'] for f in (lst or []) if isinstance(f,dict) and 'filter' in f]

def pages_pbir(m):
    d=json.loads(m['exploration']['explorationContent']['explorationDocument'])
    meta=d['pages'].get('pagesMetadata',{}).get('content',{})
    rep_f=fl((d['report']['content'].get('filterConfig') or {}).get('filters'))
    pages=[]
    for p in d['pages']['pages']:
        pc=p['content']; pf=fl((pc.get('filterConfig') or {}).get('filters'))
        vs=[]
        for v in p['visualContainers']:
            c=v['content']; vis=c.get('visual',{})
            if vis.get('visualType') in CHARTS+TABLES and vis.get('query'):
                roles={}
                for r,val in vis['query'].get('queryState',{}).items():
                    roles[r]=[(pp['field'],pp.get('displayName') or pp.get('nativeQueryRef') or pp.get('queryRef')) for pp in val.get('projections',[])]
                pos=c.get('position',{})
                vs.append({'type':vis['visualType'],'roles':roles,'filters':rep_f+pf+fl((c.get('filterConfig') or {}).get('filters')),'pos':(pos.get('y',0),pos.get('x',0)),'hidden':bool(c.get('isHidden'))})
        pages.append({'id':pc.get('name'),'name':pc.get('displayName',''),'visuals':vs,'hidden':pc.get('visibility')=='HiddenInViewMode'})
    order=meta.get('pageOrder') or [p['id'] for p in pages]
    pages.sort(key=lambda p: order.index(p['id']) if p['id'] in order else 999)
    active=meta.get('activePageName')
    ai=next((i for i,p in enumerate(pages) if p['id']==active),0)
    return pages,ai

def pages_legacy(m):
    ex=m['exploration']
    rep_f=fl(json.loads(ex.get('filters') or '[]')) if isinstance(ex.get('filters'),str) else []
    cfg=json.loads(ex.get('config') or '{}')
    pages=[]
    for s in ex['sections']:
        pf=fl(json.loads(s.get('filters') or '[]'))
        vs=[]
        for v in s['visualContainers']:
            c=json.loads(v.get('config') or '{}'); sv=c.get('singleVisual',{})
            if sv.get('visualType') in CHARTS+TABLES and sv.get('prototypeQuery'):
                pq=sv['prototypeQuery']; amap={x['Name']:x.get('Entity') for x in pq.get('From',[])}
                byref={}
                for sel in pq.get('Select',[]):
                    e=copy.deepcopy(sel); nm=e.pop('Name',None)
                    def rec(o):
                        if isinstance(o,dict):
                            sr=o.get('SourceRef')
                            if isinstance(sr,dict) and 'Source' in sr and amap.get(sr['Source']): o['SourceRef']={'Entity':amap[sr['Source']]}
                            for vv in o.values(): rec(vv)
                        elif isinstance(o,list):
                            for vv in o: rec(vv)
                    rec(e); byref[nm]=e
                names=sv.get('columnProperties',{})
                roles={}
                for r,lst in sv.get('projections',{}).items():
                    roles[r]=[(byref[x['queryRef']],(names.get(x['queryRef'],{}) or {}).get('displayName') or x['queryRef'].split('.')[-1]) for x in lst if x['queryRef'] in byref]
                vs.append({'type':sv['visualType'],'roles':roles,'filters':rep_f+pf+fl(json.loads(v.get('filters') or '[]')),'pos':(v.get('y',0),v.get('x',0)),'hidden':False})
        pages.append({'id':s.get('name'),'name':s.get('displayName',''),'visuals':vs,'hidden':s.get('displayOption')==3})
    ai=cfg.get('activeSectionIndex',0)
    return pages,ai

def extract(url):
    r=url.split('r=')[1].split('&')[0]
    cfg=json.loads(base64.b64decode(r+'='*(-len(r)%4)))
    key=cfg['k']
    m=call(f"{CL}public/reports/{key}/modelsAndExploration?preferReadOnlySession=true",key)
    mid=m['models'][0]['id']; dbname=m['models'][0]['dbName']; report_id=m['exploration']['report']['objectId']
    pages,ai=pages_pbir(m) if 'explorationContent' in m['exploration'] else pages_legacy(m)
    order=list(range(ai,len(pages)))+list(range(0,ai))
    def run_page(vs):
        vs=sorted(vs,key=lambda v:v['pos']); out=[]
        for vis in vs:
            try:
                res=run_visual(key,mid,dbname,report_id,vis)
                if res and res['rows']: out.append(res)
            except Exception as e:
                pass
        return out
    out=[];src=None
    # charts first (default page onward), then tables
    for kinds in (CHARTS,TABLES):
        for i in order:
            vs=[v for v in pages[i]['visuals'] if v['type'] in kinds]
            if not vs: continue
            out=run_page(vs)
            if out: src=pages[i]['name']; break
        if out: break
    return {'pages':[p['name'] for p in pages],'active':pages[ai]['name'] if pages else None,'source_page':src,'visuals':out}

if __name__=='__main__':
    res=extract(sys.argv[1])
    print(json.dumps(res)[:3000])
