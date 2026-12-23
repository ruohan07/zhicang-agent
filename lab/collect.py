"""合并本地自愿分享的匿名 JSON，输出与工作簿试用记录相同的九列。"""
import argparse,csv,json,re
from pathlib import Path
def clean(t):
    s=str(t).strip()
    if s[:1] in ('=','@','+','-'):s="'"+s
    return s
def read_one(path):
    if path.stat().st_size>100000:raise ValueError('记录过大')
    d=json.loads(path.read_text(encoding='utf-8-sig'))
    ident=d['id']
    if d['version']!='v1.2' or not re.fullmatch(r'T[0-9a-f]{12}',ident):raise ValueError('版本或编号有误')
    if [a['task'] for a in d['answers']]!=list('ABCD'):raise ValueError('任务不完整')
    rows=[]
    for a in d['answers']:
        if a['status'] not in ['独立完成','经提示完成','未完成']:raise ValueError('完成情况有误')
        if type(a['elapsedSeconds']) is not int or a['elapsedSeconds']<0:raise ValueError('用时有误')
        if any(type(a[k]) is not str for k in ['first','last','remark']) or not a['last'].strip():raise ValueError('答案缺失')
        rows.append([ident,a['task'],a['elapsedSeconds'],a['status'],clean(a['first']),clean(a['last']),clean(a['remark']),'',''])
    return ident,rows
def main():
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path);p.add_argument('output',type=Path)
    a=p.parse_args();ids=set();out=[]
    if not a.folder.is_dir():p.error('请指定记录目录')
    for path in sorted(a.folder.glob('*.json')):
        try:
            ident,rows=read_one(path)
            if ident in ids:raise ValueError('编号重复')
            ids.add(ident);out+=rows
        except (ValueError,KeyError,TypeError,AttributeError,IndexError,OSError) as e:print('跳过',path.name,str(e))
    with a.output.open('x',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f);w.writerow(['匿名编号','任务','用时（秒）','自报完成','首次判断','最终答案及依据','困难或建议','人工判定','交接还原']);w.writerows(out)
    print('匿名记录份数',len(ids),'任务行数',len(out))
if __name__=='__main__':main()
