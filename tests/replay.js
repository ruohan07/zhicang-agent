'use strict';
// Independent arithmetic oracle for bounded counts. No random API calls.
const fs=require('node:fs'),path=require('node:path'),E=require('../src/core'),kb=require('../data/knowledge.json');
let seed=20261221;
const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
const report={seed,groups:120,checks:0,passed:0,conflicts:0,ties:0,zeroGroups:0,failures:[]};
const names=['南站','北站','西站','东站'];
for(let g=0;g<report.groups;g++){
 const data=[['站点','日期','发货件数','错发件数']],totals=[];
 for(const s of names){
   let n=0,e=0;
   for(let j=0;j<4;j++){
     let out=rand(350),err=Math.min(out,rand(12));
     if(g%12===0)out=err=0;
     else if(g%12===1){out=40;err=2}
     else if(g%12===2){out=(names.indexOf(s)+1)*30;err=out/10}
     data.push([s,'2026-11-'+(16+j),String(out),String(err)]);n+=out;e+=err;
   }
   totals.push({s,n,e,rate:n?e/n:0})
 }
 const winners=key=>totals.filter(x=>x.e>0&&totals.every(z=>z[key]<=x[key])).map(x=>x.s).sort();
 const a=winners('rate'),b=winners('e'),conflict=a.join()!=b.join();
 if(conflict)report.conflicts++;
 if(a.length>1||b.length>1)report.ties++;
 if(!a.length)report.zeroGroups++;
 const rows=E.validate(data);
 for(const [q,goal] of [['哪个站错发率最高','rate'],['按件数选站','e'],['哪个站最严重','both']]){
  const r=E.run({rows,kb,q,role:'hq'});
  const want=goal==='both'&&conflict?'clarify':goal==='e'?b:a;
  const got=r.type==='ok'?r.top.map(x=>x.name).sort():r.type;
  report.checks++;
  if(JSON.stringify(got)===JSON.stringify(want))report.passed++;
  else report.failures.push({g,q,want,got,totals})
 }
}
console.log(report);fs.writeFileSync(path.join(__dirname,'replay_results.json'),JSON.stringify(report,null,2));
if(report.failures.length)process.exitCode=1;
