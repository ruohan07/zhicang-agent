"""Check sample structure and evidence against the frozen demo, not response quality."""
import json, sys
from pathlib import Path
from fractions import Fraction
from datetime import date
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from agent import Tools
from build import KB
def check(test,what):
    if not test:raise ValueError(what)
def check_rows(actual,expect):
    source={x['label']:[x['errors'],x['shipped']] for x in actual['rows']}
    for k,v in expect.items():check(source[k]==v,'evidence '+k)
def verify(a):
    msg=a['id']
    check(a['group']=='warehouse_demo_202612_v1' and a['usage']=='development_only',msg)
    check(a['approvedForTraining'] is False and a['review']=='pending_human_review',msg)
    check(a['preferred']!=a['dispreferred'],msg)
    check(all(a.get(k) for k in ('role','action','input','policies','preferred','dispreferred','rationale','must','fail_if','expected')),msg)
    check(set(a['policies']).issubset({k['id'] for k in KB}),msg)
    t=Tools(a['role'])
    try:
        e=a['expected']
        if 'policyOnly' in e:
            check(e['policyOnly'] in a['policies'] and a['action']=='insufficient',msg)
            return
        args={'site':e.get('site',''),'day':e.get('day',False)}
        try:data=t.summarize(**args)
        except PermissionError:
            check(a['action']=='deny' and e==dict(e,denied=True) and set(e)<=set(['site','day','denied']),msg)
            return
        check(not e.get('denied') and a['action']!='deny',msg)
        for k in ('rate','count'):
            if k in e:check(e[k]==data[k+'_leaders'],msg)
        if 'clarify' in e:check(e['clarify']==data['ask_goal'],msg)
        if 'undefined' in e:check(next(row['rate_pct'] for row in data['rows'] if row['label']==e['undefined']) is None,msg)
        check_rows(data,e.get('rows',{}))
        if 'previous' in e:
            prev=t.summarize(period='previous',**args)
            check_rows(prev,e['previous'])
            now=t.summarize(site=args['site'],day=True)
            old=t.summarize(site=args['site'],day=True,period='previous')
            days=lambda d:[date.fromisoformat(x['label']).weekday() for x in d['rows']]
            check(days(now)==days(old) and (date.fromisoformat(now['week_start'])-date.fromisoformat(old['week_start'])).days==7,msg)
            f=lambda d:Fraction(d['rows'][0]['errors'],d['rows'][0]['shipped'])
            check((f(data)-f(prev))*100==Fraction(str(e['delta_pp'])),msg)
    finally:t.close()
if __name__=='__main__':
    entries=[json.loads(line) for line in (ROOT/'data/annotation_examples.jsonl').read_text(encoding='utf8').splitlines()]
    check(len(entries)==len({a['id'] for a in entries})==len({a['input'] for a in entries})==8,'duplicate or missing annotation')
    for a in entries:verify(a)
    print('8/8 annotation schema and evidence checks passed. Human judgment pending.')
