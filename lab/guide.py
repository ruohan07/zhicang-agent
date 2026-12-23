from pathlib import Path
import json
p=Path(__file__).resolve().parent
s=(p/'guide.tpl').read_text(encoding='utf8')
for name,f in [('COMPARE','comparison'),('RELAY','relay'),('CONTEXT','prompts')]:
 d=json.loads((p/(f+'.json')).read_text(encoding='utf8'))
 if name=='RELAY':d=d['runs']
 s=s.replace('__'+name+'__',json.dumps(d,ensure_ascii=False).replace('<',r'\u003c'))
(p/'guide.html').write_text(s,encoding='utf8')
