(()=>{
'use strict';
const $=id=>document.getElementById(id),E=Engine,kb=BOOT.kb;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'M4 18V9m8 9V4m8 14v-6M2 21h20',review:'M4 3h16v18H4z M8 12l3 3 6-7',book:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15',data:'M3 5c0-5 18-5 18 0S3 10 3 5m0 0v14c0 5 18 5 18 0V5M3 12c0 5 18 5 18 0',history:'M3 8a10 10 0 1 1 0 8M3 2v6h6m3 0v5l4 2',spark:'M10 2 12 9 19 11 12 13 10 20 8 13 1 11 8 9Z M19 2v5m-2.5-2.5h5M19 16v6m-3-3h6',file:'M5 3h10l4 4v14H5zM9 11h6m-6 4h6M14 3v5h5',check:'M4 13l5 5L20 6'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const btn=(label,a,cl='',value='')=>`<button type="button" class="${cl}" data-a="${a}" data-val="${esc(value)}">${label}</button>`;
const screens={home:'经营分析',review:'简报复核',book:'业务知识',data:'数据管理',history:'复核记录'};
const seed=BOOT.rows;
let rows=seed,role=BOOT.role||'hq',screen='home',source='模拟数据',ctx={},answer=null,analysisTask=null,briefTask=null,ledger=[],busy=false,revision=0,trail=[],viaModel=false,query='哪个站错发率最高？',toastId;

const names=()=>[...new Set(rows.map(x=>x.site))];
const visible=()=>E.visible(rows,role);
const roleName=()=>role==='hq'?'总部主管':role==='summary'?'周报读者':role.slice(5)+'经理';
const key=()=>'zc-review-v12-'+(BOOT.lock?'locked-':'demo-')+role;
function restore(){ledger=[];try{const arr=JSON.parse(localStorage.getItem(key())||'[]');if(Array.isArray(arr))ledger=arr.slice(0,100)}catch{}}
function persist(){try{localStorage.setItem(key(),JSON.stringify(ledger));return true}catch{return false}}
function toast(s){clearTimeout(toastId);$('toast').textContent=s;$('toast').hidden=false;toastId=setTimeout(()=>$('toast').hidden=true,3000)}
function nav(){
 $('nav').innerHTML=Object.entries(screens).map(([k,v])=>`<button data-a="nav" data-val="${k}" ${k===screen?'aria-current="page"':''}>${icon(k)}${v}</button>`).join('');
 $('crumb').textContent=screens[screen];
 $('source').textContent=source+'  /  '+(viaModel&&screen==='home'?'模型选工具':'本地规则');
 $('modeFoot').textContent=BOOT.lock?'服务端限定数据范围':'本机演示 · 模拟权限';
 $('roleBox').innerHTML=BOOT.lock?`<small>${esc(roleName())}　固定权限</small>`:`<select id="role" aria-label="切换模拟角色">${[['hq','总部主管'],...names().map(s=>['site:'+s,s+'经理']),['summary','周报读者']].map(([v,label])=>`<option value="${esc(v)}" ${v===role?'selected':''}>${esc(label)}</option>`).join('')}</select>`;
}
function top(h,sub,right=''){return `<div class="between top"><div><h1>${h}</h1><p>${sub}</p></div><div class="actions noprint">${right}</div></div>`}
const period=r=>r.days[0]+' 至 '+r.days.at(-1);
const task=()=>screen==='review'?briefTask:analysisTask;
const fresh=(fields={})=>({goal:'',note:'',reason:'',basis:'',single:'',whyOne:'',locked:null,previous:null,raw:'',verified:false,...fields});
function setAnswer(r,origin=query){
 answer=r;briefTask=null;
 analysisTask=fresh({question:origin,goal:r.type==='ok'&&(!r.clash||r.byDay)?r.m:''});
 if(r.type==='ok'){
  ctx={m:r.m,all:!r.byDay&&!r.p.site,last:r.last,site:r.eq&&!r.byDay&&!r.p.site?'':r.site,day:r.byDay,explicit:r.p.explicit};
 }else if(r.type==='clarify')ctx={site:r.site,day:r.day,last:r.last};
 else ctx={};
}
async function run(q,manual=false){
 if(!q.trim()||busy)return;
 query=q.trim().slice(0,200);const my=++revision;let plan=null;trail=[];viaModel=false;
 const base=E.parse(query,names(),ctx);
 if(!manual&&!base.unsupported&&BOOT.llm&&$('model')?.checked&&!['deny','kb','cause','missing','backlog'].includes(base.kind)){
   busy=true;$('submit').disabled=true;$('submit').textContent='核查中';
   try{
    const res=await fetch('/api/plan',{method:'POST',headers:{'Content-Type':'application/json','X-Session':BOOT.token},body:JSON.stringify({question:query,context:ctx})});
    const data=await res.json();if(!res.ok||!data.plan)throw Error();
    if(my!==revision)return;
    plan=data.plan;trail=data.trace;viaModel=true;
    if(base.kind==='data'&&plan.kind==='data'){
      if(base.explicit)plan.explicit=base.explicit;
      if(base.change)plan.change=true;
      if(base.all)plan.all=true;
      if(base.m!=='both'&&base.m!==plan.m)throw Error();
      if((base.site&&plan.site!==base.site)||(!!base.day!==!!plan.day)||(base.all&&plan.site)||
         (base.m==='both'&&/严重|先查哪/.test(query)&&plan.m!=='both')||(base.last!==!!plan.last))throw Error();
    }
   }catch{plan=null;trail=[];viaModel=false;if(my===revision)toast('模型未返回可验证结果，本次使用本地规则。')}
   finally{busy=false}
 }
 if(my!==revision)return;
 setAnswer(E.run({rows,kb,role,q:query,prev:ctx,plan}));screen='home';draw()
}
function question(){
 const s=visible().find(t=>t.site==='甲站')?.site||visible()[0]?.site||'甲站';
 const list=role==='summary'?['哪个站最严重？','按错发件数选站','各站错发率环比变化','错发率怎么算？']:role.startsWith('site:')?['本站哪天错发率最高？','哪天错发最多？','本站错发率环比变化','错发率怎么算？']:['哪个站最严重？','按错发件数选站',s+'哪天错发率最高？','各站错发率环比变化'];
 return `<form id="ask" class="ask">${icon('spark')}<input id="q" aria-label="分析问题" placeholder="问一个仓配错发问题" value="${esc(query)}" required maxlength="200" autocomplete="off"><button id="submit" class="primary">分析</button></form>
 <div class="suggest noprint">${list.map(t=>btn(esc(t),'ask','',t)).join('')}${BOOT.llm?`<label class="flex small"><input type="checkbox" id="model" ${viaModel?'checked':''}>允许发送问题及授权范围内的数据给已配置模型</label>`:''}</div>`
}
function refs(list){return list.map(r=>`<p class="desc"><b>${r.id}　${esc(r.title)}</b><br>${esc(r.text)}</p>`).join('')}
function trace(r){
 const steps=trail.length?trail:['识别本次问题的站点范围和指标','按角色筛选可见数据','匹配业务规则 '+r.refs.map(k=>k.id).join('、'),BOOT.lock?'读取后台 SQLite 授权结果，按指标复算':'在浏览器按站点、日期聚合并复算','检查分母、并列项与决策目标'];
 return `<details><summary>分析过程 · ${steps.length} 步</summary>${steps.map((t,i)=>`<p class="desc">${i+1}.　${esc(t)}</p>`).join('')}</details><details><summary>引用的业务规则（${r.refs.length}）</summary>${refs(r.refs)}</details>`
}
function promptPanel(r){
 const labels={backlog:'缺少处理状态',deny:'权限不足',unknown:'超出当前分析范围',kb:'知识库答复',missing:'数据不足',clarify:'先确定复盘目标',site:'请补充站点'};
 return `<section class="panel wide"><span class="pill ${r.type==='deny'?'warn':''}">${labels[r.type]}</span><h2 style="margin:14px 0">${esc(r.msg)}</h2>
 ${r.type==='backlog'?'<p class="desc">当前表只记录已发生的错件。切换后仅比较发生量，不代表未结数量。</p>'+btn('改看本期错发件数','occurrence','primary'):''}
 ${r.options?`<div class="choices">${r.options.map(o=>btn(E.goal(o.m)+`<b>${esc(o.name)}　${o.value}</b>`,'choose','',o.m)).join('')}</div>`:''}
 ${r.type==='site'?`<div class="flex">${[...new Set(visible().map(x=>x.site))].map(s=>btn(esc(s),'ask','',s+query)).join('')}</div>`:''}
 ${r.refs.length?refs(r.refs):btn('查看支持的业务规则','nav','text','book')}</section>`
}
function togg(m,act='metric'){return `<div class="toggle noprint">${['rate','count'].map(k=>`<button data-a="${act}" data-val="${k}" type="button" aria-pressed="${m===k}">${E.title(k)}</button>`).join('')}</div>`}
function table(list,m,chosen){
 return `<div class="scroll"><table><thead><tr><th>${list[0]?.d?'日期':'站点'}</th><th>发货件数</th><th>错发件数</th><th>错发率</th></tr></thead><tbody>${list.map(x=>`<tr class="${chosen.includes(x.name)?'selected':''}"><td>${esc(x.name)}${x.d?'　'+x.d.slice(5):''}</td><td>${x.n.toLocaleString()}</td><td>${x.e.toLocaleString()}</td><td>${E.percent(x.rate,x.digits)}</td></tr>`).join('')}</tbody></table></div>`
}
function panel(r){
 const k=r.m==='rate'?'rate':'e',a=r.focus;
 const sorted=(r.p.explicit?[r.focus]:[...r.targets]).sort((x,y)=>(y[k]??-1)-(x[k]??-1));
 const max=Math.max(0,...sorted.map(x=>x[k]));
 const current=r.p.explicit?[a.name]:r.top.map(x=>x.name);
 const bars=sorted.map(t=>`<div class="bar ${current.includes(t.name)?'hot':''}"><span>${esc(t.name)}</span><span class="track"><i style="width:${max?100*t[k]/max:0}%"></i></span><b>${E.fmt(t,r.m)}</b></div>`).join('');
 return `<section class="panel"><div class="between"><span class="pill">${icon('home')} ${r.byDay?esc(r.site)+'逐日':'站点'}分析</span><small>${r.last?'上期':'本期'} · ${period(r)} · ${r.days.length} 天</small></div>
 <h2 class="answer">${esc(r.headline)}</h2><p class="desc">${esc(r.explain)}${r.eq?' 下列指标取 '+esc(a.name)+'。':''}</p>
 ${analysisTask.reframed?'<p class="callout warm">已切换到本期发生量，无法判断其中尚未处理的件数。</p>':''}
 ${analysisTask.question!==query?line("用户原问",analysisTask.question):""}
 <div class="kpis"><div><small>${esc(a.name)}发货</small><b>${a.n.toLocaleString()} 件</b></div><div><small>错发量</small><b>${a.e.toLocaleString()} 件</b></div><div><small>${E.title(r.m)}环比</small><b class="dif">${r.diff}</b></div></div>
 ${r.previous?`<p class="prior">上期同口径　${E.fmt(r.previous,r.m)}　·　${r.previous.e}/${r.previous.n}</p>`:''}
 <div class="between"><h3>${r.p.explicit?'单日读数':r.byDay?'逐日对比':'站点对比'}</h3>${togg(r.m)}</div>
 ${r.p.explicit?btn('查看全期排名','whole','text'):''}
 <div class="bars">${bars}</div><p class="hint">${r.m==='rate'?'按累计错发件数 ÷ 累计发货件数计算。':'按错发发生量统计，不代表待处理件数。'}${r.targets.some(x=>x.digits>2)?' 相近比例已增加小数位，按原始分数排序。':''}${r.targets.some(x=>!x.n)?'未发货的日期不计算比例。':''}</p>
 ${r.p.change&&!r.byDay&&r.targets.length>1?`<table><thead><tr><th>站点</th><th>${E.title(r.m)}较上期变化</th></tr></thead><tbody>${r.shifts.map(x=>`<tr><td>${esc(x.name)}</td><td>${x.delta}</td></tr>`).join('')}</tbody></table>`:''}
 <details><summary>核对比较明细</summary>${table(sorted,r.m,current)}</details>${trace(r)}</section>`
}
function rangeInfo(){
 const ds=[...new Set(visible().flatMap(r=>r.days||[r.d]))].sort();
 return ds.length?ds[0]+' 至 '+ds.at(-1)+'　共 '+ds.length+' 个记录日':'暂无记录'
}
function guide(){
 if(BOOT.trial)return '';
 const ds=[...new Set(visible().flatMap(r=>r.days||[r.d]))].sort();
 const weeks=[...new Set(ds.map(E.week))].sort().reverse().slice(0,2);
 const ranges=weeks.map((w,i)=>{const dd=ds.filter(d=>E.week(d)===w);return (i?'上期 ':'本期 ')+dd[0].slice(5)+' 至 '+dd.at(-1).slice(5)}).join('　/　');
 const example=role==='hq'&&source==='模拟数据'?`<div class="guide-actions">${btn('01　明确选站目标','ask','','哪个站最严重？')}${btn('02　查看甲站每天错件','ask','','甲站哪天错发最多？')}${btn('03　核对上期简报','walk')}${btn('04　检查积压数据','ask','','当前哪个站积压最多？')}</div>`:'';
 return `<details class="quick noprint"><summary>操作示例　<span>${esc(ranges)}</span></summary><p>点击示例可单独体验。选择站点后，右侧可按另一项标准选日。修改建议需填写理由。采纳或退回后，到「复核记录」查看。</p>${example}<p>本机演示仅使用模拟或脱敏数据。当前数据没有工单状态、个人或商品信息。切换身份可查看不同工作范围。</p></details>`
}
function home(){
 const r=answer;
 return top('仓配经营分析',esc(roleName())+'可查看 '+new Set(visible().map(x=>x.site)).size+' 个站点　'+(role==='summary'?'仅站点汇总':'含逐日明细'),r?.type==='ok'?btn(icon('file')+'打印简报','print'):'')+guide()+question()+
 `<div id="result" aria-live="polite">${r.type==='ok'?`<div class="grid">${panel(r)}${review(r)}</div>`:promptPanel(r)}</div><p class="hint">“上周”指文件最新一期，“上期”指前一个有记录的自然周。仅比较有记录的日期。${BOOT.lock?'数据由本机服务按固定角色提供。':'角色切换用于模拟工作流程，不提供真实访问隔离。'}</p>`
}
function book(){return top('业务知识库','七条模拟制度，检索结果可追溯到规则编号。')+`<div class="stack"><input class="field" id="search" aria-label="检索制度" placeholder="搜索关键词，如“环比”“权限”“零发货”"><div id="cards" class="knowledge">${cards(kb)}</div></div>`}
function cards(data){return data.map(k=>`<div class="panel"><span class="pill">${k.id}</span><h2>${k.title}</h2><p class="desc">${k.text}</p></div>`).join('')||'<p>未找到相符制度。</p>'}
function dataPage(){
 const allow=role==='hq'&&!BOOT.lock;
 return top('数据管理',rangeInfo(),allow?btn('下载示例 CSV','template'):'')+`<div class="wide stack"><div class="panel stack"><div class="between"><h2>${source}</h2><span class="pill">${visible().length} 条${role==='summary'?'汇总':'明细'}</span></div>
 ${allow?`<p class="desc">导入本地 CSV 或 Excel 文件，即时替换当前数据。只读取四列纯数值模板，日期用 YYYY-MM-DD 文本。文件不上传，刷新后恢复示例。</p>
 <div class="flex"><input type="file" id="file" accept=".csv,.xlsx" hidden>${btn('选择 CSV / XLSX','file','primary')}${btn('恢复模拟数据','reset')}</div><div class="small" id="fileMsg" role="status">最多 2000 行、2 MB。请使用授权脱敏数据。仅复核意见和采纳记录会保存到本机浏览器。</div>`:'<p class="desc">当前为固定数据范围。导入仅在单文件版“总部主管”视角开放。</p>'}</div>
 <div class="panel"><h2>数据预览</h2><p class="hint">显示前 40 行。${role==='summary'?'按站点和周汇总，仅显示周起始日与整期合计。':'一站一日一条记录，确认无发货请填两个 0。'}</p><div class="scroll"><table><thead><tr><th>站点</th><th>${role==='summary'?'周起始日':'日期'}</th><th>发货件数</th><th>错发件数</th></tr></thead><tbody>${visible().slice(0,40).map(r=>`<tr><td>${esc(r.site)}</td><td>${r.d||r.w}</td><td>${r.n}</td><td>${r.e}</td></tr>`).join('')}</tbody></table></div></div></div>`
}
function download(name,raw,type){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([raw],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}

const reasons={evidence:'证据不足',ranking:'排名错误',goal:'目标不清',wording:'表述歧义',other:'其他原因'};
const bases={volume:'优先覆盖更多已发生的错件',risk:'优先核查错发比例偏高的环节',capacity:'受当班人力与时限约束'};
const choose=(id,list,value,placeholder)=>`<select id="${id}">${Object.entries({'':placeholder,...list}).map(([v,l])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const line=(label,val)=>val?`<div class="vline"><small>${esc(label)}</small>${esc(val)}</div>`:'';
const leaders=(r,g)=>g==='rate'?r.dr:g==='count'?r.dc:[];
const evidence=x=>x.name+' '+x.e+'/'+x.n+'（'+E.fmt(x,'rate')+'）';
const combined=ls=>ls.map(v=>v.name).join('、');
function newBrief(){
 const list=[...new Set(visible().map(x=>x.site))];
 const site=list.includes(ctx.site)?ctx.site:list[0],last=!!ctx.last;
 const date=answer?.byDay&&answer?.top?.length===1?answer.top[0].name:'周三';
 return fresh({site,last,question:answer.type==='ok'?analysisTask.question:'',raw:(last?'上期':'本期')+site+'按'+E.title(answer?.byDay?answer.m:'rate')+'优先核查'+date+'。'})
}
function active(){
 if(screen!=='review')return answer;
 const t=briefTask;
 return E.run({rows:visible(),kb,role,q:t.site+'错发率',plan:{kind:'data',site:t.site,m:'rate',last:t.last}})
}
function inspect(r,t){
 const text=t.raw.trim().replace(/\s/g,'').replace(/星期/gu,'周'),s=r.site;
 const days=text.match(/周[一二三四五六日]/g)||[];
 const hold=msg=>({stop:true,msg});
 const old=/上期|上上周|前一期|前一周/.test(text),now=/本期|最新|当前期/.test(text)||/上周/.test(text.replace(/上上周/g,''));
 if(!text)return hold('请填写原稿。');
 if(old&&!r.last||now&&r.last||old&&now)return hold('原稿所指周期与复核范围不一致。请选择正确的周期后重新核查。');
 if(/月|号|[0-9]{1,4}[-/.][0-9]|这周|本周|昨日|今天|今日|明天|下期|上两期|前两期|去年|历次/.test(text))return hold('无法确定原稿周期。请核对日期，改用“本期”或“上期”和星期。');
 if(/不|未|别|勿|避免|取消|无需|无须|禁止|放弃|暂缓|否|并非|排除|拒绝|严禁|[?？]|改为|改成|或|但|然而|反而|除非|如果|假如|也许|可能|再查|另外|暂时|停止|同时|跳过|反对|撤销|除外|质疑|待定|并列|仅供/.test(text))
    return hold('有否定、条件或歧义，请人工确认并改写为一条明确的正向建议，原句不会自动通过。');
 if(E.backlog(text))return hold('缺少处理状态，不能核查积压。请先确认目标。');
 if(/错发率最低|最低|最少|不宜|难以|拒查|放到最后|排在最后|先不|相反|无需|暂停|忽略|相较|建议.+建议/.test(text))return hold('无法判断正向的首查目标，请人工确认。');
 if(!text.includes(s)||names().some(n=>n!==s&&text.includes(n))||days.length!==1)return hold('请写出所选站点和唯一一个首查日。');
 const rate=/错发率|比例|风险|出错率/.test(text),count=/件数|错发量|更多错件|发生量/.test(text);
 if(rate===count)return hold('请明确一种选日依据，写明按错发率或错发件数核查。');
 if(!/优先|先查|先排查|先看|先复盘|首查|先核查|先处理|最高|最多/.test(text))return hold('请确认原稿是否主张优先核查该日。');
 const f=r.part.find(x=>x.name===days[0]);
 if(!f||!f.n)return hold(!f?'当天没有记录，请补录后核查。':'当天没有发货，不能用作首查依据。');
 const m=rate?'rate':'count',ls=leaders(r,m),match=ls.includes(f);
 if(!ls.length)return hold('本期没有错发，无须设首查日。');
 const tied=ls.length>1;
 const msg=match?(tied?f.name+'属于并列首位，并列日期为'+combined(ls)+'。':'建议日期与给定目标一致。'):('建议日期与指标排名不符。按'+E.title(m)+'应优先核查'+combined(ls)+'。');
 return {stop:false,msg,m,f,match,tied,ls};
}
function verdictFor(r,t){
 const brief=screen==='review',a=brief&&t.verified?inspect(r,t):null;
 const valid=!!(r.part.length&&r.check&&!r.p.explicit&&r.top.length&&!(!r.byDay&&r.eq)&&(!brief||a&&!a.stop));
 const all=leaders(r,t.goal),tie=all.length>1,one=tie&&all.find(x=>x.name===t.single);
 const ls=one?[one]:all,goal=t.goal,dayNames=combined(ls);
 const start=brief?a?.m:r.m;
 const switchGoal=!!(start&&goal&&start!==goal);
 const originalOk=brief&&valid&&!t.flagged&&a.match&&!switchGoal&&(!tie||one===a.f)&&goal===a.m;
 const details=[];
 if(t.flagged)details.push('原句需要人工澄清，已按重写后的建议复核');
 if(switchGoal)details.push('标准由'+E.title(start)+'改为'+E.title(goal));
 if(brief&&a?.f&&dayNames&&dayNames!==a.f.name)details.push('首查日由'+a.f.name+'改为'+dayNames);
 if(tie)details.push(one?'从并列首位中单选':'采纳全部并列日期');
 if(t.reframed)details.push('已确认只看错发发生量，积压仍未知');
 const label=brief?originalOk?'采纳原稿':'采纳修订稿':'采纳建议';
 const note=valid&&goal&&dayNames?(r.last?'上期':'本期')+r.site+'按'+E.title(goal)+(ls.length>1?'并列核查':'优先核查')+dayNames+'。':'';
 const proposal=originalOk?t.raw.trim():note;
 const w=brief?[a?.f,...ls]:ls;
 const ev=[...new Set(w.filter(Boolean))].map(evidence).join('，');
 const station=E.total(r.part);
 const stationMetric=brief||r.byDay||r.p.site?'':r.m;
 const stationBasis=(stationMetric?'按'+E.title(r.m)+'选站':'指定站点')+' · '+evidence({...station,name:r.site,digits:r.byDay?2:r.focus.digits});
 const dayBasis=goal&&dayNames?'按'+E.title(goal)+' · '+(brief&&a?.f&&a.f.name!==dayNames?dayNames+' · ':'')+ev:'目标待确认';
 return {valid,a,all,tie,one,goal,switchGoal,originalOk,details:details.join('。'),dayNames,label,proposal,stationMetric,stationBasis,dayBasis,ev,start};
}


function brief(){
 if(role==='summary')return top('简报复核','仅授权站点汇总')+promptPanel({type:'deny',msg:'当前权限无法核对具体日期，请交由有明细权限的主管复核。',refs:kb.filter(k=>k.id==='K05')});
 if(!briefTask)briefTask=newBrief();
 const t=briefTask,r=active(),fix=t.locked||t.previous;
 const sites=[...new Set(visible().map(r=>r.site))];
 const options=[...new Set(visible().map(r=>r.w))].sort().reverse().slice(0,2).map((w,i)=>{
  const ds=visible().filter(x=>x.w===w).map(x=>x.d).sort();
  return `<option value="${i}" ${i===+t.last?'selected':''}>${i?'上期':'本期'} · ${ds[0]} 至 ${ds.at(-1).slice(5)}</option>`
 });
 const a=r.type==='ok'&&t.verified?inspect(r,t):null;
 const controls=`<div class="labelrow"><label>复核站点<select id="briefSite" ${fix?'disabled':''}>${sites.map(s=>`<option ${s===t.site?'selected':''}>${esc(s)}</option>`).join('')}</select></label><label>数据周期<select id="period" ${fix?'disabled':''}>${options.join('')}</select></label></div>`;
 return top('简报复核','先确定站点与周期。只核对首查日期和标准，数字、责任与因果仍需人工核验。',btn('复核新原稿','newBrief'))+
 `<div class="grid duo"><section class="panel stack"><h2>待审简报</h2>${t.previous?line("上次处理 · V"+t.previous.version,t.previous.suggestion):""}${controls}
 ${t.flagged?line('待澄清的原句 · 保留供核对',t.flagged):''}
 <textarea id="original" maxlength="250" rows="3" aria-label="原建议" placeholder="例如，本期甲站按错发率优先核查周一。" ${fix?'readonly':''}>${esc(t.raw)}</textarea>
 ${fix?'':`<div class="between">${btn('核查这条建议','audit','primary')}<small>一站、一天、一种标准</small></div>`}
 <div id="audit" aria-live="polite">${a?`<div class="callout ${a.stop||!a.match||a.tied?'warm':''}" style="margin:0"><b>核查结果</b><br>${esc(a.msg)}${a.f?`<br>${esc([...new Set([a.f,...a.ls])].map(evidence).join('，'))}`:''}</div>`:'请核对原稿和周期后再点击核查。'}</div>
 <details><summary>查看核查规则</summary>${refs(kb.filter(k=>['K04','K06','K07'].includes(k.id)))}</details>
 </section><div id="reviewPane">${r.type==='ok'?review(r):promptPanel(r)}</div></div>`
}
function review(r){
 const t=task(),b=screen==='review',v=verdictFor(r,t),a=v.a,o=t.locked;
 let tip=!r.part.length?'当前仅可查看站点汇总，请由主管复核逐日明细。':!r.check?'汇总与明细不符，暂停复核。':r.p.explicit?'仅查看单日记录。要指定首查日，请先查看全期排名。':!r.top.length?'没有错发记录，无需指定首查日。':r.eq&&!r.byDay?'站点首位并列，请先指定一个站点复核。':b&&!t.verified?'原稿待核查。确认周期与目标后再提交。':a?.stop?a.msg:r.clash&&!t.goal?'按错发率查'+combined(r.dr)+'，按错发件数查'+combined(r.dc)+'。请确认选日依据。':v.tie?'并列首位为'+combined(v.all)+'，可一并复核。':b?'请对照原稿与下方证据。':r.clash?'按比例与按件数会选出不同日期。':'两种标准指向相同日期。';
 const status=o?o.decision:t.previous?'重新复核':b&&!t.verified?'待核查':!v.valid?'查看依据':!t.goal?'需确认目标':'待复核';
 const scope=r.part.length?`<div class="when">${esc(r.site)}　${r.last?'上期':'本期'} · ${period(r)}</div>`:'';
 const act=v.valid&&v.proposal;
 const why=v.switchGoal?`<label>变更标准的理由 · 必填（也可写在复核意见）${choose('basis',{[t.goal==='count'?'volume':'risk']:bases[t.goal==='count'?'volume':'risk'],capacity:bases.capacity},t.basis,'选择理由或自行填写意见')}</label>`:'';
 const one=v.valid&&v.tie?`<label>并列处理${choose('single',Object.fromEntries(v.all.map(d=>[d.name,'只查'+d.name])),t.single,'同时核查全部并列日期')}</label>${v.one?`<label>单选的第二项依据 · 必填<input id="oneWhy" maxlength="160" value="${esc(t.whyOne)}" placeholder="如当班人力或时效要求"></label>`:''}`:'';
 const proposal=v.valid?`<div class="between"><h3>选日依据</h3>${togg(t.goal,'dayGoal')}</div>
 <div class="callout" id="proposal"><b>${!act?'请先确认依据':b?v.originalOk?'原稿可采纳':'修订稿':'行动建议'}</b><br>${esc(v.proposal||'选择依据后生成建议。')}${v.details?'<br>'+esc(v.details):''}${act?'<div class="evidence">'+esc(v.ev)+'</div>':''}</div>`:'';
 const entry=v.valid||b&&t.verified&&t.raw.trim()?`<div class="entry"><div class="noprint">${proposal}</div>${why}${one}
 <label>复核意见<textarea id="comment" maxlength="240" rows="2" placeholder="退回时请写明要补充或修改的内容" aria-label="复核意见">${esc(t.note)}</textarea></label>
 <label>退回原因 · 仅退回时必选${choose('reasonCode',reasons,t.reason,'选择原因')}</label>
 <div class="actions">${btn('退回补充','reject')}${v.valid?`<button type="button" class="primary" data-a="approve" ${act?'':'disabled'}>${act?v.label:'采纳建议'}</button>`:''}</div></div>`:'';
 const final=o?`<div class="stamped"><b>${esc(o.decision)} · V${o.version}</b><p class="wrap">${esc(o.suggestion)}</p>${line('复核依据',o.dayBasis)}${line('说明',o.changeReason||o.note)}</div><div class="actions noprint" style="margin-top:14px">${btn('重新复核','redo')}${btn('查看记录','nav','primary','history')}</div>`:'';
 return `<section class="panel"><div class="between"><h2 class="sectionhead">${icon('review')}${b?'复核结论':'行动建议复核'}</h2><span class="pill ${o?.status==='已退回'||!t.goal?'warn':'ok'}">${esc(status)}</span></div>${scope}
 ${o?final:`<div class="callout ${!v.valid||!t.goal?'warm':''}">${esc(tip)}</div>`}
 ${r.part.length?table(r.part,t.goal,r.p.explicit?[r.p.explicit]:v.one?[v.one.name]:v.all.map(x=>x.name))+`<div class="hint">${r.check?'汇总与明细一致':'数据不一致，暂停采纳'}${r.part.some(t=>!t.n)?'　— 表示当日无发货':''}</div>`:''}
 ${o?'':entry}${!o&&act?`<div class="printOnly">${esc(v.proposal)}　${esc(v.details)}</div>`:''}
 <p class="hint">仅用于定位核查对象，不能据此认定责任或根因。</p></section>`
}


function historyPage(){
 return top('复核记录','按当前角色保存最近 100 条记录。候选题只保留题型、原因码和次数，仍需人工复审。',ledger.length?btn('导出候选题','candidate','primary')+btn('原始记录','export')+btn('清除记录','clear'):'')+
 `<div class="wide stack">${ledger.map(l=>`<section class="panel stack record ${l.current?'':'past'}">
 <div class="between"><span class="pill ${l.status==='已退回'?'warn':'ok'}">${esc(l.decision)} · V${esc(l.version)} · ${l.current?'当前有效':'已被替代'}</span><small>${esc(l.time)}　${esc(l.role)}</small></div>
 <h3>${esc(l.site)}　${esc(l.window)}</h3>
 <div class="callout wrap"><b>${l.status==='已退回'?'处理意见':'生效结论'}</b>　${esc(l.suggestion)}</div>
 <div class="story">${line(l.sourceKind==='review'?'原稿':'用户原问',l.original)}${line(l.sourceKind==='review'?'修订稿':'分析条件',l.revised||l.conditions)}${line('人工改写',l.clarified)}${line('站点依据',l.stationBasis)}${line('选日依据',l.dayBasis)}${line('变更项',l.changes)}${line('变更原因',l.changeReason)}${line('单选依据',l.singleReason)}${line('退回原因',reasons[l.reasonCode])}${line('复核意见',l.note)}${line('核查结果',l.checkText)}${l.sourceKind==='review'?line('关联提问',l.initialQuestion):''}</div>
 <small>任务 ${esc(l.taskId)} · ${l.previousId?'关联 V'+esc(l.version-1):'初次复核'} · ${esc(l.source)} · ${esc(l.mode)}</small>${l.current&&l.resume&&l.source===source&&source==='模拟数据'?'<div>'+btn('重新复核','resume','',l.id)+'</div>':''}</section>`).join('')||`<section class="panel"><h2>暂无复核记录</h2><p class="desc">确认建议或填写退回意见后，记录会显示在这里。</p>${btn('打开简报复核','nav','primary','review')}</section>`}</div>`
}
function draw(){
 nav();$('content').innerHTML=({home,review:brief,book,data:dataPage,history:historyPage}[screen])()
}
function refreshPane(){
 const r=active();
 if(!r||r.type!=='ok')return;
 if(screen==='review')$('reviewPane').innerHTML=review(r);
 else $('result').querySelector('.grid').lastElementChild.outerHTML=review(r)
}
function feedback(approved){
 const t=task(),b=screen==='review',r=active();
 if(!t||t.locked||!r||r.type!=='ok'||role==='summary'||!r.part.length)return;
 if(b&&(!t.verified||t.raw!==$('original').value||t.site!==$('briefSite').value||t.last!==!!+$('period').value||t.window!==period(r)||!t.raw.trim()))return toast('原稿或范围变化，请重新核查。');
 const v=verdictFor(r,t),note=t.note.trim();
 if(!approved&&!note){$('comment')?.focus();return toast('请填写具体退回意见。')}
 if(!approved&&!reasons[t.reason]){$('reasonCode')?.focus();return toast('请选择退回原因。')}
 if(approved&&(!v.valid||!v.proposal||!v.goal))return toast('先核对范围和依据。');
 const why=v.switchGoal?(bases[t.basis]||note):'';
 if(approved&&v.switchGoal&&!why){$('basis')?.focus();return toast('请说明变更标准的理由。')}
 if(approved&&v.one&&!t.whyOne.trim()){$('oneWhy')?.focus();return toast('请补充只查一天的第二项依据。')}
 const prev=t.previous;
 if(prev&&!ledger.some(x=>x.id===prev.id&&x.current))return toast('上一个版本已失效，请新建复核。');
 const taskId=prev?.taskId||Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(-4);
 const version=(prev?.version||0)+1,id=taskId+'-'+version;
 const event={id,taskId,version,current:true,previousId:prev?.id||null,time:new Date().toLocaleString('zh-CN',{hour12:false}),
  source,role:roleName(),sourceKind:b?'review':'analysis',mode:!b&&viaModel?'模型选工具':'本地规则',
  original:b?(t.flagged||t.raw.trim()):t.question,clarified:t.flagged?t.raw.trim():'',resume:b&&v.valid&&source==='模拟数据',last:!!r.last,initialQuestion:t.question||'',conditions:b?'':query,
  decision:approved?v.label:'退回补充',status:approved?'已采纳':'已退回',suggestion:approved?v.proposal:'退回 · '+reasons[t.reason]+'。'+note,
  revised:b&&!v.originalOk?v.proposal:'',changes:v.details,checkText:v.a?.msg||'',site:r.site,window:period(r),
  stationMetric:v.stationMetric,stationBasis:v.stationBasis,dayBasis:v.dayBasis,originalMetric:v.start||null,metric:v.goal||null,selectedDays:v.dayNames,
  changeReason:why,singleReason:v.one?t.whyOne.trim():'',note,reasonCode:approved?null:t.reason,reviewRequired:true};
 if(prev){for(const l of ledger)if(l.taskId===taskId)l.current=false}
 ledger.unshift(event);ledger=ledger.slice(0,100);t.locked=event;
 const saved=persist();draw();toast(event.decision+(saved?'，已记录。':'，仅本次会话有效。'))
}
function init(){
 ctx={};trail=[];viaModel=false;revision++;
 query=role.startsWith('site:')?role.slice(5)+'哪天错发率最高？':'哪个站错发率最高？';
 setAnswer(E.run({rows:visible(),kb,role,q:query}));restore();draw()
}
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='ask')run($('q').value)});
document.addEventListener('input',e=>{
 const f=e.target,t=task();
 if(f.id==='search')$('cards').innerHTML=cards(f.value.trim()?E.retrieve(f.value,kb):kb);
 if(!t||t.locked)return;
 if(f.id==='comment')t.note=f.value;
 if(f.id==='oneWhy')t.whyOne=f.value;
 if(f.id==='original'&&!t.previous){
   briefTask=fresh({site:t.site,last:t.last,question:t.question,raw:f.value,flagged:t.flagged||(t.verified&&inspect(active(),t).stop?t.raw:'')});
   $('audit').textContent='原稿已修改，等待重新核查。';refreshPane()
 }
});
document.addEventListener('change',async e=>{
 if(busy){nav();return}
 const t=e.target,k=task();
 if(t.id==='role'){role=t.value;init()}
 if(k&&!k.locked){
  if(t.id==='reasonCode')k.reason=t.value;
  if(t.id==='basis')k.basis=t.value;
  if(t.id==='single'){k.single=t.value;k.whyOne='';refreshPane()}
  if(['briefSite','period'].includes(t.id)&&!k.previous){
   briefTask=fresh({site:$('briefSite').value,last:!!+$('period').value,raw:k.raw,flagged:k.flagged,question:''});draw()
  }
 }

 if(t.id==='file'&&t.files[0]){
  try{const file=t.files[0];if(file.size>2097152)throw Error('文件大于 2 MB。');
   const arr=/\.xlsx$/i.test(file.name)?await readWorkbook(await file.arrayBuffer()):E.parseCSV(await file.text());
   const data=E.validate(arr);if(!t.isConnected||role!=='hq'||BOOT.lock)return;rows=data;source='本地导入';screen='home';init();toast('已校验并载入 '+rows.length+' 行。')
  }catch(err){if($('fileMsg')){$('fileMsg').className='tagline error';$('fileMsg').textContent='未覆盖原数据。'+err.message}t.value=''}
 }
});

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||busy||b.disabled)return;
 const a=b.dataset.a,v=b.dataset.val,t=task();
 if(a==='walk'&&role==='hq'&&source==='模拟数据'){
   run('上期甲站哪天错发率最高？',true);screen='review';draw();scrollTo(0,0);return;
 }
 if(a==='nav'){screen=v;draw();scrollTo(0,0)}
 if(a==='resume'){
  const l=ledger.find(x=>x.id===v&&x.current&&x.resume);
  if(!l||role==='summary'||source!=='模拟数据'||l.source!==source||!visible().some(row=>row.site===l.site))return toast('无法恢复原始范围。');
  const prior=briefTask,oldScreen=screen;
  screen='review';briefTask=fresh({site:l.site,last:!!l.last,previous:l,raw:l.clarified||l.original,flagged:l.clarified?l.original:'',question:l.initialQuestion,goal:l.metric,verified:true,window:l.window});
  const r=active();
  if(r.type!=='ok'||period(r)!==l.window||inspect(r,briefTask).stop||verdictFor(r,briefTask).stationBasis!==l.stationBasis){
    screen=oldScreen;briefTask=prior;return toast('证据已变化，请从原稿新建复核。');
  }
  draw();scrollTo(0,0)
 }
 if(a==='newBrief'){briefTask=newBrief();briefTask.raw='';briefTask.question='';draw();$('original')?.focus()}
 if(a==='ask')run(v);
 if(a==='occurrence'){
  const original=analysisTask.question;
  const site=answer.p?.site||(role.startsWith('site:')?role.slice(5):'');
  query='本期'+(site||'各站')+'错发件数';
  trail=[];viaModel=false;
  setAnswer(E.run({rows:visible(),kb,role,q:query,prev:{}}),original);analysisTask.reframed=true;draw()
 }
 if(['metric','choose','whole'].includes(a)){
  const r=answer,original=analysisTask.question,flag=analysisTask.reframed;
  const m=a==='whole'?r.m:v;
  if(a==='metric'&&r.m===m)return;
  const plan={...r.p,m,day:!!r.p.day,explicit:a==='whole'?undefined:r.p.explicit};
  const site=plan.site||(role.startsWith('site:')?role.slice(5):'');
  query=(plan.last?'上期':'本期')+(site||'各站')+(plan.explicit||(plan.day?'哪天':''))+E.title(m)+(plan.change?'环比变化':'');
  trail=[];viaModel=false;
  setAnswer(E.run({rows:visible(),kb,role,q:query,plan}),original);analysisTask.reframed=flag;draw()
 }
 if(a==='dayGoal'&&t&&!t.locked&&v!==t.goal){
  t.goal=v;t.basis='';t.single='';t.whyOne='';refreshPane()
 }
 if(a==='audit'&&t&&!t.locked&&!t.previous){
  const r=active();if(r.type!=='ok')return;
  t.raw=$('original').value;t.verified=true;t.window=period(r);
  const audit=inspect(r,t);t.goal=audit.m||'';t.single='';t.basis='';t.whyOne='';draw()
 }
 if(a==='approve'||a==='reject')feedback(a==='approve');
 if(a==='redo'&&t?.locked){
  t.previous=t.locked;t.locked=null;t.reason='';t.note='';t.basis='';t.single='';t.whyOne='';draw()
 }

 if(a==='print')window.print();
 if(a==='file')$('file').click();
 if(a==='reset'){rows=seed;source='模拟数据';init();toast('已恢复模拟数据。')}
 if(a==='template')download('仓配数据模板.csv','\uFEFF站点,日期,发货件数,错发件数\r\n'+seed.map(r=>[r.site,r.d,r.n,r.e].join(',')).join('\r\n'),'text/csv');
 if(a==='candidate'){const tasks=E.candidates(ledger);download('候选题_待人工复审.json',JSON.stringify(tasks,null,2),'application/json');toast('仅导出脱敏题型、原因码和次数，不含原文、日期或意见。')}
 if(a==='export'&&confirm('原始记录含站点、原稿和复核意见，仅供本机复盘。继续导出？'))download('复核记录.json',JSON.stringify(ledger,null,2),'application/json');
 if(a==='clear'&&confirm('清除本浏览器中当前角色的全部复核记录？')){ledger=[];persist();init()}
});
init();
})();
