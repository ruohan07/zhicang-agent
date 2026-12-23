"""Build the portable edition, or render a filtered page on the local server."""
import datetime, json, csv, re
from pathlib import Path
BASE=Path(__file__).resolve().parent
KB=json.loads((BASE/'data/knowledge.json').read_text(encoding='utf8'))
def load_data():
    rows=[]
    with (BASE/'data/warehouses.csv').open(encoding='utf-8-sig') as f:
        for x in csv.DictReader(f):
            d=datetime.date.fromisoformat(x['日期'])
            rows.append(dict(site=x['站点'],d=str(d),w=str(d-datetime.timedelta(days=d.weekday())),n=int(x['发货件数']),e=int(x['错发件数'])))
    return rows
def page(rows,role='hq',lock=False,llm=False,token=''):
    src=BASE/'src'
    doc=(src/'layout.html').read_text(encoding='utf8')
    for file in ('core','sheet','app'):
        doc=doc.replace('/*'+file.upper()+'*/',(src/(file+'.js')).read_text(encoding='utf8'))
    b=dict(kb=KB,rows=rows,role=role,lock=lock,llm=llm,token=token)
    return doc.replace('/*BOOT*/',json.dumps(b,ensure_ascii=False).replace('<',r'\u003c'))
if __name__=='__main__':
    (BASE/'ZhiCang.html').write_text(page(load_data()),encoding='utf8',newline='\n')
