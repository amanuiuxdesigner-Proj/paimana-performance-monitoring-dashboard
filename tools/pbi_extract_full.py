"""Full extraction of each indicator's live Power BI report, matching what a visitor can do on the live site:

  * page groups the report's buttons link to (e.g. Category / Class / Fuel / State), with the button labels
  * the views in each group (table / line / bar), which one opens first, and the slicers on each view
  * the chart data of each group, with every slicer field added as an extra column, so the filters work on real data

"All" is never computed by us: for every combination of slicer fields we ask Power BI again without that field,
so an "All" figure is the report's own (correct for averages, percentages and load factors). Rows that are
not split by a slicer field carry the marker "__ALL__" in that column.

Usage:  cd redesign/tools && python3 pbi_extract_full.py      (resumable; writes full_raw.json)
"""
import base64, copy, itertools, json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
sys.path.insert(0, HERE)
from pbi_extract import call, CL, CHARTS, TABLES, decode, entities_in, to_source, remap_filter, pages_pbir, pages_legacy  # noqa: E402

KIND = {t: ('table' if t in TABLES else 'line' if t in ('lineChart', 'areaChart', 'stackedAreaChart') else 'bar') for t in CHARTS + TABLES}
for t in ('donutChart', 'pieChart', 'funnel', 'waterfallChart'):
    KIND[t] = 'bar'
SLICERS = ('slicer', 'advancedSlicerVisual', 'chicletSlicer', 'listSlicer', 'textSlicer')
KW = re.compile(r'(?i)(?<![a-z])(table|line|bar)s?(?![a-z])')
ALL = '__ALL__'


def ref_of(qref):
    return re.sub(r'^\w+\((.*)\)$', r'\1', qref or '').strip().lower()


def fref(f):
    """'entity.property' of a field object (column, measure, aggregation, hierarchy level), whitespace-normalised."""
    if not isinstance(f, dict):
        return ''
    if 'Aggregation' in f:
        return fref(f['Aggregation'].get('Expression'))
    for k in ('Column', 'Measure'):
        if k in f:
            ent = (f[k].get('Expression', {}).get('SourceRef', {}) or {}).get('Entity', '')
            return clean(f"{ent}.{f[k].get('Property', '')}").lower()
    if 'HierarchyLevel' in f:
        h = f['HierarchyLevel'].get('Expression', {}).get('Hierarchy', {})
        ent = (h.get('Expression', {}).get('SourceRef', {}) or {}).get('Entity', '')
        return clean(f"{ent}.{f['HierarchyLevel'].get('Level', '')}").lower()
    return clean(json.dumps(f)).lower()


def decode_aligned(res, nsel):
    """Rows in Select order (c0..cN) using the response descriptor, so dropped/duplicate fields never shift columns."""
    data = res['results'][0]['result']['data']
    if 'dsr' not in data or 'DS' not in data['dsr']:
        raise Exception('query error: ' + json.dumps(data)[:300])
    sel = {x['Value']: x['Name'] for x in data.get('descriptor', {}).get('Select', []) if 'Value' in x}
    ds = data['dsr']['DS'][0]
    dicts = ds.get('ValueDicts', {})
    ph = ds['PH'][0] if ds.get('PH') else {}
    dk = [k for k in ph if k.startswith('DM')]
    out, schema, prev = [], None, None
    for row in (ph[dk[0]] if dk else []):
        if 'S' in row:
            schema = row['S']
            prev = [None] * len(schema)
        if schema is None:
            continue
        R, Z, C, vals = row.get('R', 0), row.get('\u00d8', 0), iter(row.get('C', [])), []
        for i in range(len(schema)):
            if (R >> i) & 1:
                v = prev[i]
            elif (Z >> i) & 1:
                v = None
            else:
                v = next(C, None)
                dn = schema[i].get('DN')
                if dn and isinstance(v, int):
                    v = dicts[dn][v]
            vals.append(v)
        prev = vals
        full = [None] * nsel
        for i, sc in enumerate(schema):
            nm = sel.get(sc.get('N'))
            if nm and nm.startswith('c'):
                full[int(nm[1:])] = vals[i]
        out.append(full)
    return out


def clean(s):
    return re.sub(r'[\s ]+', ' ', s or '').strip()


def literals(o):
    return [m.strip("'") for m in re.findall(r'"Literal": ?\{"Value": ?"([^"]*)"', json.dumps(o))]


def nav_targets(o):
    return [m for m in re.findall(r'"navigationSection".{0,200}?"Value": ?"\'?([^"\']+)', json.dumps(o))]


def button_text(o):
    for t in re.findall(r'"text": ?\{"expr": ?\{"Literal": ?\{"Value": ?"\'([^\']*)\'"', json.dumps(o)):
        t = clean(t.encode().decode('unicode_escape') if '\\u' in t else t)
        if t and not KW.fullmatch(t) and not t.lower().startswith('seat '):
            return t
    return None


def extras_pbir(m):
    """slicers (with field objects + default selection) and navigation links per page id."""
    d = json.loads(m['exploration']['explorationContent']['explorationDocument'])
    out = {}
    for p in d['pages']['pages']:
        pc = p['content']
        sl, links = [], []
        for v in p['visualContainers']:
            c = v['content']
            for tgt in nav_targets(c):
                links.append((tgt, button_text((c.get('visual') or {}).get('objects') or {})))
            if c.get('isHidden'):
                continue
            vis = c.get('visual', {})
            if vis.get('visualType') in SLICERS:
                qs = (vis.get('query') or {}).get('queryState', {})
                gen = ((vis.get('objects') or {}).get('general') or [{}])[0].get('properties', {})
                default = literals(gen.get('filter')) if gen.get('filter') else []
                for val in qs.values():
                    for pp in val.get('projections', []):
                        sl.append({'field': pp['field'], 'name': clean(pp.get('displayName') or pp.get('nativeQueryRef') or pp.get('queryRef', '').split('.')[-1]),
                                   'ref': fref(pp['field']), 'default': default})
        out[pc.get('name')] = {'slicers': sl, 'links': links}
    return out


def extras_legacy(m):
    out = {}
    for s in m['exploration']['sections']:
        sl, links = [], []
        for v in s['visualContainers']:
            c = json.loads(v.get('config') or '{}')
            sv = c.get('singleVisual', {})
            for tgt in nav_targets(c):
                links.append((tgt, button_text(sv.get('objects') or {})))
            if sv.get('visualType') in SLICERS and sv.get('prototypeQuery'):
                pq = sv['prototypeQuery']
                amap = {x['Name']: x.get('Entity') for x in pq.get('From', [])}
                gen = ((sv.get('objects') or {}).get('general') or [{}])[0].get('properties', {})
                default = literals(gen.get('filter')) if gen.get('filter') else []
                names = sv.get('columnProperties', {}) or {}
                for sel in pq.get('Select', []):
                    e = copy.deepcopy(sel)
                    nm = e.pop('Name', None)

                    def rec(o):
                        if isinstance(o, dict):
                            sr = o.get('SourceRef')
                            if isinstance(sr, dict) and 'Source' in sr and amap.get(sr['Source']):
                                o['SourceRef'] = {'Entity': amap[sr['Source']]}
                            for vv in o.values():
                                rec(vv)
                        elif isinstance(o, list):
                            for vv in o:
                                rec(vv)
                    rec(e)
                    sl.append({'field': e, 'name': clean((names.get(nm, {}) or {}).get('displayName') or (nm or '').split('.')[-1]), 'ref': fref(e), 'default': default})
        out[s.get('name')] = {'slicers': sl, 'links': links}
    return out


def query(key, mid, dbname, report_id, vis, extra):
    """Run the chart's own query plus extra dimension fields (the slicers). Returns (cols, rows)."""
    roles_order = [('Category', 'dim'), ('Rows', 'dim'), ('Columns', 'dim'), ('Series', 'dim'), ('Legend', 'dim'), ('Y', 'val'), ('Y2', 'val'), ('Values', 'val')]
    projs = [(r, kind, f, n) for r, kind in roles_order for f, n in vis['roles'].get(r, [])]
    projs = [p for p in projs if p[1] == 'dim'] + [('Slicer', 'slicer', x['field'], x['name']) for x in extra] + [p for p in projs if p[1] == 'val']
    if not projs:
        return None
    ents = set()
    entities_in([p[2] for p in projs], ents)
    alias = {e: 't%d' % i for i, e in enumerate(sorted(ents))}
    sel = []
    for i, (r, kind, field, name) in enumerate(projs):
        e = copy.deepcopy(field)
        to_source(e, alias)
        e['Name'] = 'c%d' % i
        sel.append(e)
    where, xfrom = [], []
    for j, f in enumerate(vis['filters']):
        if f.get('_raw'):
            w = copy.deepcopy(f['Where'])
            to_source(w, alias)
            where += w
            continue
        w = remap_filter(f, alias, xfrom, 'f%d' % j)
        if w:
            where += w
    q = {'Version': 2, 'From': [{'Name': a, 'Entity': e, 'Type': 0} for e, a in alias.items()] + xfrom, 'Select': sel}
    if where:
        q['Where'] = where
    body = {'version': '1.0.0', 'queries': [{'Query': {'Commands': [{'SemanticQueryDataShapeCommand': {'Query': q, 'Binding': {
        'Primary': {'Groupings': [{'Projections': list(range(len(sel)))}]}, 'DataReduction': {'DataVolume': 4, 'Primary': {'Window': {'Count': 30000}}}, 'Version': 1},
        'ExecutionMetricsKind': 1}}]}, 'QueryId': '', 'ApplicationContext': {'DatasetId': dbname, 'Sources': [{'ReportId': report_id}]}}],
        'cancelQueries': [], 'modelId': mid}
    try:
        rows = decode_aligned(call(f"{CL}public/reports/querydata?synchronous=true", key, body), len(sel))
    except Exception as e:
        # only retry without the report's filters when Power BI rejects them; a network error must not drop them
        if not where or 'query error' not in str(e):
            raise
        q.pop('Where')
        q['From'] = q['From'][:len(alias)]
        rows = decode_aligned(call(f"{CL}public/reports/querydata?synchronous=true", key, body), len(sel))
    cols = [{'name': n, 'kind': k, 'role': r, 'ref': fref(f)} for r, k, f, n in projs]
    return cols, rows


def query_full(key, mid, dbname, report_id, vis, extra):
    """query(); when Power BI's 30,000-row window is hit, re-run once per value of the first dimension."""
    res = query(key, mid, dbname, report_id, vis, extra)
    if not res or len(res[1]) < 30000:
        return res
    cols, rows = res
    first = next(((f, n) for r_ in ('Category', 'Rows', 'Columns', 'Series', 'Legend') for f, n in vis['roles'].get(r_, [])), None)
    if not first:
        return res
    values = sorted({row[0] for row in rows if row[0] is not None}, key=str)
    out = []
    for v in values:
        lit = f"'{v}'" if isinstance(v, str) else (f"{v}L" if isinstance(v, int) else f"{v}D")
        cond = {'Condition': {'In': {'Expressions': [copy.deepcopy(first[0])], 'Values': [[{'Literal': {'Value': lit}}]]}}}
        vis2 = dict(vis, filters=list(vis['filters']) + [{'From': [], 'Where': [cond], '_raw': True}])
        for attempt in range(4):
            try:
                _, r = query(key, mid, dbname, report_id, vis2, extra)
                break
            except Exception as e:
                if 'query error' in str(e) or attempt == 3:
                    raise
                time.sleep(4 * (attempt + 1))
        out += r
        if len(r) >= 30000:  # even one value's slice hit the window: report it
            print('WARNING still over 30,000 rows for', v, flush=True)
    return cols, out


def query_retry(*a):
    for attempt in range(4):
        try:
            return query_full(*a)
        except Exception as e:
            if 'query error' in str(e) or attempt == 3:
                raise
            time.sleep(3 * (attempt + 1))


def cube(key, mid, dbname, report_id, vis, extra_by_view):
    """Chart rows for every combination of each view's own slicer fields; un-split fields carry ALL.
    extra_by_view: {view: [slicer fields not already on the chart]}."""
    cache = {}

    def q(fields):
        k = tuple(x['ref'] for x in fields)
        if k not in cache:
            cache[k] = query_retry(key, mid, dbname, report_id, vis, fields)
        return cache[k]
    base = q([])
    if not base:
        return None, []
    usable, bad = {}, set()
    for lst in extra_by_view.values():
        for x in lst:
            if x['ref'] in usable or x['ref'] in bad:
                continue
            try:
                q([x])
                usable[x['ref']] = x
            except Exception:
                bad.add(x['ref'])
    fields = list(usable.values())
    idx = {x['ref']: i for i, x in enumerate(fields)}
    subsets = {()}
    for lst in extra_by_view.values():
        ids = sorted({idx[x['ref']] for x in lst if x['ref'] in idx})
        combos = [c for k in range(len(ids) + 1) for c in itertools.combinations(ids, k)] if len(ids) <= 3 else [(), tuple(ids)] + [(i,) for i in ids]
        subsets.update(combos)
    bcols, _ = base
    dims = [c for c in bcols if c['kind'] == 'dim']
    vals = [c for c in bcols if c['kind'] == 'val']
    n = len(fields)
    cols = dims + [{'name': x['name'], 'kind': 'slicer', 'role': 'Slicer', 'ref': x['ref']} for x in fields] + vals
    rows_all, truncated = [], False
    for sub in sorted(subsets, key=len):
        try:
            _, r = q([fields[i] for i in sub])
        except Exception:
            continue
        truncated = truncated or bool(getattr(r, 'cut', False))
        nd = len(dims)
        for row in r:
            split = row[nd:nd + len(sub)]
            ex = [ALL] * n
            for j, i in enumerate(sub):
                ex[i] = split[j] if split[j] is not None else '—'
            if all(v is None for v in row[nd + len(sub):]):
                continue  # no value for this combination
            rows_all.append(row[:nd] + ex + row[nd + len(sub):])
    return {'cols': cols, 'rows': rows_all, 'truncated': truncated}, fields


def extract(url):
    r = url.split('r=')[1].split('&')[0]
    key = json.loads(base64.b64decode(r + '=' * (-len(r) % 4)))['k']
    m = call(f"{CL}public/reports/{key}/modelsAndExploration?preferReadOnlySession=true", key)
    mid, dbname, report_id = m['models'][0]['id'], m['models'][0]['dbName'], m['exploration']['report']['objectId']
    pbir = 'explorationContent' in m['exploration']
    pages, ai = pages_pbir(m) if pbir else pages_legacy(m)
    ext = extras_pbir(m) if pbir else extras_legacy(m)
    byid = {p['id']: p for p in pages}
    order = [p['id'] for p in pages]
    for p in pages:
        p['charts'] = [v for v in p['visuals'] if v['type'] in KIND and not v.get('hidden')]
        p['kind'] = KIND[p['charts'][0]['type']] if p['charts'] else None
        p['slicers'] = ext.get(p['id'], {}).get('slicers', [])
        p['links'] = [(t, lbl) for t, lbl in ext.get(p['id'], {}).get('links', []) if t in byid]
    active = pages[ai]['id'] if pages else None

    # pages a visitor can reach from the opening page via the report's buttons
    seen, todo = {active}, [active]
    while todo:
        for t, _ in byid[todo.pop()]['links']:
            if t not in seen:
                seen.add(t)
                todo.append(t)
    reach = [i for i in order if i in seen and byid[i]['kind']]
    if len(reach) <= 1:  # no navigation buttons: fall back to the Table/Line/Bar pages named like the opening page
        g0 = re.sub(r'[\s\-–_]+', ' ', KW.sub('', byid[active]['name'])).strip().lower()
        reach = [i for i in order if byid[i]['kind'] and KW.search(byid[i]['name']) and re.sub(r'[\s\-–_]+', ' ', KW.sub('', byid[i]['name'])).strip().lower() == g0] or [active]

    def gkey(pid):
        n = byid[pid]['name']
        return re.sub(r'[\s\-–_]+', ' ', KW.sub('', n)).strip().lower() if KW.search(n) else 'page:' + pid
    labels = {}
    for p in pages:
        for t, lbl in p['links']:
            if lbl:
                labels.setdefault(gkey(t), lbl)
    groups = {}
    for pid in reach:
        groups.setdefault(gkey(pid), []).append(pid)

    out_groups = []
    for gk, pids in groups.items():
        views, slicers = [], {}
        for pid in pids:
            k = byid[pid]['kind']
            if k not in views:
                views.append(k)
                slicers[k] = byid[pid]['slicers']
        # opening view: the page the group's button links to (or the opening page itself)
        entry = active if active in pids else next((t for p in pages for t, _ in p['links'] if t in pids), pids[0])
        # data: each view (tab) from its own live page, since a Table page often shows a different measure
        # (e.g. cumulative) than the Line page. Identical queries are fetched once and shared.
        sets, view_set, cache = [], {}, {}
        for k in views:
            pid = next(pid for pid in pids if byid[pid]['kind'] == k)
            page = byid[pid]
            for vis in sorted(page['charts'], key=lambda v: v['pos'])[:1]:
                chart_refs = {fref(f) for lst in vis['roles'].values() for f, _ in lst}
                extra = [x for x in slicers[k] if x['ref'] not in chart_refs]
                sig = json.dumps([sorted((r_, [json.dumps(f, sort_keys=True) for f, _ in lst]) for r_, lst in vis['roles'].items()),
                                  json.dumps(vis['filters'], sort_keys=True), sorted(x['ref'] for x in extra)])
                if sig in cache:
                    view_set[k] = cache[sig]
                    continue
                data = None
                for attempt in range(3):
                    try:
                        data, _ = cube(key, mid, dbname, report_id, vis, {k: extra})
                        break
                    except Exception:
                        time.sleep(4 * (attempt + 1))
                if data and data['rows']:
                    sets.append(data)
                    cache[sig] = view_set[k] = len(sets) - 1
        src = next((byid[pid] for kind in ('line', 'bar', 'table') for pid in pids if byid[pid]['kind'] == kind), byid[pids[0]])
        def sl_out(lst):
            return [{'label': x['name'], 'ref': x['ref'], 'default': x['default'][:1]} for x in lst]
        out_groups.append({
            'key': gk, 'label': labels.get(gk), 'page': src['name'], 'views': views,
            'def': byid[entry]['kind'], 'slicers': {k: sl_out(v) for k, v in slicers.items()},
            'sets': sets, 'viewSet': view_set,
        })
    dg = next((i for i, g in enumerate(out_groups) if active in groups[g['key']]), 0)
    return {'groups': out_groups, 'defGroup': dg}


def main():
    src = open(os.path.join(HERE, '..', 'data.js')).read()
    data = json.loads(src[src.index('=') + 1:].strip().rstrip(';'))
    jobs = [(f"{s['slug']}/{c['slug']}/{k['slug']}", k['viz']) for s in data['sectors'] for c in s['categories'] for d in c['dimensions'] for k in d['kpis'] if k['viz']]
    only = sys.argv[1:]
    if only:
        jobs = [j for j in jobs if any(o in j[0] for o in only)]
    path = 'full_raw.json'
    out = json.load(open(path)) if os.path.exists(path) else {}
    todo = [j for j in jobs if only or 'groups' not in out.get(j[0], {})]

    def work(j):
        err = ''
        for attempt in range(3):
            try:
                return j[0], extract(j[1])
            except Exception as e:
                err = repr(e)[:200]
                time.sleep(4 * (attempt + 1))
        return j[0], {'error': err}

    with ThreadPoolExecutor(4) as ex:
        for k, r in ex.map(work, todo):
            out[k] = r
            json.dump(out, open(path, 'w'), ensure_ascii=False)
            gs = r.get('groups', [])
            print('ok ' if gs else 'ERR', k, '| groups', len(gs), '| rows', [sum(len(s['rows']) for s in g['sets']) for g in gs], r.get('error', ''), flush=True)
    print('done', sum('groups' in v for v in out.values()), 'of', len(jobs))


if __name__ == '__main__':
    main()
