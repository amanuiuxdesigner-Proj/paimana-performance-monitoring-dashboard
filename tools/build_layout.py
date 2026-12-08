"""Turn layout.json (from pbi_layout.py) into ../layout.js: for each indicator, the views the live report offers
(table / line / bar, in its order), which one opens first, and the slicers on each view.

The live reports are built as page groups ("Access-Table", "Access-Line", "Access-Bar"). We use the group of
the page our chart data was read from (the `page` recorded in series/<sector>.js).

Usage:  cd redesign/tools && python3 build_layout.py
"""
import json, os, re, glob, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
KW = re.compile(r'(?i)(?<![a-z])(table|line|bar)s?(?![a-z])')


def group_of(name):
    return re.sub(r'[\s\-–_]+', ' ', KW.sub('', name or '')).strip().lower()


def has_kind_word(name):
    return bool(KW.search(name or ''))


def clean(s):
    return re.sub(r'[\s ]+', ' ', s or '').strip()


lay = json.load(open('layout.json'))
src_page = {}
for f in glob.glob(os.path.join(HERE, '..', 'series', '*.js')):
    s = open(f).read()
    d = json.loads(s[s.index('=', s.index('[')) + 1:].strip().rstrip(';'))
    sec = os.path.basename(f)[:-3]
    for k, v in d.items():
        src_page[f'{sec}/{k}'] = v.get('page')

out, report = {}, []
for key, r in lay.items():
    if 'pages' not in r:
        report.append((key, 'NO LAYOUT'))
        continue
    pages = [p for p in r['pages'] if p['views']]
    if not pages:
        report.append((key, 'no chart/table pages'))
        continue
    active = r['pages'][r['active']] if r['pages'] else None
    sp = src_page.get(key)
    anchor = next((p for p in pages if p['name'] == sp), None) or (active if active in pages else pages[0])
    if has_kind_word(anchor['name']):
        g = group_of(anchor['name'])
        grp = [p for p in pages if has_kind_word(p['name']) and group_of(p['name']) == g]
    else:
        grp = [anchor]
    # chart columns of the page our data came from, keyed by underlying field -> the column name in our data
    col_by_ref = {}
    for v in anchor['views']:
        for lst in v['roles'].values():
            for f in lst:
                col_by_ref.setdefault(f['ref'], clean(f['name']))
    views, slicers = [], {}
    for p in grp:
        for v in p['views']:
            k = v['kind']
            if k not in views:
                views.append(k)
                # label = the live slicer's title; field = our column on the same underlying field (if we have it)
                slicers[k] = [{'label': clean(x['name']), 'field': col_by_ref.get(x['ref'], clean(x['name']))} for x in p['slicers']]
    default = None
    if active in grp and active['views']:
        default = active['views'][0]['kind']
    elif anchor['views']:
        default = views[0]
    groups = []
    for p in pages:
        if has_kind_word(p['name']):
            gname = group_of(p['name'])
            if gname not in groups:
                groups.append(gname)
    out[key] = {'views': views, 'def': default, 'slicers': slicers}
    if len(groups) > 1:
        report.append((key, f'live has {len(groups)} page groups {groups}; using "{group_of(anchor["name"])}"'))

sec_obj = {}
for k, v in out.items():
    sec, cat, kpi = k.split('/')
    sec_obj.setdefault(sec, {})[f'{cat}/{kpi}'] = v
js = ('/* Views and slicers of each indicator\'s live Power BI report (paimana-perf.mospi.gov.in), read %s.\n'
      '   Built by tools/build_layout.py. views = tabs in live order; def = opening view; slicers = filters per view\n'
      '   as {label: live slicer title, field: matching column in series/<sector>.js}. */\n'
      'window.PAIMANA_LAYOUT = %s;\n') % (datetime.date.today().isoformat(), json.dumps(sec_obj, ensure_ascii=False, separators=(',', ':')))
open(os.path.join(HERE, '..', 'layout.js'), 'w').write(js)
print('indicators with layout:', len(out), '| layout.js', len(js) // 1024, 'KB')
for k, msg in report:
    print(' -', k, '::', msg)
