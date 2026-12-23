"""Build a self-contained regression test page from the local HTML and test assets."""
from pathlib import Path
import json,hashlib
base=Path(__file__).resolve().parent
cases=base/'acceptance'
app=(base.parent/'ZhiCang.html').read_bytes()
def literal(t): return json.dumps(t,ensure_ascii=False).replace('<',r'\u003c')
dataset=json.loads((cases/'复测用例.json').read_text(encoding='utf-8-sig'))
dataset['retest_target']='知仓 v1.2 离线规则版'
dataset['retest_sha256']=hashlib.sha256(app).hexdigest()
samples={p.stem:p.read_text(encoding='utf-8-sig') for p in sorted((cases/'样例数据').glob('*.csv'))}
head="""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>知仓 v1.2 · 复测执行页</title>
<style>body{max-width:1050px;margin:32px auto;padding:0 16px;color:#152b47;font:15px/1.6 'Microsoft Yahei',sans-serif}h1{font-size:25px}h2{font-size:18px;color:#2559cd}p{color:#4e6783}th,td{text-align:left;padding:10px;border-bottom:1px solid #dde4ef}thead{background:#f2f7fe}th:nth-child(2){min-width:164px}th:nth-child(3){min-width:55px}table{border-collapse:collapse;width:100%}iframe{position:absolute;width:1300px;height:990px;left:-1600px;top:0;border:none}button{padding:9px 17px;border:1px solid #d0def4;background:#2054c5;color:white;border-radius:8px}button:disabled{opacity:.5} .bad{color:#b84230}.ok{color:#087564}td:last-child{overflow-wrap:anywhere}</style>
</head><body><h1>知仓 v1.2　浏览器复测</h1><p>用 24 个独立页面执行输入、点击、导入与复核。存储和导出使用隔离替身，避免影响工作台。此页嵌入构建时的版本，源码变更后请重新生成。</p>
<button id="again">重新运行</button> <button id="save" disabled>保存本次结果 JSON</button><h2 id="progress">正在准备</h2>
<table><thead><tr><th>用例</th><th>验证点</th><th>结果</th><th>观测与断言</th></tr></thead><tbody></tbody></table><iframe title="测试页面" aria-hidden="true"></iframe>
<script>"""
body='const source='+literal(app.decode('utf8'))+',dataset='+literal(dataset)+',samples='+literal(samples)+';\n'
tail="""
const again=document.getElementById('again'),save=document.getElementById('save');
async function start(){
 again.disabled=save.disabled=true;result.innerHTML='';
 const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
 let pass=0;
 for(const [i,run] of tests.entries()){
  const item=dataset.cases[i];progress.textContent='正在执行 '+item.id;
  let actual,ok=false;
  try{await setup();actual=await run();await delay(12);check(!failEvents.length,failEvents.join(' | '));ok=true;pass++}
  catch(e){actual=e.message+' '+failEvents.join(' | ')}
  item.retest={version:'v1.2',reviewer:'浏览器脚本自动复测',date,status:ok?'通过':'未通过',actual_result:actual,evidence:'browser_cases.js / '+item.id};
  const row=result.insertRow();[item.id,item.title,item.retest.status,actual].forEach((s,i)=>{const td=row.insertCell();td.textContent=s;if(i===2)td.className=ok?'ok':'bad'})
 }
 progress.textContent='完成 · '+pass+' / '+tests.length+' 通过 · '+dataset.retest_sha256.slice(0,12);
 again.disabled=save.disabled=false;
}
again.onclick=start;
save.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(dataset,null,2)],{type:'application/json'}));a.download='知仓_v1.2_浏览器复测.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
start();
</script></body></html>"""
(base/'自动复测.html').write_text(head+body+(base/'browser_cases.js').read_text(encoding='utf8')+tail,encoding='utf8',newline='\n')

