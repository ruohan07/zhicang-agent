<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>知仓 · 产品演示与验证记录</title>
<style>
*{box-sizing:border-box}body{font:16px/1.72 system-ui,"Microsoft YaHei",sans-serif;background:#f2f6fa;color:#172f46;margin:0}.wrap{max-width:1040px;margin:0 auto;padding:0 28px}header{background:#122942;color:white;padding:30px 0 33px}header small{color:#a7c6dc;letter-spacing:.1em}h1{font-size:29px;margin:16px 0 3px}header p{color:#c3d7ec;margin:0 0 20px}a{color:#175aa5;text-decoration:underline;text-underline-offset:4px}.open{display:inline-block;padding:8px 16px;background:white;color:#113661;font-weight:600;text-decoration:none;border-radius:6px;margin:0 10px 8px 0}.second{background:transparent;color:white;border:1px solid #7296be}nav{display:flex;gap:22px;margin:0 0 20px;border-bottom:1px solid #d1dce6;flex-wrap:wrap}button,input,select{font:inherit;color:inherit;border:1px solid #c7d5e4;border-radius:6px;padding:6px 10px;background:white}button,select{cursor:pointer}nav button{padding:16px 0 12px;border:0;border-radius:0;background:none;color:#496580;border-bottom:3px solid transparent}nav button[aria-pressed=true]{color:#165293;border-bottom-color:#165293;font-weight:bold}section{background:white;border:1px solid #e1e7ef;padding:20px 28px;border-radius:10px;margin-bottom:26px}h2{font-size:20px;margin:5px 0 10px}h3{font-size:16px;margin:20px 0 6px}p{margin:4px 0 12px}small,footer{font-size:14px;color:#556e82}footer{margin-bottom:28px}li{padding:7px 0 10px 6px}li::marker{color:#22649c;font-weight:bold}b{color:#154f83}summary{cursor:pointer;font-size:15px}select{max-width:100%;width:100%}pre{background:#eef4fa;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 ui-monospace,monospace;padding:14px;border-radius:5px}.spec{display:grid;grid-template-columns:1fr 1fr;gap:12px 34px}.spec label{display:flex;align-items:center;justify-content:space-between;gap:10px}input{width:112px;text-align:right}table{width:100%;border-collapse:collapse;margin:14px 0 8px}th,td{font-size:15px;padding:9px 12px;border-bottom:1px solid #d6e2ed;text-align:left}th{background:#edf3f9}td+td,th+th{text-align:right}.band{padding:13px 15px;border-left:3px solid #3277ac;background:#eef5fa;margin:14px 0;color:#1c4e77}.warn{color:#924829}
@media(max-width:680px){.wrap{padding:0 12px}section{padding:12px}nav{gap:13px}nav button{font-size:14px}h1{font-size:23px}.spec{grid-template-columns:1fr}th,td{padding:7px 3px;font-size:13px}}
</style></head><body>
<header><div class="wrap"><small>企业数据产品　 / 　v1.2</small><h1>知仓　仓配经营分析与简报复核</h1><p>用四个站点的模拟台账，复核一条首查建议。所有演示均可离线运行。</p><a class="open" target="_blank" href="../ZhiCang.html">打开工作台　↗</a></div></header>
<main class="wrap"><nav><button aria-pressed="true">演示步骤</button><button aria-pressed="false">工具调用记录</button><button aria-pressed="false">试点成本测算</button></nav>
<section><h2>建议演示顺序</h2><ol>
<li><b>比较站点</b><br>在“经营分析”点击“哪个站最严重？”。甲站错发率 3%，乙站错发 20 件。请先选择按比例排查。</li>
<li><b>切换选日依据</b><br>甲站周一比例最高，周三件数最多。在右侧“选日依据”选择错发件数，填写“本次只能查一天，希望覆盖更多已发生的错件”，采纳后查看复核记录。</li>
<li><b>核对历史简报</b><br>回到“经营分析”，展开“操作示例”，点击“核对上期简报”。核查后应看到周二 3 / 140。将原句换为“上期甲站不要按错发率优先核查周二。”，重新核查，系统将要求澄清。</li>
<li><b>检查数据边界</b><br>问“目前哪个站积压最多？”，观察缺失字段提示。切换为周报读者，在“数据管理”确认只能看到 8 条汇总记录。</li></ol>
<small>单文件中的角色切换仅供演示。使用电脑浏览器打开解压后的文件，保留项目目录结构。模拟数据不涉及真实企业。</small></section>
<section hidden><h2>会话中继与离线规则对照</h2><p>下方为已保存的调用记录。当前 ChatGPT 会话选择工具，程序在本机检索和计算。设计者知道预期结果，未接入独立模型端点。</p>
<select aria-label="选择测试问题" id="prompt"></select><div id="trace"></div><small>九道题进入中继，一道在检索前拦截。原型修订后再次执行相同问法，结果只代表这批开发样本。</small></section>
<section hidden><h2>企业试点的时间价值与成本</h2><p>调整下方假设，比较接入前后的月度工时价值和支出。每份指一条需人工复核的建议。全部输入为演示假设，不代表实际报价或收益。</p>
<form id="calc"><div class="spec" id="inputs"></div><p style="margin-top:14px"><button type="reset">恢复示例值</button></p></form><div aria-live="polite" id="result"></div>
<small>月度工时价值等于复核量乘以每份节省分钟数，再按人工时薪折算。月度净值扣除接入分摊、内部维护和订阅支出。节省工时不等于现金收入。供应方还需估计交付、推理和支持成本。</small></section>
<footer>知仓 v1.2　·　2026 年 12 月</footer></main>
<script>
const $=i=>document.getElementById(i),data=__COMPARE__,logs=__RELAY__,context=__CONTEXT__;
const pages=[...document.querySelectorAll('section')],buttons=[...document.querySelectorAll('nav button')];
buttons.forEach((b,i)=>b.onclick=()=>pages.forEach((p,j)=>{p.hidden=i!==j;buttons[j].setAttribute('aria-pressed',String(i===j))}));
data.forEach((x,i)=>$('prompt').add(new Option(x.id+'　'+x.q,i)));
function trace(){
 const i=Number($('prompt').value),x=data[i],l=logs[i],t=$('trace'),c=context[i].ctx;
 t.replaceChildren();
 function line(tag,text,cl=''){let el=document.createElement(tag);el.className=cl;el.textContent=text;t.append(el);return el}
 line('p',({'hq':'总部主管','summary':'周报读者','site:甲站':'甲站经理'})[x.role]+(c?'　上文为'+(c.last?'上期':'本期')+c.site+'逐日'+(c.m==='rate'?'比例':'件数'):'　单轮问题'),'band');
 line('h3','v1.1 离线规则');line('p',x.old.summary);line('h3','中继过程');
 l.trace.forEach((s,j)=>line('p',(j+1)+'　'+s));line('p',x.relay.summary,'band');line('h3','v1.2 离线复测');line('p',x.now.summary);const el=line('details','');let a=document.createElement('summary');a.textContent='查看调用参数与工具返回';el.append(a);a=document.createElement('pre');a.textContent=JSON.stringify(l,null,2);el.append(a)
}
$('prompt').onchange=trace;trace();
const fields=[['每月复核量（份）',300,1],['人工时薪（元）',80,.01],['原用时（分钟 / 份）',18,.1],['新用时（分钟 / 份）',12,.1],['接入成本（元）',12000,.01],['分摊周期（月）',12,1],['每月维护（元）',400,.01],['每月订阅（元）',800,.01]];
$('inputs').innerHTML=fields.map(([name,value,step],i)=>`<label>${name}<input id="v${i}" required type="number" min="${i===5?1:0}" max="99999999" step="${step}" value="${value}"></label>`).join('');
const fmt=x=>x.toLocaleString('zh-CN',{maximumFractionDigits:2});
function measure(v){
 let [n,h,old,now,base,d,c,s]=v,unit=(old-now)/60*h,cost=base/d+c+s,gross=n*unit;
 return {gross,cost,net:gross-cost,threshold:unit>0?Math.ceil(cost/unit-1e-10):null,capacity:gross-cost+s,hours:n*(old-now)/60,minutes:n*h>0?60*cost/(n*h):null}
}
function calc(){
 const o=$('result');if(!$('calc').checkValidity()){o.textContent='请完整填写非负数，分摊周期至少一个月，复核量和月数使用整数。';return}
 const v=fields.map((_,i)=>+$('v'+i).value),r=measure(v);
 o.innerHTML=`<div class="band">每月释放 ${fmt(r.hours)} 小时　　月度净值 <b>${fmt(r.net)} 元</b></div><table><tr><th>月度工时价值</th><th>月度总支出</th><th>持平所需份数</th><th>每份最低节省</th></tr><tr><td>${fmt(r.gross)} 元</td><td>${fmt(r.cost)} 元</td><td>${r.threshold==null?'无正向节时':fmt(r.threshold)+' 份'}</td><td>${r.minutes==null?'无法折算':fmt(r.minutes)+' 分钟'}</td></tr></table><p>${r.capacity<0?'当前工时价值不足以覆盖接入与维护成本。':'在这些假设下，客户能承担的月订阅上限为 '+fmt(r.capacity)+' 元。'}</p>`
}
$('calc').onsubmit=e=>e.preventDefault();$('calc').oninput=calc;$('calc').onreset=()=>setTimeout(calc,0);calc();
</script></body></html>
