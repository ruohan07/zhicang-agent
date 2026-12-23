from pathlib import Path
import json,re
b=Path(__file__).resolve().parent
def lit(x):return json.dumps(x,ensure_ascii=False).replace('<',r'\u003c')
tasks=re.findall(r'^## (.+)\n\n([^\n]+)',(b.parent/'tests/acceptance/真人试用/试用任务.md').read_text(encoding='utf8'),re.M)
assert len(tasks)==4
h=(b.parent/'ZhiCang.html').read_text(encoding='utf8')
h=h.replace('const BOOT={','const BOOT={"trial":true,').replace("const $=id=>", "const memory=new Map(),localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};const $=id=>")
h=h.replace("const allow=!BOOT.lock", "const allow=!BOOT.trial&&!BOOT.lock").replace("const allow=role==='hq'", "const allow=!BOOT.trial&&role==='hq'")
(b/'trial.html').write_text((b/'trial.tpl').read_text(encoding='utf8').replace('__TASKS__',lit(tasks)).replace('__SOURCE__',lit(h)),encoding='utf8')
