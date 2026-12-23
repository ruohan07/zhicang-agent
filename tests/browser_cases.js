// Runs only in the dedicated offline acceptance page. No queries are sent to a network.
const result=document.querySelector('tbody'),progress=document.getElementById('progress'),frame=document.querySelector('iframe');
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
const A='甲站按错发率优先核查周一。',B='甲站按错发率优先核查周三。',Q='哪个站最严重？';
let failEvents=[],archive=[],blob;
function hook(){
 const isolated={};
 Object.defineProperty(window,'localStorage',{value:{getItem:k=>isolated[k]||null,setItem:(k,v)=>{isolated[k]=v;parent.archiveLog(JSON.parse(v))}}});
 window.addEventListener('error',e=>parent.showError(e.message));
 window.addEventListener('unhandledrejection',e=>parent.showError(String(e.reason)));
 HTMLAnchorElement.prototype.click=function(){};
 const create=URL.createObjectURL.bind(URL);
 URL.createObjectURL=function(b){parent.noteBlob(b);return create(b)};
}
window.archiveLog=log=>{archive=log};window.noteBlob=b=>{blob=b};window.showError=m=>failEvents.push(m);
async function setup(){
 failEvents=[];archive=[];blob=null;
 await new Promise(done=>{
  frame.onload=done;frame.srcdoc=source.replace('<head>','<head><scr'+'ipt>('+hook.toString()+')()</scr'+'ipt>');
 });
}
const doc=()=>frame.contentDocument;
const find=sel=>doc().querySelector(sel);
const all=sel=>[...doc().querySelectorAll(sel)];
function get(sel){const x=find(sel);if(!x)throw Error('找不到 '+sel);return x}
const read=(sel='#content')=>get(sel).textContent.replace(/\s+/g,' ').trim();
const act=(a,v)=>'[data-a="'+a+'"]'+(v?'[data-val="'+v+'"]':'');
const click=(a,v)=>{const el=get(act(a,v));if(el.disabled)throw Error('按钮不可用 '+a);el.click()};
const nav=x=>click('nav',x);
function check(cond,label='结果不符合预期'){if(!cond)throw Error(label)}
const has=(sel,...arr)=>arr.forEach(t=>check(read(sel).includes(t),sel+' 未显示 '+t+' 实际 '+read(sel).slice(0,95)));
function fill(id,str,ev='input'){
 const field=get('#'+id);check(!field.disabled&&!field.readOnly,'控件已锁定');
 field.value=str;check(field.value===str,'选项不可用 '+str);field.dispatchEvent(new frame.contentWindow.Event(ev,{bubbles:true}));
}
const select=(id,v)=>fill(id,v,'change'), ask=q=>{fill('q',q);get('#submit').click()}, use=role=>select('role',role);
const write=q=>{fill('original',q);click('audit')},audit=q=>{nav('review');write(q)};
const block=()=>check(!find(act('approve'))||find(act('approve')).disabled,'未锁定采纳');
const accept=()=>click('approve'),one=()=>{check(archive.length===1,'应只写一条记录');return archive[0]};
const reject=(code,s)=>{select('reasonCode',code);fill('comment',s);click('reject')};
async function upload(num){
 nav('data');const w=frame.contentWindow,dt=new w.DataTransfer();
 dt.items.add(new w.File([samples[num]],num+'.csv',{type:'text/csv'}));
 get('#file').files=dt.files;get('#file').dispatchEvent(new w.Event('change',{bubbles:true}));
 for(let i=0;i<80&&find('#fileMsg')&&!read('#fileMsg').includes('未覆盖');i++)await delay(12)
}
async function exported(){nav('history');click('candidate');check(blob,'缺少候选题');return JSON.parse(await blob.text())}
const tests=[
()=>{ask('上期甲站哪天错发率最高？');has('.answer','周二','2.14%');has('#result','2026-12-07 至 2026-12-10');audit('上期甲站按错发率优先核查周二。');has('#audit','一致','周二 3/140');has('#reviewPane','2026-12-07 至 2026-12-10');has(act('approve'),'采纳原稿');accept();let l=one();check(l.window==='2026-12-07 至 2026-12-10'&&l.dayBasis.includes('3/140')&&l.suggestion.includes('周二'));nav('history');has('.record','周二','2.14%',l.window);click('resume');has('#reviewPane','重新复核','2026-12-07 至 2026-12-10');check(get('#period').disabled);click('newBrief');select('period','0');write('上期甲站按错发率优先核查周二。');has('#audit','周期与复核范围不一致');block();check(archive.length===1);return l.window+' · '+l.dayBasis+' · '+l.decision},
()=>{use('summary');check(!/哪天|逐日|每天/.test(read('.suggest')));nav('data');const data=all('tbody tr').map(tr=>[...tr.cells].map(c=>c.textContent).join('/'));check(data.length===8&&data.includes('甲站/2026-12-14/400/12')&&data.every(s=>s.match(/2026-12-(07|14)\//)));has('thead','周起始日');nav('review');has('#content','权限');return data.length+' 条周汇总 · '+data.find(s=>s.startsWith('甲站/2026-12-14'))+' · 无逐日快捷问题'},
()=>{audit('请按错发率先查甲站周一。');has('#audit','一致');has(act('approve'),'采纳原稿');write('请不要按错发率先查甲站周一。');has('#audit','人工确认');block();check(!archive.length);write('请按错发率先查甲站周一。');has('#content','请不要按错发率先查甲站周一。');has(act('approve'),'采纳修订稿');accept();check(one().original.includes('不要')&&one().clarified==='请按错发率先查甲站周一。');return '否定句不能直接通过。重写后仅可采纳修订稿，原句仍留档'},
()=>{ask('甲站周一错发率是多少？');has('.answer','周一','5.00%');click('metric','count');has('.answer','周一','4 件');const s=read('.answer');click('whole');has('.answer','周三','5 件');return s+' · 全期排名为周三 5 件'},
()=>{use('site:甲站');click('ask','本站错发率环比变化');let s=read('.answer');has('#result','3.00%','1.50%','+1.50 个百分点');ask('甲站错发率环比变化');has('#result','3.00%','1.50%','+1.50 个百分点');check(s===read('.answer'));ask('甲站周一错发率环比变化');has('.answer','周一','5.00%');has('.dif','+3.75');return '快捷和手输均为 1.50% 到 3.00%，+1.50 个百分点。点名周一才显示 +3.75'},
()=>{audit(B);click('dayGoal','rate');has('#proposal','周三改为周一','周三 5/180','周一 4/80');has(act('approve'),'采纳修订稿');accept();const l=one();check(l.original===B&&l.revised.includes('周一')&&l.suggestion===l.revised&&l.changes.includes('周三改为周一'));nav('history');has('.record','采纳修订稿',B,l.revised,'变更项');return l.decision+' · '+l.changes+' · '+l.dayBasis},
()=>{ask(Q);click('choose','rate');click('dayGoal','count');accept();check(!archive.length,'缺理由仍被提交');select('basis','volume');accept();const l=one();check(l.original===Q&&l.metric==='count'&&l.stationMetric==='rate'&&l.stationBasis.includes('12/400')&&l.dayBasis.includes('周三 5/180')&&l.changeReason);nav('history');has('.record',Q,l.changeReason,'周三','12/400');return l.original+' · '+l.stationBasis+' · '+l.dayBasis+' · '+l.changeReason},
()=>{nav('review');select('briefSite','丁站');write('丁站按错发件数先查周一。');has('#audit','周一属于并列首位','周一、周二、周三');click('dayGoal','count');select('single','周一');accept();check(!archive.length);select('single','');accept();check(one().selectedDays==='周一、周二、周三');const picked=one().selectedDays;click('redo');select('single','周二');fill('oneWhy','当班仅周二有复盘员');accept();check(archive.length===2&&archive[0].selectedDays==='周二'&&archive[0].singleReason.includes('复盘员'));return '整体采纳 '+picked+'，缺理由不能单选，补充第二依据后可单选周二'},
()=>{ask('现在积压尚未处理的错件哪个站最多？');has('#result','缺少处理状态');check(!find('.bars')&&!read('#result').includes('20 件'));click('occurrence');has('.answer','乙站','20 件');has('#result','2026-12-14 至 2026-12-17','无法判断其中尚未处理');return '先提示缺处理状态，确认后才显示 12/14 至 12/17 乙站发生 20 件'},
()=>{audit(A);accept();check(!find(act('dayGoal'))&&!find(act('reject'))&&!read('#reviewPane').includes('待复核'));click('redo');click('dayGoal','count');reject('goal','先确认处理目标');let [n,p]=archive;check(archive.length===2&&n.current&&!p.current&&n.previousId===p.id&&n.taskId===p.taskId&&n.status==='已退回');nav('history');has('#content','当前有效','已被替代','关联 V1');return 'V1 已锁定。重新复核后 V2 退回，关联 V1，当前有效版本数为 1'},
async()=>{audit(A);reject('evidence','缺少扫描记录，请补充。');click('newBrief');write(B);reject('ranking','排名错误，周一更高。');const d=await exported();check(d.length===2&&d.map(t=>t.reasonCode).sort().join()==='evidence,ranking'&&d.every(t=>t.observations===1)&&!/扫描|甲站|周三|周一|2026/.test(JSON.stringify(d)));return '候选题按原因拆分，evidence 与 ranking 各 1 次，未携带原文'},
async()=>{await upload('R12');has('.bars','1.004%','1.000%');has('.answer','甲站','1.004%');check(all('.bar.hot').length===1);return '甲站 1.004%，乙站 1.000%，仅甲站高亮'},
()=>{ask('哪个站错发率最高？');has('.answer','甲站','3.00%');has('.kpis','400 件','12 件','+1.50 个百分点');has('.prior','6/400','1.50%');return '甲站 12/400，较 6/400 上升 1.50 个百分点'},
()=>{ask(Q);check(all(act('choose')).length===2);block();click('choose','rate');has('.answer','甲站');has('#proposal','请先确认依据');block();check(!archive.length);return '先澄清选站，再澄清选日，未选择时不可采纳'},
()=>{click('ask','按错发件数选站');has('.answer','乙站','20 件');has('#proposal','周一','9/550');accept();check(one().selectedDays==='周一');return '乙站 20 件，周一 9 件，可直接采纳'},
()=>{ask('甲站周四错发率多少？');has('#result','没有发货');check(!read('.answer').includes('0.00%'));ask('甲站周五错发率多少？');has('#result','没有记录','补录');return '周四无发货，比例未定义。周五无记录，提醒补录'},
()=>{use('site:甲站');ask('乙站哪天错发率最高？');has('#result','权限不足');nav('data');check(all('tbody tr').length===8&&all('tbody tr').every(tr=>tr.cells[0].textContent==='甲站'));return '跨站被拒，预览仅有甲站 8 条记录'},
()=>{use('summary');ask('甲站哪天错发率最高？');has('#result','权限不足');check(!find('tbody'));return '逐日排名被拒，未展示逐日数据'},
()=>{audit(A);click('dayGoal','rate');click('reject');check(!archive.length);fill('comment','缺少扫描记录，请补充。');click('reject');check(!archive.length);select('reasonCode','evidence');click('reject');check(one().status==='已退回');return '无意见或无原因码均不提交，补齐后退回 1 条'},
()=>{audit(A);click('dayGoal','rate');const el=get(act('approve'));el.click();el.click();block();check(one().version===1);return '同一按钮连续点击，V1 仅 1 条记录'},
async()=>{audit(A);fill('comment','验收标记七六');accept();check(one().note==='验收标记七六');const d=await exported();check(d.length===1&&!/验收|甲站|七六|2026|周一/.test(JSON.stringify(d))&&d[0].approvedForTraining===false&&d[0].status==='待人工复审');return '保留待复审标记，训练授权为 false，未含站名、日期或验收意见'},
async()=>{await upload('R22');has('#fileMsg','第 3 行','第 2 行','重复','未覆盖');const s=read('#fileMsg');check(all('tbody tr').length===32);return s},
async()=>{await upload('R23');has('#fileMsg','乙站','2026-12-15','未覆盖');check(all('tbody tr').length===32);return read('#fileMsg')},
async()=>{await upload('R24');has('#source','本地导入');ask('甲站错发率环比变化');has('#result','暂停环比','本期覆盖周一、周二','上期覆盖周一');check(!find('.dif'));return '星期组合不同，本期周一、周二，上期仅周一，环比已暂停'}
];

