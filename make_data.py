"""Rebuild the simulation. All records are fictional. The focal pair reproduces D369."""
import csv,datetime as dt
from pathlib import Path
BASE=Path(__file__).resolve().parent
def generate():
    out=[]
    for week,group in enumerate([
     [[(80,1),(140,3),(180,2),(0,0)],[(550,4),(500,6),(550,3),(400,3)],[(150,1),(100,2),(100,1),(150,1)],[(75,2),(85,1),(60,1),(80,2)]],
     [[(80,4),(140,3),(180,5),(0,0)],[(550,9),(500,4),(550,5),(400,2)],[(150,2),(100,3),(100,1),(150,2)],[(75,1),(85,1),(60,1),(80,0)]]
    ]):
      for key,items in zip('甲乙丙丁',group):
        for day,(n,e) in enumerate(items):
          out.append([key+'站',str(dt.date(2026,12,7)+dt.timedelta(days=7*week+day)),n,e])
    with open(BASE/'data/warehouses.csv','w',encoding='utf-8-sig',newline='') as f:
        csv.writer(f).writerows([['站点','日期','发货件数','错发件数'],*out])
if __name__=='__main__':generate()
