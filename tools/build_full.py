"""Build ../series/<sector>.js and ../layout.js from full_raw.json (pbi_extract_full.py).

series entry : {page, defGroup, groups:[{label, page, sets:[{cols:[{name,kind}], rows}]}]}
               kind: dim | val | slicer (slicer columns hold "__ALL__" where the row is not split by that field)
layout entry : {defGroup, groups:[{label, views, def, slicers:{view:[{label, field, default}]}}]}
               field = the column in the group's data on the same Power BI field (else the slicer title)

Usage:  cd redesign/tools && python3 build_full.py
"""
import datetime, glob, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
ALL = '__ALL__'


def num(v):
    if isinstance(v, (int, float)) or v is None:
        return v
    if isinstance(v, str) and re.fullmatch(r'-?\d+(\.\d+)?(E[+-]?\d+)?', v):
        f = float(v)
        return round(f, 4) if abs(f) < 1e15 else f
    return v


def clean_v(v):
    v = num(v)
    if isinstance(v, float):
        v = round(v, 4)
        if v.is_integer():
            v = int(v)
    return v


def clean(s):
    return re.sub(r'[\s ]+', ' ', s or '').strip()


def tidy_set(st):
    cols = [{'name': re.sub(r'^(Sum|Count|Average) of ', '', clean(c['name'])), 'kind': c['kind'], 'ref': c.get('ref', ''), 'role': c.get('role', '')} for c in st['cols']]
    rows = [[clean_v(x) for x in row] for row in st['rows']]
    for i, c in enumerate(cols):
        if c['kind'] == 'val':
            vals = [r[i] for r in rows if r[i] is not None]
            if vals and sum(isinstance(x, (int, float)) for x in vals) < len(vals) * 0.8:
                c['kind'] = 'dim'
        if c['kind'] in ('dim', 'slicer'):
            for r in rows:
                if isinstance(r[i], (int, float)) and not isinstance(r[i], bool):
                    r[i] = str(r[i])
    # duplicate titles (two "Month" slicers on different fields): keep them distinct
    seen = {}
    for c in cols:
        n = c['name']
        seen[n] = seen.get(n, 0) + 1
        if seen[n] > 1:
            c['name'] = f"{n} ({seen[n]})"
    return cols, rows


raw = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'full_raw.json'))
series, layout, report = {}, {}, []
for key, r in raw.items():
    if 'groups' not in r or not r['groups']:
        report.append((key, 'no data: ' + r.get('error', 'no chart pages')))
        continue
    sgroups, lgroups = [], []
    for g in r['groups']:
        sets = []
        for st in g['sets']:
            cols, rows = tidy_set(st)
            if st.get('truncated'):
                report.append((key, f'group {g["key"]!r}: hit the 30,000-row query limit'))
            sets.append({'cols': cols, 'rows': rows})
        by_ref = {}
        for st in sets:
            for c in st['cols']:
                if c['ref']:
                    by_ref.setdefault(c['ref'], c['name'])
        for st in sets:
            for c in st['cols']:
                c.pop('ref', None)
                if c.get('role') != 'Rows':
                    c.pop('role', None)  # keep only the live table's row field (orientation)
        label = g.get('label') or (g['key'].title() if g['key'] and not g['key'].startswith('page:') and not g['key'].isdigit() else None)
        if not label and sets:
            vals = [c['name'] for c in sets[0]['cols'] if c['kind'] == 'val']
            label = vals[0] if vals else g['page']
        sgroups.append({'label': label, 'page': g['page'], 'sets': sets, 'viewSet': g.get('viewSet', {})})
        lgroups.append({'label': label, 'views': g['views'], 'def': g['def'],
                        'slicers': {v: [{'label': clean(x['label']), 'field': by_ref.get(x['ref'], clean(x['label'])),
                                         'default': [clean(str(d)) for d in x['default']]} for x in lst] for v, lst in g['slicers'].items()}})
    sec, cat, kpi = key.split('/')
    series.setdefault(sec, {})[f'{cat}/{kpi}'] = {'page': sgroups[r['defGroup']]['page'], 'defGroup': r['defGroup'], 'groups': sgroups}
    layout.setdefault(sec, {})[f'{cat}/{kpi}'] = {'defGroup': r['defGroup'], 'groups': lgroups}
    if len(lgroups) > 1:
        report.append((key, 'groups: ' + ' | '.join(str(g['label']) for g in lgroups)))

today = datetime.date.today().isoformat()
base = os.path.join(HERE, '..', 'series')
# one file per indicator, loaded only when it is opened: series/<sector>/<category>--<indicator>.json
# text columns are dictionary-encoded: col.dict holds the values, rows hold their index
for old in glob.glob(os.path.join(base, '*.js')):
    os.remove(old)
total, biggest = 0, []
for sec, obj in series.items():
    os.makedirs(os.path.join(base, sec), exist_ok=True)
    for f in glob.glob(os.path.join(base, sec, '*.json')):
        os.remove(f)
    for k, entry in obj.items():
        for g in entry['groups']:
            for st in g['sets']:
                for i, c in enumerate(st['cols']):
                    if c['kind'] in ('dim', 'slicer'):
                        vals = sorted({r[i] for r in st['rows'] if r[i] is not None}, key=str)
                        pos = {v: j for j, v in enumerate(vals)}
                        c['dict'] = vals
                        for r in st['rows']:
                            r[i] = pos[r[i]] if r[i] is not None else None
        txt = json.dumps(dict(entry, read=today), ensure_ascii=False, separators=(',', ':'))
        fn = k.replace('/', '--') + '.json'
        open(os.path.join(base, sec, fn), 'w').write(txt)
        total += len(txt)
        biggest.append((len(txt), f'{sec}/{fn}'))
biggest.sort(reverse=True)
print('series files:', sum(len(v) for v in series.values()), '| total', total // 1024, 'KB | largest', [(n // 1024, f) for n, f in biggest[:4]])
js = ('/* Page groups, views and slicers of each indicator\'s live Power BI report (paimana-perf.mospi.gov.in), read %s.\n'
      '   Built by tools/build_full.py. views = tabs in live order; def = opening view; slicers per view as\n'
      '   {label: live title, field: matching column in series/<sector>.js, default: live starting selection}. */\n'
      'window.PAIMANA_LAYOUT = %s;\n') % (today, json.dumps(layout, ensure_ascii=False, separators=(',', ':')))
open(os.path.join(HERE, '..', 'layout.js'), 'w').write(js)
print('layout.js', len(js) // 1024, 'KB | indicators', sum(len(v) for v in layout.values()), '| series total', total // 1024, 'KB')
for k, msg in report:
    print(' -', k, '::', msg)
