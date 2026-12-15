"""Recalculate the published totals offline with the Python standard library."""
from pathlib import Path
from decimal import Decimal as D, ROUND_HALF_UP
import csv
import json

def read(name):
    return json.loads((Path(__file__).parent/name).read_text(encoding='utf-8'), parse_float=D)

def money(x):
    return x.quantize(D('.01'), rounding=ROUND_HALF_UP)

def one(x):
    return D(x).quantize(D('.1'), rounding=ROUND_HALF_UP)

rows=read('scores.json')
rubrics={t['key']:t for t in read('rubrics.json')}
rankings=read('rankings.json')
boards=rankings['discounted']
assert len(rows)==13 and len(rubrics)==13
with Path(__file__).with_name('scores.csv').open(encoding='utf-8-sig',newline='') as f:
    exported=list(csv.DictReader(f))
    assert len(exported)==len(rows)
    assert {r['编号']:int(r['模拟排名']) for r in exported}=={r['key']:r['simulated_rank'] for r in rows}
weighted=api=plan=D(0)
n=0
for row in rows:
    k=row['key']
    score=row['score']
    entry=rubrics[k]
    if row['judges']:
        items=entry['items']
        assert sum(i['max'] for i in items)==100
        assert [sum(i[t] for i in items) for t in ('a','b')]==list(row['judges'].values())
        for i in items:
            assert i['score']==(i['a']+i['b'])*D('.45')
        assert sum(i['score'] for i in items)==score
        n+=len(items)
    assert score==entry['score']
    weighted+=D(score)*row['weight_percent']/100
    vs=boards['tasks'][k]
    assert len(vs)==34 and row['simulated_rank']==1+sum(t['score']>one(score) for t in vs)
    u,c,g=row['uncached_input'],row['cached_input'],row['output']
    assert u+c+g==row['total_tokens'] and row['reasoning_included']<=g
    usd=(8*u+D('.4')*c+40*g)/1000000
    estimate=usd*D('24.70')/D('220.60')
    assert abs(row['api_cny']-usd*D('6.7133'))<D('1e-9')
    assert abs(row['subscription_cny']-estimate)<D('1e-9')
    api+=usd*D('6.7133')
    plan+=estimate
    s=(row['duration_ms']+500)//1000
    assert row['elapsed_mm_ss']==f'{s//60:02d}:{s%60:02d}'
assert n==142 and sum(r['weight_percent'] for r in rows)==100
assert sum(r['duration_ms'] for r in rows)==19849136
assert sum(r['total_tokens'] for r in rows)==124179132
assert (money(weighted),money(api),money(plan))==(D('81.32'),D('539.21'),D('8.99'))
assert 1+sum(r['score']>one(weighted) for r in boards['total'])==3

# Rebuild all 26 Low scores before rounding and compare every published row
# with the frozen website data. Unlimited rankings must never include Low.
local_id='gpt-6-3-astra-low'
models={m['id']:m for m in read('official/models.json')}
categories=read('official/tasks.json')
tasks={t['key']:t for c in categories for t in c['tasks']}
local={r['key']:r['score'] for r in rows}
assert len(categories)==10 and tasks.keys()==local.keys()
for r in rows:
    assert r['weight_percent']==tasks[r['key']]['weight']
    assert r['limit_minutes']==tasks[r['key']]['minutes']

def average(group):
    group=list(group)
    points=sum(D(local[t['key']])*t['weight'] for t in group)
    return points/sum(t['weight'] for t in group)

def metrics(board):
    yield board['total'], weighted, lambda s:s['total']
    for kind in ('standard','design'):
        value=average(t for t in tasks.values() if t['kind']==kind)
        yield board[kind], value, lambda s,k=kind:s['kinds'][k]
    for c in categories:
        key=c['key']
        yield board['categories'][key], average(c['tasks']), lambda s,k=key:s['categories'][k]
    for key in tasks:
        yield board['tasks'][key], local[key], lambda s,k=key:s['tasks'][k]

for section,file,count in [('discounted','scores',33), ('unlimited','unlimited',16)]:
    snapshot=read('official/'+file+'.json')
    timed=section=='discounted'
    assert snapshot['updated']==rankings['source']['updated' if timed else 'unlimitedUpdated']=='2026-12-15'
    assert len(snapshot['order'])==len(set(snapshot['order']))==count
    ids=set(snapshot['order'])
    assert local_id not in ids
    groups=list(metrics(rankings[section]))
    assert len(groups)==26
    for table,value,extract in groups:
        scores={model:one(extract(snapshot['scores'][model])) for model in ids}
        expected={**scores,local_id:one(value)} if timed else scores
        assert len(table)==len(expected) and {r['id'] for r in table}==expected.keys()
        assert [r['score'] for r in table]==sorted(expected.values(),reverse=True)
        for row in table:
            model=row['id']
            score=expected[model]
            assert row['score']==score and row['isLow']==(model==local_id)
            assert row['rank']==1+sum(v>score for v in expected.values())
            assert row['tie']==(sum(v==score for v in expected.values())>1)
            if model==local_id:
                assert abs(row['exact']-value)<D('1e-9')
                assert row['originalRank'] is None
            else:
                orig=snapshot['scores'][model]
                assert row['name']==models[model]['name']
                assert row['originalRank']==1+sum(v>score for v in scores.values())
                if timed:
                    assert row['cost']==orig.get('cost')
                else:
                    assert row['main']==extract(orig['main']) and row['gain']==extract(orig['gain'])

for price,count,front_count in [('cny',30,3),('api_cny',33,8)]:
    points=[(r['cost'][price],-r['score'],r['id']) for r in boards['total']
            if (r['cost'] or {}).get(price) is not None]
    best,front=-1,[]
    for cost,negative_score,model in sorted(points):
        if -negative_score>best:
            best=-negative_score
            front.append(model)
    assert len(points)==count and len(front)==front_count and local_id in front
print('PASS | 13 tasks | 142 items | 81.32 | rank 3/34 | CNY 539.21 / 8.99')
print('PASS | 26 timed and 26 unlimited tables | 30 subscription and 33 API points')
