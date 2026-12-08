"""Read the page layout of every indicator's published Power BI report: which views each page shows
(table / line / bar) and which slicers (filters) sit on it. Writes layout.json next to this file.

Usage:  cd redesign/tools && python3 pbi_layout.py
"""
import json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
sys.path.insert(0, HERE)
from pbi_extract import call, CL  # noqa: E402
import base64

KIND = {
    'lineChart': 'line', 'areaChart': 'line', 'stackedAreaChart': 'line',
    'clusteredColumnChart': 'bar', 'columnChart': 'bar', 'clusteredBarChart': 'bar', 'barChart': 'bar',
    'stackedColumnChart': 'bar', 'stackedBarChart': 'bar', 'hundredPercentStackedColumnChart': 'bar', 'ribbonChart': 'bar',
    'lineClusteredColumnComboChart': 'bar', 'lineStackedColumnComboChart': 'bar',
    'pivotTable': 'table', 'tableEx': 'table', 'table': 'table', 'matrix': 'table',
}
SLICERS = ('slicer', 'advancedSlicerVisual', 'chicletSlicer', 'listSlicer', 'textSlicer')


def field_name(proj):
    return (proj.get('displayName') or proj.get('nativeQueryRef') or proj.get('queryRef') or '').split('.')[-1]


def field_ref(qref):
    """'Sum(Table.Column)' -> 'table.column' : the underlying field, independent of display titles."""
    q = re.sub(r'^\w+\((.*)\)$', r'\1', qref or '')
    return q.strip().lower()


def proj_info(name, qref):
    return {'name': name, 'ref': field_ref(qref)}


def pages_pbir(m):
    d = json.loads(m['exploration']['explorationContent']['explorationDocument'])
    meta = d['pages'].get('pagesMetadata', {}).get('content', {})
    pages = []
    for p in d['pages']['pages']:
        pc = p['content']
        views, slicers = [], []
        for v in p['visualContainers']:
            c = v['content']
            if c.get('isHidden'):
                continue
            vis = c.get('visual', {})
            t = vis.get('visualType')
            qs = (vis.get('query') or {}).get('queryState', {})
            fields = {r: [proj_info(field_name(pp), pp.get('queryRef')) for pp in val.get('projections', [])] for r, val in qs.items()}
            if t in KIND:
                views.append({'kind': KIND[t], 'type': t, 'roles': fields})
            elif t in SLICERS:
                slicers += sum(fields.values(), [])
        pages.append({'id': pc.get('name'), 'name': pc.get('displayName', ''), 'views': views, 'slicers': slicers,
                      'hidden': pc.get('visibility') == 'HiddenInViewMode'})
    order = meta.get('pageOrder') or [p['id'] for p in pages]
    pages.sort(key=lambda p: order.index(p['id']) if p['id'] in order else 999)
    active = meta.get('activePageName')
    ai = next((i for i, p in enumerate(pages) if p['id'] == active), 0)
    return pages, ai


def pages_legacy(m):
    ex = m['exploration']
    cfg = json.loads(ex.get('config') or '{}')
    pages = []
    for s in ex['sections']:
        views, slicers = [], []
        for v in s['visualContainers']:
            c = json.loads(v.get('config') or '{}')
            sv = c.get('singleVisual', {})
            t = sv.get('visualType')
            names = sv.get('columnProperties', {}) or {}
            fields = {r: [proj_info((names.get(x['queryRef'], {}) or {}).get('displayName') or x['queryRef'].split('.')[-1], x['queryRef']) for x in lst]
                      for r, lst in (sv.get('projections') or {}).items()}
            if t in KIND:
                views.append({'kind': KIND[t], 'type': t, 'roles': fields})
            elif t in SLICERS:
                slicers += sum(fields.values(), [])
        pages.append({'id': s.get('name'), 'name': s.get('displayName', ''), 'views': views, 'slicers': slicers,
                      'hidden': s.get('displayOption') == 3})
    return pages, cfg.get('activeSectionIndex', 0)


def layout(url):
    r = url.split('r=')[1].split('&')[0]
    key = json.loads(base64.b64decode(r + '=' * (-len(r) % 4)))['k']
    m = call(f"{CL}public/reports/{key}/modelsAndExploration?preferReadOnlySession=true", key)
    pages, ai = pages_pbir(m) if 'explorationContent' in m['exploration'] else pages_legacy(m)
    return {'active': ai, 'pages': pages}


def main():
    src = open(os.path.join(HERE, '..', 'data.js')).read()
    data = json.loads(src[src.index('=') + 1:].strip().rstrip(';'))
    jobs = [(f"{s['slug']}/{c['slug']}/{k['slug']}", k['viz']) for s in data['sectors'] for c in s['categories']
            for d in c['dimensions'] for k in d['kpis'] if k['viz']]
    out = json.load(open('layout.json')) if os.path.exists('layout.json') else {}
    todo = [j for j in jobs if 'pages' not in out.get(j[0], {})]

    def work(j):
        for attempt in range(3):
            try:
                return j[0], layout(j[1])
            except Exception as e:  # network timeouts are common on this endpoint
                err = str(e)[:200]
                time.sleep(3 * (attempt + 1))
        return j[0], {'error': err}

    with ThreadPoolExecutor(4) as ex:
        for k, r in ex.map(work, todo):
            out[k] = r
            print('ok ' if 'pages' in r else 'ERR', k, flush=True)
    json.dump(out, open('layout.json', 'w'), ensure_ascii=False)
    print('done', sum('pages' in v for v in out.values()), 'of', len(jobs))


if __name__ == '__main__':
    main()
