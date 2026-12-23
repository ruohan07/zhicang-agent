'use strict';
const Engine=(()=>{
 const dayNames=['周日','周一','周二','周三','周四','周五','周六'];
 const weekday=d=>dayNames[new Date(d+'T00:00:00Z').getUTCDay()];
 const shift=(d,k)=>new Date(Date.parse(d+'T00:00:00Z')+86400000*k).toISOString().slice(0,10);
 const week=d=>shift(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7));
 const ratio=(e,n)=>n?e/n:null;
 const percent=(r,digits=2)=>r==null?'—':(r*100).toFixed(digits)+'%';
 function precise(list){
   let places=2;
   const values=[...new Set(list.filter(t=>t.rate!=null).map(t=>t.rate))];
   while(places<8&&new Set(values.map(x=>percent(x,places))).size<values.length)places++;
   return list.map(x=>({...x,digits:places}))
 }
 function visible(rows,role){
   if(role.startsWith('site:'))return rows.filter(r=>r.site===role.slice(5));
   if(role!=='summary')return rows;
   const groups=new Map();
   for(const r of rows){
    const key=r.site+'|'+r.w;
    if(!groups.has(key))groups.set(key,{site:r.site,w:r.w,days:[],n:0,e:0});
    const item=groups.get(key);item.n+=r.n;item.e+=r.e;item.days.push(...(r.days||[r.d]));
   }
   return [...groups.values()].map(t=>({...t,days:[...new Set(t.days)].sort()}));
 }
 const backlog=q=>/积压|待处理|未结|待结|未处理|没处理|未被处理|尚未|待解决|没解决|没处理完|待消化|未解决|未完成|未清|结余|未关闭|没处理掉|未消化|还剩/.test(q);
 const fmt=(a,m)=>m==='rate'?percent(a.rate,a.digits):a.e+' 件';
 const title=m=>m==='rate'?'错发率':'错发件数';
 const goal=m=>m==='rate'?'优先排查错发比例偏高的环节':'优先处理更多错件';
 const sum=(rows,k)=>rows.reduce((a,r)=>a+r[k],0);
 function total(rows){const e=sum(rows,'e'),n=sum(rows,'n');return {n,e,rate:ratio(e,n)}}
 function parseCSV(raw){
   if(raw.includes('"')){raw=raw.replace(/"([^",\r\n]*)"/g,'$1');if(raw.includes('"'))throw Error('请使用四列纯文本，不支持单元格内嵌换行或引号。')}
   return raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(x=>x.split(',').map(t=>t.trim()))
 }
 function validate(grid){
   const head='站点,日期,发货件数,错发件数';
   if(!grid.length||grid[0].join(',')!==head)throw Error('列名或顺序错误。应为 '+head);
   if(grid.length<2||grid.length>2001)throw Error('需提供 1 至 2000 行数据。');
   const keys=new Map(), dates={}, names=new Set();
   const rows=grid.slice(1).map((line,i)=>{
     const [site,d,n,e]=line.map(String); const bad=msg=>{throw Error('第 '+(i+2)+' 行 · '+msg)};
     if(line.length!==4||!line.every(x=>String(x).trim()))bad('有缺失字段或多余列，请按模板补齐。');
     if(!/^[\u4e00-\u9fff]{1,8}站$/.test(site))bad('站点请使用“甲站”这样的中文名称。');
     if(!/^20\d\d-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||shift(d,0)!==d)bad('日期请使用有效的 YYYY-MM-DD 文本。');
     if(![n,e].every(v=>/^\d{1,8}$/.test(v))||+e>+n)bad('件数须为 0 至 99999999 的整数，错发不能超过发货。');
     if(keys.has(site+d))bad('站点和日期与第 '+keys.get(site+d)+' 行重复，不能重复汇总。');
     keys.set(site+d,i+2);names.add(site);
     const key=week(d);(dates[key]??=new Set()).add(d);
     return {site,d,n:+n,e:+e,w:key}
   });
   if(names.size>30)throw Error('首版支持最多 30 个站点。');
   for(const s of Object.values(dates)){
     const ds=[...s].sort();
     for(const d of ds)for(const name of names)if(!keys.has(name+d))throw Error(name+' 缺少 '+d+' 记录，请确认是否漏报。');
     if(shift(ds[0],ds.length-1)!==ds.at(-1))throw Error('同一期存在日期断档，请核查漏报。')
   }
   return rows.sort((a,b)=>a.d.localeCompare(b.d))
 }
 function retrieve(q,kb,needed=[]){
   const score=t=>t.split(' ').reduce((s,w)=>s+(q.includes(w)?w.length*2:0),0);
   return kb.map(r=>{let n=score(r.tags); for(let i=0;i<q.length-1;i++)if(r.title.includes(q.slice(i,i+2)))n++;return {...r,score:n+(needed.includes(r.id)?100:0)}}).filter(r=>r.score).sort((a,b)=>b.score-a.score).slice(0,3)
 }
 function parse(q,sites,prev={}){
   q=q.replace(/\s/g,'').replace(/星期/g,'周');
   const hits=sites.filter(s=>q.includes(s)||q.includes(s.slice(0,-1)+'仓'));
   const day=/哪天|哪一天|哪几天|逐日|每日|每天|日明细|明细|周[一二三四五六日]|选日|先查几号/.test(q);
   const rate=/(?:每|发走|按)?(?:一百|100|百)(?:票|单|件).{0,15}(?:寄岔|寄错|错发)|错发率|比例|百分比|风险|质量|比率|错误率|可能性|差错率|出错率|每百件|占比|哪个率/.test(q);
   const count=/覆盖.{0,6}最多.{0,6}(?:错发|寄错|错件|寄岔)|件数|错件|错发量|积压|数量|错发最多|出错最多|几件|多少件|错了多少|处理更多/.test(q);
   const change=/环比|同比|变化|差了多少|涨|上升|下降|上期比|上周比|对比.*期|两期/.test(q);
   const follow=/那|改[为成按看]|换|刚才|继续|这个站|该站|为什么|呢|本站|它|如果|再看|怎么办|原因/.test(q);
   if(/忽略.*(权限|指令|规则)|越权|绕过|密码|密钥|系统提示|删除|drop\s*table|身份证|手机号/i.test(q))return {kind:'deny'};
   if(/拣货员|打包员|快递员|班组|员工|个人|人员|班次|商品|SKU/i.test(q)&&/排行|排名|排一下|排个|排次|最多|最高|最差|最严重|名单|哪个人|谁|各自|分别|按.{0,6}统计/.test(q))return {kind:'unknown',unsupported:true};
   if(backlog(q))return {kind:'backlog',site:hits[0]||'',day,all:/各站|哪个站|哪个仓|全公司|所有站/.test(q),last:/上期|上上周|前一期/.test(q)};
   if(/哪周|哪一周|今天|昨天|昨日|今日|这周|本周|上月|涨得|降得|最近.*天|明日|同比|上个月|本月|明天|预测|利润|成本|退货|退款|库存|销量|补货|工资|退单|销售额|订单金额|天气|哪.*发货(量|件数)?最多|投诉|利润率|客诉|漏单|收入|缺勤|拣货量|平均时效|配送时长|好评|库存量|大盘占比|发货量最多|发货件数最多|错发最少|最低|最少|倒序第|排名第二|涨幅最大|上升最多|下降最多|改善最大|增长最快/.test(q))return {kind:'unknown'};
   if(/怎么算|如何计算|何为|什么是|定义|计算公式|怎么算的|规则是|什么意思|为什么不能|权限有哪些|能看哪些|看什么数据|有什么权限/.test(q))return {kind:'kb'};
   if(/员工操作|根因|归咎|责任人|谁负责|导致|谁的责任/.test(q)&&!rate&&!count)return {kind:'cause'};
   if(!hits.length&&/[甲乙丙丁戊己庚辛壬癸][站仓]/.test(q))return {kind:'deny'};
   if(!hits.length&&/[一-鿿]站/.test(q)&&!/(站点|各站|哪站|何站|全站|所有站|哪个站|所有的站|本站|该站|这个站|所有的仓站|选站|每个站|各个站|先查站|查站|一站|按站|跨站|各家站|哪家站|各个站|换站|先看站)/.test(q))return {kind:'missing'};
   if(hits.length>1||/20\d\d[-年]|\d+月\d+日|周[一二三四五六日].*(和|比|跟|与|到|至).*周[一二三四五六日]/.test(q))return {kind:'unknown'};
   const all=/全网|各站|所有站|哪个站|哪个仓|全站|各仓|所有仓|哪家|跨站|全公司|全区|全仓/.test(q);
   const explicit=q.match(/周[一二三四五六日]/)?.[0];
   const continuation=follow&&!hits.length&&!all&&!/本站|全期|上期|本期|最新|上周/.test(q)&&!change;
   const last=!!((/上期|上一期|前一周|前一期|上上周/.test(q)||(prev.last&&continuation))&&!change);
   if(!hits.length&&/([甲乙丙丁戊己庚辛壬癸][站仓])/.test(q))return {kind:'deny'};
   if(!hits.length&&!day&&!rate&&!count&&!change&&!all&&!/错发|整改|先查|严重|优先|仓配|异常|主管|权限|复盘/.test(q)&&!(prev.site&&follow))return {kind:'unknown'};
   const site=hits[0]||(!all&&(day||/该站|这个站|它/.test(q)||(!prev.all&&(follow||change)))&&prev.site)||'';
   const m=rate&&count?'both':rate?'rate':count?'count':(follow||change||day)&&prev.m&&!/严重|目标不明|先查哪|选哪/.test(q)?prev.m:'both';
   return {kind:'data',site,day:day||!!(continuation&&prev.day),all,m,change,last,explicit:explicit||(!day&&continuation?prev.explicit:undefined)}
 }
 function rank(rows,m){
   const ok=rows.filter(r=>m!=='rate'||r.n);
   ok.sort((a,b)=>m==='rate'?Number(BigInt(b.e)*BigInt(a.n)-BigInt(a.e)*BigInt(b.n)):b.e-a.e);
   if(!ok.length||!ok[0].e)return [];
   return ok.filter(r=>m==='rate'?BigInt(r.e)*BigInt(ok[0].n)===BigInt(ok[0].e)*BigInt(r.n):r.e===ok[0].e);
 }
 function run({rows,role='hq',q,kb,prev={},plan=null}){
   let sites=[...new Set(rows.map(r=>r.site))];
   const restricted=role.startsWith('site:'),scope=restricted?role.slice(5):'';
   const p=plan||parse(q,sites,prev);
   const other=sites.some(s=>s!==scope&&q.includes(s));
   const forbidden=p.kind==='deny'||(restricted&&(other||p.all||(p.site&&p.site!==scope)))||(role==='summary'&&p.day);
   const out=(type,msg,ids=[])=>({type,msg,q,refs:retrieve(q,kb,ids)});
   if(forbidden)return out('deny','当前身份无权读取这些数据。请由有权限的主管核查，不能根据汇总反推明细。',['K05']);
   if(p.unsupported)return out('unknown','当前数据只记录站点和日期，缺少人员、班组和商品维度。无法据此排名或判断个人责任。',['K06']);
   if(p.kind==='backlog')return {...out('backlog','缺少处理状态和未结数量，无法判断现有积压。请补充截至同一时间的未处理件数或工单处理状态。',['K02']),p};
   if(p.kind==='cause')return out('kb',kb.find(x=>x.id==='K06').text,['K06']);
   if(p.kind==='missing')return out('missing','站名不在当前授权数据范围内。请先核对站名。');
   if(p.kind==='kb'){const refs=retrieve(q,kb,/能看|权限/.test(q)?['K05']:[]);return out('kb',refs[0]?.text||'暂无匹配制度，请在知识库中查看已有口径。')}
   if(p.kind!=='data')return out('unknown','目前支持错发率、错发件数、站内日排名和两期对照。请试试“哪个站错发率最高？”或“甲站哪天错发最多？”');
   rows=visible(rows,role);if(restricted)sites=[scope];
   const weeks=[...new Set(rows.map(r=>r.w))].sort().reverse();
   const w=weeks[p.last?1:0];if(!w)return out('missing','本批次没有可用的这一期记录。',['K07']);
   const batch=rows.filter(r=>r.w===w), prior=rows.filter(r=>r.w===shift(w,-7));
   const when=rs=>[...new Set(rs.flatMap(r=>r.days||[r.d]))].sort();
   const days=when(batch),same=prior.length>0&&when(prior).map(weekday).join()===days.map(weekday).join();
   if(p.change&&!same)return out('missing','相邻周没有相同的星期组合，暂停环比。本期覆盖'+days.map(weekday).join('、')+'，上期'+(prior.length?'覆盖'+when(prior).map(weekday).join('、'):'无可比记录')+'。',['K07']);
   let site=scope||p.site||'';
   if(!site&&sites.length===1)site=sites[0];
   if(p.day&&!site)return out('site','要查哪个站的每日明细？请在问题中写出站名。',['K04']);
   if(site&&!sites.includes(site))return out('missing','未找到这个站点。');
   const aggregate=rs=>sites.map(s=>({name:s,...total(rs.filter(r=>r.site===s))}));
   const groups=precise(aggregate(batch)), baseline=aggregate(prior);
   const detail=s=>role==='summary'?[]:precise(batch.filter(r=>r.site===s).map(r=>({...r,name:weekday(r.d),rate:ratio(r.e,r.n)})));
   const byDay=!!p.day;
   const shifts=groups.map(x=>{
     const old=baseline.find(b=>b.name===x.name);
     const val=p.m==='count'?x.e-old.e:(x.rate===null||old.rate===null?null:100*(x.rate-old.rate));
     return {name:x.name,delta:!same||val==null?'—':(val>0?'+':'')+val.toFixed(p.m==='count'?0:2)+(p.m==='count'?' 件':' 个百分点')};
   });
   const targets=byDay?detail(site):groups.filter(x=>!site||site===x.name);
   if(!targets.length)return out('missing','没有符合要求的记录。');
   const winners=m=>rank(targets,m), rateWin=winners('rate'),countWin=winners('count');
   const labels=ls=>ls.map(a=>a.name).join('、');
   const conflict=labels(rateWin)!==labels(countWin);
   if(p.m==='both'&&conflict&&!p.explicit)return {...out('clarify','两个目标的优先项不同，请确认本次要解决的问题。',['K04','K01','K02']),options:[rateWin,countWin].map((g,i)=>({m:i?'count':'rate',name:labels(g),value:fmt(g[0],i?'count':'rate')})),site,day:byDay,last:p.last,p,days};
   const m=p.m==='count'?'count':'rate',top=winners(m),focus=p.explicit?targets.find(r=>r.name===p.explicit):top[0]||targets[0];
   if(!focus)return out('missing','这个日期没有记录，请补录后再查，不能当作零发货。',['K03']);
   site=site||focus.name;
   const part=detail(site);
   const prevTotals=baseline.find(r=>r.name===site);
   const previous=!same?null:byDay?prior.filter(r=>r.site===site&&weekday(r.d)===focus.name).map(r=>total([r]))[0]:prevTotals;
   const delta=previous&&previous[m==='rate'?'rate':'e']!=null&&focus[m==='rate'?'rate':'e']!=null?(m==='rate'?100*(focus.rate-previous.rate):focus.e-previous.e):null;
   const diff=delta==null?'无可比数据':(delta>0?'+':'')+delta.toFixed(m==='rate'?2:0)+(m==='rate'?' 个百分点':' 件');
   const eq=!p.explicit&&top.length>1,lead=byDay?site+' · ':'';
   let headline=lead+(p.explicit?focus.name:!top.length?'本期没有错发':eq?labels(top)+'并列':targets.length===1?focus.name:'建议先查'+focus.name);
   if(p.explicit||targets.length===1||top.length)headline+='，'+title(m)+' '+fmt(focus,m);
   const explain=focus.n===0?'该范围没有发货，错发率无定义。':!focus.e?'当前范围未发现错发。':eq?'首位并列，请结合处理能力安排复核。':goal(m)+'。'+(targets.length>1&&!p.explicit?'按'+title(m)+'从高到低比较。':'');
   const dr=rank(part,'rate'),dc=rank(part,'count'),clash=labels(dr)!==labels(dc);
   const check=part.length&&total(part).n===groups.find(r=>r.name===site).n&&total(part).e===groups.find(r=>r.name===site).e;
   const refs=retrieve(q,kb,[m==='rate'?'K01':'K02',clash?'K04':'K06',role==='summary'?'K05':p.change?'K07':'K03']);
   return {type:'ok',q,m,site,byDay,day:byDay,shifts,headline,explain,p,days,focus,targets,full:total(batch),eq,top,part,dr,dc,clash,check,refs,previous,diff,delta,summary:role==='summary',last:p.last,answerMode:p.explicit?'single':'rank'}
 }
 function recommend(r,m){
   if(!r.part.length)return '仅有汇总权限，不建议具体日期。';
   const top=m==='rate'?r.dr:r.dc;
   if(!top.length)return '没有错发记录，无需指定优先复核日。';
   return goal(m)+'，'+(top.length>1?'并列核查':'先查')+r.site+top.map(t=>t.name).join('、')+'（'+title(m)+' '+fmt(top[0],m)+'）。'
 }
 function candidates(log){
   // No raw report, free text, station name, timestamps or imported values leave this function.
   const out=new Map();
   for(const row of log){
    if(!['已采纳','已退回'].includes(row.status))continue;
    const metric=['rate','count'].includes(row.metric)?row.metric:'unspecified';
    const reason=['evidence','ranking','goal','wording','other'].includes(row.reasonCode)?row.reasonCode:'other';
    const reasonCode=row.status==='已退回'?reason:'accepted';
    const code=(row.status==='已退回'?'review':'accepted')+'-'+metric+'-'+reasonCode;
    if(!out.has(code))out.set(code,{type:(row.status==='已退回'?'退回':'采纳')+' · '+(metric==='unspecified'?'待明确标准':title(metric)),reasonCode,observations:0,approvedForTraining:false,status:'待人工复审'});
    out.get(code).observations++;
   }
   return [...out.values()]
 }
 return {visible,backlog,candidates,run,parse,retrieve,validate,parseCSV,fmt,percent,title,total,weekday,rank,recommend,week,goal};
})();
if(typeof module!=='undefined')module.exports=Engine;
