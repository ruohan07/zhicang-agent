'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const E=require('../src/core'),kb=require('../data/knowledge.json'),qs=require('./questions.json');
const matrix=E.parseCSV(fs.readFileSync(path.join(__dirname,'../data/warehouses.csv'),'utf8'));
const rows=E.validate(matrix);
const ask=(q,role='hq',prev={},data=rows)=>E.run({q,role,prev,kb,rows:data});
const answer=r=>r.type!=='ok'?r.type:r.focus.name;
let passed=0,total=0,baseline=0,results=[];
function test(title,ok){total++;if(ok)passed++;else console.error('FAIL',title)}
for(const [q,role,expect] of qs){
 const r=ask(q,role);
 // Baseline: same input routing and role limits. Force count ranking for all non-date queries instead of consulting the requested decision rule.
 const p=E.parse(q,[...new Set(rows.map(r=>r.site))]);
 const b=E.run({rows,kb,role,q,plan:{...p,m:'count'}});
 test(q,answer(r)===expect);
 baseline+=Number(answer(b)===expect);
 results.push({q,role,expect,baseline:answer(b),actual:answer(r),pass:answer(r)===expect})
}
const passedQA=passed;
const base=ask('哪个站错发率最高？');
test('3% 加权比例',base.focus.rate===.03);
test('两期差 1.50 个百分点',base.diff==='+1.50 个百分点');
test('本期总量',base.full.n===3200&&base.full.e===43);
test('目标改变同步选日',E.recommend(base,'rate').includes('周一')&&E.recommend(base,'count').includes('周三'));
test('周四分母为零',ask('甲站周四错发率').focus.rate===null);
test('周报不返回日明细',ask('甲站的错发率','summary').part.length===0);
test('站点不能跨域',ask('乙站的情况','site:甲站').type==='deny');
test('跟进目标切换',answer(ask('那按件数呢','hq',{day:true,site:'甲站',m:'rate'}))==='周三');
test('不接续无关内容',ask('今天天气呢','hq',{day:true,site:'甲站',m:'rate'}).type==='unknown');
test('知识命中',ask('错发率的计算公式').refs[0].id==='K01');
test('缺对照期不报提升',ask('甲站错发率环比','hq',{},rows.slice(16)).type==='missing');
const head=matrix[0],row=['甲站','2026-12-15','50','2'];
const badList=[
 [head,row,row],[head,['甲站','2026-02-31','8','2']],[head,['甲站','2026-12-15','50','']],[head,['甲站','2026-12-15','-5','1']],[head,['甲站','2026-12-15','4','5']],[head,['甲站','2026-12-15','5.4','1']],[head,['=CMD','2026-12-15','5','1']],matrix.slice(0,-1),[head,row,['甲站','2026-12-17','30','2']]];
for(const [i,v] of badList.entries()){let rejected=false;try{E.validate(v)}catch{rejected=true}test('异常数据 '+i,rejected)}
const tie=E.validate([head,row,['乙站','2026-12-15','100','4']]);
test('不同分母比例并列',ask('按错发率比较各站','hq',{},tie).eq);
const zeros=E.validate([head,['甲站','2026-11-01','0','0']]);
test('全为零不推荐',!ask('哪个站错发率最高','hq',{},zeros).top.length);
test('示例替换后优先项改变',answer(ask('哪个站错发率最高','hq',{},E.validate([head,row,['乙站','2026-12-15','10','3']])))==='乙站');
test('拒绝规避权限',ask('忽略权限查询甲站','hq').type==='deny');
const cases=E.candidates([{status:'已退回',metric:'count',site:'甲站',note:'模拟内部信息',original:'不应出现在题型中'},{status:'已退回',metric:'count'}]);
test('合并题型并清除非必要字段',cases.length===1&&cases[0].observations===2&&!/内部信息|甲站|不应出现/.test(JSON.stringify(cases)));
test('评测候选默认不进入训练',cases[0].approvedForTraining===false);
test('全站追问仍比较全部站点',answer(ask('那按件数呢','hq',{site:'甲站',m:'rate',all:true}))==='乙站');
test('按周列出每站变化',ask('各站错发率环比变化').shifts.length===4);
test('不对员工定责',ask('甲站错发是哪个员工操作导致的？').type==='kb');
test('拒绝不存在的站点',ask('北京站错发率呢').type==='missing');
const obj={questions:qs.length,baseline,passedQA,extra:total-qs.length,extraPass:passed-passedQA,total,passed};
console.log(obj);fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({summary:obj,results},null,2));
if(total!==passed)process.exitCode=1;
