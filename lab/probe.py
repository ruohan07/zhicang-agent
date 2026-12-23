"""中继模式人工转发会话选出的公开工具调用。--api 使用独立配置端点，无本地降级。"""
from pathlib import Path
import sys,json,hashlib,argparse
from concurrent.futures import ThreadPoolExecutor
from threading import Condition
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base.parent))
from agent import agent,remote,dumps
from agent_relay import agent as original_agent
def inputs():
    return json.loads((base/'prompts.json').read_text(encoding='utf8'))
def main():
    p=argparse.ArgumentParser()
    p.add_argument('--api',action='store_true',help='将内置样例与工具结果发送至 ZC_URL')
    p.add_argument('--out',required=True,help='新文件名，禁止覆盖')
    a=p.parse_args()
    file=Path(a.out)
    if file.exists():sys.exit('请指定新文件')
    tasks=inputs()
    cv=Condition()
    pending={};replies={};done={}
    def process(case):
        k=case['id'];events=[]
        def send(msg,tools):
            last=json.loads(msg[-1]['content'])
            if a.api:r=remote(msg,tools)
            else:
                with cv:
                    pending[k]=last;cv.notify_all()
                    cv.wait_for(lambda:k in replies)
                    name,args=replies.pop(k)
                r={'tool_calls':[dict(id=f'{k}_{len(events)}',type='function',function=dict(name=name,arguments=dumps(args)))]}
            f=r['tool_calls'][0]['function']
            events.append(dict(input=last,tool=f['name'],args=json.loads(f['arguments'])))
            return r
        try:result=(agent if a.api else original_agent)(case['q'],case.get('ctx',{}),case['role'],send)
        except Exception as exc:result=dict(error=type(exc).__name__)
        with cv:done[k]=dict(id=k,events=events,**result);cv.notify_all()
    if not a.api:print('中继模式。每轮输入 {编号:[工具名,参数对象]}。执行规范与工具定义见 agent.py。')
    with ThreadPoolExecutor(max_workers=len(tasks) if not a.api else 1) as pool:
        fut=[pool.submit(process,c) for c in tasks]
        while not a.api:
            with cv:
                cv.wait_for(lambda:len(pending)+len(done)==len(tasks))
                if not pending:break
                print(dumps(dict(sorted(pending.items()))),flush=True)
                while True:
                    try:
                        reply=json.loads(input())
                        if set(reply)==set(pending):break
                    except ValueError:pass
                    print('请输入完整本轮参数')
                replies.update(reply);pending.clear();cv.notify_all()
        for f in fut:f.result()
    out={'source':'独立端点' if a.api else '本次 ChatGPT 会话选参，终端中继。设计者可见测试目标，非盲测。','prompts_sha256':hashlib.sha256((base/'prompts.json').read_bytes()).hexdigest(),'runs':[done[k] for k in sorted(done)]}
    with file.open('x',encoding='utf8') as f:json.dump(out,f,ensure_ascii=False,indent=2)
    print(dumps([{x:v for x,v in d.items() if x!='events'} for d in out['runs']]))
if __name__=='__main__':main()
