"""Recalculate the published totals offline with the Python standard library."""
from pathlib import Path
from decimal import Decimal as D, ROUND_HALF_UP
import json

def read(name):
    return json.loads(Path(__file__).with_name(name).read_text(encoding='utf-8'), parse_float=D)

def money(x):
    return x.quantize(D('.01'), rounding=ROUND_HALF_UP)

def one(x):
    return D(x).quantize(D('.1'), rounding=ROUND_HALF_UP)

rows=read('scores.json')
rubrics={t['key']:t for t in read('rubrics.json')}
boards=read('rankings.json')['discounted']
assert len(rows)==13 and len(rubrics)==13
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
    assert len(vs)==33 and row['simulated_rank']==1+sum(t['score']>one(score) for t in vs)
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
print('PASS | 13 tasks | 142 items | 81.32 | rank 3/33 | CNY 539.21 / 8.99')
