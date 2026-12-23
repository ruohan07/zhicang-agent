// Node.js 18+ . 按预先写入的题目目标，对比两版离线规则和工具返回计划。只调用计算层。
const fs=require('fs'),path=require('path'),crypto=require('crypto'),base=__dirname;
const K=require('../data/knowledge.json'),qs=require('./prompts.json'),old=require('./core_v11'),now=require('../src/core');
const data=now.validate(now.parseCSV(fs.readFileSync(path.join(base,'../data/warehouses.csv'),'utf8')));
const receipt=JSON.parse(fs.readFileSync(process.argv[2]||path.join(base,'relay.json'),'utf8'));
if(receipt.prompts_sha256!==crypto.createHash('sha256').update(fs.readFileSync(path.join(base,'prompts.json'))).digest('hex'))throw Error('题单已变化');
const result=qs.map(({id,role,q,target,leader,metric,period,ctx})=>{
 const run=receipt.runs.find(a=>a.id===id);
 function check(E,plan=null){
  const r=E.run({rows:data,kb:K,q,prev:ctx,role,plan});
  const label=r.type==='ok'?(r.byDay?r.focus.d:r.focus.name):r.type;
  const pass=r.type===target&&(!leader||(label===leader&&r.m===metric&&r.last===(period==='previous')));
  return {label,pass,metric:r.m,period:r.type==='ok'?(r.last?'previous':'latest'):undefined,summary:r.headline||r.msg};
 }
 return {id,role,q,expected:leader||target,old:check(old),now:check(now),relay:run?.plan?check(now,run.plan):{label:'未完成',pass:false},steps:run?.events.length||0};
});
console.table(result.map(t=>[t.id,t.expected,...[t.old,t.now,t.relay].map(v=>v.label+(v.pass?' ✓':' ×')),t.steps]));
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2));
else if(!process.argv[2])fs.writeFileSync(path.join(base,'comparison.json'),JSON.stringify(result,null,2));
